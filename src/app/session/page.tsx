'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { 
  Phone, 
  Loader2, 
  Edit, 
  Save, 
  XCircle, 
  ArrowLeft, 
  ArrowRight, 
  Trash2, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  BellRing, 
  PhoneIncoming, 
  User,
  MessageSquare,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Person, CallStatus, Group, ActivityFieldLabels, CallLog } from "@/lib/types";
import { callStatuses } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { updatePerson, getPeople } from "@/services/people-service";
import { 
  getSgOptions, 
  getMaOptions, 
  getFrpOptions, 
  getActivityFieldLabels
} from "@/services/settings-service";
import { getAllGroups } from "@/services/groups-service";
import { updateUser } from "@/services/user-service";
import { updateSessionHistory } from "@/services/session-history-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { safeDate } from "@/utils/date";
import { EditablePersonDetailsForm } from "@/components/editable-person-details-form";

const callFormSchema = z.object({
  remark: z.string().trim().optional(),
  status: z.string().min(1, { message: "Please select a call status." }),
  sg: z.string().optional(),
  ma: z.string().optional(),
  frp: z.string().optional(),
  nextFollowUpAt: z.string().optional(),
});

type CallFormValues = z.infer<typeof callFormSchema>;

export default function SessionPage() {
  const { appUser, setAppUser, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [isLoading, setIsLoading] = React.useState(true);
  const [isFinishing, setIsFinishing] = React.useState(false);
  const [people, setPeople] = React.useState<Person[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [sessionEvent, setSessionEvent] = React.useState('');
  
  const [sgOptions, setSgOptions] = React.useState<string[]>([]);
  const [maOptions, setMaOptions] = React.useState<string[]>([]);
  const [frpOptions, setFrpOptions] = React.useState<string[]>([]);
  const [activityLabels, setActivityLabels] = React.useState<ActivityFieldLabels>({ sg: 'SG', ma: 'MA', frp: 'FRP' });
  const [allGroups, setAllGroups] = React.useState<Group[]>([]);

  const [isEditingDetails, setIsEditingDetails] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [generalRemarks, setGeneralRemarks] = React.useState('');
  const [isNotesDirty, setIsNotesDirty] = React.useState(false);
  const [isSavingNotes, setIsSavingNotes] = React.useState(false);
  const [jumpIndex, setJumpIndex] = React.useState('');

  const [isCallbackSearchOpen, setIsCallbackSearchOpen] = React.useState(false);
  const [callbackSearchQuery, setCallbackSearchQuery] = React.useState('');
  const [callbackResults, setCallbackResults] = React.useState<Person[]>([]);
  const [selectedCallbackPerson, setSelectedCallbackPerson] = React.useState<Person | null>(null);
  const [isSearchingCallback, setIsSearchingCallback] = React.useState(false);

  const syncTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const detailsFormRef = React.useRef<any>(null);
  const hasInitialized = React.useRef(false);

  const form = useForm<CallFormValues>({
    resolver: zodResolver(callFormSchema),
    defaultValues: {
      remark: "",
      status: "",
      sg: '',
      ma: '',
      frp: '',
      nextFollowUpAt: '',
    },
  });

  const handleEndSession = async (removePermanently = false) => {
    if (!appUser) return;
    
    if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
    }

    if (removePermanently && people.length > 0) {
        setIsFinishing(true);
        if (currentIndex >= people.length) setCurrentIndex(people.length - 1);
    } else {
        setIsLoading(true);
    }

    try {
      const sessionId = appUser.pausedCallingSession?.historyId;
      
      if (sessionId) {
          await updateSessionHistory(sessionId, currentIndex, removePermanently);
      }

      await updateUser(appUser.id, { pausedCallingSession: null });
      
      setAppUser(prev => prev ? { ...prev, pausedCallingSession: null } : null);
      sessionStorage.removeItem('calling_session_active');
      
      toast({ 
          title: removePermanently ? "Session Completed" : "Session Paused",
          description: removePermanently ? "The outreach record has been removed from Live Activity." : "Your progress has been saved."
      });

      router.push('/dashboard');
    } catch (e) {
      console.error("Failed to end session:", e);
      toast({ variant: 'destructive', title: "End Error", description: "Something went wrong while closing your session." });
      setIsLoading(false);
      setIsFinishing(false);
    }
  };

  const currentPerson = React.useMemo(() => {
    if (isFinishing && people.length > 0) {
        const safeIndex = Math.min(currentIndex, people.length - 1);
        return people[safeIndex];
    }
    return selectedCallbackPerson || (people.length > 0 ? people[currentIndex] : null);
  }, [selectedCallbackPerson, people, currentIndex, isFinishing]);

  const currentPersonGroups = React.useMemo(() => {
    if (!currentPerson?.id || !allGroups.length) return [];
    return allGroups.filter(g => g.peopleIds?.includes(currentPerson.id));
  }, [allGroups, currentPerson?.id]);

  const sortedHistory = React.useMemo(() => {
    if (!currentPerson?.callHistory) return [];
    return [...currentPerson.callHistory].sort((a, b) => {
      const dateA = safeDate(a.calledAt);
      const dateB = safeDate(b.calledAt);
      if (!dateA || !dateB) return 0;
      return dateB.getTime() - dateA.getTime();
    });
  }, [currentPerson]);

  React.useEffect(() => {
    if (authLoading) return;
    if (!appUser?.pausedCallingSession) {
      router.push('/dashboard');
      return;
    }

    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initSession = async () => {
      setIsLoading(true);
      try {
        const { event, peopleIds, currentIndex: savedIndex } = appUser.pausedCallingSession!;
        setSessionEvent(event);
        setJumpIndex(String(savedIndex + 1));

        const [peopleResult, sg, ma, frp, labels, groupsData] = await Promise.all([
          getPeople(appUser, { personIds: peopleIds, ignoreLimit: true }),
          getSgOptions(),
          getMaOptions(),
          getFrpOptions(),
          getActivityFieldLabels(),
          getAllGroups(appUser)
        ]);

        const resumedPeopleMap = new Map(peopleResult.people.map(p => [p.id, p]));
        const orderedPeople = peopleIds.map(id => resumedPeopleMap.get(id)).filter((p): p is Person => !!p);
        
        setPeople(orderedPeople);
        setSgOptions(sg);
        setMaOptions(ma);
        setFrpOptions(frp);
        setActivityLabels(labels);
        setAllGroups(groupsData);

        if (savedIndex >= orderedPeople.length && orderedPeople.length > 0) {
            await handleEndSession(true);
        } else {
            setCurrentIndex(savedIndex);
        }
      } catch (e) {
        console.error("Session init failed", e);
        toast({ variant: 'destructive', title: "Load Error" });
      } finally {
        setIsLoading(false);
      }
    };

    initSession();
  }, [appUser, authLoading, router, toast]);

  React.useEffect(() => {
    if (!currentPerson || isFinishing) return;

    const eventName = selectedCallbackPerson ? `${sessionEvent} (Callback)` : sessionEvent;
    const lastCallForEvent = [...(currentPerson.callHistory || [])]
      .filter(log => log.event === eventName)
      .sort((a,b) => (safeDate(b.calledAt)?.getTime() || 0) - (safeDate(a.calledAt)?.getTime() || 0))[0];

    form.reset({
      remark: lastCallForEvent?.remark ?? '',
      status: '',
      sg: currentPerson.lastSg ?? '',
      ma: currentPerson.lastMa ?? '',
      frp: currentPerson.lastFrp ?? '',
      nextFollowUpAt: '',
    });

    setGeneralRemarks(currentPerson.generalRemarks || '');
    setIsNotesDirty(false);
    setIsEditingDetails(false);
    if (!selectedCallbackPerson) setJumpIndex(String(currentIndex + 1));
  }, [currentIndex, currentPerson, sessionEvent, form, selectedCallbackPerson, isFinishing]);

  const handleUpdatePausedSession = (newIndex: number) => {
    if (!appUser || appUser.id === 'anonymous-user' || !appUser.pausedCallingSession) return;

    const newPausedSession = { ...appUser.pausedCallingSession, currentIndex: newIndex };
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(async () => {
      syncTimeoutRef.current = null;
      await updateUser(appUser.id, { pausedCallingSession: newPausedSession });
      if (newPausedSession.historyId) {
          await updateSessionHistory(newPausedSession.historyId, newIndex);
      }
    }, 1000);
  };

  const handleSaveNotes = async (silent = false) => {
    if (!currentPerson || !isNotesDirty || !appUser) return;
    if (!silent) setIsSavingNotes(true);
    try {
      await updatePerson(currentPerson.id, { generalRemarks }, appUser);
      setIsNotesDirty(false);
      const updated = { ...currentPerson, generalRemarks } as Person;
      if (selectedCallbackPerson) setSelectedCallbackPerson(updated);
      else setPeople(prev => prev.map(p => p.id === updated.id ? updated : p));
      if (!silent) toast({ title: "Notes Saved" });
    } catch (e) {
      if (!silent) toast({ variant: 'destructive', title: "Notes Error" });
    } finally {
      if (!silent) setIsSavingNotes(false);
    }
  };

  const handleSaveDetails = async (formData: Partial<Person>) => {
    if (!currentPerson || !appUser) return;
    setIsSubmitting(true);
    try {
      const result = await updatePerson(currentPerson.id, formData, appUser);
      if (result.success) {
        const updated = { ...currentPerson, ...formData } as Person;
        toast({ title: 'Profile Updated' });
        setIsEditingDetails(false);
        if (selectedCallbackPerson) setSelectedCallbackPerson(updated);
        else setPeople(prev => prev.map(p => p.id === updated.id ? updated : p));
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
    } catch (error) {
      toast({ variant: 'destructive', title: 'Update failed.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onCallSubmit = async (data: CallFormValues) => {
    if (isSubmitting || isFinishing || !appUser || !currentPerson) return;

    if (isEditingDetails && detailsFormRef.current) {
      const detailsSaved = await detailsFormRef.current.submit();
      if (!detailsSaved) return;
    }

    if (isNotesDirty) {
      await handleSaveNotes(true);
    }

    setIsSubmitting(true);
    try {
      const callLog: Partial<CallLog> = {
        calledAt: new Date().toISOString(),
        remark: data.remark || '',
        status: data.status as CallStatus,
        event: selectedCallbackPerson ? `${sessionEvent} (Callback)` : sessionEvent,
        sg: data.sg,
        ma: data.ma,
        frp: data.frp,
        nextFollowUpAt: data.nextFollowUpAt,
        callerId: appUser.id,
        callerName: appUser.name,
        callerPhotoUrl: appUser.photoUrl || '',
        sessionCreatorId: appUser.pausedCallingSession?.assignedById || appUser.id
      };

      const updates: Partial<Person> = {
        lastCallRemark: data.remark,
        lastCallStatus: data.status as CallStatus,
        lastCallAt: '__now__',
        lastSg: data.sg,
        lastMa: data.ma,
        lastFrp: data.frp,
        nextFollowUpAt: data.nextFollowUpAt,
        reminderSetName: data.nextFollowUpAt ? appUser.name : '',
      };

      await updatePerson(currentPerson.id, { ...updates, callHistory: [callLog as CallLog] }, appUser);
      
      const updatedPerson = { 
        ...currentPerson, 
        ...updates, 
        lastCallAt: new Date().toISOString(), 
        callHistory: [callLog as CallLog, ...(currentPerson.callHistory || [])] 
      } as Person;

      if (selectedCallbackPerson) {
        setSelectedCallbackPerson(null);
        setIsCallbackSearchOpen(false);
        setPeople(prev => prev.map(p => p.id === updatedPerson.id ? updatedPerson : p));
        toast({ title: "Callback Logged" });
        setIsSubmitting(false);
      } else {
        const nextIdx = currentIndex + 1;
        setPeople(prev => prev.map(p => p.id === updatedPerson.id ? updatedPerson : p));
        if (nextIdx < people.length) {
          setCurrentIndex(nextIdx);
          handleUpdatePausedSession(nextIdx);
          setIsSubmitting(false);
        } else {
          await handleEndSession(true);
        }
      }
    } catch (e) {
      toast({ variant: 'destructive', title: "Log Failed" });
      setIsSubmitting(false);
    }
  };

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const idx = parseInt(jumpIndex);
    if (isNaN(idx) || idx < 1 || idx > people.length) {
      setJumpIndex(String(currentIndex + 1));
      return;
    }
    setCurrentIndex(idx - 1);
    handleUpdatePausedSession(idx - 1);
  };

  const handleSearchCallback = async () => {
    if (!callbackSearchQuery.trim() || !appUser) return;
    setIsSearchingCallback(true);
    try {
      const { people: results } = await getPeople(appUser, {
        scope: 'all',
        filters: { phone: callbackSearchQuery.trim() },
        ignoreLimit: true
      });
      setCallbackResults(results);
      if (results.length === 0) {
        toast({ title: "Not Found", description: "No contact found with this number." });
      }
    } catch (e) {
      toast({ variant: 'destructive', title: "Search Failed" });
    } finally {
      setIsSearchingCallback(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <header className="flex-shrink-0 border-b bg-card px-4 py-2 sm:py-4 z-10 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between gap-2 max-w-full">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => handleEndSession(false)} className="h-8 w-8 sm:h-9 sm:w-9 shrink-0">
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-xl font-black tracking-tight text-foreground flex items-center gap-1.5 truncate">
                {isCallbackSearchOpen ? 'Callback' : 'Outreach'}
                {selectedCallbackPerson && <Badge variant="destructive" className="animate-pulse text-[7px] sm:text-[10px] h-3.5 sm:h-5 px-1 sm:px-2">CB</Badge>}
              </h1>
              <div className="text-[8px] sm:text-sm text-muted-foreground flex items-center gap-1 sm:gap-2 mt-0.5 truncate">
                <span className="font-bold text-primary truncate max-w-[60px] sm:max-w-none">{sessionEvent}</span>
                {!selectedCallbackPerson && (
                  <>
                    <Separator orientation="vertical" className="h-2.5" />
                    <div className="flex items-center gap-1 whitespace-nowrap">
                      <form onSubmit={handleJump} className="flex items-center gap-1">
                        <Input 
                          value={jumpIndex} 
                          onChange={e => setJumpIndex(e.target.value)} 
                          onBlur={() => setJumpIndex(String(currentIndex + 1))}
                          className="h-4 sm:h-6 w-8 sm:w-12 px-1 text-center text-[8px] sm:text-xs font-black bg-primary/5 border-primary/20"
                        />
                      </form>
                      <span className="hidden xs:inline">of {people.length}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {!selectedCallbackPerson && !isCallbackSearchOpen && (
              <Button variant="outline" size="sm" onClick={() => setIsCallbackSearchOpen(true)} className="h-7 sm:h-9 px-1.5 sm:px-3 text-[8px] sm:text-xs">
                <PhoneIncoming className="sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" /> <span className="hidden sm:inline">Callback</span>
              </Button>
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="h-7 sm:h-9 px-1.5 sm:px-3 text-[8px] sm:text-xs">
                  <Trash2 className="sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" /> <span className="hidden sm:inline">End</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="w-[calc(100vw-2rem)]">
                <AlertDialogHeader>
                  <AlertDialogTitle>End Session?</AlertDialogTitle>
                  <AlertDialogDescription>This will remove the session from your active trackers and Live Activity.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Continue Calling</AlertDialogCancel>
                  <AlertDialogAction onClick={() => handleEndSession(true)} className="bg-destructive">End & Clear</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0">
        {isCallbackSearchOpen && !selectedCallbackPerson ? (
          <div className="h-full flex flex-col items-center justify-center p-4 sm:p-8 overflow-y-auto">
            <div className="max-w-md w-full space-y-6 text-center">
              <div className="bg-primary/10 p-4 rounded-full w-fit mx-auto">
                <PhoneIncoming className="h-8 w-8 sm:h-12 sm:w-12 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg sm:text-2xl font-black">Search Callback</h3>
                <p className="text-[10px] sm:text-sm text-muted-foreground">Find the contact by phone to log their result.</p>
              </div>
              <div className="flex gap-2">
                <Input 
                  placeholder="Phone number..." 
                  value={callbackSearchQuery}
                  onChange={e => setCallbackSearchQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearchCallback()}
                  className="h-10 sm:h-12 text-sm sm:text-lg"
                />
                <Button className="h-10 sm:h-12 px-4 sm:px-6" onClick={handleSearchCallback} disabled={isSearchingCallback}>
                  {isSearchingCallback ? <Loader2 className="animate-spin h-4 w-4" /> : 'Search'}
                </Button>
              </div>
              <div className="space-y-2 mt-6">
                {callbackResults.map(p => (
                  <Button key={p.id} variant="outline" className="w-full h-14 sm:h-16 justify-between p-3 sm:p-4" onClick={() => setSelectedCallbackPerson(p)}>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 sm:h-10 sm:w-10 border"><AvatarImage src={p.photoUrl} /><AvatarFallback><User /></AvatarFallback></Avatar>
                      <div className="text-left overflow-hidden">
                        <p className="text-xs sm:text-sm font-bold leading-none truncate">{p.fullName}</p>
                        <p className="text-[9px] sm:text-xs text-muted-foreground mt-1">{p.phone}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Button>
                ))}
              </div>
              <Button variant="ghost" className="text-xs sm:text-sm" onClick={() => setIsCallbackSearchOpen(false)}>Cancel & Return</Button>
            </div>
          </div>
        ) : currentPerson ? (
          <div className="h-full flex flex-col lg:grid lg:grid-cols-12 overflow-hidden relative">
            {isFinishing && (
                <div className="absolute inset-0 z-[200] bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center space-y-4">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <div className="text-center">
                        <h3 className="text-xl font-black uppercase tracking-tight">Cleaning Up</h3>
                        <p className="text-sm text-muted-foreground">Finalizing records and clearing live activity...</p>
                    </div>
                </div>
            )}
            <div className="lg:col-span-4 border-r bg-muted/10 flex flex-col min-h-0 flex-1 lg:flex-none overflow-hidden">
              <ScrollArea className="flex-1">
                <div className="p-4 sm:p-6 space-y-6 sm:space-y-8 pb-32 sm:pb-6 overflow-hidden">
                  <div className="flex flex-col items-center text-center">
                    <Avatar className="h-20 w-20 sm:h-32 sm:w-32 border-4 border-primary/20 mb-3 shadow-xl">
                      <AvatarImage src={currentPerson.photoUrl} />
                      <AvatarFallback className="text-xl sm:text-4xl">{currentPerson.fullName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex items-center gap-1.5 max-w-full px-2">
                      <h2 className="text-lg sm:text-2xl font-black tracking-tight truncate">{currentPerson.fullName}</h2>
                      {currentPerson.verifiedByFg === 'Yes' && <BadgeCheck className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 shrink-0" />}
                    </div>
                    <p className="text-[10px] sm:text-sm text-muted-foreground font-medium mt-0.5">{currentPerson.phone}</p>
                    <div className="mt-2.5 flex flex-wrap justify-center gap-1 sm:gap-2">
                      <Badge variant="secondary" className="bg-primary/10 text-primary text-[8px] sm:text-xs px-1.5">{currentPerson.currentFolkStage}</Badge>
                      <Badge variant="outline" className="text-[8px] sm:text-xs px-1.5">{currentPerson.age}y</Badge>
                    </div>
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[9px] sm:text-xs font-black uppercase tracking-widest text-muted-foreground">Log Activity</h3>
                      <div className="flex gap-1.5 sm:gap-2">
                        <Button asChild size="sm" variant="outline" className="h-7 sm:h-8 text-[9px] sm:text-xs"><a href={`tel:${currentPerson.phone}`}>Call</a></Button>
                        <Button asChild size="sm" variant="outline" className="h-7 sm:h-8 text-green-600 text-[9px] sm:text-xs">
                          <a href={`https://wa.me/91${currentPerson.phone}?text=${encodeURIComponent((appUser?.whatsAppTemplate || '').replace('{name}', currentPerson.fullName))}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                        </Button>
                      </div>
                    </div>
                    
                    <Form {...form}>
                      <form id="call-form" onSubmit={form.handleSubmit(onCallSubmit)} className="space-y-2.5 sm:space-y-4">
                      <FormField control={form.control} name="status" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[9px] sm:text-xs font-bold uppercase">Call Status</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-8 sm:h-11 font-bold text-[10px] sm:text-sm">
                              <SelectValue placeholder="Status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="max-h-60 w-[calc(100vw-3rem)] sm:w-auto">
                            {callStatuses.map(s => (
                              <SelectItem key={s} value={s} className="text-[10px] sm:text-sm">{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                          <FormField control={form.control} name="sg" render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[8px] sm:text-[10px] font-bold uppercase truncate">{activityLabels.sg}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-7 sm:h-9 text-[9px] sm:text-xs px-1.5">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="min-w-[80px]">
                                  {sgOptions.map(o => <SelectItem key={o} value={o} className="text-[9px] sm:text-xs">{o}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )} />

                          <FormField control={form.control} name="ma" render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[8px] sm:text-[10px] font-bold uppercase truncate">{activityLabels.ma}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-7 sm:h-9 text-[9px] sm:text-xs px-1.5">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="min-w-[80px]">
                                  {maOptions.map(o => <SelectItem key={o} value={o} className="text-[9px] sm:text-xs">{o}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )} />

                          <FormField control={form.control} name="frp" render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[8px] sm:text-[10px] font-bold uppercase truncate">{activityLabels.frp}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-7 sm:h-9 text-[9px] sm:text-xs px-1.5">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="min-w-[80px]">
                                  {frpOptions.map(o => <SelectItem key={o} value={o} className="text-[9px] sm:text-xs">{o}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )} />
                        </div>
                        <FormField control={form.control} name="nextFollowUpAt" render={({ field }) => (
                          <FormItem><FormLabel className="text-[9px] sm:text-xs font-bold uppercase flex items-center gap-1.5"><BellRing className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Set Follow-up</FormLabel><FormControl><Input type="datetime-local" className="h-8 sm:h-10 text-[10px] sm:text-sm px-2" {...field} /></FormControl></FormItem>
                        )} />
                        <FormField control={form.control} name="remark" render={({ field }) => (
                          <FormItem><FormLabel className="text-[9px] sm:text-xs font-bold uppercase">Call Remark</FormLabel><FormControl><Textarea placeholder="Notes..." className="min-h-[60px] sm:min-h-[100px] resize-none text-[10px] sm:text-sm p-2" {...field} /></FormControl></FormItem>
                        )} />
                      </form>
                    </Form>
                  </div>

                  <div className="space-y-3 sm:space-y-4 pb-4">
                    <h3 className="text-[9px] sm:text-xs font-black uppercase tracking-widest text-muted-foreground">Call History</h3>
                    <div className="space-y-4 border-l-2 border-muted pl-3 sm:pl-4">
                      {sortedHistory.length > 0 ? sortedHistory.map((log, idx) => (
                        <div key={idx} className="relative space-y-1 overflow-hidden">
                          <div className="absolute -left-[18px] sm:-left-[21px] top-1 h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-muted border-2 border-background" />
                          <div className="flex items-center justify-between text-[8px] sm:text-[10px] font-bold text-muted-foreground uppercase gap-2">
                            <span className="shrink-0">{format(safeDate(log.calledAt)!, 'dd MMM, p')}</span>
                            <span className="text-primary truncate max-w-[80px] sm:max-w-[100px] text-right">{log.status}</span>
                          </div>
                          <p className="text-[10px] sm:text-xs font-medium leading-normal break-words">{log.remark || 'No remark'}</p>
                          <p className="text-[8px] sm:text-[10px] italic text-muted-foreground/70 truncate">— {log.callerName}</p>
                        </div>
                      )) : <p className="text-[9px] sm:text-xs text-muted-foreground italic">No logs.</p>}
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>

            <div className="lg:col-span-8 flex flex-col min-h-0 flex-1 lg:flex-none bg-background/50 overflow-hidden">
              <div className="flex-shrink-0 flex items-center justify-between px-4 sm:px-8 py-2.5 sm:py-4 border-b bg-card/50">
                <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                  <h3 className="font-black text-[9px] sm:text-sm uppercase tracking-widest truncate">Profile</h3>
                  <Badge variant="outline" className="h-4 sm:h-6 text-[7px] sm:text-[10px] px-1 sm:px-2 shrink-0">
                    {currentPersonGroups.length} Groups
                  </Badge>
                </div>
                <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-2">
                  {isEditingDetails ? (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => setIsEditingDetails(false)} className="h-7 sm:h-8 px-1.5 sm:px-3 text-[9px] sm:text-xs"><XCircle className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1.5" /> <span className="hidden sm:inline">Cancel</span></Button>
                      <Button size="sm" onClick={() => detailsFormRef.current?.submit()} disabled={isSubmitting} className="h-7 sm:h-8 px-2 sm:px-3 text-[9px] sm:text-xs">
                        {isSubmitting ? <Loader2 className="animate-spin h-3 w-3" /> : <Save className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1.5" />}
                        <span>Save</span>
                      </Button>
                    </>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => setIsEditingDetails(true)} className="h-7 sm:h-8 px-2 sm:px-3 text-[9px] sm:text-xs">
                      <Edit className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1.5" /> Edit
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
                <ScrollArea className="flex-1">
                  <div className="flex flex-col xl:grid xl:grid-cols-2 min-h-0">
                    <div className="border-b xl:border-b-0 xl:border-r p-4 sm:p-8 bg-background/50 overflow-hidden">
                      <EditablePersonDetailsForm 
                        ref={detailsFormRef}
                        person={currentPerson}
                        isEditing={isEditingDetails}
                        onSave={handleSaveDetails}
                        onCancel={() => setIsEditingDetails(false)}
                        allPeople={[]}
                        groups={currentPersonGroups}
                        isInDialog
                      />
                    </div>

                    <div className="p-4 sm:p-8 space-y-4 bg-muted/5 relative pb-40 xl:pb-8">
                      <div className="space-y-2">
                        <Label className="text-[9px] sm:text-xs font-black uppercase tracking-widest text-muted-foreground">Progress Notes</Label>
                        <div className="relative group">
                            <Textarea 
                              value={generalRemarks} 
                              onChange={e => { setGeneralRemarks(e.target.value); setIsNotesDirty(true); }}
                              className="min-h-[150px] sm:min-h-[400px] text-xs sm:text-base leading-relaxed p-3 sm:p-6 border-none shadow-inner bg-card focus-visible:ring-1 focus-visible:ring-primary rounded-xl"
                              placeholder="Insights..."
                            />
                            {isNotesDirty && (
                                <div className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                            )}
                        </div>
                        <div className="flex justify-end pt-1">
                          <Button 
                            size="sm" 
                            variant={isNotesDirty ? 'default' : 'ghost'} 
                            onClick={() => handleSaveNotes()}
                            disabled={!isNotesDirty || isSavingNotes}
                            className="rounded-full px-3 sm:px-6 h-7 sm:h-9 text-[9px] sm:text-xs"
                          >
                            {isSavingNotes && <Loader2 className="animate-spin h-2.5 w-2.5 sm:h-3 sm:w-3 mr-1.5" />}
                            {isNotesDirty ? 'Save Notes' : 'Notes Saved'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrollArea>

                <div className="hidden lg:block absolute bottom-0 left-0 right-0 p-6 border-t bg-card/95 backdrop-blur-md z-20">
                  <div className="mx-auto max-w-2xl flex items-center justify-between gap-4">
                    {!selectedCallbackPerson ? (
                      <>
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="outline" 
                            className="h-12 w-12 rounded-xl"
                            onClick={() => {
                                const newIdx = Math.max(0, currentIndex - 1);
                                setCurrentIndex(newIdx);
                                handleUpdatePausedSession(newIdx);
                            }}
                            disabled={currentIndex === 0 || isSubmitting}
                          >
                            <ChevronLeft className="h-6 w-6" />
                          </Button>
                          <Button 
                            variant="outline" 
                            className="h-12 w-12 rounded-xl"
                            onClick={() => {
                                const newIdx = Math.min(people.length - 1, currentIndex + 1);
                                setCurrentIndex(newIdx);
                                handleUpdatePausedSession(newIdx);
                            }}
                            disabled={currentIndex === people.length - 1 || isSubmitting}
                          >
                            <ChevronRight className="h-6 w-6" />
                          </Button>
                        </div>
                        <Button 
                          form="call-form" 
                          type="submit" 
                          size="lg" 
                          className="flex-1 h-14 rounded-2xl text-lg font-black shadow-xl"
                          disabled={isSubmitting}
                        >
                          {currentIndex < people.length - 1 ? (
                            <>Save & Next <ArrowRight className="ml-2 h-5 w-5" /></>
                          ) : (
                            <>Save & Finish <CheckCircle2 className="ml-2 h-5 w-5" /></>
                          )}
                        </Button>
                      </>
                    ) : (
                      <Button 
                        form="call-form" 
                        type="submit" 
                        size="lg" 
                        className="w-full h-14 rounded-2xl text-lg font-black bg-destructive"
                        disabled={isSubmitting}
                      >
                        Log Callback
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center p-8 bg-background">
            <div className="text-center space-y-4">
                <div className="bg-muted p-4 rounded-full w-fit mx-auto">
                    <User className="h-12 w-12 text-muted-foreground opacity-20" />
                </div>
                <p className="text-muted-foreground font-bold">Session data unavailable.</p>
                <Button variant="outline" onClick={() => router.push('/dashboard')}>Back to Dashboard</Button>
            </div>
          </div>
        )}
      </main>

      {!isCallbackSearchOpen && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 p-2 sm:p-4 border-t bg-card/95 backdrop-blur-md z-[100] shadow-lg">
          <div className="max-w-md mx-auto flex items-center justify-between gap-2">
            {!selectedCallbackPerson ? (
              <>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button 
                    variant="outline" 
                    size="icon"
                    className="h-10 w-10 rounded-lg"
                    onClick={() => {
                        const newIdx = Math.max(0, currentIndex - 1);
                        setCurrentIndex(newIdx);
                        handleUpdatePausedSession(newIdx);
                    }}
                    disabled={currentIndex === 0 || isSubmitting}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="icon"
                    className="h-10 w-10 rounded-lg"
                    onClick={() => {
                        const newIdx = Math.min(people.length - 1, currentIndex + 1);
                        setCurrentIndex(newIdx);
                        handleUpdatePausedSession(newIdx);
                    }}
                    disabled={currentIndex === people.length - 1 || isSubmitting}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
                <Button 
                  form="call-form" 
                  type="submit" 
                  className="flex-1 h-10 rounded-lg text-xs font-black"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 className="animate-spin h-4 w-4" />
                  ) : currentIndex < people.length - 1 ? (
                    <>Save & Next <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></>
                  ) : (
                    <>Finish Session <CheckCircle2 className="ml-1.5 h-3.5 w-3.5" /></>
                  )}
                </Button>
              </>
            ) : (
              <Button 
                form="call-form" 
                type="submit" 
                className="w-full h-10 rounded-lg text-xs font-black bg-destructive"
                disabled={isSubmitting}
              >
                Log Callback Result
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
