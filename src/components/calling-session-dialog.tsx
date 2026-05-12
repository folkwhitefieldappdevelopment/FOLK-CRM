"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import type { Person, CallStatus, Group, CustomField, ActivityFieldLabels, CallLog } from "@/lib/types";
import { callStatuses } from "@/lib/types";
import { Phone, CheckSquare, Loader2, Edit, Save, XCircle, ArrowLeft, ArrowRight, Trash2, Clock, Calendar, CheckCircle2, BellRing, MessageSquare, Search, PhoneIncoming, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "./ui/separator";
import { updatePerson, getPeople } from "@/services/people-service";
import { getSgOptions, getMaOptions, getFrpOptions, getActivityFieldLabels } from "@/services/settings-service";
import { EditablePersonDetailsForm, type EditablePersonDetailsFormRef } from "./editable-person-details-form";
import { useAuth } from "@/contexts/auth-context";
import { ScrollArea } from "./ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { safeDate } from "@/utils/date";

const DEFAULT_WHATSAPP_TEMPLATE = "Hare Krishna {name}, we are inviting you for our upcoming spiritual session. Hope to see you there!";

const callFormSchema = z.object({
  remark: z.string().trim().optional(),
  status: z.string().min(1, { message: "Please select a call status." }),
  sg: z.string().optional(),
  ma: z.string().optional(),
  frp: z.string().optional(),
  nextFollowUpAt: z.string().optional(),
});

type CallFormValues = z.infer<typeof callFormSchema>;

type CallingSessionDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onEndSession: () => void;
  onSaveAndNext: (
    personId: string, 
    remark: string, 
    status: CallStatus,
    sg: string | undefined,
    ma: string | undefined,
    frp: string | undefined,
    nextFollowUpAt: string | undefined
  ) => Promise<void>;
  onNavigate: (direction: 'next' | 'prev', jumpToIndex?: number) => void;
  person: Person;
  currentEvent: string;
  sessionCurrentNumber: number;
  sessionTotalCount: number;
  customFields: CustomField[];
  groups: Group[];
  sessionPeopleIds: string[];
  onPersonUpdate: (updatedPerson?: Person) => void;
};

