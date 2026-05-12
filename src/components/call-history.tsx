'use client';

import * as React from 'react';
import { format } from 'date-fns';
import type { Person, ActivityFieldLabels } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Clock, Calendar, CheckCircle2, BellRing } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { getActivityFieldLabels } from '@/services/settings-service';
import { safeDate } from '@/utils/date';

export function CallHistory({ person }: { person: Person }) {
    const [labels, setLabels] = React.useState<ActivityFieldLabels>({ sg: 'SG', ma: 'MA', frp: 'FRP' });

    React.useEffect(() => {
        getActivityFieldLabels().then(setLabels);
    }, []);

    const sortedHistory = React.useMemo(() => {
        if (!person.callHistory || !Array.isArray(person.callHistory)) return [];
        return [...person.callHistory].sort((a, b) => {
            const dateA = safeDate(a.calledAt);
            const dateB = safeDate(b.calledAt);
            if (!dateA || !dateB) return 0;
            return dateB.getTime() - dateA.getTime();
        });
    }, [person.callHistory]);

    const fullName = person.fullName || '';

    return (
        <Card className="border-none shadow-none bg-transparent sm:border sm:shadow-sm sm:bg-card">
            <CardHeader className="px-0 sm:px-6">
                <CardTitle className="text-sm font-bold tracking-tight">Call History</CardTitle>
                <CardDescription className="text-[10px] text-muted-foreground/80">
                    A log of all past calls with {fullName}.
                </CardDescription>
            </CardHeader>
            <CardContent className="px-0 sm:px-6">
                <ScrollArea className="h-[500px] pr-4">
                    {sortedHistory.length > 0 ? (
                        <div className="space-y-6">
                            {sortedHistory.map((log, index) => {
                                const date = safeDate(log.calledAt);
                                const formattedDate = date ? format(date, 'dd/MM/yyyy, HH:mm:ss') : 'N/A';
                                
                                return (
                                    <div key={index} className="flex items-start gap-3">
                                        <div className="mt-1 flex-shrink-0">
                                            <Clock className="h-3 w-3 text-muted-foreground/60" />
                                        </div>
                                        <div className="flex-1 space-y-1.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="text-xs font-bold tracking-tight">
                                                    {formattedDate}
                                                </span>
                                                {log.callerName && (
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-[9px] text-muted-foreground font-medium">Called by:</span>
                                                        <div className="flex items-center gap-1">
                                                            <Avatar className="h-4 w-4 border-none bg-primary/10">
                                                                <AvatarImage src={log.callerPhotoUrl} alt={log.callerName} />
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
                                                
                                                {(log.sg || log.ma || log.frp) && (
                                                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5 text-[9px] font-bold text-muted-foreground/70">
                                                        {log.sg && <span>{labels.sg}: <span className="text-foreground">{log.sg}</span></span>}
                                                        {log.ma && <span>{labels.ma}: <span className="text-foreground">{log.ma}</span></span>}
                                                        {log.frp && <span>{labels.frp}: <span className="text-foreground">{log.frp}</span></span>}
                                                    </div>
                                                )}

                                                {log.nextFollowUpAt && (
                                                    <div className="flex items-center gap-1.5 text-primary font-black pt-0.5">
                                                        <BellRing className="h-2.5 w-2.5" />
                                                        <span className="text-[9px] uppercase tracking-wide">Next Follow-up: {format(new Date(log.nextFollowUpAt), 'dd/MM/yyyy, HH:mm:ss')}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                            <Clock className="h-8 w-8 mb-3 opacity-20" />
                            <p className="text-[11px]">No call history recorded yet.</p>
                        </div>
                    )}
                </ScrollArea>
            </CardContent>
        </Card>
    );
}