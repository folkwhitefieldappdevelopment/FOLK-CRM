'use client';

import * as React from 'react';
import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import {
  MoreHorizontal,
  Edit,
  Trash2,
  ChevronRight,
  MessageSquare,
  Phone,
  Tag,
  MapPin,
  Briefcase,
  User,
  Activity,
  UserCheck,
  Building,
  Star,
  Anchor,
  Sparkles,
  Fingerprint,
  CalendarCheck,
  Clock,
  Heart,
  BadgeCheck,
  RotateCcw
} from 'lucide-react';
import type { Person, Group, FolkStage } from '@/lib/types';
import { TableCell, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { Checkbox } from './ui/checkbox';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import { StarRating } from './star-rating';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { safeDate } from '@/utils/date';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/auth-context';
import { restorePerson } from '@/services/people-service';
import { useToast } from '@/hooks/use-toast';

const DEFAULT_WHATSAPP_TEMPLATE = "Hare Krishna {name}, we are inviting you for our upcoming spiritual session. Hope to see you there!";

type PersonTableRowProps = {
  person: Person;
  index?: number;
  onEdit: (person: Person) => void;
  onDelete: (personId: string) => void;
  onStartCall: (person: Person) => void;
  isSelected: boolean;
  onSelect?: (checked: boolean) => void;
  allGroups?: Group[];
  showEnablerColumn?: boolean;
  showCoEnablerColumn?: boolean;
  navigationContext?: { groupId?: string; scope?: string };
};

const getCategoryStatus = (
  category: any
): 'completed' | 'in-progress' | 'not-started' => {
  if (!category || !Array.isArray(category.items)) return 'not-started';
  let totalGoals = 0;
  let completedGoals = 0;
  category.items.forEach((item: any) => {
    if (item.levels && item.levels[0] && item.levels[0] !== '-') {
      totalGoals++;
      if (item.answers && item.answers.l1 && item.answers.l1 !== '-') {
        completedGoals++;
      }
    }
  });
  if (totalGoals === 0) return 'not-started';
  if (completedGoals === totalGoals) return 'completed';
  if (completedGoals > 0) return 'in-progress';
  return 'not-started';
};

const statusColorMap = {
  completed: 'bg-green-500',
  'in-progress': 'bg-orange-500',
  'not-started': 'bg-gray-400',
};

const categoryAbbreviations: { [key: string]: string } = {
  Association: 'A',
  'Book Reading': 'B',
  Chanting: 'C',
  'Devotional Service (or) Deity Darshan (or) Diet': 'D',
  Expedition: 'E',
};

const FolkStageDisplay = ({ stage, className }: { stage?: FolkStage, className?: string }) => {
  if (!stage) return null;

  const lowerCaseStage = stage.toLowerCase();
  
  if (lowerCaseStage.includes('interested')) {
      return (
          <div className={cn("text-[10px] sm:text-xs text-muted-foreground bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full inline-block", className)}>
              {stage}
          </div>
      );
  }

  let stageClassName = cn('text-[10px] sm:text-xs', className);
  if (lowerCaseStage.includes('inactive')) {
    stageClassName = cn(stageClassName, 'text-red-500');
  } else if (lowerCaseStage.includes('diamond-club')) {
    stageClassName = cn(stageClassName, 'font-bold text-green-500 animate-pulse');
  } else if (lowerCaseStage.includes('frj')) {
    stageClassName = cn(stageClassName, 'font-bold text-green-500');
  } else if (lowerCaseStage.includes('frp')) {
    stageClassName = cn(stageClassName, 'text-green-500');
  } else if (lowerCaseStage.includes('challenge')) {
    stageClassName = cn(stageClassName, 'font-bold');
  } else if (lowerCaseStage.includes('sg-s') || lowerCaseStage.includes('sg-w')) {
    stageClassName = cn(stageClassName, 'text-yellow-500');
  }
  
  return <div className={stageClassName}>{stage}</div>;
};

export function PersonTableRow({
  person,
  index,
  onEdit,
  onDelete,
  onStartCall,
  isSelected,
  onSelect,
  allGroups = [],
  showEnablerColumn = false,
  showCoEnablerColumn = false,
  navigationContext,
}: PersonTableRowProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const { appUser } = useAuth();
  const { toast } = useToast();

  const personGroups = React.useMemo(() => {
    if (!person || !allGroups) return [];
    return allGroups.filter((g) => g.peopleIds.includes(person.id));
  }, [person, allGroups]);

  const fullName = person.fullName || '';
  const nameParts = fullName.split(' ');
  const fallback = `${nameParts[0]?.charAt(0) || ''}${
    nameParts.length > 1 ? nameParts[nameParts.length - 1]?.charAt(0) || '' : ''
  }`.toUpperCase();

  const progressStatuses = React.useMemo(() => {
    if (!person.progress || !Array.isArray(person.progress)) return [];
    return person.progress.map((category) => ({
      name: category.name,
      status: getCategoryStatus(category),
    }));
  }, [person.progress]);

  const whatsAppLink = () => {
    if (!person || !appUser) return '#';
    const template = appUser.whatsAppTemplate || DEFAULT_WHATSAPP_TEMPLATE;
    const message = template.replace('{name}', person.fullName);
    return `https://wa.me/91${person.phone.replace(
      /\s+/g,
      ''
    )}?text=${encodeURIComponent(message)}`;
  };

  const navigationQuery = React.useMemo(() => {
    const params = new URLSearchParams();
    if (navigationContext?.groupId) params.set('groupId', navigationContext.groupId);
    if (navigationContext?.scope) params.set('scope', navigationContext.scope);
    const queryString = params.toString();
    return queryString ? `?${queryString}` : '';
  }, [navigationContext]);

  const creationDate = safeDate(person.createdAt);
  const lastCallDate = safeDate(person.lastCallAt);

  let occupationDisplay = person.occupation;
  if (
    (person.occupation === 'Working' || person.occupation === 'Student') &&
    person.organisation
  ) {
    occupationDisplay = `${person.occupation} at ${person.organisation}`;
  }

  const currentFolkStage =
    person.currentFolkStage || 'Fresh Lead';

  const attendanceHistory = person.attendanceHistory || [];

  const handleRestore = async () => {
    if (!appUser) return;
    try {
        await restorePerson(person.id, appUser);
        toast({ title: 'Contact Restored', description: `${fullName} has been returned to active lists.` });
    } catch (e) {
        toast({ variant: 'destructive', title: 'Restore Failed' });
    }
  };

  return (
    <React.Fragment>
        <TableRow data-state={isOpen ? "open" : "closed"} className={cn("group/row", person.isDeleted && "opacity-70 bg-destructive/5")}>
          {onSelect && (
            <TableCell
              onClick={(e) => e.stopPropagation()}
              className="w-[50px] sm:w-[80px] px-2 sm:px-4"
            >
              <div className="flex items-center gap-1 sm:gap-2">
                <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8" onClick={() => setIsOpen(!isOpen)}>
                    <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4 transition-transform duration-200 group-data-[state=open]/row:rotate-90" />
                    <span className="sr-only">Toggle details</span>
                </Button>
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={(checked) => onSelect(!!checked)}
                  aria-label={`Select ${fullName}`}
                  className="h-4 w-4 sm:h-5 sm:w-5"
                />
              </div>
            </TableCell>
          )}
          <TableCell className="w-[30px] px-1 sm:px-2 text-center font-mono text-[9px] sm:text-[10px] text-muted-foreground">
            {index}
          </TableCell>
          <TableCell className="w-[120px] sm:min-w-[180px] px-2 sm:px-4">
            <div className="flex items-center gap-2 sm:gap-3 group whitespace-nowrap overflow-hidden">
              <Popover>
                <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Avatar className="cursor-pointer h-7 w-7 sm:h-10 sm:w-10 shrink-0">
                    <AvatarImage
                      src={person.photoUrl}
                      alt={fullName}
                      data-ai-hint="person portrait"
                    />
                    <AvatarFallback className="text-[10px] sm:text-xs">{fallback}</AvatarFallback>
                  </Avatar>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 border-none shadow-none bg-transparent">
                  <Card className="w-64">
                    <CardContent className="p-4 flex flex-col items-center">
                      <Avatar className="h-24 w-24 mb-2">
                        <AvatarImage src={person.photoUrl} alt={fullName} />
                        <AvatarFallback className="text-3xl">
                          {fallback}
                        </AvatarFallback>
                      </Avatar>
                      <StarRating value={person.sgRating || 0} />
                      <div className="text-center mt-3">
                        <h3 className="text-lg font-bold">{fullName}</h3>
                        <p className="text-sm text-muted-foreground">
                          {person.phone}
                        </p>
                      </div>
                      {!person.isDeleted && (
                        <div className="flex gap-2 mt-4">
                            <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onStartCall(person)}
                            >
                            <Phone className="mr-2 h-4 w-4" /> Call
                            </Button>
                            <Button asChild variant="outline" size="sm">
                            <a
                                href={whatsAppLink()}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <svg
                                role="img"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-4 w-4 mr-2 fill-current"
                                >
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.204-1.634a11.86 11.86 0 005.794 1.504h.004c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                                </svg>
                                WhatsApp
                            </a>
                            </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </PopoverContent>
              </Popover>
              <Link href={`/contacts/${person.id}${navigationQuery}`} className="block overflow-hidden max-w-full">
                <div className="flex items-center gap-1 truncate">
                    <div className="font-semibold text-[11px] sm:text-sm hover:underline truncate">{fullName}</div>
                    {person.verifiedByFg === 'Yes' && <BadgeCheck className="h-3 w-3 sm:h-4 sm:w-4 text-blue-500 shrink-0" />}
                </div>
                <div className="text-[9px] sm:text-xs text-muted-foreground truncate">
                  {person.age}y • {person.relationshipStatus || 'S'}
                </div>
                <FolkStageDisplay stage={currentFolkStage} className="mt-0.5 text-[8px] sm:text-[10px]" />
              </Link>
            </div>
          </TableCell>
          <TableCell className="px-2 sm:px-4">
            {person.lastCallStatus ? (
              <Badge variant="secondary" className="text-[10px] sm:text-xs whitespace-nowrap">{person.lastCallStatus}</Badge>
            ) : (
              <span className="text-muted-foreground text-[10px] sm:text-xs">N/A</span>
            )}
          </TableCell>
          {showEnablerColumn && (
              <TableCell className="text-muted-foreground text-[11px] sm:text-sm font-medium px-2 sm:px-4 whitespace-nowrap">
                {person.enablerInTouchWith || 'N/A'}
              </TableCell>
          )}
          {showCoEnablerColumn && (
              <TableCell className="text-muted-foreground text-[11px] sm:text-sm font-medium px-2 sm:px-4 whitespace-nowrap">
                {person.coEnablerName || 'N/A'}
              </TableCell>
          )}
          <TableCell className="text-muted-foreground text-[11px] sm:text-sm px-4 whitespace-nowrap">
            {lastCallDate ? (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    {formatDistanceToNow(lastCallDate, { addSuffix: true })}
                  </TooltipTrigger>
                  <TooltipContent>{format(lastCallDate, 'PPpp')}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              'Never'
            )}
          </TableCell>
          <TableCell className="text-muted-foreground text-[11px] sm:text-sm px-4 whitespace-nowrap">
            {creationDate ? format(creationDate, 'PP') : 'N/A'}
          </TableCell>
          <TableCell
            className="text-right px-2 sm:px-4"
            onClick={(e) => e.stopPropagation()}
          >
            <AlertDialog>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {person.isDeleted ? (
                    <DropdownMenuItem onClick={handleRestore}>
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Restore Contact
                    </DropdownMenuItem>
                  ) : (
                    <>
                      <DropdownMenuItem onClick={() => onStartCall(person)}>
                        <Phone className="mr-2 h-4 w-4" />
                        Log a Call
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onEdit(person)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem
                          onSelect={(e) => e.preventDefault()}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </AlertDialogTrigger>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Move to Recycle Bin?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {fullName || 'This contact'} will be moved to the Recycle Bin. You can restore it later if needed.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(person.id)}
                    className="bg-destructive hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </TableCell>
        </TableRow>
        {isOpen && (
            <TableRow>
            <TableCell colSpan={10} className="p-0">
              <div className="p-4 bg-muted/50 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 border-b">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-xs sm:text-sm flex items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      Last Call Remark
                    </h4>
                    <p className="text-[11px] sm:text-sm text-muted-foreground italic pl-6 line-clamp-3">
                      {person.lastCallRemark || 'No remark recorded.'}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-xs sm:text-sm flex items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      Progress Notes
                    </h4>
                    <p className="text-[11px] sm:text-sm text-muted-foreground italic pl-6 line-clamp-3">
                      {person.generalRemarks || 'No progress notes recorded.'}
                    </p>
                  </div>
                  <div className="flex flex-col gap-4">
                    {personGroups.length > 0 && (
                      <div className="flex items-start gap-2">
                        <h4 className="font-semibold text-xs sm:text-sm flex items-center gap-2 pt-1 shrink-0">
                          <Tag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          Groups
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {personGroups.map((g) => (
                            <Badge key={g.id} variant="secondary" className="text-[9px] sm:text-[10px]">
                              {g.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {progressStatuses.length > 0 && (
                      <div className="flex items-start gap-2">
                        <h4 className="font-semibold text-xs sm:text-sm flex items-center gap-2 pt-1 shrink-0">
                          <Activity className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          Progress
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {progressStatuses.map((p) => (
                            <TooltipProvider key={p.name}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex items-center gap-1 text-[9px] sm:text-[10px] border bg-background rounded-full px-2 py-0.5 cursor-default">
                                    <div
                                      className={cn(
                                        'h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full',
                                        statusColorMap[p.status]
                                      )}
                                    />
                                    <span>
                                      {categoryAbbreviations[p.name] || '?'}
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{p.name}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Attendance History Section */}
                    <div className="space-y-2">
                        <h4 className="font-semibold text-xs sm:text-sm flex items-center gap-2">
                            <CalendarCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            Attendance History
                        </h4>
                        <div className="pl-6 space-y-2">
                            {attendanceHistory.length > 0 ? (
                                attendanceHistory.slice(-5).reverse().map((entry, idx) => (
                                    <div key={idx} className="flex items-center justify-between text-[10px] sm:text-xs bg-background/50 p-2 rounded-md border border-border/50">
                                        <span className="font-bold text-primary truncate max-w-[120px]">{entry.groupName}</span>
                                        <span className="text-muted-foreground flex items-center gap-1 whitespace-nowrap">
                                            <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                            {format(new Date(entry.date), 'dd MMM yyyy')}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <p className="text-[10px] sm:text-xs text-muted-foreground italic">No attendance records found.</p>
                            )}
                            {attendanceHistory.length > 5 && (
                                <p className="text-[9px] sm:text-[10px] text-primary font-bold italic">Showing last 5 events...</p>
                            )}
                        </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-4 p-2 sm:p-4 md:pr-8">
                  <h4 className="font-semibold text-xs sm:text-sm">
                    Additional Details
                  </h4>
                  <div className="grid grid-cols-2 items-center gap-x-2 sm:gap-x-4 gap-y-2 sm:gap-y-3 text-[11px] sm:text-sm whitespace-nowrap">
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <Fingerprint className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Folk ID</span>
                    </div>
                    <div className="truncate">{person.folkId || 'NA'}</div>
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <Star className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Rating</span>
                    </div>
                    <div>
                      <StarRating value={person.sgRating || 0} size={14} />
                    </div>
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <Heart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Relationship</span>
                    </div>
                    <div className="truncate">{person.relationshipStatus || 'Single'}</div>
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <UserCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Enabler</span>
                    </div>
                    <div className="truncate">{person.enablerInTouchWith || 'N/A'}</div>
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <UserCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Folk Guide</span>
                    </div>
                    <div className="truncate">{person.folkGuide || 'N/A'}</div>
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Location</span>
                    </div>
                    <div className="truncate">{person.location || 'N/A'}</div>

                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <Anchor className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Native Place</span>
                    </div>
                    <div className="truncate">{person.nativePlace || 'N/A'}</div>
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Chanting</span>
                    </div>
                    <div className="truncate">{person.chantingStatus} rounds</div>
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Working At</span>
                    </div>
                    <div className="truncate">{occupationDisplay || 'N/A'}</div>
                    <div className="font-semibold text-muted-foreground flex items-center gap-1.5 sm:gap-2">
                      <Building className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Staying With</span>
                    </div>
                    <div className="truncate">{person.stayingWith || 'N/A'}</div>
                  </div>
                </div>
              </div>
            </TableCell>
          </TableRow>
        )}
    </React.Fragment>
  );
}
