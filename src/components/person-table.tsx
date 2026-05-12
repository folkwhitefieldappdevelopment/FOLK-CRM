"use client";

import * as React from 'react';
import type { Person, Group } from "@/lib/types";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from './ui/checkbox';
import { PersonTableRow } from './person-table-row';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { ChevronDown, ListChecks, Loader2 } from 'lucide-react';
import { PersonTableRowSkeleton } from './skeleton-loaders';

const PAGE_SIZE = 10;

type PersonTableProps = {
  people?: Person[];
  onEdit: (person: Person) => void;
  onDelete: (personId: string) => void;
  onStartCall: (person: Person) => void;
  isSelectionActive?: boolean;
  selectedIds?: Set<string>;
  setSelectedIds?: React.Dispatch<React.SetStateAction<Set<string>>>;
  allGroups?: Group[];
  showEnablerColumn?: boolean;
  showCoEnablerColumn?: boolean;
  navigationContext?: { groupId?: string; scope?: string };
  totalCount?: number | null;
  onSelectAllGlobal?: () => Promise<void>;
  isSelectingAll?: boolean;
  isLoading?: boolean;
};


export function PersonTable({ 
  people = [],
  onEdit, 
  onDelete, 
  onStartCall,
  isSelectionActive = false, 
  selectedIds, 
  setSelectedIds,
  allGroups = [],
  showEnablerColumn = false,
  showCoEnablerColumn = false,
  navigationContext,
  totalCount,
  onSelectAllGlobal,
  isSelectingAll = false,
  isLoading = false,
}: PersonTableProps) {
  
  const isSelectionEnabled = !!selectedIds && !!setSelectedIds;
  const [rangeFrom, setRangeFrom] = React.useState("1");
  const [rangeTo, setRangeTo] = React.useState("60");

  const handleSelectAllOnPage = React.useCallback((checked: boolean) => {
    if (isSelectionEnabled && setSelectedIds) {
      if (checked) {
        setSelectedIds(new Set(people.map((p: Person) => p.id)));
      } else {
        setSelectedIds(new Set());
      }
    }
  }, [isSelectionEnabled, setSelectedIds, people]);

  const handleSelectRange = React.useCallback((fromStr: string, toStr: string) => {
    if (isSelectionEnabled && setSelectedIds) {
      const from = parseInt(fromStr);
      const to = parseInt(toStr);
      if (isNaN(from) || isNaN(to)) return;

      // Users use 1-based indexing for serial numbers
      const start = Math.max(0, from - 1);
      const end = Math.min(people.length, to);
      
      if (start >= end) return;

      const idsToSelect = people.slice(start, end).map((p: Person) => p.id);
      setSelectedIds(new Set(idsToSelect));
    }
  }, [isSelectionEnabled, setSelectedIds, people]);

  const handleSelectOne = React.useCallback((personId: string, checked: boolean) => {
    if (isSelectionEnabled && setSelectedIds) {
      setSelectedIds(prev => {
        const newSet = new Set(prev);
        if (checked) {
          newSet.add(personId);
        } else {
          newSet.delete(personId);
        }
        return newSet;
      });
    }
  }, [isSelectionEnabled, setSelectedIds]);

  const numSelected = selectedIds ? selectedIds.size : 0;
  
  return (
      <div className="rounded-lg border bg-card overflow-hidden">
        <div className="relative w-full overflow-x-auto scrollbar-hide">
            <Table className="min-w-[800px] sm:min-w-full">
            <TableHeader className="bg-muted/50">
                <TableRow>
                {isSelectionEnabled && (
                    <TableHead className="w-[50px] sm:w-[80px] px-2 sm:px-4">
                      <div className="flex items-center gap-1">
                        <Checkbox
                            checked={numSelected > 0 && numSelected >= people.length && people.length > 0}
                            onCheckedChange={(checked) => handleSelectAllOnPage(!!checked)}
                            aria-label="Select all on page"
                            data-state={numSelected > 0 && numSelected < people.length ? 'indeterminate' : undefined}
                        />
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 p-0 hover:bg-primary/10">
                              {isSelectingAll ? <Loader2 className="h-4 w-4 animate-spin opacity-50" /> : <ChevronDown className="h-4 w-4 opacity-50" />}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-72 p-4" align="start">
                            <div className="space-y-4">
                              <div className="flex items-center gap-2">
                                <ListChecks className="h-4 w-4 text-primary" />
                                <h4 className="font-bold text-sm">Bulk Selection</h4>
                              </div>
                              <div className="grid gap-3">
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="justify-start font-bold" 
                                  onClick={onSelectAllGlobal || (() => handleSelectAllOnPage(true))}
                                  disabled={isSelectingAll}
                                >
                                  {isSelectingAll && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                  Select All ({totalCount || people.length})
                                </Button>
                                
                                <div className="space-y-2">
                                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Select Range (Serial #)</Label>
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 space-y-1">
                                      <Label htmlFor="range-from" className="text-[9px] uppercase opacity-70">From</Label>
                                      <Input 
                                        id="range-from"
                                        type="number" 
                                        value={rangeFrom}
                                        onChange={(e) => setRangeFrom(e.target.value)}
                                        className="h-8 text-xs" 
                                        min="1"
                                        max={people.length}
                                      />
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <Label htmlFor="range-to" className="text-[9px] uppercase opacity-70">To</Label>
                                      <Input 
                                        id="range-to"
                                        type="number" 
                                        value={rangeTo}
                                        onChange={(e) => setRangeTo(e.target.value)}
                                        className="h-8 text-xs" 
                                        min="1"
                                        max={people.length}
                                      />
                                    </div>
                                    <Button 
                                      size="sm" 
                                      className="h-8 self-end font-bold text-xs"
                                      onClick={() => handleSelectRange(rangeFrom, rangeTo)}
                                    >
                                      Select
                                    </Button>
                                  </div>
                                </div>

                                <div className="space-y-1.5">
                                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Quick Batches</Label>
                                  <div className="flex flex-wrap gap-1">
                                    <Button variant="ghost" className="h-7 px-2 text-[10px] font-bold border" onClick={() => { setRangeFrom("1"); setRangeTo("30"); handleSelectRange("1", "30"); }}>Top 30</Button>
                                    <Button variant="ghost" className="h-7 px-2 text-[10px] font-bold border" onClick={() => { setRangeFrom("1"); setRangeTo("60"); handleSelectRange("1", "60"); }}>Top 60</Button>
                                    <Button variant="ghost" className="h-7 px-2 text-[10px] font-bold border" onClick={() => { setRangeFrom("1"); setRangeTo("100"); handleSelectRange("1", "100"); }}>Top 100</Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </TableHead>
                )}
                    <TableHead className="w-[30px] px-1 sm:px-2 text-center text-[9px] sm:text-[10px] font-black uppercase">#</TableHead>
                    <TableHead className="w-[120px] sm:min-w-[180px] px-2 sm:px-4 text-[11px] sm:text-sm">
                    Name
                    </TableHead>
                    <TableHead className="px-2 sm:px-4 text-[11px] sm:text-sm">
                    Call Status
                    </TableHead>
                    {showEnablerColumn && (
                    <TableHead className="px-2 sm:px-4 text-[11px] sm:text-sm">
                        Enabler
                    </TableHead>
                    )}
                    {showCoEnablerColumn && (
                    <TableHead className="px-2 sm:px-4 text-[11px] sm:text-sm">
                        Co-Enabler
                    </TableHead>
                    )}
                    <TableHead className="px-4 text-[11px] sm:text-sm">
                    Last Called
                    </TableHead>
                    <TableHead className="px-4 text-[11px] sm:text-sm">
                        Created At
                    </TableHead>
                <TableHead className="w-[50px] text-right px-2 sm:px-4">Actions</TableHead>
                </TableRow>
            </TableHeader>
            
                {isLoading ? (
                    <TableBody>
                        {[...Array(PAGE_SIZE)].map((_, i) => (
                            <PersonTableRowSkeleton 
                                key={i} 
                                showEnabler={showEnablerColumn} 
                                showCoEnabler={showCoEnablerColumn} 
                                hasSelection={isSelectionEnabled} 
                            />
                        ))}
                    </TableBody>
                ) : people.length > 0 ? (
                    <TableBody>
                    {people.map((person: Person, index: number) => (
                        <PersonTableRow
                            key={person.id}
                            person={person}
                            index={index + 1}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onStartCall={onStartCall}
                            isSelected={isSelectionEnabled && selectedIds ? selectedIds.has(person.id) : false}
                            onSelect={isSelectionEnabled ? (checked: boolean) => handleSelectOne(person.id, checked) : undefined}
                            allGroups={allGroups}
                            showEnablerColumn={showEnablerColumn}
                            showCoEnablerColumn={showCoEnablerColumn}
                            navigationContext={navigationContext}
                        />
                    ))}
                    </TableBody>
                ) : (
                    <TableBody>
                        <TableRow>
                        <td colSpan={10} className="h-32 text-center text-muted-foreground font-medium">
                            No contacts found in this list.
                        </td>
                        </TableRow>
                    </TableBody>
                )}
            </Table>
        </div>
        {/* Mobile hint for horizontal scroll */}
        <div className="sm:hidden text-center py-2 bg-muted/20 border-t">
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Swipe left to view more details</p>
        </div>
      </div>
  );
}