'use client';

import { db } from '@/lib/firebase';
import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  type DocumentSnapshot,
  deleteField,
  orderBy,
  limit,
  startAfter,
  arrayUnion,
  Timestamp,
  type QueryConstraint,
  or,
} from 'firebase/firestore';
import type { Person, AppUser, UserRole, CallLog, FolkStage, CoEnablerSession } from '@/lib/types';
import { logAudit } from '@/services/audit-service';
import { safeDate } from '@/utils/date';
import { generateDynamicGroups } from '@/lib/dynamic-groups';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';
import { startOfDay, endOfDay } from 'date-fns';

const PAGE_SIZE = 50;

/**
 * Normalizes phone number to last 10 digits.
 */
const normalizePhone = (phone: string): string => {
  return String(phone).replace(/\D/g, '').slice(-10);
};

export const ELIMINATED_STATUSES = ['A2 - Not Interested', 'G - Completely Shifted to Another city', 'D - Wrong Number'];

/**
 * Safely removes undefined values while preserving Firestore special objects.
 */
const sanitizeData = (data: any): any => {
  if (data === undefined) return null;
  if (Array.isArray(data)) return data.map(sanitizeData);
  if (data !== null && typeof data === 'object' && data.constructor === Object) {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        sanitized[key] = sanitizeData(value);
      }
    }
    return sanitized;
  }
  return data;
};

const processPersonDoc = (doc: DocumentSnapshot): Person => {
  const data = doc.data() as any;
  if (data.createdAt?.toDate) {
    data.createdAt = data.createdAt.toDate().toISOString();
  }
  if (data.lastCallAt?.toDate) {
    data.lastCallAt = data.lastCallAt.toDate().toISOString();
  }
  if (Array.isArray(data.callHistory)) {
    data.callHistory = data.callHistory.map((log: any) => {
      if (log.calledAt?.toDate) {
        log.calledAt = log.calledAt.toDate().toISOString();
      }
      return log;
    });
  }

  return { id: doc.id, ...data } as Person;
};

async function getPeopleByIds(ids: string[]): Promise<Person[]> {
  if (ids.length === 0) return [];
  const peopleCollection = collection(db, 'people');
  const resultsMap = new Map<string, Person>();
  
  const CHUNK_SIZE = 30;
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
    const chunk = ids.slice(i, i + CHUNK_SIZE);
    const q = query(peopleCollection, where('__name__', 'in', chunk));
    const snap = await getDocs(q);
    snap.docs.forEach(d => {
        const p = processPersonDoc(d);
        resultsMap.set(p.id, p);
    });
  }
  
  // Return in original order
  return ids.map(id => resultsMap.get(id)).filter((p): p is Person => !!p);
}

export async function getAllPeopleForDynamicGroups(userInfo: { id: string, name: string, role: UserRole[] }): Promise<Person[]> {
  const { people } = await getPeople(userInfo, { scope: 'all', ignoreLimit: true });
  return people;
}

export async function getPeopleForReminders(userInfo: { id: string, name: string, role: UserRole[] }): Promise<Person[]> {
  const peopleCollection = collection(db, 'people');
  
  let snaps: any[] = [];
  if (userInfo.role.includes('Admin')) {
    snaps = [await getDocs(query(peopleCollection, where('nextFollowUpAt', '!=', '')))];
  } else if (userInfo.role.includes('Folk Guide')) {
    snaps = [await getDocs(query(peopleCollection, where('folkGuideId', '==', userInfo.id), where('nextFollowUpAt', '!=', '')))];
  } else {
    const [q1, q2] = await Promise.all([
      getDocs(query(peopleCollection, where('enablerInTouchWith', '==', userInfo.name), where('nextFollowUpAt', '!=', ''))),
      getDocs(query(peopleCollection, where('coEnablerId', '==', userInfo.id), where('nextFollowUpAt', '!=', '')))
    ]);
    snaps = [q1, q2];
  }

  const people = snaps.flatMap(snap => snap.docs.map(processPersonDoc));
  return Array.from(new Map(people.map(p => [p.id, p])).values()).filter(p => !p.isDeleted);
}

