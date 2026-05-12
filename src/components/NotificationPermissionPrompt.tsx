
'use client';

import * as React from 'react';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { requestNotificationPermission, getNotificationPermission, isNotificationSupported } from '@/lib/notification-service';

export function NotificationPermissionPrompt() {
  const [showPrompt, setShowPrompt] = React.useState(false);

  React.useEffect(() => {
    // Check if we should show the prompt
    const checkPermission = () => {
      if (!isNotificationSupported()) return;
      
      const permission = getNotificationPermission();
      const dismissedAt = localStorage.getItem('notification_prompt_dismissed');
      
      // If permission is default (not asked yet) and not dismissed recently
      if (permission === 'default' && !dismissedAt) {
        setShowPrompt(true);
      }
    };

    const timeout = setTimeout(checkPermission, 3000); // Wait 3s before asking
    return () => clearTimeout(timeout);
  }, []);

  const handleRequest = async () => {
    const result = await requestNotificationPermission();
    if (result === 'granted') {
      setShowPrompt(false);
    } else {
      handleDismiss();
    }
  };

  const handleDismiss = () => {
    localStorage.setItem('notification_prompt_dismissed', Date.now().toString());
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 animate-in slide-in-from-left-full duration-500 max-w-[calc(100vw-2rem)] sm:max-w-sm">
      <Card className="shadow-lg border-primary/20 bg-background/95 backdrop-blur">
        <CardContent className="p-4 flex items-start gap-4">
          <div className="bg-primary/10 p-2 rounded-full text-primary">
            <Bell className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-1">
            <p className="text-sm font-semibold">Enable Notifications?</p>
            <p className="text-xs text-muted-foreground">
              Stay updated with calling reminders and spiritual outreach tasks.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Button size="sm" onClick={handleRequest}>Enable</Button>
              <Button size="sm" variant="ghost" onClick={handleDismiss}>Later</Button>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2" onClick={handleDismiss}>
            <X className="h-4 w-4" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
