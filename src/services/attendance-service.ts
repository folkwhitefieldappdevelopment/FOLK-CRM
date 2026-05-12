'use client';

import { db } from '@/lib/firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  query, 
  setDoc, 
  updateDoc, 
  arrayUnion, 
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import type { AttendanceEntry, Person } from '@/lib/types';
import { format } from 'date-fns';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

/**
 * Marks attendance for a person in a specific group.
 * Prevents multiple entries for the same group on the same day.
 */
export async function markAttendance(personId: string, groupId: string, groupName: string) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const now = new Date().toISOString();
  
  const personRef = doc(db, 'people', personId);
  const personSnap = await getDoc(personRef);
  
  if (!personSnap.exists()) return { success: false, message: "Contact not found." };
  
  const personData = personSnap.data() as Person;
  const history = personData.attendanceHistory || [];
  
  const alreadyAttended = history.some(entry => entry.groupId === groupId && entry.date === today);
  
  if (alreadyAttended) {
    return { success: true, message: "Attendance already marked for today." };
  }

  const newEntry: AttendanceEntry = {
    groupId,
    groupName,
    date: today,
    timestamp: now
  };

  updateDoc(personRef, {
    attendanceHistory: arrayUnion(newEntry)
  }).catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
        path: personRef.path,
        operation: 'update',
        requestResourceData: { attendanceHistory: arrayUnion(newEntry) },
    } satisfies SecurityRuleContext);
    errorEmitter.emit('permission-error', permissionError);
  });

  const attendanceRef = doc(db, 'groups', groupId, 'attendance', today);
  const attendanceSnap = await getDoc(attendanceRef);
  
  if (attendanceSnap.exists()) {
    updateDoc(attendanceRef, {
      memberIds: arrayUnion(personId),
      updatedAt: serverTimestamp()
    }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: attendanceRef.path,
            operation: 'update',
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    });
  } else {
    const data = {
        date: today,
        memberIds: [personId],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    };
    setDoc(attendanceRef, data).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: attendanceRef.path,
            operation: 'create',
            requestResourceData: data,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    });
  }

  return { success: true, message: "Attendance marked successfully." };
}

export type GroupAttendanceSummary = {
  date: string;
  memberCount: number;
  memberIds: string[];
};

/**
 * Fetches all attendance days for a specific group.
 */
export async function getGroupAttendanceRecords(groupId: string): Promise<GroupAttendanceSummary[]> {
  const attendanceCollection = collection(db, 'groups', groupId, 'attendance');
  const q = query(attendanceCollection, orderBy('date', 'desc'));
  const snap = await getDocs(q);
  
  return snap.docs.map(d => {
    const data = d.data();
    return {
      date: data.date,
      memberIds: data.memberIds || [],
      memberCount: (data.memberIds || []).length
    };
  });
}