const CallingSessionDialogComponent = ({
  isOpen,
  onClose,
  onEndSession,
  onSaveAndNext,
  onNavigate,
  person,
  currentEvent,
  sessionCurrentNumber,
  sessionTotalCount,
  customFields,
  groups,
  sessionPeopleIds,
  onPersonUpdate,
}: CallingSessionDialogProps) => {
  const { toast } = useToast();
  const { appUser } = useAuth();
  
  const contactFormId = React.useId().replace(/:/g, '') + '-details-' + (person?.id || 'new');
  const detailsFormRef = React.useRef<EditablePersonDetailsFormRef>(null);
  
  const [isEditingDetails, setIsEditingDetails] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isNavigating, setIsNavigating] = React.useState(false);
  
  const [generalRemarks, setGeneralRemarks] = React.useState(person.generalRemarks || '');
  const [isNotesDirty, setIsNotesDirty] = React.useState(false);
  const [isSavingNotes, setIsSavingNotes] = React.useState(false);
  
  const [sessionProgress, setSessionProgress] = React.useState<Record<string, Partial<CallFormValues>>>({});

  const [sgOptions, setSgOptions] = React.useState<string[]>([]);
  const [maOptions, setMaOptions] = React.useState<string[]>([]);
  const [frpOptions, setFrpOptions] = React.useState<string[]>([]);
  const [activityLabels, setActivityLabels] = React.useState<ActivityFieldLabels>({ sg: 'SG', ma: 'MA', frp: 'FRP' });

  const [isCallbackSearchOpen, setIsCallbackSearchOpen] = React.useState(false);
  const [callbackSearchQuery, setCallbackSearchQuery] = React.useState('');
  const [callbackResults, setCallbackResults] = React.useState<Person[]>([]);
  const [selectedCallbackPerson, setSelectedCallbackPerson] = React.useState<Person | null>(null);
  const [isSearchingCallback, setIsSearchingCallback] = React.useState(false);

  const [jumpIndex, setJumpIndex] = React.useState(String(sessionCurrentNumber));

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

  const personGroups = React.useMemo(() => {
    if (!person || !groups) return [];
    return groups.filter(g => g.peopleIds.includes(person.id));
  }, [person, groups]);
  
  const sortedHistory = React.useMemo(() => {
    const p = selectedCallbackPerson || person;
    if (!p.callHistory || !Array.isArray(p.callHistory)) return [];
    return [...p.callHistory].sort((a, b) => {
        const dateA = safeDate(a.calledAt);
        const dateB = safeDate(b.calledAt);
        if (!dateA || !dateB) return 0;
        return dateB.getTime() - dateA.getTime();
    });
  }, [person, selectedCallbackPerson]);

  React.useEffect(() => {
    if (isOpen) {
      sessionStorage.setItem('calling_session_active', 'true');
      const fetchOptions = async () => {
          const [sg, ma, frp, labels] = await Promise.all([
            getSgOptions(),
            getMaOptions(),
            getFrpOptions(),
            getActivityFieldLabels(),
          ]);
          setSgOptions(sg);
          setMaOptions(ma);
          setFrpOptions(frp);
          setActivityLabels(labels);
      };
      fetchOptions();
      setSessionProgress({});
    }
  }, [isOpen]);
  
  const handleNavigation = (direction: 'next' | 'prev', jumpToIndex?: number) => {
    if (isNavigating) return;
    setIsNavigating(true);
    
    const currentFormData = form.getValues();
    if (form.formState.isDirty) {
      setSessionProgress(prev => ({ ...prev, [person.id]: currentFormData }));
    }
    
    onNavigate(direction, jumpToIndex);
    
    setTimeout(() => setIsNavigating(false), 500);
  }

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const idx = parseInt(jumpIndex);
    if (isNaN(idx) || idx < 1 || idx > sessionTotalCount) {
        setJumpIndex(String(sessionCurrentNumber));
        return;
    }
    
    if (idx === sessionCurrentNumber) return;

    // Convert 1-based index to 0-based index for the jump
    handleNavigation(idx > sessionCurrentNumber ? 'next' : 'prev', idx - 1);
  };

  React.useEffect(() => {
    if (person && !selectedCallbackPerson) {
      const unsavedProgress = sessionProgress[person.id];
      const lastCallForEvent = [...(person.callHistory || [])]
          .filter(log => log.event === currentEvent)
          .sort((a,b) => (safeDate(b.calledAt)?.getTime() || 0) - (safeDate(a.calledAt)?.getTime() || 0))[0];

      form.reset({
        remark: unsavedProgress?.remark ?? lastCallForEvent?.remark ?? '',
        status: unsavedProgress?.status ?? '',
        sg: unsavedProgress?.sg ?? person.lastSg ?? '',
        ma: unsavedProgress?.ma ?? person.lastMa ?? '',
        frp: unsavedProgress?.frp ?? person.lastFrp ?? '',
        nextFollowUpAt: unsavedProgress?.nextFollowUpAt ?? '',
      });

      setGeneralRemarks(person.generalRemarks || '');
      setJumpIndex(String(sessionCurrentNumber));
      setIsNotesDirty(false);
      setIsEditingDetails(false);
    } else if (selectedCallbackPerson) {
        form.reset({
            remark: '',
            status: '',
            sg: selectedCallbackPerson.lastSg ?? '',
            ma: selectedCallbackPerson.lastMa ?? '',
            frp: selectedCallbackPerson.lastFrp ?? '',
            nextFollowUpAt: '',
        });
        setGeneralRemarks(selectedCallbackPerson.generalRemarks || '');
        setIsNotesDirty(false);
        setIsEditingDetails(false);
    }
  }, [person, currentEvent, form, sessionProgress, selectedCallbackPerson, sessionCurrentNumber]);

  const handleSaveNotes = React.useCallback(async (silent = false) => {
    const targetPerson = selectedCallbackPerson || person;
    if (!targetPerson || !isNotesDirty || !appUser) return;
    
    if (!silent) setIsSavingNotes(true);
    try {
        await updatePerson(targetPerson.id, { generalRemarks: generalRemarks }, appUser);
        const updatedPerson = { ...targetPerson, generalRemarks } as Person;
        if (!silent) toast({ title: 'Progress Notes Saved' });
        setIsNotesDirty(false);
        onPersonUpdate(updatedPerson);
        if (selectedCallbackPerson) {
            setSelectedCallbackPerson(updatedPerson);
        }
    } catch (error) {
        if (!silent) toast({ variant: 'destructive', title: 'Error saving notes' });
    } finally {
        if (!silent) setIsSavingNotes(false);
    }
  }, [person, selectedCallbackPerson, isNotesDirty, generalRemarks, toast, appUser, onPersonUpdate]);

  const onSubmit = async (data: CallFormValues) => {
    if (isNavigating) return;

    if (isEditingDetails && detailsFormRef.current) {
      const detailsSaved = await detailsFormRef.current.submit();
      if (!detailsSaved) return; 
    }

    if (isNotesDirty) {
        await handleSaveNotes(true);
    }

    setIsSubmitting(true);
    setIsNavigating(true);
    try {
      if (selectedCallbackPerson) {
        const callLog: Partial<CallLog> = {
          calledAt: new Date().toISOString(),
          remark: data.remark || '',
          status: data.status as CallStatus,
          event: `${currentEvent} (Callback)`,
          sg: data.sg,
          ma: data.ma,
          frp: data.frp,
          nextFollowUpAt: data.nextFollowUpAt,
          callerId: appUser?.id || 'system',
          callerName: appUser?.name || 'System',
          callerPhotoUrl: appUser?.photoUrl || '',
        };
        
        const updates: Partial<Person> = {
          lastCallRemark: data.remark,
          lastCallStatus: data.status as CallStatus,
          lastCallAt: '__now__',
          lastSg: data.sg,
          lastMa: data.ma,
          lastFrp: data.frp,
          nextFollowUpAt: data.nextFollowUpAt,
        };

        const updatedPerson = {
            ...selectedCallbackPerson,
            ...updates,
            lastCallAt: new Date().toISOString(),
            callHistory: [callLog as CallLog, ...(selectedCallbackPerson.callHistory || [])]
        };

        await updatePerson(selectedCallbackPerson.id, { ...updates, callHistory: [callLog as CallLog] }, appUser || undefined);
        
        setSelectedCallbackPerson(updatedPerson);
        onPersonUpdate(updatedPerson);

        toast({ title: "Callback Logged", description: "Returning to your calling session." });
        
        setTimeout(() => {
            setSelectedCallbackPerson(null);
            setIsCallbackSearchOpen(false);
        }, 1500);
      } else {
        await onSaveAndNext(person.id, data.remark || '', data.status as CallStatus, data.sg, data.ma, data.frp, data.nextFollowUpAt);
        setSessionProgress(prev => ({ ...prev, [person.id]: data }));
      }
    } catch (e) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not log the call.' });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setIsNavigating(false), 500);
    }
  };

  const handleSaveDetails = React.useCallback(async (formData: Partial<Person>) => {
    const targetPerson = selectedCallbackPerson || person;
    if (!targetPerson || !appUser) return;
    setIsSubmitting(true);
    try {
        const result = await updatePerson(targetPerson.id, formData, appUser);
        if (result.success) {
            const updatedPerson = { ...targetPerson, ...formData } as Person;
            toast({ title: 'Details Updated' });
            setIsEditingDetails(false);
            onPersonUpdate(updatedPerson);
            if (selectedCallbackPerson) {
              setSelectedCallbackPerson(updatedPerson);
            }
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.message });
        }
    } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Update failed.' });
    } finally {
        setIsSubmitting(false);
    }
  }, [person, selectedCallbackPerson, toast, appUser, onPersonUpdate]);
  
  const whatsAppLink = () => {
    const targetPerson = selectedCallbackPerson || person;
    if (!targetPerson || !appUser) return '#';
    const template = appUser.whatsAppTemplate || DEFAULT_WHATSAPP_TEMPLATE;
    return `https://wa.me/91${targetPerson.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(template.replace('{name}', targetPerson.fullName))}`;
  };

  const handleSearchCallback = async () => {
    if (!callbackSearchQuery.trim() || !appUser) return;
    setIsSearchingCallback(true);
    try {
      const { people } = await getPeople(appUser, {
        scope: 'all',
        filters: { phone: callbackSearchQuery.trim() },
        ignoreLimit: true
      });
      setCallbackResults(people);
      if (people.length === 0) {
        toast({ title: "Not Found", description: "No contact found with this number." });
      }
    } catch (e) {
      toast({ variant: 'destructive', title: "Search Failed" });
    } finally {
      setIsSearchingCallback(false);
    }
  };

  const currentActivePerson = selectedCallbackPerson || person;
  const isDetour = !!selectedCallbackPerson;
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl flex flex-col max-h-[95vh] p-0" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader className="flex-shrink-0 p-6 pb-4 border-b">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2">
                {isDetour && <Badge variant="destructive" className="animate-pulse">CALLBACK MODE</Badge>}
                Calling Session
              </DialogTitle>
              <div className="text-sm text-muted-foreground flex items-center gap-2 flex-wrap mt-1">
                  {isDetour ? (
                    <>Handling callback for: <span className="font-bold text-destructive">{currentActivePerson.fullName}</span></>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                          Contact 
                          <form onSubmit={handleJump} className="w-12">
                              <Input 
                                  value={jumpIndex} 
                                  onChange={e => setJumpIndex(e.target.value)} 
                                  className="h-6 px-1 text-center text-[11px] font-black bg-primary/10 border-primary/20 focus-visible:ring-primary"
                              />
                          </form>
                          of {sessionTotalCount} for:
                      </div>
                      <span className="font-semibold text-primary">{currentEvent}</span>
                    </div>
                  )}
              </div>
            </div>
            {isDetour && (
              <Button variant="ghost" size="sm" onClick={() => setSelectedCallbackPerson(null)} className="text-muted-foreground hover:text-foreground">
                <ArrowLeft className="mr-2 h-4 w-4" /> Exit Callback
              </Button>
            )}
          </div>
        </DialogHeader>
        
        <div className="flex-1 min-h-0 overflow-y-auto">
            {isCallbackSearchOpen && !selectedCallbackPerson ? (
              <div className="p-8 space-y-6">
                <div className="max-w-md mx-auto space-y-4">
                  <div className="text-center space-y-2">
                    <PhoneIncoming className="h-12 w-12 text-primary mx-auto opacity-50" />
                    <h3 className="text-lg font-bold">Callback Received?</h3>
                    <p className="text-sm text-muted-foreground">Search for the boy who called back to log his status before continuing your session.</p>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Enter phone number..." 
                        className="pl-10"
                        value={callbackSearchQuery}
                        onChange={(e) => setCallbackSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearchCallback()}
                      />
                    </div>
                    <Button onClick={handleSearchCallback} disabled={isSearchingCallback}>
                      {isSearchingCallback ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Search'}
                    </Button>
                  </div>
                  
                  <div className="space-y-2 pt-4">
                    {callbackResults.map(p => (
                      <div key={p.id} className="p-3 border rounded-lg flex items-center justify-between hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => setSelectedCallbackPerson(p)}>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border">
                            <AvatarImage src={p.photoUrl} />
                            <AvatarFallback><User /></AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-bold">{p.fullName}</p>
                            <p className="text-xs text-muted-foreground">{p.phone}</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">Select</Button>
                      </div>
                    ))}
                  </div>
                  
                  <Button variant="ghost" className="w-full" onClick={() => setIsCallbackSearchOpen(false)}>Cancel & Go Back</Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 p-6">
                <div className="space-y-6">
                    <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/10">
                        <div className="flex items-center gap-2">
                            <Phone className="h-5 w-5 text-primary" />
                            <span className="text-lg font-bold text-primary tracking-tight">{currentActivePerson.phone}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button asChild variant="outline" size="sm"><a href={`tel:${currentActivePerson.phone}`}>Call</a></Button>
                          <Button asChild variant="outline" size="icon" className="h-8 w-8 text-green-600">
                            <a href={whatsAppLink()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                              <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 fill-current">
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.204-1.634a11.86 11.86 0 005.794 1.504h.004c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                              </svg>
                            </a>
                          </Button>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1">
                            <h3 className="text-sm font-bold tracking-tight">Call History</h3>
                            <p className="text-[10px] text-muted-foreground/80">
                                Previous logs for {currentActivePerson.fullName}.
                            </p>
                        </div>
                        <ScrollArea className="h-[280px] pr-4 rounded-md border bg-muted/10">
                            <div className="p-4 space-y-6">
                                {sortedHistory.length > 0 ? (
                                    sortedHistory.map((log, idx) => {
                                        const date = safeDate(log.calledAt);
                                        const formattedDate = date ? format(date, 'dd/MM/yyyy, HH:mm:ss') : 'N/A';
                                        
                                        return (
                                            <div key={idx} className="flex items-start gap-3 border-b border-border/50 pb-4 last:border-0 last:pb-0">
                                                <div className="mt-1 flex-shrink-0">
                                                    <Clock className="h-3 w-3 text-muted-foreground/60" />
                                                </div>
                                                <div className="flex-1 space-y-1.5">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span className="text-[11px] font-bold tracking-tight">
                                                            {formattedDate}
                                                        </span>
                                                        {log.callerName && (
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-[9px] text-muted-foreground font-medium">Called by:</span>
                                                                <div className="flex items-center gap-1">
                                                                    <Avatar className="h-4 w-4 border-none bg-primary/10">
                                                                        <AvatarFallback className="bg-primary/20 text-primary text-[7px] font-bold">
                                                                            {log.callerName.charAt(0).toUpperCase()}
                                                                        </AvatarFallback>
                                                                    </Avatar>
                                                                    <span className="text-[9px] font-bold text-foreground/90">{log.callerName}</span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                    
                                                    <p className="text-xs font-medium leading-relaxed text-foreground/90">
                                                        {log.remark || <span className="italic text-muted-foreground/60 text-[10px]">No remark was left.</span>}
                                                    </p>

                                                    <div className="space-y-0.5 pt-0.5">
                                                        {log.event && (
                                                            <div className="flex items-center gap-1.5 text-muted-foreground/80">
                                                                <Calendar className="h-2.5 w-2.5" />
                                                                <span className="text-[9px] font-medium">
                                                                    Event: <strong className="text-foreground font-bold">{log.event}</strong>
                                                                </span>
                                                            </div>
                                                        )}
                                                        {log.status && (
                                                            <div className="flex items-center gap-1.5 text-muted-foreground/80">
                                                                <CheckCircle2 className="h-2.5 w-2.5" />
                                                                <span className="text-[9px] font-medium">
                                                                    Status: <strong className="text-foreground font-bold">{log.status}</strong>
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground opacity-50">
                                        <Clock className="h-8 w-8 mb-3" />
                                        <p className="text-[11px]">No previous calls recorded.</p>
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                    </div>
                    
                    <Form {...form}>
                        <form id="call-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4 border-t">
                            <FormField control={form.control} name="status" render={({ field }) => (
                                <FormItem><FormLabel className="font-bold text-sm">Call Status</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="text-sm"><SelectValue placeholder="Select status" /></SelectTrigger></FormControl><SelectContent>{callStatuses.map(s => (<SelectItem key={s} value={s} className="text-sm">{s}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="nextFollowUpAt" render={({ field }) => (
                                <FormItem><FormLabel className="flex items-center gap-2 font-bold text-sm"><BellRing className="h-4 w-4" />Follow-up</FormLabel><FormControl><Input type="datetime-local" className="text-sm" {...field} /></FormControl></FormItem>
                            )} />
                            <div className="grid grid-cols-3 gap-4">
                                <FormField control={form.control} name="sg" render={({ field }) => (<FormItem><FormLabel className="font-bold text-sm">{activityLabels.sg}</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="text-sm"><SelectValue/></SelectTrigger></FormControl><SelectContent>{sgOptions.map(o => <SelectItem key={o} value={o} className="text-sm">{o}</SelectItem>)}</SelectContent></Select></FormItem>)} />
                                <FormField control={form.control} name="ma" render={({ field }) => (<FormItem><FormLabel className="font-bold text-sm">{activityLabels.ma}</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="text-sm"><SelectValue/></SelectTrigger></FormControl><SelectContent>{maOptions.map(o => <SelectItem key={o} value={o} className="text-sm">{o}</SelectItem>)}</SelectContent></Select></FormItem>)} />
                                <FormField control={form.control} name="frp" render={({ field }) => (<FormItem><FormLabel className="font-bold text-sm">{activityLabels.frp}</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="text-sm"><SelectValue/></SelectTrigger></FormControl><SelectContent>{frpOptions.map(o => <SelectItem key={o} value={o} className="text-sm">{o}</SelectItem>)}</SelectContent></Select></FormItem>)} />
                            </div>
                            <FormField control={form.control} name="remark" render={({ field }) => (
                                <FormItem><FormLabel className="font-bold text-sm">Remark</FormLabel><FormControl><Textarea className="min-h-[100px] text-sm" {...field} /></FormControl></FormItem>
                            )} />
                        </form>
                    </Form>
                </div>

                <div className="md:border-l md:pl-8 space-y-4">
                  <div className="flex justify-end">
                     {isEditingDetails ? (
                        <div className="flex items-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => setIsEditingDetails(false)}><XCircle className="mr-2 h-4 w-4" />Cancel</Button>
                            <Button size="sm" type="submit" form={contactFormId} disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}<Save className="mr-2 h-4 w-4" />Save</Button>
                        </div>
                    ) : (
                        <Button variant="outline" size="sm" onClick={() => setIsEditingDetails(true)}><Edit className="mr-2 h-4 w-4" /> Edit Details</Button>
                    )}
                  </div>
                   <EditablePersonDetailsForm 
                      ref={detailsFormRef}
                      person={currentActivePerson} 
                      isEditing={isEditingDetails} 
                      onSave={handleSaveDetails}
                      onCancel={() => setIsEditingDetails(false)}
                      allPeople={[]}
                      groups={personGroups}
                      isInDialog
                      formId={contactFormId}
                    />
                    <Separator />
                    <div className="space-y-2">
                        <Label className="font-bold text-sm">Progress Notes</Label>
                        <Textarea 
                          value={generalRemarks} 
                          onChange={e => { 
                            setGeneralRemarks(e.target.value); 
                            setIsNotesDirty(true); 
                          }} 
                          className="min-h-[120px] text-sm" 
                        />
                        <div className="flex justify-end">
                          <Button size="sm" onClick={() => handleSaveNotes()} disabled={!isNotesDirty || isSavingNotes}>
                            {isSavingNotes && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                            Save Notes
                          </Button>
                        </div>
                    </div>
                </div>
            </div>
            )}
        </div>

        <DialogFooter className="p-6 border-t flex flex-col sm:flex-row justify-between gap-4">
           <div className="flex items-center gap-2">
              {!isDetour && (
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button variant="destructive" size="sm"><Trash2 className="mr-2 h-4 w-4"/> End Session</Button></AlertDialogTrigger>
                  <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>End Session?</AlertDialogTitle><AlertDialogDescription>Progress up to this contact is saved.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={onEndSession}>End</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                </AlertDialog>
              )}
              {!isCallbackSearchOpen && !isDetour && (
                <Button variant="secondary" size="sm" onClick={() => setIsCallbackSearchOpen(true)}>
                  <PhoneIncoming className="mr-2 h-4 w-4" />
                  Callback Received?
                </Button>
              )}
           </div>
           
           <div className="flex items-center gap-2">
                {!isDetour && sessionTotalCount > 1 && (
                  <>
                    <Button variant="outline" size="icon" onClick={() => handleNavigation('prev')} disabled={sessionCurrentNumber <= 1 || isNavigating}><ArrowLeft className="h-4 w-4"/></Button>
                    <Button variant="outline" size="icon" onClick={() => handleNavigation('next')} disabled={sessionCurrentNumber >= sessionTotalCount || isNavigating}><ArrowRight className="h-4 w-4"/></Button>
                  </>
                )}
                <Button form="call-form" type="submit" disabled={isSubmitting || isNavigating} className="min-w-[120px]">
                  {isDetour ? 'Log Callback' : (sessionCurrentNumber < sessionTotalCount ? 'Save & Next' : 'Save & Finish')}
                </Button>
           </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const CallingSessionDialog = React.memo(CallingSessionDialogComponent);