export const getPeople = async (
  userInfo: { id: string, name: string, role: UserRole[] },
  options: {
    groupId?: string;
    personIds?: string[];
    scope?: 'all' | 'my';
    filters?: {
      name?: string;
      phone?: string;
      location?: string;
      stayingWith?: string;
      chantingRounds?: string;
      enablerInTouchWith?: string;
      callStatus?: string;
      contactSources?: string[];
      folkIdYear?: string;
      isDeleted?: boolean;
      event?: string;
      callerName?: string;
      callDateFrom?: string;
      callDateTo?: string;
    };
    lastDocId?: string;
    ignoreLimit?: boolean;
  } = {}
): Promise<{ people: Person[]; lastDocId: string | null; totalCount: number | null }> => {
  const { groupId, personIds, filters = {}, lastDocId, ignoreLimit = false } = options;

  const applyFilters = (list: Person[]) => {
    return list.filter(p => {
        if (groupId === 'dynamic-recycle-bin' || filters.isDeleted) return p.isDeleted === true;
        if (p.isDeleted === true) return false;
        
        if (filters.folkIdYear) {
            const searchYearFull = String(filters.folkIdYear); 
            const searchYearShort = searchYearFull.slice(-2);
            const yearDigits = String(p.folkId || '').substring(2, 4);
            if (yearDigits !== searchYearShort) return false;
        }

        if (filters.name && !p.fullName.toLowerCase().includes(filters.name.toLowerCase())) return false;
        if (filters.phone && !p.phone.includes(normalizePhone(filters.phone))) return false;
        if (filters.location && p.location !== filters.location) return false;
        if (filters.stayingWith && p.stayingWith !== filters.stayingWith) return false;
        if (filters.chantingRounds && String(p.chantingStatus) !== filters.chantingRounds) return false;
        if (filters.callStatus && p.lastCallStatus !== filters.callStatus) return false;
        if (filters.contactSources?.length) {
            const sources = Array.isArray(p.contactSource) ? p.contactSource : [p.contactSource];
            if (!filters.contactSources.some(s => sources.includes(s))) return false;
        }
        if (filters.enablerInTouchWith && p.enablerInTouchWith !== filters.enablerInTouchWith.split('::')[0]) return false;

        if (filters.event || filters.callerName || filters.callDateFrom || filters.callDateTo) {
            const hasMatch = p.callHistory?.some(log => {
                const logDate = safeDate(log.calledAt);
                const matchesEvent = filters.event ? log.event?.toLowerCase().includes(filters.event.toLowerCase()) : true;
                const matchesCaller = filters.callerName ? log.callerName?.toLowerCase().includes(filters.callerName.toLowerCase()) : true;
                const matchesFrom = filters.callDateFrom ? (logDate && logDate >= startOfDay(new Date(filters.callDateFrom))) : true;
                const matchesTo = filters.callDateTo ? (logDate && logDate <= endOfDay(new Date(filters.callDateTo))) : true;
                return matchesEvent && matchesCaller && matchesFrom && matchesTo;
            });
            if (!hasMatch) return false;
        }

        if (options.scope === 'my' && !filters.callStatus && !groupId && !filters.folkIdYear && !filters.event) {
          const isEliminated = ELIMINATED_STATUSES.includes(p.lastCallStatus || '');
          if (isEliminated) return false;
        }

        return true;
    });
  };

  if (groupId || personIds) {
    let basePeople: Person[] = [];
    if (groupId) {
      let idsToFetch: string[] = [];
      if (groupId.startsWith('dynamic-')) {
        const peopleCollection = collection(db, 'people');
        const snap = await getDocs(query(peopleCollection, limit(10000)));
        const all = snap.docs.map(processPersonDoc);
        const dynamicGroups = generateDynamicGroups(all);
        idsToFetch = dynamicGroups.find(g => g.id === groupId)?.peopleIds || [];
      } else {
        const groupDoc = await getDoc(doc(db, 'groups', groupId));
        idsToFetch = groupDoc.exists() ? groupDoc.data()?.peopleIds || [] : [];
      }
      basePeople = await getPeopleByIds(idsToFetch);
    } else {
      basePeople = await getPeopleByIds(personIds!);
    }

    const filtered = applyFilters(basePeople);
    if (ignoreLimit) return { people: filtered, lastDocId: null, totalCount: filtered.length };
    
    const startIndex = lastDocId ? filtered.findIndex(p => p.id === lastDocId) + 1 : 0;
    const slice = filtered.slice(startIndex, startIndex + PAGE_SIZE);
    const nextLastDocId = (startIndex + PAGE_SIZE < filtered.length) ? slice[slice.length - 1].id : null;
    
    return { people: slice, lastDocId: nextLastDocId, totalCount: filtered.length };
  }

  const peopleCollection = collection(db, 'people');
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
  
  if (userInfo.role.includes('Admin')) {
    if (options.scope === 'my') constraints.push(where('enablerInTouchWith', '==', userInfo.name));
  } else if (userInfo.role.includes('Folk Guide')) {
    constraints.push(where('folkGuideId', '==', userInfo.id));
  } else {
    constraints.push(or(where('enablerInTouchWith', '==', userInfo.name), where('coEnablerId', '==', userInfo.id)));
  }

  // Increased limit for exhaustive scanning
  const searchLimit = (ignoreLimit || Object.keys(filters).length > 0) ? 10000 : 5000;
  
  const snap = await getDocs(query(peopleCollection, ...constraints, limit(searchLimit)));
  const allResults = snap.docs.map(processPersonDoc);
  const filteredResults = applyFilters(allResults);

  const totalFound = filteredResults.length;
  if (ignoreLimit) return { people: filteredResults, lastDocId: null, totalCount: totalFound };

  const startIndex = lastDocId ? filteredResults.findIndex(p => p.id === lastDocId) + 1 : 0;
  const finalSlice = filteredResults.slice(startIndex, startIndex + PAGE_SIZE);
  const nextLastDocId = (startIndex + PAGE_SIZE < filteredResults.length) ? finalSlice[finalSlice.length - 1].id : null;
  
  return { 
    people: finalSlice, 
    lastDocId: nextLastDocId, 
    totalCount: totalFound 
  };
};

