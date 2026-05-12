'use client';

import * as React from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import {
  ArrowLeft,
  Loader2,
  Users,
  PlusCircle,
  PhoneCall,
  RefreshCw,
  UsersRound,
  Tag,
  Trash2,
  X,
  SlidersHorizontal,
  ChevronDown,
  Wrench,
  QrCode,
  Download,
  Upload,
  CalendarCheck,
  Maximize2,
  Phone,
  User,
  ExternalLink,
  BadgeCheck,
  UserPlus,
  Edit,
  LayoutGrid,
} from 'lucide-react';
import type { Person, Group, AppUser, CallStatus } from '@/lib/types';
import { callStatuses } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { getGroup, getStaticGroups, addPeopleToGroup, deleteGroup as deleteGroupSvc, updateGroup as updateGroupSvc } from '@/services/groups-service';
import { 
  getPeople, 
  updatePerson, 
  createPerson,
  deletePerson, 
  deletePeople,
  assignEnablerToPeople,
  assignCoEnablerToPeople,
  updatePeopleContactSource
} from '@/services/people-service';
import { getEnablers, getContactSources, getStayingWithOptions, type EnablerOption } from '@/services/settings-service';
import { getGroupAttendanceRecords, type GroupAttendanceSummary } from '@/services/attendance-service';
import { addPeopleToGroupByPhone } from '@/services/groups-actions';
import { useAuth } from '@/contexts/auth-context';
import { updateUser } from '@/services/user-service';
import { Button } from '@/components/ui/button';
import { PersonTable } from '@/components/person-table';
import { AppSidebar } from '@/components/app-sidebar';
import { ConfirmSessionDialog } from '@/components/confirm-session-dialog';
import { CreateUpdatePersonDialog } from '@/components/create-update-person-dialog';
import { AssignEnablerDialog } from '@/components/assign-enabler-dialog';
import { AssignCoEnablerDialog } from '@/components/assign-helper-dialog';
import { UpdateContactSourceDialog } from '@/components/update-contact-source-dialog';
import { FreshLeadQRDialog } from '@/components/fresh-lead-qr-dialog';
import { ContactGalleryDialog } from '@/components/contact-gallery-dialog';
import { CreateUpdateGroupDialog } from '@/components/create-update-group-dialog';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { format, startOfDay, endOfDay } from 'date-fns';
import { exportContactsToExcel } from '@/services/import-export-service';

