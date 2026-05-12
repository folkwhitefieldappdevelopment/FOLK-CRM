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
  runTransaction,
  query,
  where,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import type { Group, UserRole, AppUser } from '@/lib/types';
import { logAudit } from '@/services/audit-service';
import { generateDynamicGroups } from '@/lib/dynamic-groups';
import { getAllPeopleForDynamicGroups } from '@/services/people-service';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';
import { isAfter } from 'date-fns';
import { uploadGroupPhoto } from './storage-service';
import { safeDate } from '@/utils/date';

type UserInfo = { id: string; name: string; role: UserRole[] };

export const getAllGroups = async (userInfo: UserInfo): Promise<Group[]> => {
  const staticGroups = await getStaticGroups(userInfo);
  return staticGroups.sort((a,b) => a.name.localeCompare(b.name));
};

export const getStaticGroups = async (userInfo: UserInfo): Promise<Group[]> => {
  if (!userInfo?.id) return [];
  
  const groupsCollection = collection(db, 'groups');
  const snap = await getDocs(query(groupsCollection));
  
  const allGroups = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Group));
  return filterAndCleanupExpired(allGroups);
};

function filterAndCleanupExpired(groups: Group[]): Group[] {
  const now = new Date();
  const validGroups: Group[] = [];
  const expiredIds: string[] = [];

  groups.forEach(g => {
    const expiry = safeDate(g.expiresAt);
    if (expiry && isAfter(now, expiry)) {
      expiredIds.push(g.id);
    } else {
      validGroups.push(g);
    }
  });

  if (expiredIds.length > 0) {
    expiredIds.forEach(id => {
      const docRef = doc(db, 'groups', id);
      deleteDoc(docRef).catch(() => {});
    });
  }

  return validGroups;
}

export const getGroup = async (id: string, userInfo: UserInfo): Promise<Group | null> => {
  if (id.startsWith('dynamic-')) {
    const allPeople = await getAllPeopleForDynamicGroups(userInfo); 
    const dynamicGroups = generateDynamicGroups(allPeople);
    return dynamicGroups.find(g => g.id === id) || null;
  }

  const docRef = doc(db, 'groups', id);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    const group = { id: docSnap.id, ...docSnap.data(), isDynamic: false } as Group;
    const expiry = safeDate(group.expiresAt);
    if (expiry && isAfter(new Date(), expiry)) {
        deleteDoc(docRef).catch(() => {});
        return null;
    }
    return group;
  }
  
  return null;
};

export const createGroup = async (groupData: Partial<Group>, userInfo: UserInfo): Promise<Group> => {
  const groupsCollection = collection(db, 'groups');
  const docRef = doc(groupsCollection);
  
  let finalPhotoUrl = groupData.photoUrl || '';
  if (finalPhotoUrl && finalPhotoUrl.startsWith('data:image')) {
    finalPhotoUrl = await uploadGroupPhoto(docRef.id, finalPhotoUrl);
  }

  const dataToSave = {
    name: groupData.name || 'New Group',
    description: groupData.description || '',
    createdBy: groupData.createdBy || userInfo.id,
    createdByName: groupData.createdByName || userInfo.name, 
    creatorRole: groupData.creatorRole || userInfo.role,
    visibility: groupData.visibility || [],
    sharedWithUserIds: groupData.sharedWithUserIds || [],
    peopleIds: groupData.peopleIds || [],
    memberCount: groupData.peopleIds?.length || 0,
    isDynamic: false,
    color: groupData.color || '',
    expiresAt: groupData.expiresAt || null,
    photoUrl: finalPhotoUrl,
    assignedBy: groupData.assignedBy || null,
    assignedByName: groupData.assignedByName || null,
    assignedToName: groupData.assignedToName || null,
    task: groupData.task || null,
  };
  
  try {
    await setDoc(docRef, dataToSave);
    logAudit('Create Group', `Created group: ${dataToSave.name}`, userInfo);
    return { id: docRef.id, ...dataToSave } as Group;
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: dataToSave,
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  }
};

export const updateGroup = async (id: string, groupData: Partial<Omit<Group, 'id'>>, userInfo: UserInfo): Promise<void> => {
  const docRef = doc(db, 'groups', id);
  
  if (groupData.photoUrl && groupData.photoUrl.startsWith('data:image')) {
    const uploadedUrl = await uploadGroupPhoto(id, groupData.photoUrl);
    groupData.photoUrl = uploadedUrl;
  }

  const updateData = { ...groupData };

  try {
    await updateDoc(docRef, updateData);
    logAudit('Update Group', `Updated group: ${id}`, userInfo);
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: updateData,
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  }
};

export const deleteGroup = async (id: string, userInfo: UserInfo): Promise<void> => {
  const docRef = doc(db, 'groups', id);
  try {
    await deleteDoc(docRef);
    logAudit('Delete Group', `Deleted group: ${id}`, userInfo);
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  }
};

export const addPeopleToGroup = async (groupId: string, peopleIds: string[], userInfo: UserInfo): Promise<void> => {
  const groupRef = doc(db, 'groups', groupId);
  try {
    await runTransaction(db, async (transaction) => {
      const groupDoc = await transaction.get(groupRef);
      if (!groupDoc.exists()) throw new Error("Group not found.");
      const currentPeopleIds: string[] = groupDoc.data().peopleIds || [];
      const newPeopleIds = Array.from(new Set([...peopleIds, ...currentPeopleIds]));
      transaction.update(groupRef, { peopleIds: newPeopleIds, memberCount: newPeopleIds.length });
    });
    logAudit('Add to Group', `Added ${peopleIds.length} members to group: ${groupId}`, userInfo);
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
        path: groupRef.path,
        operation: 'update',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  }
};

export const removePeopleFromGroup = async (groupId: string, peopleIdsToRemove: string[], userInfo: UserInfo): Promise<void> => {
  const groupRef = doc(db, 'groups', groupId);
  try {
    await runTransaction(db, async (transaction) => {
      const groupDoc = await transaction.get(groupRef);
      if (!groupDoc.exists()) throw new Error("Group not found.");
      const currentPeopleIds: string[] = groupDoc.data().peopleIds || [];
      const idsToRemoveSet = new Set(peopleIdsToRemove);
      const newPeopleIds = currentPeopleIds.filter(id => !idsToRemoveSet.has(id));
      transaction.update(groupRef, { peopleIds: newPeopleIds, memberCount: newPeopleIds.length });
    });
    logAudit('Remove from Group', `Removed members from group: ${groupId}`, userInfo);
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
        path: groupRef.path,
        operation: 'update',
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  }
};