export const getPerson = async (id: string): Promise<Person | null> => {
  const docSnap = await getDoc(doc(db, 'people', id));
  return docSnap.exists() ? processPersonDoc(docSnap) : null;
};

export const createPerson = async (data: Partial<Person>, userInfo: { id: string, name: string, role: UserRole[] }) => {
  const docRef = doc(collection(db, 'people'));
  const normPhone = normalizePhone(data.phone!);
  
  const finalData = sanitizeData({ 
    ...data, 
    phone: normPhone, 
    createdAt: Timestamp.now(), 
    isDeleted: false, 
    fullName_lowercase: data.fullName?.toLowerCase() 
  });
  
  try {
    await setDoc(docRef, finalData);
    return { success: true, person: { id: docRef.id, ...finalData } };
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
      path: docRef.path,
      operation: 'create',
      requestResourceData: finalData,
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  }
};

export const updatePerson = async (id: string, data: Partial<Person>, userInfo?: { id: string, name: string, role: UserRole[] }) => {
  const docRef = doc(db, 'people', id);
  const finalData = sanitizeData(data);
  if (finalData.lastCallAt === '__now__') finalData.lastCallAt = Timestamp.now();
  
  try {
    await updateDoc(docRef, finalData);
    return { success: true };
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
      path: docRef.path,
      operation: 'update',
      requestResourceData: finalData,
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  }
};