export default function GroupDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { appUser, setAppUser } = useAuth();
  const groupId = params.id as string;

  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isLoadingMembers, setIsLoadingMembers] = React.useState(true);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);
  const [isSelectingAll, setIsSelectingAll] = React.useState(false);
  
  const [group, setGroup] = React.useState<Group | null>(null);
  const [allStaticGroups, setAllStaticGroups] = React.useState<Group[]>([]);
  const [members, setMembers] = React.useState<Person[]>([]);
  const [totalCount, setTotalCount] = React.useState<number | null>(0);
  const [lastDocId, setLastDocId] = React.useState<string | null>(null);
  const [hasMore, setHasMore] = React.useState(false);
  
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  
  const [attendanceRecords, setAttendanceRecords] = React.useState<GroupAttendanceSummary[]>([]);
  const [isAttendanceLoading, setIsAttendanceLoading] = React.useState(false);
  const [viewingAttendanceRecord, setViewingAttendanceRecord] = React.useState<GroupAttendanceSummary | null>(null);
  const [attendanceMembers, setAttendanceMembers] = React.useState<Person[]>([]);
  const [isViewingAttendanceLoading, setIsViewingAttendanceLoading] = React.useState(false);

  const [isPersonDialogOpen, setIsPersonDialogOpen] = React.useState(false);
  const [editingPerson, setEditingPerson] = React.useState<Person | undefined>(undefined);
  const [isConfirmSessionDialogOpen, setIsConfirmSessionDialogOpen] = React.useState(false);
  const [isStartingSession, setIsStartingSession] = React.useState(false);
  const [isQRDialogOpen, setIsQRDialogOpen] = React.useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = React.useState(false);
  const [isGroupEditDialogOpen, setIsGroupEditDialogOpen] = React.useState(false);
  const [importPhones, setImportPhones] = React.useState('');
  const [isImporting, setIsImporting] = React.useState(false);
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = React.useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = React.useState(false);

  const [isAssignEnablerDialogOpen, setIsAssignEnablerDialogOpen] = React.useState(false);
  const [isAssignCoEnablerDialogOpen, setIsAssignCoEnablerDialogOpen] = React.useState(false);
  const [isUpdateSourceDialogOpen, setIsUpdateSourceDialogOpen] = React.useState(false);
  
  const [enablerOptions, setEnablerOptions] = React.useState<EnablerOption[]>([]);
  const [contactSourceOptions, setContactSourceOptions] = React.useState<string[]>([]);
  const [stayingWithOptions, setStayingWithOptions] = React.useState<string[]>([]);

  const settingsCacheRef = React.useRef<{
    enablers: EnablerOption[];
    sources: string[];
    stayings: string[];
  } | null>(null);

  const [searchFilters, setSearchFilters] = React.useState({
    name: '', phone: '', location: '', stayingWith: '', chantingRounds: '', enablerInTouchWith: '',
    callStatus: '', contactSources: [] as string[], event: '', callerName: '', callDateFrom: '', callDateTo: '',
  });
  const [appliedFilters, setAppliedFilters] = React.useState(searchFilters);

  const isPrivileged = React.useMemo(() => {
    return appUser?.role.includes('Admin') || appUser?.role.includes('Folk Guide');
  }, [appUser]);

  const fetchData = React.useCallback(async (lastId?: string, refresh = false) => {
    if (!groupId || !appUser) return;
    
    if (lastId) {
      setIsLoadingMore(true);
    } else {
      if (refresh) setIsRefreshing(true);
      else setIsLoading(true);
      setIsLoadingMembers(true);
    }

    try {
      const settingsPromise = settingsCacheRef.current
        ? Promise.resolve(settingsCacheRef.current)
        : Promise.all([
            getEnablers(appUser, 'assignment'),
            getContactSources(appUser),
            getStayingWithOptions(appUser)
          ]).then(([enablers, sources, stayings]) => {
            const result = { enablers, sources, stayings };
            settingsCacheRef.current = result;
            return result;
          });

      const [g, sg, settings, membersResult] = await Promise.all([
        getGroup(groupId, appUser),
        getStaticGroups(appUser),
        settingsPromise,
        getPeople(appUser, { groupId, filters: appliedFilters, lastDocId: lastId })
      ]);
      
      if (!g) { router.push('/groups'); return; }
      
      setGroup(g);
      setAllStaticGroups(sg);
      setEnablerOptions(settings.enablerOptions || settings.enablers);
      setContactSourceOptions(settings.contactSourceOptions || settings.sources);
      setStayingWithOptions(settings.stayingWithOptions || settings.stayings);

      const { people, lastDocId: nextId, totalCount: count } = membersResult;
      setMembers(prev => lastId ? [...prev, ...people] : people);
      setLastDocId(nextId);
      setHasMore(nextId !== null);
      setTotalCount(count);
    } catch (e) {
      toast({ variant: 'destructive', title: "Load Error" });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
      setIsLoadingMembers(false);
      setIsLoadingMore(false);
    }
  }, [appUser, groupId, router, toast, appliedFilters]);

  React.useEffect(() => { fetchData(); }, [fetchData]);

  const fetchAttendance = async () => {
    if (!groupId) return;
    setIsAttendanceLoading(true);
    try {
        const records = await getGroupAttendanceRecords(groupId);
        setAttendanceRecords(records);
    } catch (e) {
        toast({ variant: 'destructive', title: 'Error fetching attendance' });
    } finally {
        setIsAttendanceLoading(false);
    }
  };

  const handleViewAttendanceMembers = async (record: GroupAttendanceSummary) => {
    setViewingAttendanceRecord(record);
    setIsViewingAttendanceLoading(true);
    try {
        const { people } = await getPeople(appUser!, { personIds: record.memberIds, ignoreLimit: true });
        setAttendanceMembers(people);
    } catch (e) {
        toast({ variant: 'destructive', title: 'Error loading member list' });
    } finally {
        setIsViewingAttendanceLoading(false);
    }
  };

  const handleSelectAllGlobal = async () => {
    if (!appUser || !groupId) return;
    setIsSelectingAll(true);
    try {
      const { people: allMembers } = await getPeople(appUser, { groupId, filters: appliedFilters, ignoreLimit: true });
      setSelectedIds(new Set(allMembers.map(p => p.id)));
      toast({ title: 'All Group Members Selected', description: `${allMembers.length} members selected matching your filters.` });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Selection Failed' });
    } finally {
      setIsSelectingAll(false);
    }
  };

  const handleStartSession = React.useCallback(async (eventName: string) => {
    if (!appUser) return;
    setIsStartingSession(true);
    try {
      let targetIds: string[] = [];
      if (selectedIds.size > 0) {
        targetIds = Array.from(selectedIds);
      } else {
        const { people: allMembers } = await getPeople(appUser, { groupId, filters: appliedFilters, ignoreLimit: true });
        targetIds = allMembers.map(p => p.id);
      }

      const pausedSession = {
        event: eventName,
        peopleIds: targetIds,
        currentIndex: 0,
      };
      await updateUser(appUser.id, { pausedCallingSession: pausedSession });
      setAppUser(prev => prev ? {...prev, pausedCallingSession: pausedSession} : null);
      router.push('/session');
    } catch (e) {
      toast({ variant: 'destructive', title: 'Session Error' });
    } finally {
      setIsStartingSession(false);
    }
  }, [appUser, setAppUser, groupId, selectedIds, router, toast, appliedFilters]);

  const handleResetFilters = () => {
    const empty = {
        name: '', phone: '', location: '', stayingWith: '', chantingRounds: '', enablerInTouchWith: '',
        callStatus: '', contactSources: [] as string[], event: '', callerName: '', callDateFrom: '', callDateTo: '',
    };
    setSearchFilters(empty);
    setAppliedFilters(empty);
    setLastDocId(null);
    setHasMore(false);
  };

  const handleSearch = () => {
    setAppliedFilters(searchFilters);
    setLastDocId(null);
    setHasMore(false);
  };

  const handleBulkDelete = async () => {
    if (!appUser || selectedIds.size === 0) return;
    await deletePeople(Array.from(selectedIds), appUser);
    toast({ title: 'Contacts Deleted' });
    setSelectedIds(new Set());
    fetchData();
  };

  const handleBulkAddToGroup = async (targetGroupId: string) => {
    if (!appUser || selectedIds.size === 0) return;
    await addPeopleToGroup(targetGroupId, Array.from(selectedIds), appUser);
    toast({ title: 'Added to Group' });
    setSelectedIds(new Set());
  };

  const handleBulkAssignEnabler = async (enabler: AppUser) => {
    if (!appUser || selectedIds.size === 0) return;
    await assignEnablerToPeople(Array.from(selectedIds), enabler, appUser);
    toast({ title: 'Enabler Assigned' });
    setSelectedIds(new Set());
    fetchData();
  };

  const handleExportExcel = async () => {
    if (!group || !appUser) return;
    
    toast({ title: "Preparing Excel...", description: "Fetching complete data for export." });
    
    try {
        const { people: allMembers } = await getPeople(appUser, { groupId, ignoreLimit: true });
        await exportContactsToExcel(allMembers, `${group.name}_Members`);
        toast({ title: "Export Ready", description: "Excel file has been downloaded." });
    } catch (e) {
        toast({ variant: 'destructive', title: "Export Failed" });
    }
  };

  const handleImportMembers = async () => {
    if (!importPhones.trim() || !appUser) return;
    
    setIsImporting(true);
    const phones = importPhones.split(/[\n,]/).map(p => p.trim()).filter(p => p.length >= 10);
    
    try {
        const result = await addPeopleToGroupByPhone(groupId, phones, { id: appUser.id, name: appUser.name, role: appUser.role });
        toast({ 
            title: "Import Complete", 
            description: `Added ${result.addedCount} members. Found ${result.existingCount} already in group. ${result.notFoundCount} numbers not found in database.`
        });
        setImportPhones('');
        setIsImportDialogOpen(false);
        fetchData(undefined, true);
    } catch (e) {
        toast({ variant: 'destructive', title: "Import Failed" });
    } finally {
        setIsImporting(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!group || !appUser) return;
    try {
      await deleteGroupSvc(group.id, { id: appUser.id, name: appUser.name, role: appUser.role });
      toast({ title: "Group Deleted" });
      router.push('/contacts');
    } catch (e) {
      toast({ variant: "destructive", title: "Error deleting group" });
    }
  };

  if (isLoading && !group) return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (!group) return null;

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
        <AppSidebar />
        <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
            <header className="sticky top-0 z-30 flex h-auto flex-col sm:flex-row sm:items-center justify-between gap-4 border-b bg-background/95 backdrop-blur px-4 py-4 sm:px-6">
                <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] leading-none mb-1">Outreach List</span>
                    <h1 className="font-black text-xl sm:text-2xl md:text-3xl leading-none truncate">Group Dashboard</h1>
                    <p className="text-[9px] font-black text-primary/70 uppercase tracking-[0.15em] mt-1.5 leading-none truncate">Managing {group.name}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <Button variant="outline" size="sm" onClick={() => router.back()} className="h-9 sm:h-11 px-3 sm:px-5 font-bold border-2 rounded-xl text-[10px] sm:text-sm">
                        <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-2" /> <span className="hidden xs:inline">Back</span>
                    </Button>
                    {isPrivileged && (
                      <Button size="sm" onClick={() => setIsGroupEditDialogOpen(true)} className="h-9 sm:h-11 px-3 sm:px-5 bg-accent/10 text-accent-foreground border-accent/20 hover:bg-accent/20 font-black border-2 rounded-xl uppercase tracking-tight text-[9px] sm:text-[10px]">
                        <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-2" /> <span className="hidden xs:inline">Edit Details</span>
                      </Button>
                    )}
                    <Button size="sm" onClick={() => { setEditingPerson(undefined); setIsPersonDialogOpen(true); }} className="h-9 sm:h-11 px-3 sm:px-5 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 font-bold border-2 rounded-xl text-[10px] sm:text-sm">
                        <PlusCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-2" /> <span className="hidden xs:inline">Add Member</span>
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" className="h-9 sm:h-11 px-3 sm:px-5 font-bold border-2 rounded-xl text-[10px] sm:text-sm">
                                <Wrench className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-2" /> <span className="hidden xs:inline">List Tools</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuItem onSelect={() => setIsQRDialogOpen(true)}>
                                <QrCode className="mr-2 h-4 w-4" /> Outreach QR
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setIsImportDialogOpen(true)}>
                                <Upload className="mr-2 h-4 w-4" /> Import by Phone
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={handleExportExcel}>
                                <Download className="mr-2 h-4 w-4" /> Export Members
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={(e) => e.preventDefault()}>
                                        <Trash2 className="mr-2 h-4 w-4" /> Delete Group
                                    </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Delete Group?</AlertDialogTitle>
                                        <AlertDialogDescription>This will permanently remove the group '{group.name}'. Contact records will not be deleted.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleDeleteGroup} className="bg-destructive">Delete</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            <main className="flex-1 p-4 sm:p-6 space-y-6">
                <div 
                  className="relative h-48 sm:h-72 w-full rounded-3xl sm:rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white/10 group/banner cursor-pointer"
                  onClick={() => group.photoUrl && setIsPhotoPreviewOpen(true)}
                >
                    {group.photoUrl ? (
                        <>
                          <Image src={group.photoUrl} alt={group.name} fill className="object-cover transition-transform duration-500 group-hover/banner:scale-105" priority />
                          <div className="absolute inset-0 bg-black/0 group-hover/banner:bg-black/20 transition-colors flex items-center justify-center">
                              <Maximize2 className="text-white opacity-0 group-hover/banner:opacity-100 h-8 w-8 sm:h-10 sm:w-10 drop-shadow-lg transition-opacity" />
                          </div>
                        </>
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-[#3f51b5] to-[#1a237e] flex items-center justify-center">
                            <UsersRound className="h-16 w-16 sm:h-24 sm:w-24 text-white/20" />
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 sm:p-10 text-white pointer-events-none">
                        <h2 className="text-2xl sm:text-5xl font-black tracking-tighter drop-shadow-lg leading-tight mb-2 truncate max-w-full">
                            {group.name}
                        </h2>
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                            <div className="space-y-1 sm:space-y-2">
                                <p className="text-[10px] sm:text-sm font-medium opacity-90 drop-shadow-md max-w-xl line-clamp-2">
                                    {group.description || "Active community members and outreach leads."}
                                </p>
                                <div className="flex items-center gap-2 text-[8px] sm:text-[10px] uppercase font-black tracking-widest text-white/60">
                                    <User className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                    Owner: {group.createdByName || 'System'}
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge className="bg-white/20 hover:bg-white/30 backdrop-blur-xl border-none text-white px-3 py-1 sm:px-5 sm:py-2 rounded-full font-black text-[10px] sm:text-base w-fit shrink-0">
                                    <Users className="h-3.5 w-3.5 sm:h-5 sm:w-5 mr-1.5 sm:mr-2" />
                                    {totalCount || members.length} Members
                                </Badge>
                            </div>
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="members" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 h-auto p-1 bg-muted/50 rounded-2xl gap-1 sm:gap-2">
                        <TabsTrigger value="members" className="py-2.5 sm:py-4 font-black uppercase tracking-widest text-[9px] sm:text-xs rounded-xl data-[state=active]:shadow-lg">
                            <UsersRound className="h-3.5 w-3.5 sm:h-5 sm:w-5 mr-1.5 sm:mr-3" /> Members
                        </TabsTrigger>
                        <TabsTrigger value="attendance" className="py-2.5 sm:py-4 font-black uppercase tracking-widest text-[9px] sm:text-xs rounded-xl data-[state=active]:shadow-lg" onClick={fetchAttendance}>
                            <CalendarCheck className="h-3.5 w-3.5 sm:h-5 sm:w-5 mr-1.5 sm:mr-3" /> Attendance
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="members" className="mt-6 sm:mt-8 space-y-6">
                        <div className="space-y-4">
                            <Collapsible className="w-full">
                                <CollapsibleTrigger asChild>
                                    <Button variant="outline" className="w-full justify-start font-black border-dashed h-12 text-sm border-2 hover:bg-muted/50">
                                        <SlidersHorizontal className="mr-3 h-5 w-5" />
                                        ADVANCED GROUP MEMBER FILTER
                                    </Button>
                                </CollapsibleTrigger>
                                <CollapsibleContent className="mt-4 p-6 border rounded-xl bg-slate-900 text-white shadow-2xl space-y-6 animate-in fade-in slide-in-from-top-2">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Name</Label>
                                            <Input placeholder="Search name..." className="bg-white/5 border-white/10 text-white" value={searchFilters.name} onChange={e => setSearchFilters(prev => ({...prev, name: e.target.value}))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Phone</Label>
                                            <Input placeholder="10-digit number..." className="bg-white/5 border-white/10 text-white" value={searchFilters.phone} onChange={e => setSearchFilters(prev => ({...prev, phone: e.target.value}))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Location</Label>
                                            <Input placeholder="Search location..." className="bg-white/5 border-white/10 text-white" value={searchFilters.location} onChange={e => setSearchFilters(prev => ({...prev, location: e.target.value}))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Event Name (History)</Label>
                                            <Input placeholder="e.g. Sunday Feast..." className="bg-white/5 border-white/10 text-white" value={searchFilters.event} onChange={e => setSearchFilters(prev => ({...prev, event: e.target.value}))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Caller Name (History)</Label>
                                            <Input placeholder="Who logged the call?..." className="bg-white/5 border-white/10 text-white" value={searchFilters.callerName} onChange={e => setSearchFilters(prev => ({...prev, callerName: e.target.value}))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Call Date From</Label>
                                            <Input type="date" className="bg-white/5 border-white/10 text-white" value={searchFilters.callDateFrom} onChange={e => setSearchFilters(prev => ({...prev, callDateFrom: e.target.value}))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Call Date To</Label>
                                            <Input type="date" className="bg-white/5 border-white/10 text-white" value={searchFilters.callDateTo} onChange={e => setSearchFilters(prev => ({...prev, callDateTo: e.target.value}))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Staying With</Label>
                                            <Select value={searchFilters.stayingWith} onValueChange={v => setSearchFilters(prev => ({...prev, stayingWith: v}))}>
                                                <SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue placeholder="Staying with..." /></SelectTrigger>
                                                <SelectContent>
                                                    {stayingWithOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Chanting Rounds</Label>
                                            <Select value={searchFilters.chantingRounds} onValueChange={v => setSearchFilters(prev => ({...prev, chantingRounds: v}))}>
                                                <SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue placeholder="Chanting rounds..." /></SelectTrigger>
                                                <SelectContent>
                                                    {Array.from({length: 17}, (_, i) => i).map(r => <SelectItem key={r} value={String(r)}>{r}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Primary Enabler</Label>
                                            <Select value={searchFilters.enablerInTouchWith} onValueChange={v => setSearchFilters(prev => ({...prev, enablerInTouchWith: v}))}>
                                                <SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue placeholder="Enabler..." /></SelectTrigger>
                                                <SelectContent>
                                                    {enablerOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Call Status</Label>
                                            <Select value={searchFilters.callStatus} onValueChange={v => setSearchFilters(prev => ({...prev, callStatus: v}))}>
                                                <SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue placeholder="Call status..." /></SelectTrigger>
                                                <SelectContent>
                                                    {callStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Sources</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline" className="w-full justify-between font-bold h-10 px-3 py-2 text-left bg-orange-500 hover:bg-orange-600 text-black border-none">
                                                        <span className="truncate">{searchFilters.contactSources.length > 0 ? `${searchFilters.contactSources.length} selected` : "Sources..."}</span>
                                                        <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-[240px] p-0" align="start">
                                                    <div className="p-2 max-h-[300px] overflow-y-auto">
                                                        {contactSourceOptions.map((o) => (
                                                            <div key={o} className="flex items-center space-x-2 p-2 hover:bg-muted rounded-md cursor-pointer" onClick={() => {
                                                                const next = searchFilters.contactSources.includes(o) ? searchFilters.contactSources.filter(s => s !== o) : [...searchFilters.contactSources, o];
                                                                setSearchFilters(prev => ({...prev, contactSources: next}));
                                                            }}>
                                                                <Checkbox checked={searchFilters.contactSources.includes(o)} onCheckedChange={() => {}} />
                                                                <span className="text-sm font-medium">{o}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                                        <Button variant="ghost" onClick={handleResetFilters} className="text-white hover:bg-white/10 text-[10px] uppercase font-bold">Reset</Button>
                                        <Button size="sm" onClick={handleSearch} className="bg-primary hover:bg-primary/90 text-white font-black px-6 sm:px-8 rounded-xl text-[10px] uppercase">Apply Search</Button>
                                    </div>
                                </CollapsibleContent>
                            </Collapsible>
                            <div className="flex items-center justify-center gap-3">
                                <Button variant="outline" onClick={() => setIsGalleryOpen(true)} className="h-11 px-10 font-black uppercase tracking-widest">
                                    <LayoutGrid className="mr-3 h-5 w-5" /> Gallery View
                                </Button>
                            </div>
                        </div>

                        {selectedIds.size > 0 && (
                        <div className="flex flex-col sm:flex-row items-center gap-4 p-3 bg-primary rounded-xl border sticky top-16 z-20 shadow-2xl animate-in fade-in slide-in-from-top-4">
                            <div className="flex items-center gap-2 mr-auto">
                                <Badge variant="secondary" className="px-3 py-1 text-sm font-black bg-white/20 text-white border-none">
                                    {selectedIds.size} selected
                                </Badge>
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => setIsConfirmSessionDialogOpen(true)} className="h-9 font-bold bg-white/10 border-white/20 text-white hover:bg-white/20">
                                    <PhoneCall className="mr-2 h-4 w-4" /> Start Session
                                </Button>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" size="sm" className="h-9 font-bold bg-white/10 border-white/20 text-white">
                                            Group
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="max-h-80 overflow-y-auto">
                                        {allStaticGroups.map(g => (
                                            <DropdownMenuItem key={g.id} onSelect={() => handleBulkAddToGroup(g.id)}>
                                                {g.name}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <Button variant="outline" size="sm" onClick={() => setIsAssignEnablerDialogOpen(true)} className="h-9 font-bold bg-white/10 border-white/20 text-white">
                                    Enabler
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setIsAssignCoEnablerDialogOpen(true)} className="h-9 font-bold bg-white/10 border-white/20 text-white">
                                    Co-Enabler
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setIsUpdateSourceDialogOpen(true)} className="h-9 font-bold bg-white/10 border-white/20 text-white">
                                    Source
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive" size="sm" className="h-9 font-bold shadow-md">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete {selectedIds.size} contacts?</AlertDialogTitle>
                                            <AlertDialogDescription>This action cannot be undone and will move records to the Recycle Bin.</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive">Delete All</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                                <Button variant="ghost" size="icon" onClick={() => setSelectedIds(new Set())} className="h-9 w-9 text-white"><X className="h-4 w-4" /></Button>
                            </div>
                        </div>
                        )}

                        <PersonTable 
                            people={members} 
                            onEdit={p => { setEditingPerson(p); setIsPersonDialogOpen(true); }} 
                            onDelete={id => deletePerson(id, appUser!).then(() => fetchData(undefined, true))} 
                            onStartCall={p => { 
                                const pausedSession = { event: 'Individual Call', peopleIds: [p.id], currentIndex: 0 };
                                updateUser(appUser!.id, { pausedCallingSession: pausedSession }).then(() => {
                                    setAppUser(prev => prev ? {...prev, pausedCallingSession: pausedSession} : null);
                                    router.push('/session');
                                });
                            }}
                            selectedIds={selectedIds}
                            setSelectedIds={setSelectedIds}
                            isSelectionActive={selectedIds.size > 0}
                            showEnablerColumn={true}
                            navigationContext={{ groupId, scope: 'all' }}
                            totalCount={totalCount}
                            onSelectAllGlobal={handleSelectAllGlobal}
                            isSelectingAll={isSelectingAll}
                            isLoading={isLoadingMembers}
                        />

                        {hasMore && !isLoadingMembers && (
                            <div className="mt-6 flex justify-center pb-12">
                                <Button 
                                    onClick={() => fetchData(lastDocId || undefined)} 
                                    disabled={isLoadingMore}
                                    variant="outline"
                                    className="font-black px-10 h-12 border-primary/20 hover:border-primary/50 rounded-2xl"
                                >
                                    {isLoadingMore ? (
                                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading members...</>
                                    ) : (
                                        <>Load More Members</>
                                    )}
                                </Button>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="attendance" className="mt-6 sm:mt-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                            {isAttendanceLoading ? (
                                [...Array(6)].map((_, i) => <div key={i} className="h-40 rounded-[2rem] bg-muted animate-pulse" />)
                            ) : attendanceRecords.length > 0 ? (
                                attendanceRecords.map(record => (
                                    <div key={record.date} className="p-6 sm:p-8 border rounded-3xl sm:rounded-[2.5rem] bg-card hover:shadow-2xl transition-all border-primary/10">
                                        <div className="flex items-center justify-between mb-4 sm:mb-6">
                                            <div className="bg-primary/10 p-2.5 sm:p-3 rounded-2xl">
                                                <CalendarCheck className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                                            </div>
                                            <Badge variant="outline" className="font-black text-[9px] sm:text-[10px] uppercase px-2.5 py-1 rounded-full">{format(new Date(record.date), 'PPPP')}</Badge>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-3xl sm:text-4xl font-black tracking-tighter text-primary">{record.memberCount}</p>
                                            <p className="text-[10px] sm:text-[11px] font-bold uppercase text-muted-foreground tracking-widest">Members Attended</p>
                                        </div>
                                        <Button 
                                            variant="ghost" 
                                            className="w-full mt-4 sm:mt-6 text-[9px] sm:text-[10px] font-black uppercase tracking-widest hover:bg-primary/5 h-9 sm:h-10 rounded-xl" 
                                            onClick={() => handleViewAttendanceMembers(record)}
                                        >
                                            View Member List
                                        </Button>
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-full py-24 text-center space-y-6">
                                    <div className="bg-muted p-6 rounded-full w-fit mx-auto">
                                        <CalendarCheck className="h-16 w-16 text-muted-foreground opacity-20" />
                                    </div>
                                    <p className="text-sm font-medium text-muted-foreground">No attendance records found for this group yet.</p>
                                    <Button variant="outline" className="rounded-2xl px-8 h-12 font-bold" onClick={() => setIsQRDialogOpen(true)}>
                                        <QrCode className="mr-2 h-5 w-5" /> Share Attendance QR
                                    </Button>
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </main>
        </div>

        <Dialog open={!!viewingAttendanceRecord} onOpenChange={(open) => !open && setViewingAttendanceRecord(null)}>
            <DialogContent className="sm:max-w-2xl rounded-3xl p-0 overflow-hidden max-h-[85vh] h-[80vh] sm:h-auto flex flex-col">
                <DialogHeader className="p-4 sm:p-6 border-b bg-muted/30 shrink-0">
                    <div className="flex items-center justify-between">
                        <div>
                            <DialogTitle className="text-lg sm:text-xl font-black">Attended Members</DialogTitle>
                            <DialogDescription className="text-[10px] sm:text-xs font-bold text-primary uppercase tracking-widest mt-1">
                                {viewingAttendanceRecord && format(new Date(viewingAttendanceRecord.date), 'PPPP')}
                            </DialogDescription>
                        </div>
                        <Badge variant="secondary" className="font-black px-2.5 h-6 sm:h-7 bg-primary/10 text-primary border-none text-[9px] sm:text-[10px]">
                            {viewingAttendanceRecord?.memberCount} Present
                        </Badge>
                    </div>
                </DialogHeader>
                
                <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                    {isViewingAttendanceLoading ? (
                        <div className="flex flex-col items-center justify-center p-12 space-y-4">
                            <Loader2 className="h-10 w-10 animate-spin text-primary opacity-20" />
                            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Loading Profiles...</p>
                        </div>
                    ) : (
                        <ScrollArea className="flex-1 h-full">
                            <div className="p-3 sm:p-4 space-y-2">
                                {attendanceMembers.map((person, idx) => (
                                    <div key={person.id} className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-card border border-primary/5 hover:border-primary/20 transition-all group">
                                        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                            <div className="font-mono text-[9px] text-muted-foreground/50 w-3 hidden xs:block">{idx + 1}</div>
                                            <Avatar className="h-10 w-10 sm:h-12 sm:w-12 border-2 border-background shadow-md shrink-0">
                                                <AvatarImage src={person.photoUrl} alt={person.fullName} className="object-cover" />
                                                <AvatarFallback className="font-black bg-primary/10 text-primary text-xs">{person.fullName.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <p className="font-black text-xs sm:text-sm truncate">{person.fullName}</p>
                                                    {person.verifiedByFg === 'Yes' && <BadgeCheck className="h-3 w-3 text-blue-500 shrink-0" />}
                                                </div>
                                                <p className="text-[9px] sm:text-[10px] font-bold text-muted-foreground">{person.phone}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-2">
                                            <Button size="icon" variant="ghost" className="h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-primary/10 text-primary" onClick={() => window.open(`tel:${person.phone}`)}>
                                                <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                            </Button>
                                            <Button size="sm" variant="outline" className="rounded-xl font-bold text-[9px] sm:text-[10px] h-7 sm:h-8 px-2.5 sm:px-3" onClick={() => {
                                                setViewingAttendanceRecord(null);
                                                router.push(`/contacts/${person.id}?groupId=${groupId}&scope=all`);
                                            }}>
                                                Profile
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {attendanceMembers.length === 0 && (
                                    <div className="py-12 text-center text-muted-foreground text-sm italic">
                                        No member details could be loaded.
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                    )}
                </div>
                
                <DialogFooter className="p-3 sm:p-4 border-t bg-muted/10 shrink-0">
                    <Button variant="ghost" className="w-full font-black uppercase tracking-widest text-[9px] sm:text-[10px]" onClick={() => setViewingAttendanceRecord(null)}>
                        Close List
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <ConfirmSessionDialog isOpen={isConfirmSessionDialogOpen} setIsOpen={setIsConfirmSessionDialogOpen} onStartSession={handleStartSession} onResumeSession={() => router.push('/session')} singlePersonName={group.name} totalCount={selectedIds.size || (totalCount || 0)} pausedSession={appUser?.pausedCallingSession} />
        <CreateUpdatePersonDialog isOpen={isPersonDialogOpen} setIsOpen={setIsPersonDialogOpen} onSave={async d => { const r = editingPerson ? await updatePerson(editingPerson.id, d, appUser!) : await createPerson(d, appUser!); if (r.success) fetchData(undefined, true); return r; }} person={editingPerson} allPeople={members} />
        <AssignEnablerDialog isOpen={isAssignEnablerDialogOpen} setIsOpen={setIsAssignEnablerDialogOpen} onSave={handleBulkAssignEnabler} peopleCount={members.length} />
        <AssignCoEnablerDialog 
          isOpen={isAssignCoEnablerDialogOpen} 
          setIsOpen={setIsAssignCoEnablerDialogOpen} 
          onSave={async (u) => { 
            await assignCoEnablerToPeople(Array.from(selectedIds), u, appUser!); 
            fetchData(undefined, true); 
            setSelectedIds(new Set()); 
          }} 
          peopleCount={selectedIds.size} 
          selectedPersonIds={Array.from(selectedIds)} 
        />
        <UpdateContactSourceDialog isOpen={isUpdateSourceDialogOpen} setIsOpen={setIsUpdateSourceDialogOpen} onSave={async (s) => { await updatePeopleContactSource(Array.from(selectedIds), s, appUser!); fetchData(undefined, true); setSelectedIds(new Set()); }} peopleCount={selectedIds.size} />
        <FreshLeadQRDialog isOpen={isQRDialogOpen} setIsOpen={setIsQRDialogOpen} groupId={groupId} />
        <CreateUpdateGroupDialog isOpen={isGroupEditDialogOpen} setIsOpen={setIsGroupEditDialogOpen} group={group} onSave={async (d) => { await updateGroupSvc(group.id, d, appUser!); fetchData(undefined, true); }} />
        <ContactGalleryDialog isOpen={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} people={members} />

        <Dialog open={isPhotoPreviewOpen} onOpenChange={setIsPhotoPreviewOpen}>
            <DialogContent className="max-w-4xl p-0 overflow-hidden bg-transparent border-none flex items-center justify-center">
                <DialogHeader className="sr-only">
                    <DialogTitle>Group Photo Preview</DialogTitle>
                </DialogHeader>
                <div className="relative group">
                    {group.photoUrl && (
                        <img src={group.photoUrl} alt={group.name} className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl" />
                    )}
                    <Button variant="secondary" size="icon" className="absolute top-4 right-4 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setIsPhotoPreviewOpen(false)}><X className="h-4 w-4" /></Button>
                </div>
            </DialogContent>
        </Dialog>

        <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
            <DialogContent className="sm:max-w-lg rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="font-black">Import Group Members</DialogTitle>
                    <DialogDescription>Paste 10-digit phone numbers separated by new lines or commas.</DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <Label htmlFor="import-phones" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2 block">Phone Numbers</Label>
                    <Textarea id="import-phones" placeholder="9876543210&#10;8877665544" className="min-h-[200px] font-mono text-sm rounded-xl" value={importPhones} onChange={(e) => setImportPhones(e.target.value)} />
                </div>
                <DialogFooter>
                    <Button variant="outline" className="rounded-xl" onClick={() => setIsImportDialogOpen(false)}>Cancel</Button>
                    <Button className="rounded-xl" onClick={handleImportMembers} disabled={isImporting || !importPhones.trim()}>
                        {isImporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                        Start Import
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
}
