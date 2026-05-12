'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/auth-context';
import { getPeopleForReminders, updatePerson } from '@/services/people-service';
import { sendNotification } from '@/lib/notification-service';
import { addNotificationToHistory } from '@/services/notification-history-service';
import type { Person } from '@/lib/types';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Phone, User, Bell, UserCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';

export function ReminderManager() {
  const { appUser } = useAuth();
  const { toast } = useToast();
  const [activeAlarm, setActiveAlarm] = React.useState<Person | null>(null);
  const processedReminders = React.useRef<Set<string>>(new Set());
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  React.useEffect(() => {
    // Persistent alarm chime
    audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audioRef.current.loop = true;
    audioRef.current.load();

    const handleTestAlarm = () => {
        const testPerson: Person = {
            id: 'test',
            fullName: 'Test Contact',
            phone: '9876543210',
            photoUrl: 'https://placehold.co/100x100/3F51B5/white?text=Test',
            age: 25,
            location: 'Vaikuntha',
            stayingWith: 'Family',
            occupation: 'Testing',
            organisation: 'SG App',
            nativePlace: 'India',
            sgRating: 5,
            contactSource: 'Self',
            chantingStatus: 16,
            fromOtherCamp: false,
            enablerInTouchWith: 'System',
            progress: [],
            lastCallRemark: 'This is a test of the alarm system. It will show the last call remark here.',
            reminderSetName: 'Sarthak (Test)'
        };
        setActiveAlarm(testPerson);
        if (audioRef.current) {
            audioRef.current.play().catch(console.warn);
        }
        sendNotification("🔔 Test Call Reminder", {
          body: "This is how your reminder will look!",
          tag: 'test-alarm'
        });
    };

    window.addEventListener('trigger-test-alarm', handleTestAlarm);
    return () => window.removeEventListener('trigger-test-alarm', handleTestAlarm);
  }, []);

  const stopAlarm = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setActiveAlarm(null);
  };

  const handleCall = (person: Person) => {
    window.location.href = `tel:${person.phone}`;
    stopAlarm();
  };

  const handleSnooze = async (person: Person) => {
    if (person.id === 'test') { stopAlarm(); return; }
    if (!appUser) return;
    const snoozeTime = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    try {
      await updatePerson(person.id, { nextFollowUpAt: snoozeTime, reminderSetName: appUser.name }, appUser);
      toast({ title: "Alarm Snoozed", description: "Reminding you again in 10 minutes." });
      stopAlarm();
    } catch (e) {
      toast({ variant: 'destructive', title: "Error", description: "Could not snooze alarm." });
    }
  };

  const handleDismiss = async (person: Person) => {
    if (person.id === 'test') { stopAlarm(); return; }
    if (!appUser) return;
    try {
      await updatePerson(person.id, { nextFollowUpAt: '', reminderSetName: '' }, appUser);
      stopAlarm();
    } catch (e) {
      toast({ variant: 'destructive', title: "Error", description: "Could not dismiss alarm." });
    }
  };

  const checkReminders = React.useCallback(async () => {
    if (!appUser || activeAlarm) return;

    try {
      const people = await getPeopleForReminders(appUser);
      const now = new Date();

      people.forEach((person: Person) => {
        if (!person.nextFollowUpAt) return;

        const reminderTime = new Date(person.nextFollowUpAt);
        const reminderId = `${person.id}-${person.nextFollowUpAt}`;

        if (reminderTime <= now && !processedReminders.current.has(reminderId)) {
          const thirtyMinsAgo = new Date(now.getTime() - 30 * 60 * 1000);
          
          if (reminderTime >= thirtyMinsAgo) {
            setActiveAlarm(person);
            if (audioRef.current) {
              audioRef.current.play().catch(e => console.warn("Audio blocked", e));
            }

            const title = `🔔 Call Reminder: ${person.fullName}`;
            const bodyText = `Time to call ${person.fullName} now. Scheduled for ${reminderTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}.`;
            
            sendNotification(title, {
              body: bodyText,
              tag: person.id,
              requireInteraction: true,
            });

            addNotificationToHistory(appUser.id, {
                title: "Call Reminder Due",
                message: `Call ${person.fullName} (${person.phone}) now.`,
                type: 'alarm',
                personId: person.id,
            });
          }
          
          processedReminders.current.add(reminderId);
        }
      });
    } catch (error) {
      console.error("Reminder check failed:", error);
    }
  }, [appUser, activeAlarm]);

  React.useEffect(() => {
    if (!appUser) return;
    // Increased interval to 5 minutes to save Firestore read quota
    const interval = setInterval(checkReminders, 300000);
    checkReminders();
    return () => clearInterval(interval);
  }, [appUser, checkReminders]);

  if (!activeAlarm) return null;

  return (
    <Dialog open={!!activeAlarm} onOpenChange={(open) => !open && stopAlarm()}>
      <DialogContent className="max-w-none w-screen h-screen border-none rounded-none flex flex-col items-center justify-center bg-background/95 backdrop-blur-md z-[9999] p-4 overflow-hidden">
        <div className="max-w-sm w-full max-h-full overflow-y-auto space-y-4 animate-in zoom-in-95 duration-300 p-2 scrollbar-hide">
            <DialogHeader className="text-center space-y-1">
              <div className="mx-auto bg-primary/10 p-2 rounded-full w-fit border-2 border-primary/20">
                <Bell className="h-6 w-6 text-primary animate-bounce" />
              </div>
              <DialogTitle className="text-xl font-extrabold text-primary tracking-tight">Call Due Now!</DialogTitle>
              <DialogDescription className="text-xs font-medium text-muted-foreground">
                Outreach follow-up required.
              </DialogDescription>
            </DialogHeader>
            
            <div className="flex flex-col items-center p-4 space-y-3 bg-card border-2 border-primary/30 rounded-2xl shadow-xl">
              <Avatar className="h-20 w-24 border-2 border-primary shadow-md">
                <AvatarImage src={activeAlarm.photoUrl} alt={activeAlarm.fullName} />
                <AvatarFallback className="text-xl bg-primary/10 text-primary">
                    <User className="h-8 w-8" />
                </AvatarFallback>
              </Avatar>
              <div className="text-center space-y-0.5">
                {activeAlarm.reminderSetName && (
                  <div className="flex items-center justify-center gap-1.5 mb-1 bg-primary/5 px-3 py-1 rounded-full border border-primary/10">
                    <UserCheck className="h-3 w-3 text-primary" />
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest">
                      Set by: {activeAlarm.reminderSetName}
                    </span>
                  </div>
                )}
                <h3 className="text-lg font-bold truncate max-w-full">{activeAlarm.fullName}</h3>
                <p className="text-primary text-base font-bold flex items-center justify-center gap-2">
                  <Phone className="h-4 w-4" /> {activeAlarm.phone}
                </p>
              </div>
              {activeAlarm.lastCallRemark && (
                <div className="text-xs text-muted-foreground italic text-center px-3 py-2 bg-muted/50 rounded-lg border w-full max-h-24 overflow-y-auto">
                  " {activeAlarm.lastCallRemark} "
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 pt-2">
              <Button 
                className="w-full h-12 text-base font-black shadow-lg" 
                onClick={() => handleCall(activeAlarm)}
              >
                <Phone className="mr-2 h-4 w-4" /> CALL NOW
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button 
                  variant="outline" 
                  className="h-10 text-xs font-bold border-2" 
                  onClick={() => handleSnooze(activeAlarm)}
                >
                  Snooze 10m
                </Button>
                <Button 
                  variant="ghost" 
                  className="h-10 text-xs font-bold text-destructive hover:text-destructive hover:bg-destructive/10" 
                  onClick={() => handleDismiss(activeAlarm)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
