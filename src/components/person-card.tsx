"use client";

import { useRouter } from 'next/navigation';
import * as React from 'react';
import { User, Briefcase, Tag, MapPin, Heart, BadgeCheck } from "lucide-react";
import type { Person, Group, ProgressCategory as TProgressCategory } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from './ui/checkbox';
import { Separator } from './ui/separator';
import { StarRating } from './star-rating';
import { Badge } from './ui/badge';


type PersonCardProps = {
  person: Person;
  isSelected: boolean;
  onSelectionChange: (personId: string, checked: boolean) => void;
  groups: Group[];
  isSelectionActive: boolean;
  navigationContext?: { groupId?: string; scope?: string };
};

const parseNumber = (str: string): number | null => {
  if (!str) return null;
  const match = str.match(/\d+/);
  return match ? parseInt(match[0], 10) : null;
};

const getCategoryStatus = (category: TProgressCategory): 'completed' | 'in-progress' | 'not-started' => {
  if (!category || !Array.isArray(category.items)) {
    return 'not-started';
  }

  let totalGoals = 0;
  let completedGoals = 0;
  let hasAnyProgress = false;

  category.items.forEach(item => {
    const goalValue = (item.levels?.[0] || "").trim(); // L1 Goal
    const achievedValue = (item.answers?.l1 || "").trim();

    if (goalValue && goalValue !== '-') {
      totalGoals++;

      if (achievedValue && achievedValue !== '-') {
        hasAnyProgress = true;
        const goalNumber = parseNumber(goalValue);
        
        if (goalNumber !== null) { // Numeric goal
          const achievedNumber = parseNumber(achievedValue);
          if (achievedNumber !== null && achievedNumber >= goalNumber) {
            completedGoals++;
          }
        } else if (goalValue.toLowerCase() === 'yes') { // Yes/No goal
          if (achievedValue.toLowerCase() === 'yes') {
            completedGoals++;
          }
        } else { // Any other text goal counts if something is entered
            completedGoals++;
        }
      }
    }
  });

  if (totalGoals === 0) return 'not-started';
  if (completedGoals === totalGoals) return 'completed';
  if (completedGoals > 0 || hasAnyProgress) return 'in-progress';
  
  return 'not-started';
}


