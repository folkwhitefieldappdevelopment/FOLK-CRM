
"use client";

import * as React from "react";
import { useSearchParams } from 'next/navigation';
import {
  PlusCircle,
  Loader2,
  X,
  SlidersHorizontal,
  Trash2,
  RefreshCw,
  Search,
  Tag,
  PhoneCall,
  UsersRound,
  ChevronDown,
  LayoutGrid,
  Download,
  Upload,
  FileSpreadsheet,
  Layers,
  Filter,
  Copy,
  Plus,
  UserPlus,
} from "lucide-react";
import type { Person, Group, AppUser } from "@/lib/types";
import { callStatuses } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { AppSidebar } from "@/components/app-sidebar";
import { PageHeader } from "@/components/page-header";
import { PersonTable } from "@/components/person-table";
import { Input } from "@/components/ui/input";
import { CreateUpdatePersonDialog } from "@/components/create-update-person-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  getPeople,
  createPerson,
  updatePerson,
  deletePerson,
  deletePeople,
  assignEnablerToPeople,
  assignCoEnablerToPeople,
  updatePeopleContactSource,
  importPeople,
} from '@/services/people-service';
import { 
  createGroup, 
  addPeopleToGroup, 
  deleteGroup, 
  updateGroup as updateGroupSvc, 
  getStaticGroups,
} from "@/services/groups-service";
import { getUsers, updateUser } from "@/services/user-service";
import { trackSessionStart } from "@/services/session-history-service";
import { 
  getContactSources, 
  getStayingWithOptions, 
  getEnablers,
  type EnablerOption 
} from "@/services/settings-service";
import { useAuth } from "@/contexts/auth-context";
import { CreateUpdateGroupDialog } from "@/components/create-update-group-dialog";
import { DuplicateCleanupDialog } from "@/components/duplicate-cleanup-dialog";
import { useRouter } from 'next/navigation';
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GroupCard } from "@/components/group-card";
import { generateDynamicGroups } from "@/lib/dynamic-groups";
import { ConfirmSessionDialog } from '@/components/confirm-session-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AssignEnablerDialog } from "@/components/assign-enabler-dialog";
import { AssignCoEnablerDialog } from "@/components/assign-helper-dialog";
import { UpdateContactSourceDialog } from "@/components/update-contact-source-dialog";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import * as XLSX from 'xlsx';
import { ContactGalleryDialog } from "@/components/contact-gallery-dialog";
import { exportContactsToExcel, downloadImportTemplate } from "@/services/import-export-service";
import { AddContactMethodDialog } from "@/components/add-contact-method-dialog";
import { FreshLeadQRDialog } from "@/components/fresh-lead-qr-dialog";
import { GroupCardSkeleton } from "@/components/skeleton-loaders";