export const deletePerson = async (id: string, userInfo: { id: string, name: string, role: UserRole[] }) => {
  const docRef = doc(db, 'people', id);
  const data = { isDeleted: true, deletedAt: Timestamp.now() };
  
  try {
    await updateDoc(docRef, data);
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
      path: docRef.path,
      operation: 'update',
      requestResourceData: data,
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
};

export const deletePeople = async (ids: string[], userInfo: { id: string, name: string, role: UserRole[] }) => {
  const batch = writeBatch(db);
  const now = Timestamp.now();
  ids.forEach(id => batch.update(doc(db, 'people', id), { isDeleted: true, deletedAt: now }));
  
  try {
    await batch.commit();
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
      path: 'people',
      operation: 'write',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
};

export const checkDuplicatePhone = async (phone: string, excludeId?: string) => {
    const q = query(collection(db, 'people'), where('phone', '==', normalizePhone(phone)), limit(1));
    const snap = await getDocs(q);
    const found = snap.docs.find(d => d.id !== excludeId);
    return found ? processPersonDoc(found) : null;
};

export const upsertPerson = async (data: Partial<Person>, userInfo: { id: string, name: string, role: UserRole[] }) => {
    const existing = await checkDuplicatePhone(data.phone!);
    if (existing) return updatePerson(existing.id, data, userInfo);
    return createPerson(data, userInfo);
};

export const restorePerson = async (id: string, userInfo: { id: string, name: string, role: UserRole[] }) => {
    const docRef = doc(db, 'people', id);
    try {
        await updateDoc(docRef, { isDeleted: false, deletedAt: deleteField() });
    } catch (serverError) {
        const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'update',
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    }
};

export async function scanForDuplicates(userInfo: { id: string, name: string, role: UserRole[] }): Promise<Record<string, Person[]>> {
  const allPeople = await getAllPeopleForDynamicGroups(userInfo);
  const phoneGroups: Record<string, Person[]> = {};
  
  allPeople.forEach(p => {
    if (!phoneGroups[p.phone]) phoneGroups[p.phone] = [];
    phoneGroups[p.phone].push(p);
  });

  const duplicates: Record<string, Person[]> = {};
  Object.entries(phoneGroups).forEach(([phone, list]) => {
    if (list.length > 1) duplicates[phone] = list;
  });

  return duplicates;
}

export async function backfillIsDeleted(userInfo: { id: string, name: string, role: UserRole[] }): Promise<number> {
    const peopleRef = collection(db, 'people');
    const snap = await getDocs(peopleRef);
    let count = 0;
    const batch = writeBatch(db);
    
    snap.docs.forEach(d => {
        const data = d.data();
        if (data.isDeleted === undefined) {
            batch.update(d.ref, { isDeleted: false });
            count++;
        }
    });
    
    if (count > 0) {
        await batch.commit();
        logAudit('System Maintenance', `Backfilled isDeleted flag for ${count} contacts.`, userInfo);
    }
    return count;
}

export async function assignCoEnablerSession(personIds: string[], sessionData: Omit<CoEnablerSession, 'id'>, userInfo: { id: string, name: string, role: UserRole[] }) {
    const sessionRef = doc(collection(db, 'co_enabler_sessions'));
    const finalData = sanitizeData(sessionData);
    
    try {
        await setDoc(sessionRef, finalData);
        const batch = writeBatch(db);
        personIds.forEach(id => {
            batch.update(doc(db, 'people', id), { 
                activeCoEnablerSessionId: sessionRef.id,
                coEnablerExpiry: sessionData.expiresAt 
            });
        });
        await batch.commit();
        logAudit('Create Co-Enabler Session', `Created session for ${personIds.length} contacts: ${sessionData.name}`, userInfo);
        return sessionRef.id;
    } catch (serverError) {
        const permissionError = new FirestorePermissionError({
            path: sessionRef.path,
            operation: 'create',
            requestResourceData: finalData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
    }
}

export const getUnassignedPeople = async (
  userInfo: { id: string, name: string, role: UserRole[] }
): Promise<{
  people: Person[];
  totalCount: number;
  enablerStats: Record<string, number>;
}> => {
  const peopleCollection = collection(db, 'people');
  const usersCollection = collection(db, 'users');

  const usersSnap = await getDocs(query(usersCollection));
  const activeEnablerNames = new Set(usersSnap.docs.map(doc => doc.data().name as string));

  const allVisiblePeopleQuery = userInfo.role.includes('Admin')
    ? query(peopleCollection)
    : query(peopleCollection, where('folkGuideId', '==', userInfo.id));

  const allVisibleSnapshot = await getDocs(allVisiblePeopleQuery);
  const allVisiblePeople = allVisibleSnapshot.docs.map(processPersonDoc);

  const enablerStats: Record<string, number> = {};
  const unassignedPeople: Person[] = [];

  allVisiblePeople.forEach((p) => {
    if (p.isDeleted) return;
    const rawEnabler = p.enablerInTouchWith || '';
    if (!rawEnabler || !activeEnablerNames.has(rawEnabler)) {
      unassignedPeople.push(p);
    } else {
      enablerStats[rawEnabler] = (enablerStats[rawEnabler] || 0) + 1;
    }
  });

  unassignedPeople.sort((a, b) => {
    const da = new Date(a.createdAt || 0).getTime();
    const db = new Date(b.createdAt || 0).getTime();
    return db - da;
  });

  return {
    people: unassignedPeople,
    totalCount: unassignedPeople.length,
    enablerStats,
  };
};

export const importPeople = async (
  people: Partial<Omit<Person, 'id' | 'createdAt'>>[],
  userInfo: { id: string; name: string; role: UserRole[] }
): Promise<{ successCount: number; duplicateCount: number }> => {
  let successCount = 0;
  let duplicateCount = 0;
  const peopleCollection = collection(db, 'people');
  const processedInThisBatch = new Set<string>();

  for (const personData of people) {
    if (!personData.phone) continue;
    const normPhone = normalizePhone(personData.phone);
    if (processedInThisBatch.has(normPhone)) { duplicateCount++; continue; }
    processedInThisBatch.add(normPhone);

    const q = query(peopleCollection, where('phone', '==', normPhone));
    const snap = await getDocs(q);
    if (!snap.empty) { duplicateCount++; continue; }

    const docRef = doc(peopleCollection);
    const dataToSave = sanitizeData({
      ...personData,
      phone: normPhone,
      currentFolkStage: personData.currentFolkStage || 'Fresh Lead',
      fullName_lowercase: (personData.fullName || '').toLowerCase(),
      createdAt: Timestamp.now(),
      isDeleted: false
    });
    
    try {
        await setDoc(docRef, dataToSave);
        successCount++;
    } catch (serverError) {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: dataToSave,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    }
  }
  
  logAudit('Import Contacts', `Imported ${successCount} contacts.`, userInfo);
  return { successCount, duplicateCount };
};

export const assignEnablerToPeople = async (
  personIds: string[],
  enabler: AppUser,
  userInfo: { id: string, name: string, role: UserRole[] }
): Promise<void> => {
  if (personIds.length === 0) return;
  const batch = writeBatch(db);
  const guideInfo = enabler.reportsTo;
  for (const id of personIds) {
    const docRef = doc(db, 'people', id);
    batch.update(docRef, {
      enablerInTouchWith: enabler.name,
      folkGuide: guideInfo ? `${guideInfo.guideName} (${guideInfo.guideFgCode || 'N/A'})` : '',
      folkGuideId: guideInfo ? guideInfo.guideId : '',
      coEnablerId: deleteField(),
      coEnablerName: deleteField(),
    });
  }
  try {
    await batch.commit();
    logAudit('Assign Enabler', `Assigned contacts to ${enabler.name}`, userInfo);
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
      path: 'people',
      operation: 'write',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
};

export const assignCoEnablerToPeople = async (
  personIds: string[],
  coEnabler: AppUser | null,
  userInfo: { id: string, name: string, role: UserRole[] }
): Promise<void> => {
  if (personIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of personIds) {
    const docRef = doc(db, 'people', id);
    if (coEnabler) batch.update(docRef, { coEnablerId: coEnabler.id, coEnablerName: coEnabler.name });
    else batch.update(docRef, { coEnablerId: deleteField(), coEnablerName: deleteField() });
  }
  try {
    await batch.commit();
    logAudit('Assign Co-Enabler', `Assigned co-enabler to contacts`, userInfo);
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
      path: 'people',
      operation: 'write',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
};

export const updatePeopleContactSource = async (
  personIds: string[],
  sources: string[],
  userInfo: { id: string, name: string, role: UserRole[] }
): Promise<void> => {
  if (personIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of personIds) {
    batch.update(doc(db, 'people', id), { contactSource: sources });
  }
  try {
    await batch.commit();
    logAudit('Update Sources', `Updated contact sources for ${personIds.length} contacts`, userInfo);
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
      path: 'people',
      operation: 'write',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
};