const PersonCardComponent = ({ person, isSelected, onSelectionChange, groups = [], isSelectionActive, navigationContext }: PersonCardProps) => {
  const router = useRouter();

  const personGroups = React.useMemo(() => {
    return groups.filter(g => g.peopleIds?.includes(person.id));
  }, [groups, person.id]);

  let occupationDisplay = person.occupation;
  if ((person.occupation === 'Working' || person.occupation === 'Student') && person.organisation) {
    occupationDisplay = `${person.occupation} at ${person.organisation}`;
  }

  const fullName = person.fullName || '';
  const nameParts = fullName.split(' ');
  const fallback = (
    `${nameParts[0]?.charAt(0) || ''}${nameParts.length > 1 ? nameParts[nameParts.length - 1]?.charAt(0) || '' : ''}`
  ).toUpperCase();
  
  const navigationQuery = React.useMemo(() => {
    const params = new URLSearchParams();
    if (navigationContext?.groupId) params.set('groupId', navigationContext.groupId);
    if (navigationContext?.scope) params.set('scope', navigationContext.scope);
    const queryString = params.toString();
    return queryString ? `?${queryString}` : '';
  }, [navigationContext]);

  const handleClick = React.useCallback(() => {
    if (isSelectionActive) {
      onSelectionChange(person.id, !isSelected);
    } else {
      // navigationQuery already includes the '?' if present
      router.push(`/contacts/${person.id}${navigationQuery}`);
    }
  }, [isSelectionActive, onSelectionChange, person.id, isSelected, router, navigationQuery]);

  const handleKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleClick();
    }
  }, [handleClick]);

  const progressStatuses = React.useMemo(() => {
    if (!person.progress || !Array.isArray(person.progress)) return [];
    return person.progress.slice(0, 5).map(category => ({
        name: category.name,
        status: getCategoryStatus(category)
    }));
  }, [person.progress]);

  const statusColorMap = {
    'completed': 'bg-green-500',
    'in-progress': 'bg-orange-500',
    'not-started': 'bg-gray-400'
  };
  
  return (
      <Card
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label={`View or select ${fullName}`}
        className={cn(
          "flex flex-col h-full relative group/card transition-all hover:shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-lg bg-card border-primary/5",
          isSelected && "ring-2 ring-primary border-primary"
        )}
      >
        <div 
            className="absolute top-3 right-3 z-10" 
            onClick={(e) => {
                e.stopPropagation();
            }}
        >
             <Checkbox
               checked={isSelected}
               onCheckedChange={(checked) =>
                 onSelectionChange(person.id, !!checked)
               }
               aria-label={`Select ${fullName}`}
               className="h-5 w-5 bg-background shadow-sm"
             />
        </div>
        
        <div className="flex flex-col h-full items-center text-center p-4 pt-8">
            <div className="flex flex-col items-center mb-2 w-full">
                <div className="relative mb-2">
                    <Avatar className="h-20 w-20 sm:h-24 sm:w-24 shadow-md border-2 border-primary/10">
                        <AvatarImage
                            src={person.photoUrl}
                            alt={fullName}
                            data-ai-hint="person portrait"
                            className="object-cover"
                        />
                        <AvatarFallback>
                            {fallback}
                        </AvatarFallback>
                    </Avatar>
                </div>
                 <StarRating value={person.sgRating || 0} size={16} />
            </div>
            
             <CardHeader className="p-0 pt-2 w-full">
                <div className="flex items-center justify-center gap-1.5 px-2">
                    <CardTitle className={cn("text-base sm:text-lg line-clamp-1", !isSelectionActive && "group-hover:underline")}>{fullName}</CardTitle>
                    {person.verifiedByFg === 'Yes' && <BadgeCheck className="h-4 w-4 text-blue-500 shrink-0" />}
                </div>
            </CardHeader>

            <CardContent className="flex-grow space-y-3 pt-4 px-0 pb-0 w-full text-left">
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex items-center text-xs text-muted-foreground">
                    <User className="mr-2 h-3.5 w-3.5 text-primary/60 shrink-0" />
                    <span className="truncate">{person.age} years • {person.relationshipStatus || 'Single'}</span>
                  </div>
                  {person.location && (
                      <div className="flex items-center text-xs text-muted-foreground">
                          <MapPin className="mr-2 h-3.5 w-3.5 text-primary/60 shrink-0" />
                          <span className="truncate">{person.location}</span>
                      </div>
                  )}
                  <div className="flex items-center text-xs text-muted-foreground">
                      <Briefcase className="mr-2 h-3.5 w-3.5 text-primary/60 shrink-0" />
                      <span className="truncate line-clamp-1">{occupationDisplay || 'N/A'}</span>
                  </div>
                </div>

                 {personGroups.length > 0 && (
                    <div className="flex items-start text-xs text-muted-foreground pt-1">
                        <Tag className="mr-2 h-3.5 w-3.5 mt-0.5 text-primary/60 shrink-0" />
                        <div className="flex flex-wrap gap-1">
                            {personGroups.slice(0, 3).map(g => (
                                <Badge key={g.id} variant="secondary" className="text-[9px] px-1.5 py-0 h-4 bg-primary/5 text-primary border-primary/10">
                                  {g.name}
                                </Badge>
                            ))}
                            {personGroups.length > 3 && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-dashed">
                                +{personGroups.length - 3} more
                              </Badge>
                            )}
                        </div>
                    </div>
                )}
                
                {progressStatuses.length > 0 && (
                    <div className="pt-2">
                        <Separator className="mb-3 opacity-50" />
                        <div className="space-y-1.5">
                           <h4 className="font-bold text-[10px] uppercase tracking-widest text-muted-foreground">Progress</h4>
                           <div className="grid grid-cols-1 gap-1">
                               {progressStatuses.map(p => (
                                   <div key={p.name} className="flex items-center justify-between text-[10px] font-medium">
                                       <span className="truncate text-muted-foreground max-w-[80%]">{p.name}</span>
                                       <div className={cn("h-1.5 w-1.5 rounded-full shrink-0", statusColorMap[p.status])} />
                                   </div>
                               ))}
                           </div>
                        </div>
                    </div>
                )}
            </CardContent>
          </div>
      </Card>
  );
}

export const PersonCard = React.memo(PersonCardComponent);