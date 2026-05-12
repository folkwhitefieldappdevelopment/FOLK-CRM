
'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Lock, PhoneCall, AlertTriangle, User, Search, RefreshCw } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { getPeople, updatePerson } from '@/services/people-service';
import { updateSessionHistory } from '@/services/session-history-service';
import type { Person, CoEnablerSession, CallStatus, CallLog } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PersonTable } from '@/components/person-table';
import { CallingSessionDialog } from '@/components/calling-session-dialog';
import { useToast } from '@/hooks/use-toast';
import { isAfter } from 'date-fns';
import Image from 'next/image';
import placeholderData from '@/app/lib/placeholder-images.json';

export default function PublicCoEnablerPage() {
  const params = useParams();
  const sessionId = params.id as string;
  const { toast } = useToast();
  const router = useRouter();

  const [session, setSession] = React.useState<CoEnablerSession | null>(null);
  const [people, setPeople] = React.useState<Person[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isExpired, setIsExpired] = React.useState(false);
  
  const [isCallingSessionDialogOpen, setIsCallingSessionDialogOpen] = React.useState(false);
  const [sessionCurrentIndex, setSessionCurrentIndex] = React.useState(0);
  const [searchTerm, setSearchTerm] = React.useState("");

  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const sessionDoc = await getDoc(doc(db, 'co_enabler_sessions', sessionId));
      if (!sessionDoc.exists()) {
        setIsLoading(false);
        return;
      }

      const sessionData = { id: sessionDoc.id, ...sessionDoc.data() } as CoEnablerSession;
      
      // Check expiry
      if (isAfter(new Date(), new Date(sessionData.expiresAt))) {
        setIsExpired(true);
        setIsLoading(false);
        return;
      }

      setSession(sessionData);

      // Fetch the specific people assigned to this session
      const { people: assignedPeople } = await getPeople({ id: 'public', name: sessionData.name, role: [] }, {
        personIds: sessionData.peopleIds
      });

      setPeople(assignedPeople);
    } catch (e) {
      console.error("Public fetch failed", e);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSessionSave = async (
    personId: string, remark: string, status: CallStatus, sg: string | undefined, ma: string | undefined, frp: string | undefined, nextFollowUpAt: string | undefined
  ) => {
    if (!session) return;
    
    const callLog: Partial<CallLog> = {
      calledAt: new Date().toISOString(),
      remark,
      status,
      event: `${session.task} (Co-Enabler)`,
      sg,
      ma,
      frp,
      nextFollowUpAt,
      callerId: `co-${session.id}`,
      callerName: session.name,
      sessionCreatorId: session.creatorId, // Link back to assignor for dashboard report
    };

    const updates: Partial<Person> = {
      lastCallRemark: remark,
      lastCallStatus: status,
      lastCallAt: '__now__',
      lastSg: sg,
      lastMa: ma,
      lastFrp: frp,
      nextFollowUpAt: nextFollowUpAt,
      reminderSetName: nextFollowUpAt ? session.name : '',
    };

    try {
      await updatePerson(personId, { ...updates, callHistory: [callLog as CallLog] });
      // Update the persistent activity history so the assignor can track progress
      await updateSessionHistory(session.id, sessionCurrentIndex);
      
      toast({ title: "Call Logged" });
      
      const syncLocal = (prev: Person[]) => prev.map(p => {
          if (p.id === personId) {
              const newHistory = [callLog as CallLog, ...(p.callHistory || [])];
              return { ...p, ...updates, lastCallAt: new Date().toISOString(), callHistory: newHistory };
          }
          return p;
      });
      setPeople(syncLocal);
    } catch (error) {
      toast({ variant: 'destructive', title: "Error" });
    }
  };

  const filteredPeople = React.useMemo(() => {
    if (!searchTerm) return people;
    return people.filter(p => 
        p.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.phone.includes(searchTerm)
    );
  }, [people, searchTerm]);

  const logo = placeholderData.app_logo;

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-muted/30"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  if (!session || isExpired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full text-center">
          <CardHeader>
            <div className="mx-auto bg-destructive/10 p-3 rounded-full w-fit mb-4">
                <AlertTriangle className="h-12 w-12 text-destructive" />
            </div>
            <CardTitle>{isExpired ? 'Access Expired' : 'Link Invalid'}</CardTitle>
            <CardDescription>
                This temporary outreach link is no longer valid or has expired. Please contact {session?.creatorName || 'the outreach coordinator'} for a new link.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button className="w-full" variant="outline" onClick={() => router.push('/login')}>Go to Login</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <header className="bg-primary p-4 text-white shadow-lg sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-1.5 rounded-full backdrop-blur-sm h-10 w-10 flex items-center justify-center">
                <Image src={logo.url} alt={logo.alt} width={24} height={24} className="object-contain" />
            </div>
            <div>
                <h1 className="font-black text-sm uppercase tracking-widest leading-none">SG CRM</h1>
                <p className="text-[10px] opacity-80 font-bold">Public Portal</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold leading-none">{session.name}</p>
            <p className="text-[10px] opacity-70">Task: {session.task}</p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
                <h2 className="text-2xl font-black text-foreground">Assigned Contacts</h2>
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <User className="h-4 w-4" />
                    You have {people.length} contacts to call for this session.
                </p>
            </div>
            <Button 
                onClick={() => {
                    setSessionCurrentIndex(0);
                    setIsCallingSessionDialogOpen(true);
                }} 
                className="h-12 px-8 font-bold shadow-lg"
            >
                <PhoneCall className="mr-2 h-5 w-5" />
                Begin Session
            </Button>
        </div>

        <Card>
            <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search by name or phone..." 
                        className="bg-muted/50 border-none h-9 text-xs" 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                    <Button variant="ghost" size="icon" onClick={fetchData} className="h-9 w-9">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <PersonTable 
                    people={filteredPeople}
                    onEdit={() => {}} // No editing for public users
                    onDelete={() => {}} // No deleting
                    onStartCall={(p) => {
                        const idx = people.findIndex(person => person.id === p.id);
                        setSessionCurrentIndex(idx);
                        setIsCallingSessionDialogOpen(true);
                    }}
                    allGroups={[]}
                />
            </CardContent>
        </Card>
      </main>

      {isCallingSessionDialogOpen && (
         <CallingSessionDialog
            isOpen={isCallingSessionDialogOpen}
            onClose={() => setIsCallingSessionDialogOpen(false)}
            onEndSession={() => setIsCallingSessionDialogOpen(false)}
            person={people[sessionCurrentIndex]}
            currentEvent={session.task}
            onSaveAndNext={async (...args) => {
                await handleSessionSave(...args);
                const nextIdx = sessionCurrentIndex + 1;
                if (nextIdx < people.length) {
                    setSessionCurrentIndex(nextIdx);
                } else {
                    await updateSessionHistory(session.id, people.length, true);
                    setIsCallingSessionDialogOpen(false);
                    toast({ title: 'Session Completed!', description: 'All assigned contacts have been reached.' });
                }
            }}
            onNavigate={(dir, jumpToIndex) => {
                let newIdx;
                if (typeof jumpToIndex === 'number') {
                    newIdx = Math.max(0, Math.min(jumpToIndex, people.length - 1));
                } else {
                    newIdx = dir === 'next' ? Math.min(sessionCurrentIndex + 1, people.length - 1) : Math.max(sessionCurrentIndex - 1, 0);
                }
                setSessionCurrentIndex(newIdx);
                updateSessionHistory(session.id, newIdx);
            }}
            sessionTotalCount={people.length}
            sessionCurrentNumber={sessionCurrentIndex + 1}
            customFields={[]}
            groups={[]}
            sessionPeopleIds={people.map(p => p.id)}
            onPersonUpdate={() => {}}
          />
      )}

      <footer className="p-8 text-center text-muted-foreground">
        <p className="text-[10px] uppercase font-bold tracking-widest mb-2">Hare Krishna</p>
        <p className="text-xs">FOLK Spiritual Gems Outreach Center</p>
      </footer>
    </div>
  );
}
