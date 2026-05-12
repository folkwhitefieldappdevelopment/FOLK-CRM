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
} from 'firebase/firestore';
import type { Person, AppUser, UserRole, CallLog, ProgressCategory, FolkStage } from '@/lib/types';
import { logAudit } from '@/services/audit-service';
import { safeDate } from '@/utils/date';
import { generateDynamicGroups } from '@/lib/dynamic-groups';
import { subDays } from 'date-fns';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

const PAGE_SIZE = 50;

/**
 * Normalizes phone number to last 10 digits to prevent duplicates from different formats
 */
const normalizePhone = (phone: string): string => {
  return phone.replace(/\D/g, '').slice(-10);
};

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
  if (!data.fullName && (data.firstName || data.lastName)) {
    data.fullName = `${data.firstName || ''} ${data.lastName || ''}`.trim();
  }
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
  const CHUNK_SIZE = 30;
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
    chunks.push(ids.slice(i, i + CHUNK_SIZE));
  }

  const results: Person[] = [];
  for (const chunk of chunks) {
    if (chunk.length === 0) continue;
    const q = query(peopleCollection, where('__name__', 'in', chunk));
    const snap = await getDocs(q);
    snap.docs.forEach(d => results.push(processPersonDoc(d)));
  }
  return results;
}

export async function getAllPeopleForDynamicGroups(userInfo: { id: string, name: string, role: UserRole[] }): Promise<Person[]> {
  const peopleCollection = collection(db, 'people');
  
  if (userInfo.role.includes('Admin')) {
    const snap = await getDocs(query(peopleCollection));
    return snap.docs.map(processPersonDoc);
  }
  
  if (userInfo.role.includes('Folk Guide')) {
    const snap = await getDocs(query(peopleCollection, where('folkGuideId', '==', userInfo.id)));
    return snap.docs.map(processPersonDoc);
  }

  const [q1, q2] = await Promise.all([
    getDocs(query(peopleCollection, where('enablerInTouchWith', '==', userInfo.name))),
    getDocs(query(peopleCollection, where('coEnablerId', '==', userInfo.id)))
  ]);

  const people = [...q1.docs, ...q2.docs].map(processPersonDoc);
  return Array.from(new Map(people.map(p => [p.id, p])).values());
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
  return Array.from(new Map(people.map(p => [p.id, p])).values());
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
      contactSource?: string;
    };
    sortDescriptors?: { field: string; direction: 'asc' | 'desc' }[];
    createdLastDays?: number;
    lastDocId?: string;
    ignoreLimit?: boolean;
  } = {}
): Promise<{ people: Person[]; lastDocId: string | null; totalCount: number | null }> => {
  const { groupId, personIds, filters = {}, lastDocId, ignoreLimit = false } = options;

  if (groupId) {
    let idsToFetch: string[] = [];
    if (groupId.startsWith('dynamic-')) {
      const allPeople = await getAllPeopleForDynamicGroups(userInfo);
      const dynamicGroups = generateDynamicGroups(allPeople);
      idsToFetch = dynamicGroups.find(g => g.id === groupId)?.peopleIds || [];
    } else {
      const groupDoc = await getDoc(doc(db, 'groups', groupId));
      idsToFetch = groupDoc.exists() ? groupDoc.data()?.peopleIds || [] : [];
    }
    if (idsToFetch.length === 0) return { people: [], lastDocId: null, totalCount: 0 };
    const people = await getPeopleByIds(idsToFetch);
    return { people, lastDocId: null, totalCount: people.length };
  }

  if (personIds) {
    const people = await getPeopleByIds(personIds);
    return { people, lastDocId: null, totalCount: people.length };
  }

  const peopleCollection = collection(db, 'people');
  
  const buildConstraints = (baseConstraints: QueryConstraint[] = []) => {
    const constraints: QueryConstraint[] = [...baseConstraints];
    
    if (filters.location) constraints.push(where('location', '==', filters.location));
    if (filters.stayingWith) constraints.push(where('stayingWith', '==', filters.stayingWith));
    if (filters.chantingRounds) constraints.push(where('chantingStatus', '==', Number(filters.chantingRounds)));
    if (filters.enablerInTouchWith) constraints.push(where('enablerInTouchWith', '==', filters.enablerInTouchWith.split('::')[0]));
    if (filters.callStatus) constraints.push(where('lastCallStatus', '==', filters.callStatus));
    if (filters.contactSource) constraints.push(where('contactSource', '==', filters.contactSource));

    if (filters.name) {
      const lowerName = filters.name.toLowerCase();
      constraints.push(where('fullName_lowercase', '>=', lowerName));
      constraints.push(where('fullName_lowercase', '<=', lowerName + '\uf8ff'));
      constraints.push(orderBy('fullName_lowercase', 'asc')); 
    } else if (filters.phone) {
      const normPhone = normalizePhone(filters.phone);
      constraints.push(where('phone', '>=', normPhone));
      constraints.push(where('phone', '<=', normPhone + '\uf8ff'));
      constraints.push(orderBy('phone', 'asc'));
    }

    if (options.createdLastDays) {
      constraints.push(where('createdAt', '>=', Timestamp.fromDate(subDays(new Date(), options.createdLastDays))));
    }

    constraints.push(orderBy('createdAt', 'desc'));
    return constraints;
  };

  const executeQuery = async (base: QueryConstraint[]) => {
    const finalConstraints = buildConstraints(base);
    let q;
    
    if (ignoreLimit) {
      q = query(peopleCollection, ...finalConstraints);
    } else {
      q = query(peopleCollection, ...finalConstraints, limit(PAGE_SIZE));
      if (lastDocId) {
        const lastVisibleDoc = await getDoc(doc(db, 'people', lastDocId));
        if (lastVisibleDoc.exists()) {
          q = query(q, startAfter(lastVisibleDoc));
        }
      }
    }
    
    const snap = await getDocs(q);
    let people = snap.docs.map(processPersonDoc);

    if (filters.name && filters.phone) {
        const normPhone = normalizePhone(filters.phone);
        people = people.filter(p => p.phone.includes(normPhone));
    }

    return people;
  };

  let results: Person[] = [];

  if (options.scope === 'all' && userInfo.role.includes('Admin')) {
    results = await executeQuery([]);
  } else if (userInfo.role.includes('Folk Guide')) {
    results = await executeQuery([where('folkGuideId', '==', userInfo.id)]);
  } else {
    const [r1, r2] = await Promise.all([
      executeQuery([where('enablerInTouchWith', '==', userInfo.name)]),
      executeQuery([where('coEnablerId', '==', userInfo.id)])
    ]);
    results = Array.from(new Map([...r1, ...r2].map(p => [p.id, p])).values());
    results.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    if (!ignoreLimit) {
      results = results.slice(0, PAGE_SIZE);
    }
  }

  const newLastDocId = (!ignoreLimit && results.length >= PAGE_SIZE) ? results[results.length - 1].id : null;
  return { people: results, lastDocId: newLastDocId, totalCount: null };
};

