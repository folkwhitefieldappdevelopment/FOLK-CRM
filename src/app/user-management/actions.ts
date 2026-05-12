'use server';

import { getAdminAuth, getAdminDb } from '@/lib/firebase-admin';
import type { UserRole, AppUser } from '@/lib/types';
import type { UserFormValues } from '@/components/create-user-dialog';
import { FieldValue } from 'firebase-admin/firestore';

// Define the type that logging expects
type AuditActorInfo = {
    id: string;
    name: string;
    role: UserRole[];
};

/**
 * Server-side audit logger using Admin SDK.
 * Replaces the client-side service which cannot be called from server actions.
 */
async function logAuditServer(action: string, details: string, actorInfo: AuditActorInfo) {
  try {
    const db = getAdminDb();
    await db.collection('audits').add({
      userId: actorInfo.id,
      userName: actorInfo.name,
      action,
      details,
      timestamp: FieldValue.serverTimestamp(),
    });
  } catch (e) {
    console.warn("Server audit log failed", e);
  }
}

export async function createUserAction(userData: UserFormValues, actorInfo: AuditActorInfo): Promise<{ success: boolean; message: string }> {
    try {
        const auth = getAdminAuth();
        const db = getAdminDb();

        const userRecord = await auth.createUser({
            email: userData.email,
            emailVerified: true,
            password: userData.password,
            phoneNumber: userData.phone ? `+91${userData.phone}` : undefined,
            displayName: userData.name,
            disabled: false,
        });

        const { uid } = userRecord;

        const dataToSave: any = {
            name: userData.name,
            email: userData.email,
            phone: userData.phone,
            role: userData.role as UserRole[],
            createdAt: FieldValue.serverTimestamp(),
        };

        if (userData.role.includes('Folk Guide') && userData.fgCode) {
            dataToSave.fgCode = userData.fgCode;
        }

        if (userData.role.includes('Folk Enabler') && userData.guideId) {
            const guideDoc = await db.collection('users').doc(userData.guideId).get();
            if (guideDoc.exists) {
                const guide = guideDoc.data() as AppUser;
                dataToSave.reportsTo = {
                    guideId: guideDoc.id,
                    guideName: guide.name,
                    guideFgCode: guide.fgCode || '',
                };
            }
        }
        
        await db.collection('users').doc(uid).set(dataToSave);

        await logAuditServer(
            `Create User Record`, 
            `Created Auth & Firestore record for ${userData.name} (${userData.email}).`, 
            actorInfo
        );
        
        return { 
            success: true, 
            message: `User ${userData.name} created successfully.`
        };

    } catch (error: any) {
        console.error("Error creating user:", error);
        return { success: false, message: error.message || 'An unexpected error occurred.' };
    }
}

export async function deleteUserAction(userId: string, actorInfo: AuditActorInfo): Promise<{ success: boolean; message: string }> {
  try {
    const auth = getAdminAuth();
    const db = getAdminDb();
    
    const userDocRef = db.collection('users').doc(userId);
    const userSnap = await userDocRef.get();
    const userData = userSnap.data();

    // Delete from Firestore
    await userDocRef.delete();
    
    // Delete from Auth
    try {
        await auth.deleteUser(userId);
        if (userData) {
            await logAuditServer(`Delete User`, `Deleted user: ${userData.name}`, actorInfo);
        }
        return { success: true, message: 'User deleted successfully.' };
    } catch (authError: any) {
        console.warn("Auth record cleanup error:", authError);
        return { 
            success: true, 
            message: 'User removed from database, but Auth record could not be deleted automatically.'
        };
    }
  } catch (error: any) {
      console.error("Error deleting user:", error);
      return { success: false, message: error.message || "Failed to delete user." };
  }
}

export async function sendPasswordResetAction(email: string): Promise<{ success: boolean; message: string }> {
    try {
        const auth = getAdminAuth();
        const link = await auth.generatePasswordResetLink(email);
        console.log(`Password reset link generated for ${email}: ${link}`);
        return {
            success: true,
            message: "A password reset link has been generated.",
        };
    } catch (error: any) {
        return { success: false, message: error.message || "An unexpected error occurred." };
    }
}

export async function changePasswordAction(userId: string, newPassword: string): Promise<{success: boolean, message: string}> {
    try {
        const auth = getAdminAuth();
        await auth.updateUser(userId, { password: newPassword });
        return { success: true, message: 'Password updated successfully!' };
    } catch (error: any) {
        return { success: false, message: error.message || 'An unexpected error occurred.' };
    }
}
