
"use client";
import * as React from "react";
import { PlusCircle, Users as UsersIcon, User, UserCog, PhoneCall, Search, Filter, RefreshCw, UsersRound, Plus } from "lucide-react";
import type { Group, AppUser, Person, UserRole } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { getAllGroups, createGroup, updateGroup, deleteGroup } from "@/services/groups-service";
import { getAllPeopleForDynamicGroups } from "@/services/people-service";
import { getEnablers, type EnablerOption } from "@/services/settings-service";
import { useAuth } from "@/contexts/auth-context";

import { AppSidebar } from "@/components/app-sidebar";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { GroupCard } from "@/components/group-card";
import { CreateUpdateGroupDialog } from "@/components/create-update-group-dialog";
import { ConfirmSessionDialog } from "@/components/confirm-session-dialog";
import { generateDynamicGroups, dynamicGroupDefinitions } from "@/lib/dynamic-groups";
import { GroupCardSkeleton } from "@/components/skeleton-loaders";
import { cn } from "@/lib/utils";
import { trackSessionStart } from "@/services/session-history-service";
import { useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export default function GroupsPage() {
  const { toast } = useToast();
  const { appUser } = useAuth();
  const router = useRouter();
  
  const isPrivileged = React.useMemo(() => {
    return appUser?.role.includes('Admin') || appUser?.role.includes('Folk Guide');
  }, [appUser]);

  const [allStaticGroups, setAllStaticGroups] = React.useState<Group[]>([]);
  const [people, setPeople] = React.useState<Person[]>([]);
  
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingGroup, setEditingGroup] = React.useState<Group | undefined>(undefined);

  const [viewFilter, setViewFilter] = React.useState('mine');
  const [searchTerm, setSearchTerm] = React.useState('');
  const [enablerFilter, setEnablerFilter] = React.useState('all');
  const [enablerOptions, setEnablerOptions] = React.useState<EnablerOption[]>([]);

  const [groupToCall, setGroupToCall] = React.useState<Group | null>(null);
  const [sessionPeople, setSessionPeople] = React.useState<Person[]>([]);
  const [isConfirmSessionDialogOpen, setIsConfirmSessionDialogOpen] = React.useState(false);

  const fetchData = React.useCallback(async (refresh = false) => {
    if (!appUser?.id) return;
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    
    try {
      const userInfo = { id: appUser.id, name: appUser.name, role: appUser.role };
      const [myPeople, groupsData, enablersData] = await Promise.all([
          getAllPeopleForDynamicGroups(userInfo),
          getAllGroups(userInfo),
          getEnablers(appUser, 'filter')
      ]);

      setPeople(myPeople);
      setAllStaticGroups(groupsData);
      setEnablerOptions(enablersData);

    } catch (error) {
      console.error("Groups load failed", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [appUser]);

  React.useEffect(() => { 
    if (appUser?.id) {
        fetchData(); 
    }
  }, [fetchData, appUser?.id]);

  const dynamicOrderMap = React.useMemo(() => new Map(dynamicGroupDefinitions.map((def, index) => [def.id, index])), []);

  const filteredGroups = React.useMemo(() => {
    if (!appUser) return [];

    const dynamicGroups = generateDynamicGroups(people);
    const sortedDynamicGroups = dynamicGroups.sort((a, b) => (dynamicOrderMap.get(a.id) ?? 99) - (dynamicOrderMap.get(b.id) ?? 99));

    const myNameLower = (appUser.name || '').toLowerCase();
    let result: Group[] = [];

    if (viewFilter === 'mine') {
      const mineStatic = allStaticGroups.filter(g => {
        const creatorNameLower = (g.createdByName || '').toLowerCase();
        return g.createdBy === appUser.id || 
               creatorNameLower === myNameLower ||
               (g.sharedWithUserIds && g.sharedWithUserIds.includes(appUser.id));
      });
      result = [...sortedDynamicGroups, ...mineStatic];
    } else {
      const othersStatic = allStaticGroups.filter(g => {
        const creatorNameLower = (g.createdByName || '').toLowerCase();
        return g.createdBy !== appUser.id && 
               creatorNameLower !== myNameLower &&
               !(g.sharedWithUserIds && g.sharedWithUserIds.includes(appUser.id));
      });
      result = othersStatic;
    }

    if (searchTerm) {
        const lower = searchTerm.toLowerCase();
        result = result.filter(g => g.name.toLowerCase().includes(lower));
    }

    if (enablerFilter !== 'all' && isPrivileged && viewFilter === 'all') {
        const enablerId = enablerFilter.split('::')[1];
        const enablerName = enablerFilter.split('::')[0].toLowerCase();
        result = result.filter(g => g.createdBy === enablerId || (g.createdByName || '').toLowerCase() === enablerName);
    }

    return result;
  }, [allStaticGroups, people, appUser, viewFilter, dynamicOrderMap, searchTerm, enablerFilter, isPrivileged]);

  const handleOpenDialog = (group?: Group) => {
    setEditingGroup(group);
    setIsDialogOpen(true);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background relative">
      <AppSidebar />
      <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
        <PageHeader title="Groups" description="Manage your outreach lists and smart groups.">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => fetchData(true)} disabled={isRefreshing || isLoading}>
                <RefreshCw className={cn("h-4 w-4 sm:mr-2", (isRefreshing || isLoading) && "animate-spin")} />
                <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button size="sm" onClick={() => handleOpenDialog()} className="h-9 font-bold px-4">
              <PlusCircle className="mr-2 h-4 w-4" /> Create New Group
            </Button>
          </div>
        </PageHeader>

        <main className="flex-1 p-4 sm:p-6 sm:pt-0 space-y-6">
          <div className="space-y-4">
            {isPrivileged && (
              <Tabs value={viewFilter} onValueChange={(v) => { setViewFilter(v); setSearchTerm(''); }}>
                <TabsList className="grid w-full grid-cols-2 h-12 p-1 bg-muted/50 rounded-2xl gap-1">
                  <TabsTrigger value="mine" className="py-2.5 font-black uppercase tracking-widest text-[10px] rounded-xl data-[state=active]:bg-primary data-[state=active]:text-white">My Groups (Personal)</TabsTrigger>
                  <TabsTrigger value="all" className="py-2.5 font-black uppercase tracking-widest text-[10px] rounded-xl data-[state=active]:bg-primary data-[state=active]:text-white">All Groups (Others)</TabsTrigger>
                </TabsList>
              </Tabs>
            )}

            <div className="flex flex-col md:flex-row items-center gap-3 p-3 rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-border">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search lists..." className="pl-10 h-11 rounded-xl" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
              {isPrivileged && viewFilter === 'all' && (
                <div className="w-full md:w-64">
                  <Select value={enablerFilter} onValueChange={setEnablerFilter}>
                    <SelectTrigger className="h-11 rounded-xl"><Filter className="h-4 w-4 mr-2" /><SelectValue placeholder="All Creators" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Creators</SelectItem>
                      {enablerOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>
          
          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{[...Array(8)].map((_, i) => <GroupCardSkeleton key={i} />)}</div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredGroups.map((group) => (
                <GroupCard
                  key={group.id}
                  group={group}
                  onEdit={() => handleOpenDialog(group)}
                  onDelete={() => deleteGroup(group.id, appUser!).then(() => fetchData(true))}
                  onStartCall={() => {
                    const members = people.filter(p => group.peopleIds.includes(p.id));
                    setGroupToCall(group);
                    setSessionPeople(members);
                    setIsConfirmSessionDialogOpen(true);
                  }}
                  displayMemberCount={group.isDynamic ? group.memberCount : group.peopleIds.length}
                />
              ))}
              {!isLoading && filteredGroups.length === 0 && (
                <div className="col-span-full py-20 text-center bg-muted/20 rounded-3xl border-2 border-dashed">
                  <UsersRound className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-20" />
                  <p className="text-muted-foreground font-bold">No groups found in this view.</p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <CreateUpdateGroupDialog 
        isOpen={isDialogOpen} 
        setIsOpen={setIsDialogOpen} 
        onSave={(d) => editingGroup ? updateGroup(editingGroup.id, d, appUser!).then(() => fetchData(true)) : createGroup(d, appUser!).then(() => fetchData(true))} 
        group={editingGroup} 
      />
      <ConfirmSessionDialog isOpen={isConfirmSessionDialogOpen} setIsOpen={setIsConfirmSessionDialogOpen} onStartSession={(ev) => {
          trackSessionStart({ name: ev, peopleIds: sessionPeople.map(p => p.id) }, appUser!).then(() => router.push('/session'));
      }} singlePersonName={groupToCall?.name} totalCount={sessionPeople.length} pausedSession={appUser?.pausedCallingSession} />
    </div>
  );
}