export const getPerson = async (id: string): Promise<Person | null> => {
  const docRef = doc(db, 'people', id);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? processPersonDoc(docSnap) : null;
};

export const createPerson = async (
  personData: Partial<Person>,
  userInfo: { id: string, name: string, role: UserRole[] }
): Promise<{ success: boolean; message?: string; person?: Person }> => {
  if (!personData.phone) return { success: false, message: 'Phone number is required.' };
  
  const normPhone = normalizePhone(personData.phone);
  const peopleCollection = collection(db, 'people');
  
  const q = query(peopleCollection, where('phone', '==', normPhone));
  const querySnapshot = await getDocs(q);
  if (!querySnapshot.empty) {
    return { success: false, message: `A contact with phone number ${personData.phone} already exists.` };
  }

  let assignedEnabler = personData.enablerInTouchWith;
  let { folkGuide, folkGuideId } = personData;

  if (!folkGuideId && userInfo.role.includes('Folk Guide')) {
    folkGuideId = userInfo.id;
    const guideUserDoc = await getDoc(doc(db, 'users', userInfo.id));
    if (guideUserDoc.exists()) {
      const guideUserData = guideUserDoc.data() as AppUser;
      folkGuide = `${guideUserData.name} (${guideUserData.fgCode || 'N/A'})`;
    }
  }

  const dataToSave: any = sanitizeData({
    fullName: personData.fullName || '',
    fullName_lowercase: (personData.fullName || '').toLowerCase(),
    phone: normPhone,
    photoUrl: personData.photoUrl || 'https://placehold.co/100x100.png',
    age: personData.age || 18,
    currentFolkStage: personData.currentFolkStage || "Fresh Lead",
    location: personData.location || '',
    stayingWith: personData.stayingWith || 'Family',
    occupation: personData.occupation || 'Working',
    organisation: personData.organisation || '',
    rentDetails: personData.rentDetails || 0,
    nativePlace: personData.nativePlace || '',
    sgRating: personData.sgRating || 0,
    contactSource: personData.contactSource || '',
    chantingStatus: personData.chantingStatus || 0,
    fromOtherCamp: personData.fromOtherCamp || false,
    enablerInTouchWith: assignedEnabler || '',
    folkGuide: folkGuide || '',
    folkGuideId: folkGuideId || '',
    folkId: personData.folkId || 'NA',
    createdAt: Timestamp.now(),
    progress: personData.progress || [],
  });

  const docRef = doc(peopleCollection);
  
  try {
    await setDoc(docRef, dataToSave);
    logAudit('Create Contact', `Created new contact: ${dataToSave.fullName}`, userInfo);
    return { success: true, person: { id: docRef.id, ...dataToSave } };
  } catch (err: any) {
    const permissionError = new FirestorePermissionError({
      path: docRef.path,
      operation: 'create',
      requestResourceData: dataToSave,
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    return { success: false, message: 'Permission denied or database error.' };
  }
};

export const updatePerson = async (
  id: string,
  personData: Partial<Omit<Person, 'id'>>,
  userInfo?: { id: string, name: string, role: UserRole[] }
): Promise<{ success: boolean; message?: string }> => {
  const docRef = doc(db, 'people', id);
  const dataToUpdate: any = sanitizeData({ ...personData });

  if (dataToUpdate.phone) {
    dataToUpdate.phone = normalizePhone(dataToUpdate.phone);
    const peopleCollection = collection(db, 'people');
    const q = query(peopleCollection, where('phone', '==', dataToUpdate.phone));
    const snap = await getDocs(q);
    const exists = snap.docs.some(d => d.id !== id);
    if (exists) {
      return { success: false, message: `The phone number ${personData.phone} is already used by another contact.` };
    }
  }

  if (dataToUpdate.fullName) {
    dataToUpdate.fullName_lowercase = dataToUpdate.fullName.toLowerCase();
  }
  
  if (personData.lastCallAt === '__now__') {
    dataToUpdate.lastCallAt = Timestamp.now();
  }

  if (dataToUpdate.callHistory && Array.isArray(dataToUpdate.callHistory) && dataToUpdate.callHistory.length > 0) {
    const newCallLog: Partial<CallLog> = { ...dataToUpdate.callHistory[0] };
    newCallLog.calledAt = Timestamp.now();
    dataToUpdate.callHistory = arrayUnion(sanitizeData(newCallLog));
  } else {
    delete dataToUpdate.callHistory;
  }

  try {
    await updateDoc(docRef, dataToUpdate);
    if (userInfo) {
      logAudit('Update Contact', `Updated contact: ${id}`, userInfo);
    }
    return { success: true };
  } catch (err: any) {
    const permissionError = new FirestorePermissionError({
      path: docRef.path,
      operation: 'update',
      requestResourceData: dataToUpdate,
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    return { success: false, message: 'Update failed.' };
  }
};

export const deletePerson = async (id: string, userInfo: { id: string, name: string, role: UserRole[] }): Promise<void> => {
  const docRef = doc(db, 'people', id);
  try {
    await deleteDoc(docRef);
    logAudit('Delete Contact', `Deleted contact: ${id}`, userInfo);
  } catch (err: any) {
    const permissionError = new FirestorePermissionError({
      path: docRef.path,
      operation: 'delete',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
};

export const deletePeople = async (ids: string[], userInfo: { id: string, name: string, role: UserRole[] }): Promise<void> => {
  if (ids.length === 0) return;
  const batch = writeBatch(db);
  ids.forEach((id) => batch.delete(doc(db, 'people', id)));
  try {
    await batch.commit();
    logAudit('Delete Multiple Contacts', `Deleted ${ids.length} contacts`, userInfo);
  } catch (err: any) {
    const permissionError = new FirestorePermissionError({
      path: 'people',
      operation: 'delete',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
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
    
    // Check if already processed in this session
    if (processedInThisBatch.has(normPhone)) {
      duplicateCount++;
      continue;
    }
    processedInThisBatch.add(normPhone);

    // Exact check in DB
    const q = query(peopleCollection, where('phone', '==', normPhone));
    const snap = await getDocs(q);
    
    if (!snap.empty) {
      duplicateCount++;
      continue;
    }

    const docRef = doc(peopleCollection);
    const dataToSave = sanitizeData({
      ...personData,
      phone: normPhone,
      currentFolkStage: personData.currentFolkStage || 'Fresh Lead',
      fullName_lowercase: (personData.fullName || '').toLowerCase(),
      createdAt: Timestamp.now(),
    });
    
    try {
      await setDoc(docRef, dataToSave);
      successCount++;
    } catch (err) {
      console.error("Import failed for row", err);
    }
  }
  
  logAudit('Import Contacts', `Imported ${successCount} contacts, skipped ${duplicateCount} duplicates`, userInfo);
  return { successCount, duplicateCount };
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
    if (coEnabler) {
      batch.update(docRef, { coEnablerId: coEnabler.id, coEnablerName: coEnabler.name });
    } else {
      batch.update(docRef, { coEnablerId: deleteField(), coEnablerName: deleteField() });
    }
  }
  try {
    await batch.commit();
    logAudit('Assign Co-Enabler', `Assigned ${coEnabler?.name || 'none'} to ${personIds.length} contacts`, userInfo);
  } catch (err: any) {
    const permissionError = new FirestorePermissionError({
      path: 'people',
      operation: 'update',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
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
    logAudit('Assign Enabler', `Assigned ${personIds.length} contacts to ${enabler.name}`, userInfo);
  } catch (err: any) {
    const permissionError = new FirestorePermissionError({
      path: 'people',
      operation: 'update',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  }
};

export const getUnassignedPeople = async (
  userInfo: { id: string, name: string, role: UserRole[] }
): Promise<{
  people: Person[];
  totalCount: number;
  enablerStats: Record<string, number>;
}> => {
  if (!userInfo) return { people: [], totalCount: 0, enablerStats: {} };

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