const ContactsPageComponent = () => {
  const { toast } = useToast();
  const { appUser, setAppUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const isPrivileged = React.useMemo(() => {
    return appUser?.role.includes('Admin') || appUser?.role.includes('Folk Guide');
  }, [appUser]);

  const [activeTab, setActiveTab] = React.useState('my-contacts');
  
  // Contacts State
  const [people, setPeople] = React.useState<Person[]>([]);
  const [totalCount, setTotalCount] = React.useState<number | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);
  const [lastDocId, setLastDocId] = React.useState<string | null>(null);
  const [hasMore, setHasMore] = React.useState(false);
  
  // Groups State
  const [myGroups, setMyGroups] = React.useState<Group[]>([]);
  const [othersGroups, setOthersGroups] = React.useState<Group[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = React.useState(false);
  const [searchTermGroups, setSearchTermGroups] = React.useState('');
  const [enablerFilterGroups, setEnablerFilterGroups] = React.useState('all');

  // Common UI State
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [isSelectingAll, setIsSelectingAll] = React.useState(false);
  const [isAddMethodDialogOpen, setIsAddMethodDialogOpen] = React.useState(false);
  const [isPersonDialogOpen, setIsPersonDialogOpen] = React.useState(false);
  const [isQRDialogOpen, setIsQRDialogOpen] = React.useState(false);
  const [isGroupDialogOpen, setIsGroupDialogOpen] = React.useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = React.useState(false);
  const [isDuplicatesOpen, setIsDuplicatesOpen] = React.useState(false);
  const [editingPerson, setEditingPerson] = React.useState<Person | undefined>(undefined);
  const [editingGroup, setEditingGroup] = React.useState<Group | undefined>(undefined);

  const [personToCall, setPersonToCall] = React.useState<Person | null>(null);
  const [groupToCall, setGroupToCall] = React.useState<Group | null>(null);
  const [isConfirmSessionDialogOpen, setIsConfirmSessionDialogOpen] = React.useState(false);

  const [isAssignEnablerDialogOpen, setIsAssignEnablerDialogOpen] = React.useState(false);
  const [isAssignCoEnablerDialogOpen, setIsAssignCoEnablerDialogOpen] = React.useState(false);
  const [isUpdateSourceDialogOpen, setIsUpdateSourceDialogOpen] = React.useState(false);

  const [stayingWithOptions, setStayingWithOptions] = React.useState<string[]>([]);
  const [contactSourceOptions, setContactSourceOptions] = React.useState<string[]>([]);
  const [enablerOptions, setEnablerOptions] = React.useState<EnablerOption[]>([]);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [searchFilters, setSearchFilters] = React.useState({
    name: '', phone: '', location: '', stayingWith: '', chantingRounds: '', enablerInTouchWith: '',
    callStatus: '', contactSources: [] as string[], folkIdYear: '',
    event: '', callerName: '', callDateFrom: '', callDateTo: '',
  });
  const [appliedFilters, setAppliedFilters] = React.useState(searchFilters);

  React.useEffect(() => {
    const filters = {
      name: searchParams.get('name') || '',
      phone: searchParams.get('phone') || '',
      location: searchParams.get('location') || '',
      stayingWith: searchParams.get('stayingWith') || '',
      chantingRounds: searchParams.get('chantingRounds') || '',
      enablerInTouchWith: searchParams.get('enablerInTouchWith') || '',
      callStatus: searchParams.get('callStatus') || '',
      folkIdYear: searchParams.get('folkIdYear') || '',
      contactSources: searchParams.getAll('contactSources'),
      event: searchParams.get('event') || '',
      callerName: searchParams.get('callerName') || '',
      callDateFrom: searchParams.get('callDateFrom') || '',
      callDateTo: searchParams.get('callDateTo') || '',
    };
    
    const hasAnyFilter = Object.values(filters).some(v => v !== '' && (Array.isArray(v) ? v.length > 0 : true));
    
    if (hasAnyFilter) {
      setSearchFilters(prev => ({ ...prev, ...filters }));
      setAppliedFilters(prev => ({ ...prev, ...filters }));
      setLastDocId(null);
      setPeople([]);
      
      if (filters.folkIdYear && isPrivileged) {
          setActiveTab('all-contacts');
      }
    }
  }, [searchParams, isPrivileged]);

  const isGroupTab = activeTab === 'my-groups' || activeTab === 'all-groups';

  const fetchContacts = React.useCallback(async (lastId?: string, silent = false) => {
    if (!appUser?.id) return;
    
    if (!lastId && !silent) {
        setIsLoading(true);
        setPeople([]);
        setLastDocId(null);
        setTotalCount(null);
    } else if (lastId) {
        setIsLoadingMore(true);
    }
    
    try {
      const fetchScope = activeTab === 'all-contacts' ? 'all' : 'my';
      const result = await getPeople(appUser, { 
        scope: fetchScope, 
        filters: appliedFilters, 
        lastDocId: lastId 
      });
      
      setPeople(prev => lastId ? [...prev, ...result.people] : result.people);
      setLastDocId(result.lastDocId);
      setTotalCount(result.totalCount);
      setHasMore(result.lastDocId !== null);
    } catch (error) {
      console.error("Fetch contacts failed", error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [appUser, activeTab, appliedFilters]);

  const fetchGroups = React.useCallback(async () => {
    if (!appUser?.id) return;
    setIsLoadingGroups(true);

    try {
      const allStatic = await getStaticGroups(appUser);
      const peopleResult = await getPeople(appUser, { scope: 'all', ignoreLimit: true });
      const dynamicGroups = generateDynamicGroups(peopleResult.people);
      
      const myNameLower = (appUser.name || '').toLowerCase();

      // Ownership check
      const mineStatic = allStatic.filter(g => 
        g.createdBy === appUser.id || 
        (g.createdByName || '').toLowerCase() === myNameLower ||
        (g.sharedWithUserIds || []).includes(appUser.id)
      );

      const othersStatic = allStatic.filter(g => 
        g.createdBy !== appUser.id && 
        (g.createdByName || '').toLowerCase() !== myNameLower &&
        !(g.sharedWithUserIds || []).includes(appUser.id)
      );

      setMyGroups([...dynamicGroups, ...mineStatic]);
      setOthersGroups(othersStatic);

    } catch (e) {
      console.error("Fetch groups failed", e);
    } finally {
      setIsLoadingGroups(false);
    }
  }, [appUser]);

  React.useEffect(() => { 
    if (!appUser?.id) return;
    if (isGroupTab) fetchGroups();
    else fetchContacts();
  }, [fetchContacts, fetchGroups, isGroupTab, appUser?.id]);

  React.useEffect(() => { 
    if (appUser?.id) {
      getStayingWithOptions(appUser).then(setStayingWithOptions);
      getContactSources(appUser).then(setContactSourceOptions);
      getEnablers(appUser).then(setEnablerOptions);
    }
  }, [appUser?.id]);

  const handleTabChange = (value: string) => {
      setActiveTab(value);
      setLastDocId(null);
      setTotalCount(null);
      setPeople([]);
      setSelectedIds(new Set());
  };

  const handleAddClick = () => {
    setIsAddMethodDialogOpen(true);
  };

  const handleBulkDelete = async () => {
    if (!appUser || selectedIds.size === 0) return;
    await deletePeople(Array.from(selectedIds), appUser);
    toast({ title: 'Contacts Deleted' });
    setSelectedIds(new Set());
    fetchContacts(undefined, true);
  };

  const handleBulkAddToGroup = async (groupId: string) => {
    if (!appUser || selectedIds.size === 0) return;
    await addPeopleToGroup(groupId, Array.from(selectedIds), appUser);
    toast({ title: 'Added to Group' });
    setSelectedIds(new Set());
  };

  const filteredGroups = React.useMemo(() => {
    let groups = activeTab === 'my-groups' ? myGroups : othersGroups;
    
    if (searchTermGroups) {
      const lower = searchTermGroups.toLowerCase();
      groups = groups.filter(g => g.name.toLowerCase().includes(lower));
    }
    
    if (enablerFilterGroups !== 'all' && activeTab === 'all-groups') {
      const enablerId = enablerFilterGroups.split('::')[1];
      const enablerName = enablerFilterGroups.split('::')[0].toLowerCase();
      groups = groups.filter(g => g.createdBy === enablerId || (g.createdByName || '').toLowerCase() === enablerName);
    }
    
    return groups;
  }, [activeTab, myGroups, othersGroups, searchTermGroups, enablerFilterGroups]);

  const handleSelectAllGlobal = async () => {
    if (!appUser) return;
    setIsSelectingAll(true);
    try {
      const fetchScope = activeTab === 'all-contacts' ? 'all' : 'my';
      const result = await getPeople(appUser, { scope: fetchScope, filters: appliedFilters, ignoreLimit: true });
      setSelectedIds(new Set(result.people.map(p => p.id)));
      toast({ title: 'Selected All Matching' });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Failed' });
    } finally {
      setIsSelectingAll(false);
    }
  };

  const handleExportExcel = async () => {
    if (!appUser) return;
    toast({ title: "Exporting..." });
    try {
        const fetchScope = activeTab === 'all-contacts' ? 'all' : 'my';
        const { people: allMatching } = await getPeople(appUser, { scope: fetchScope, filters: appliedFilters, ignoreLimit: true });
        await exportContactsToExcel(allMatching, "SG_Contacts");
    } catch (e) { toast({ variant: 'destructive', title: "Export Failed" }); }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !appUser) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
        try {
            const bstr = evt.target?.result;
            const wb = XLSX.read(bstr, { type: 'binary' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            const data: any[] = XLSX.utils.sheet_to_json(ws);
            const mappedData = data.map(row => ({
                fullName: row['Full Name'] || row['fullName'],
                phone: String(row['Phone'] || row['phone'] || ''),
                age: Number(row['Age'] || row['age'] || 18),
                currentFolkStage: row['Current Folk Stage'] || row['currentFolkStage'],
                location: row['Location'] || row['location'],
                stayingWith: row['Staying With'] || row['stayingWith'],
                occupation: row['Occupation'] || row['occupation'],
                organisation: row['Organisation'] || row['organisation'],
                chantingStatus: Number(row['Chanting Rounds'] || row['chantingStatus'] || 0),
                sgRating: Number(row['SG Rating'] || row['sgRating'] || 0),
                contactSource: row['Contact Source'] ? row['Contact Source'].split(',').map((s:string) => s.trim()) : [],
                verifiedByFg: row['Verified by FG'] || 'No',
                folkId: row['Folk ID'] || 'NA'
            }));
            await importPeople(mappedData, appUser);
            toast({ title: "Import Finished" });
            fetchContacts(undefined, true);
        } catch (error) { toast({ variant: 'destructive', title: "Import Failed" }); }
    };
    reader.readAsBinaryString(file);
    if (e.target) e.target.value = '';
  };

  const handleResetFilters = () => {
    const empty = { name: '', phone: '', location: '', stayingWith: '', chantingRounds: '', enablerInTouchWith: '', callStatus: '', contactSources: [] as string[], folkIdYear: '', event: '', callerName: '', callDateFrom: '', callDateTo: '' };
    setSearchFilters(empty);
    setAppliedFilters(empty);
    setLastDocId(null);
    setPeople([]);
    router.replace('/contacts');
  };

  const handleStartSessionFromToolbar = React.useCallback(async (eventName: string) => {
    if (!appUser) return;
    let peopleForSession: Person[] = [];
    let assignedById = appUser.id;
    let assignedByName = appUser.name;

    if (personToCall) peopleForSession = [personToCall];
    else if (selectedIds.size > 0) {
        const { people: selectedPeople } = await getPeople(appUser, { personIds: Array.from(selectedIds), ignoreLimit: true });
        peopleForSession = selectedPeople;
    } else if (groupToCall) {
        const { people: groupMembers } = await getPeople(appUser, { groupId: groupToCall.id, ignoreLimit: true });
        peopleForSession = groupMembers;
        if (groupToCall.assignedBy) {
            assignedById = groupToCall.assignedBy;
            assignedByName = groupToCall.assignedByName || 'Assignor';
        }
    }
    
    if (peopleForSession.length === 0) return;

    const coEnablerIds = [...new Set(peopleForSession.map(p => p.coEnablerId).filter((id): id is string => !!id && id !== appUser.id))];
    const historyId = await trackSessionStart({ name: eventName, peopleIds: peopleForSession.map(p => p.id), assignedById, assignedByName, coEnablerIds }, appUser);
    const pausedSession = { event: eventName, peopleIds: peopleForSession.map(p => p.id), currentIndex: 0, assignedById, assignedByName, historyId, coEnablerIds };
    
    await updateUser(appUser.id, { pausedCallingSession: pausedSession });
    setAppUser(prev => prev ? {...prev, pausedCallingSession: pausedSession} : null);
    router.push('/session');
  }, [appUser, setAppUser, personToCall, groupToCall, selectedIds, router]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppSidebar />
      <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
          <PageHeader 
            title="FOLK CRM" 
            description={totalCount !== null ? `Managing ${totalCount} Boy outreach lists.` : "Manage your Boy outreach lists."}
          >
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-1">
                <Button variant="outline" size="sm" onClick={() => isGroupTab ? fetchGroups() : fetchContacts(undefined, true)} disabled={isLoading || isLoadingGroups} className="h-9 font-bold px-2.5 rounded-xl border-2">
                    <RefreshCw className={cn("h-4 w-4 sm:mr-2", (isLoading || isLoadingGroups) && "animate-spin")} /> 
                    <span className="hidden sm:inline">Refresh</span>
                </Button>
                
                <Button variant="outline" size="sm" onClick={() => setIsDuplicatesOpen(true)} className="h-9 font-bold px-2.5 rounded-xl border-2">
                    <span className="hidden sm:inline">Duplicates</span>
                    <span className="sm:hidden">Dups</span>
                </Button>

                {!isGroupTab && (
                  <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="h-9 font-bold px-2.5 rounded-xl border-2"><FileSpreadsheet className="h-4 w-4 sm:mr-2" /> <span className="hidden sm:inline">Data</span></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4" /> Import Excel</DropdownMenuItem>
                          <DropdownMenuItem onSelect={handleExportExcel}><Download className="mr-2 h-4 w-4" /> Export Excel</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={downloadImportTemplate}><Layers className="mr-2 h-4 w-4" /> Import Template</DropdownMenuItem>
                      </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <Button size="icon" onClick={handleAddClick} className="h-9 w-9 bg-primary hover:bg-primary/90 rounded-full shadow-lg ml-2"><Plus className="h-5 w-5" /></Button>
            </div>
            <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx, .xls, .csv" onChange={handleImportExcel} />
          </PageHeader>
          <main className="flex-1 p-4 sm:px-6 space-y-6">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                <TabsList className="mb-6 grid w-full grid-cols-2 md:grid-cols-4 h-auto p-1 bg-muted/50 gap-1 rounded-xl">
                    <TabsTrigger value="my-contacts" className="py-2 text-[10px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-white">Contacts (Mine)</TabsTrigger>
                    {isPrivileged && <TabsTrigger value="all-contacts" className="py-2 text-[10px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-white">Contacts (All)</TabsTrigger>}
                    <TabsTrigger value="my-groups" className="py-2 text-[10px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-white">My Groups</TabsTrigger>
                    {isPrivileged && <TabsTrigger value="all-groups" className="py-2 text-[10px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-white">All Groups</TabsTrigger>}
                </TabsList>
                {!isGroupTab && (
                    <div className="space-y-4">
                        {(appliedFilters.folkIdYear || appliedFilters.name || appliedFilters.phone) && (
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            {appliedFilters.folkIdYear && <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 py-1.5 px-3">Year: {appliedFilters.folkIdYear} <Button variant="ghost" size="icon" className="h-3 w-3 ml-2 p-0" onClick={() => { setAppliedFilters(p => ({...p, folkIdYear: ''})); router.replace('/contacts'); }}><X className="h-2 w-2" /></Button></Badge>}
                            {appliedFilters.name && <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 py-1.5 px-3">Name: {appliedFilters.name} <Button variant="ghost" size="icon" className="h-3 w-3 ml-2 p-0" onClick={() => setAppliedFilters(p => ({...p, name: ''}))}><X className="h-2 w-2" /></Button></Badge>}
                            {appliedFilters.phone && <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 py-1.5 px-3">Phone: {appliedFilters.phone} <Button variant="ghost" size="icon" className="h-3 w-3 ml-2 p-0" onClick={() => setAppliedFilters(p => ({...p, phone: ''}))}><X className="h-2 w-2" /></Button></Badge>}
                            <Button variant="ghost" size="sm" onClick={handleResetFilters} className="text-xs font-bold text-muted-foreground h-7">Clear All</Button>
                          </div>
                        )}
                        <Collapsible className="w-full" defaultOpen={false}>
                            <CollapsibleTrigger asChild><Button variant="outline" className="w-full justify-start font-black border-dashed h-12 text-sm border-2"><SlidersHorizontal className="mr-3 h-5 w-5" /> ADVANCED CONTACT SEARCH</Button></CollapsibleTrigger>
                            <CollapsibleContent className="mt-4 p-6 border-2 rounded-2xl bg-slate-900/10 dark:bg-slate-900/80 space-y-8 animate-in fade-in slide-in-from-top-2">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-6">
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Name</Label>
                                        <Input placeholder="Search name..." className="bg-background border-2 h-11" value={searchFilters.name} onChange={e => setSearchFilters(prev => ({...prev, name: e.target.value}))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Phone</Label>
                                        <Input placeholder="10-digit number..." className="bg-background border-2 h-11" value={searchFilters.phone} onChange={e => setSearchFilters(prev => ({...prev, phone: e.target.value}))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Location</Label>
                                        <Input placeholder="Search location..." className="bg-background border-2 h-11" value={searchFilters.location} onChange={e => setSearchFilters(prev => ({...prev, location: e.target.value}))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Event Name (History)</Label>
                                        <Input placeholder="e.g. Sunday Feast..." className="bg-background border-2 h-11" value={searchFilters.event} onChange={e => setSearchFilters(prev => ({...prev, event: e.target.value}))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Caller Name (History)</Label>
                                        <Input placeholder="Who logged the call?..." className="bg-background border-2 h-11" value={searchFilters.callerName} onChange={e => setSearchFilters(prev => ({...prev, callerName: e.target.value}))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Call Date From</Label>
                                        <Input type="date" className="bg-background border-2 h-11" value={searchFilters.callDateFrom} onChange={e => setSearchFilters(prev => ({...prev, callDateFrom: e.target.value}))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Call Date To</Label>
                                        <Input type="date" className="bg-background border-2 h-11" value={searchFilters.callDateTo} onChange={e => setSearchFilters(prev => ({...prev, callDateTo: e.target.value}))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Staying With</Label>
                                        <Select value={searchFilters.stayingWith} onValueChange={v => setSearchFilters(prev => ({...prev, stayingWith: v}))}>
                                            <SelectTrigger className="bg-background border-2 h-11"><SelectValue placeholder="Staying with..." /></SelectTrigger>
                                            <SelectContent>
                                                {stayingWithOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Chanting Rounds</Label>
                                        <Select value={searchFilters.chantingRounds} onValueChange={v => setSearchFilters(prev => ({...prev, chantingRounds: v}))}>
                                            <SelectTrigger className="bg-background border-2 h-11"><SelectValue placeholder="Chanting rounds..." /></SelectTrigger>
                                            <SelectContent>
                                                {Array.from({length: 17}, (_, i) => i).map(r => <SelectItem key={r} value={String(r)}>{r}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Primary Enabler</Label>
                                        <Select value={searchFilters.enablerInTouchWith} onValueChange={v => setSearchFilters(prev => ({...prev, enablerInTouchWith: v}))}>
                                            <SelectTrigger className="bg-background border-2 h-11"><SelectValue placeholder="Enabler..." /></SelectTrigger>
                                            <SelectContent>
                                                {enablerOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Call Status</Label>
                                        <Select value={searchFilters.callStatus} onValueChange={v => setSearchFilters(prev => ({...prev, callStatus: v}))}>
                                            <SelectTrigger className="bg-background border-2 h-11"><SelectValue placeholder="Call status..." /></SelectTrigger>
                                            <SelectContent>
                                                {callStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Sources</Label>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button variant="outline" className="w-full justify-between font-bold h-11 px-3 py-2 text-left bg-orange-500 hover:bg-orange-600 text-black border-none rounded-xl">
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
                                <div className="flex justify-end gap-3 pt-6 border-t border-muted">
                                    <Button variant="ghost" onClick={handleResetFilters} className="font-bold rounded-xl h-12 px-6">Reset</Button>
                                    <Button onClick={() => { setAppliedFilters(searchFilters); setLastDocId(null); setPeople([]); }} className="font-black h-12 px-10 rounded-xl shadow-xl shadow-primary/20">Apply Filters</Button>
                                </div>
                            </CollapsibleContent>
                        </Collapsible>
                        <div className="flex justify-center py-2"><Button variant="outline" onClick={() => setIsGalleryOpen(true)} className="h-11 px-10 font-black uppercase tracking-widest rounded-xl border-2"><LayoutGrid className="mr-3 h-5 w-5" /> Gallery View</Button></div>
                        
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
                                            <Button variant="outline" size="sm" className="h-9 font-bold bg-white/10 border-white/20 text-white hover:bg-white/20">
                                                Group
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-56 max-h-80 overflow-y-auto">
                                            {myGroups.map(g => !g.isDynamic && (
                                                <DropdownMenuItem key={g.id} onSelect={() => handleBulkAddToGroup(g.id)}>
                                                    {g.name}
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>

                                    <Button variant="outline" size="sm" onClick={() => setIsAssignEnablerDialogOpen(true)} className="h-9 font-bold bg-white/10 border-white/20 text-white hover:bg-white/20">
                                        Enabler
                                    </Button>

                                    <Button variant="outline" size="sm" onClick={() => setIsAssignCoEnablerDialogOpen(true)} className="h-9 font-bold bg-white/10 border-white/20 text-white hover:bg-white/20">
                                        Co-Enabler
                                    </Button>

                                    <Button variant="outline" size="sm" onClick={() => setIsUpdateSourceDialogOpen(true)} className="h-9 font-bold bg-white/10 border-white/20 text-white hover:bg-white/20">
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
                                                <AlertDialogDescription>
                                                    Are you sure you want to delete these contacts? This action cannot be undone and will move records to the Recycle Bin.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive">Delete All</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>

                                    <Button variant="ghost" size="icon" onClick={() => setSelectedIds(new Set())} className="h-9 w-9 text-white">
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
                {isGroupTab && (
                    <div className="flex flex-col md:flex-row items-center gap-3 p-3 rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-border">
                        <div className="relative flex-1 w-full">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder={activeTab === 'all-groups' ? "Search all group names..." : "Search list name..."} 
                            className="pl-10 h-11 border-0 bg-transparent" 
                            value={searchTermGroups} 
                            onChange={(e) => setSearchTermGroups(e.target.value)} 
                          />
                        </div>
                        {activeTab === 'all-groups' && isPrivileged && (
                          <div className="w-full md:w-64">
                            <Select value={enablerFilterGroups} onValueChange={setEnablerFilterGroups}>
                              <SelectTrigger className="h-11 rounded-xl border-2 bg-background">
                                <Filter className="h-4 w-4 mr-2" />
                                <SelectValue placeholder="All Creators" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Creators</SelectItem>
                                {enablerOptions.map(opt => (
                                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                    </div>
                )}
                <TabsContent value="my-groups" className="mt-0">
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {isLoadingGroups ? [...Array(8)].map((_, i) => <GroupCardSkeleton key={i} />) : filteredGroups.map(g => <GroupCard key={g.id} group={g} onEdit={() => { setEditingGroup(g); setIsGroupDialogOpen(true); }} onDelete={() => deleteGroup(g.id, appUser!).then(fetchGroups)} onStartCall={() => { setGroupToCall(g); setIsConfirmSessionDialogOpen(true); }} />)}
                    </div>
                </TabsContent>
                {isPrivileged && (
                    <TabsContent value="all-groups" className="mt-0">
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {isLoadingGroups ? [...Array(8)].map((_, i) => <GroupCardSkeleton key={i} />) : filteredGroups.map(g => <GroupCard key={g.id} group={g} onEdit={() => { setEditingGroup(g); setIsGroupDialogOpen(true); }} onDelete={() => deleteGroup(g.id, appUser!).then(fetchGroups)} onStartCall={() => { setGroupToCall(g); setIsConfirmSessionDialogOpen(true); }} />)}
                        </div>
                    </TabsContent>
                )}
                <TabsContent value="my-contacts" className="mt-0">
                    <PersonTable people={people} onEdit={(p) => { setEditingPerson(p); setIsPersonDialogOpen(true); }} onDelete={id => deletePerson(id, appUser!).then(() => fetchContacts(undefined, true))} onStartCall={p => { setPersonToCall(p); setIsConfirmSessionDialogOpen(true); }} selectedIds={selectedIds} setSelectedIds={setSelectedIds} allGroups={myGroups} showEnablerColumn={true} totalCount={totalCount} onSelectAllGlobal={handleSelectAllGlobal} isLoading={isLoading} />
                    {hasMore && !isLoading && <div className="flex justify-center pb-12 pt-6"><Button onClick={() => fetchContacts(lastDocId || undefined)} disabled={isLoadingMore} variant="outline" className="font-bold px-8">{isLoadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Load More</Button></div>}
                </TabsContent>
                {isPrivileged && (
                    <TabsContent value="all-contacts" className="mt-0">
                        <PersonTable people={people} onEdit={(p) => { setEditingPerson(p); setIsPersonDialogOpen(true); }} onDelete={id => deletePerson(id, appUser!).then(() => fetchContacts(undefined, true))} onStartCall={p => { setPersonToCall(p); setIsConfirmSessionDialogOpen(true); }} selectedIds={selectedIds} setSelectedIds={setSelectedIds} allGroups={myGroups} showEnablerColumn={true} totalCount={totalCount} onSelectAllGlobal={handleSelectAllGlobal} isLoading={isLoading} />
                        {hasMore && !isLoading && <div className="flex justify-center pb-12 pt-6"><Button onClick={() => fetchContacts(lastDocId || undefined)} disabled={isLoadingMore} variant="outline" className="font-bold px-8">{isLoadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Load More</Button></div>}
                </TabsContent>
                {isPrivileged && (
                    <TabsContent value="all-contacts" className="mt-0">
                        <PersonTable people={people} onEdit={(p) => { setEditingPerson(p); setIsPersonDialogOpen(true); }} onDelete={id => deletePerson(id, appUser!).then(() => fetchContacts(undefined, true))} onStartCall={p => { setPersonToCall(p); setIsConfirmSessionDialogOpen(true); }} selectedIds={selectedIds} setSelectedIds={setSelectedIds} allGroups={myGroups} showEnablerColumn={true} totalCount={totalCount} onSelectAllGlobal={handleSelectAllGlobal} isLoading={isLoading} />
                        {hasMore && !isLoading && <div className="flex justify-center pb-12 pt-6"><Button onClick={() => fetchContacts(lastDocId || undefined)} disabled={isLoadingMore} variant="outline" className="font-bold px-8">{isLoadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Load More</Button></div>}
                    </TabsContent>
                )}
            </Tabs>
          </main>
      </div>
      <AddContactMethodDialog 
        isOpen={isAddMethodDialogOpen} 
        setIsOpen={setIsAddMethodDialogOpen} 
        onSelectManual={() => { setEditingPerson(undefined); setIsPersonDialogOpen(true); }}
        onSelectQR={() => setIsQRDialogOpen(true)}
        onSelectNewGroup={() => { setEditingGroup(undefined); setIsGroupDialogOpen(true); }}
      />
      <CreateUpdatePersonDialog isOpen={isPersonDialogOpen} setIsOpen={setIsPersonDialogOpen} onSave={async d => { const r = editingPerson ? await updatePerson(editingPerson.id, d, appUser!) : await createPerson(d, appUser!); if (r.success) fetchContacts(undefined, true); return r; }} person={editingPerson} allPeople={people} />
      <CreateUpdateGroupDialog isOpen={isGroupDialogOpen} setIsOpen={setIsGroupDialogOpen} group={editingGroup} onSave={async (d) => { editingGroup ? await updateGroupSvc(editingGroup.id, d, appUser!) : await createGroup(d, appUser!); fetchGroups(); }} />
      <ConfirmSessionDialog isOpen={isConfirmSessionDialogOpen} setIsOpen={setIsConfirmSessionDialogOpen} onStartSession={handleStartSessionFromToolbar} onResumeSession={() => router.push('/session')} singlePersonName={personToCall?.fullName || groupToCall?.name} totalCount={selectedIds.size || (personToCall ? 1 : (totalCount || 0))} pausedSession={appUser?.pausedCallingSession} />
      <ContactGalleryDialog isOpen={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} people={people} />
      <DuplicateCleanupDialog isOpen={isDuplicatesOpen} setIsOpen={setIsDuplicatesOpen} onRefresh={() => fetchContacts(undefined, true)} />
      <AssignEnablerDialog isOpen={isAssignEnablerDialogOpen} setIsOpen={setIsAssignEnablerDialogOpen} onSave={async (u) => { await assignEnablerToPeople(Array.from(selectedIds), u, appUser!); fetchContacts(undefined, true); setSelectedIds(new Set()); }} peopleCount={selectedIds.size} />
      <AssignCoEnablerDialog isOpen={isAssignCoEnablerDialogOpen} setIsOpen={setIsAssignCoEnablerDialogOpen} onSave={async (u) => { await assignCoEnablerToPeople(Array.from(selectedIds), u, appUser!); fetchContacts(undefined, true); setSelectedIds(new Set()); }} peopleCount={selectedIds.size} selectedPersonIds={Array.from(selectedIds)} />
      <UpdateContactSourceDialog isOpen={isUpdateSourceDialogOpen} setIsOpen={setIsUpdateSourceDialogOpen} onSave={async (s) => { await updatePeopleContactSource(Array.from(selectedIds), s, appUser!); fetchContacts(undefined, true); setSelectedIds(new Set()); }} peopleCount={selectedIds.size} />
      <FreshLeadQRDialog isOpen={isQRDialogOpen} setIsOpen={setIsQRDialogOpen} />
    </div>
  );
};

export default function ContactsPage() { return <React.Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>}><ContactsPageComponent /></React.Suspense>; }
