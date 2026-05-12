'use client';

/**
 * @fileOverview AuthProvider for managing Firebase Authentication state with real-time user document sync.
 * Restricts access to pre-provisioned users only, except for the bootstrap admin.
 */

import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { User } from 'firebase/auth';
import { auth, db, configError as firebaseConfigError } from '@/lib/firebase';
import { onAuthStateChanged, signOut as firebaseSignOut, signInWithEmailAndPassword, getIdToken } from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc, collection, query, where, getDocs, limit, deleteDoc } from 'firebase/firestore';
import { updateUser } from '@/services/user-service';
import type { AppUser } from '@/lib/types';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

type AuthContextType = {
  user: User | null;
  appUser: AppUser | null;
  loading: boolean;
  error: Error | null;
  signIn: (email: string, pass: string) => Promise<void>;
  signOut: () => Promise<void>;
  setAppUser: React.Dispatch<React.SetStateAction<AppUser | null>>;
};

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

const UNPROTECTED_PATHS = ['/login'];
// Primary bootstrap admin
const BOOTSTRAP_ADMIN_EMAILS = ['sarthakg187@gmail.com'];

async function setSessionCookie(idToken: string) {
    try {
        await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
        });
    } catch (e) {
        console.error("Session cookie fetch failed", e);
    }
}

async function clearSessionCookie() {
    try {
        await fetch('/api/auth/session', { method: 'DELETE' });
    } catch (e) {
        console.error("Clear session cookie fetch failed", e);
    }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [appUser, setAppUser] = React.useState<AppUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isUnauthorized, setIsUnauthorized] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(firebaseConfigError);
  const router = useRouter();
  const pathname = usePathname();

  const isPublicPath = React.useMemo(() => {
    return UNPROTECTED_PATHS.includes(pathname) || 
           pathname.startsWith('/register/') || 
           pathname.startsWith('/check-in/') || 
           pathname.startsWith('/co-enabler/');
  }, [pathname]);

  React.useEffect(() => {
    let userUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setIsUnauthorized(false);

      if (firebaseUser) {
        setUser(firebaseUser);
        const idToken = await getIdToken(firebaseUser);
        await setSessionCookie(idToken);

        // Clear existing listener if user changes
        if (userUnsubscribe) userUnsubscribe();

        // Establish real-time listener for the user document
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        userUnsubscribe = onSnapshot(userDocRef, async (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                const processedUser = {
                    id: docSnap.id,
                    ...data,
                    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
                } as AppUser;
                
                // Automatic Elevation and naming for primary bootstrap admin
                if (firebaseUser.email && BOOTSTRAP_ADMIN_EMAILS.includes(firebaseUser.email)) {
                    const updates: any = {};
                    let hasUpdates = false;
                    
                    if (!processedUser.role.includes('Admin')) {
                        updates.role = ['Admin'];
                        hasUpdates = true;
                    }
                    
                    if (processedUser.name === 'New User' || !processedUser.name) {
                        updates.name = 'Sarthak';
                        hasUpdates = true;
                    }

                    if (hasUpdates) {
                        await updateUser(processedUser.id, updates);
                    }
                }

                setAppUser(processedUser);
                setIsUnauthorized(false);
                setLoading(false);
            } else {
                // 1. Check for bootstrap admin
                if (firebaseUser.email && BOOTSTRAP_ADMIN_EMAILS.includes(firebaseUser.email)) {
                    const newUser: any = {
                        name: 'Sarthak',
                        email: firebaseUser.email,
                        phone: firebaseUser.phoneNumber || '',
                        role: ['Admin'], 
                        photoUrl: firebaseUser.photoURL || '',
                        createdAt: serverTimestamp()
                    };
                    await setDoc(userDocRef, newUser);
                } else {
                    // 2. Fallback: Search for user document by email (handle manual entries or different case)
                    try {
                        const userEmail = firebaseUser.email?.toLowerCase();
                        const usersRef = collection(db, 'users');
                        
                        // Try exact match first
                        let q = query(usersRef, where('email', '==', firebaseUser.email), limit(1));
                        let querySnap = await getDocs(q);
                        
                        // If failed, try lowercase match (if email was stored differently)
                        if (querySnap.empty && userEmail) {
                           q = query(usersRef, where('email', '==', userEmail), limit(1));
                           querySnap = await getDocs(q);
                        }
                        
                        if (!querySnap.empty) {
                            const existingDoc = querySnap.docs[0];
                            const existingData = existingDoc.data();
                            
                            // Migrate existing data to current UID-based document path
                            // This ensures UID and DocID alignment for all future logins
                            await setDoc(userDocRef, {
                                ...existingData,
                                id: firebaseUser.uid, // Ensure internal ID matches Auth UID
                            }, { merge: true });

                            // CLEANUP: If the old document had a different ID (random doc ID), delete it to prevent duplicates
                            if (existingDoc.id !== firebaseUser.uid) {
                                await deleteDoc(doc(db, 'users', existingDoc.id));
                            }
                            
                        } else {
                            // User is not provisioned in the users collection
                            setAppUser(null);
                            setIsUnauthorized(true);
                            setLoading(false);
                        }
                    } catch (err) {
                        console.error("Authorization check failed:", err);
                        setAppUser(null);
                        setIsUnauthorized(true);
                        setLoading(false);
                    }
                }
            }
        }, (err) => {
            console.error("User synchronization error:", err);
            setError(new Error("Database connection interrupted. Please refresh."));
            setLoading(false);
        });
      } else {
        if (userUnsubscribe) userUnsubscribe();
        userUnsubscribe = null;
        await clearSessionCookie();
        setUser(null);
        setAppUser(null);
        setIsUnauthorized(false);
        setLoading(false);
      }
    });

    return () => {
        authUnsubscribe();
        if (userUnsubscribe) userUnsubscribe();
    };
  }, []);
  
  React.useEffect(() => {
    if (loading) return;

    if (user && !isUnauthorized && pathname === '/login') {
      router.push('/dashboard');
    } else if (!user && !isPublicPath) {
      router.push('/login');
    }
  }, [loading, user, isUnauthorized, pathname, router, isPublicPath]);
  
  const signIn = async (email: string, pass: string) => {
      await signInWithEmailAndPassword(auth, email, pass);
  }

  const signOut = async () => {
    await firebaseSignOut(auth);
    await clearSessionCookie();
    setIsUnauthorized(false);
    router.push('/login');
  };

  const value: AuthContextType = {
    user,
    appUser,
    loading,
    error,
    signIn,
    signOut,
    setAppUser,
  };
  
  if (loading || (!user && !isPublicPath)) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  if (isUnauthorized && !isPublicPath) {
      return (
          <div className="flex h-screen w-full flex-col items-center justify-center bg-background p-6 text-center">
              <div className="bg-destructive/10 p-4 rounded-full mb-6">
                <ShieldAlert className="h-12 w-12 text-destructive" />
              </div>
              <h1 className="text-2xl font-black uppercase tracking-tight mb-2">Access Denied</h1>
              <p className="text-muted-foreground max-w-sm mb-8 text-sm">
                  Your account (<span className="font-bold text-foreground">{user?.email}</span>) is not yet authorized.
                  Please ask an Admin to add you to the system via <strong>User Management</strong>.
              </p>
              <Button onClick={signOut} variant="outline" className="font-black uppercase tracking-widest text-[10px] h-11 px-8 rounded-xl shadow-lg border-2">
                  Sign Out & Try Again
              </Button>
          </div>
      )
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
