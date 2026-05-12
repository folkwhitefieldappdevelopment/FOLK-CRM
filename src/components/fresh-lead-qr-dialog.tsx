
'use client';

import * as React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Share2, Check, ExternalLink, Globe, AlertTriangle, RefreshCw, Settings2, CalendarCheck, UserPlus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth-context';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import placeholderData from '@/app/lib/placeholder-images.json';

type FreshLeadQRDialogProps = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  groupId?: string;
};

export function FreshLeadQRDialog({ isOpen, setIsOpen, groupId }: FreshLeadQRDialogProps) {
  const { appUser } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);
  const [customBaseUrl, setCustomBaseUrl] = React.useState<string>('');
  const [qrType, setQrType] = React.useState<'attendance' | 'registration'>(groupId ? 'attendance' : 'registration');
  
  // Priority: 1. Custom Env Var, 2. Default Firebase Hosting Domain
  const productionUrl = process.env.NEXT_PUBLIC_SITE_URL || `https://${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'spiritual-gemv1-39818720-c204b'}.firebaseapp.com`;

  const isDevUrl = React.useMemo(() => {
    if (typeof window === 'undefined') return false;
    const origin = window.location.origin;
    // Check if we are running on a station, hosted temporary app, or localhost
    return origin.includes('hosted.app') || origin.includes('cloudworkstations.dev') || origin.includes('localhost');
  }, []);

  React.useEffect(() => {
    if (isOpen && typeof window !== 'undefined' && !customBaseUrl) {
      // Default to the current window origin, but suggest the production URL if we are in dev
      setCustomBaseUrl(window.location.origin);
    }
  }, [isOpen, customBaseUrl]);

  const targetUrl = React.useMemo(() => {
    if (!appUser || !customBaseUrl) return '';
    const base = customBaseUrl.replace(/\/$/, '');
    
    if (qrType === 'attendance' && groupId) {
        return `${base}/check-in/${groupId}`;
    }
    
    let url = `${base}/register/${appUser.id}`;
    if (groupId) url += `?groupId=${groupId}`;
    return url;
  }, [appUser, customBaseUrl, groupId, qrType]);

  const handleCopy = () => {
    if (!targetUrl) return;
    navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    toast({ title: "Link Copied" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: qrType === 'attendance' ? 'Mark Attendance' : 'Register for FOLK Spiritual Gems',
          url: targetUrl,
        });
      } catch (e) {
        console.error('Share failed', e);
      }
    } else {
      handleCopy();
    }
  };

  const logo = placeholderData.app_logo;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Outreach QR Code</DialogTitle>
          <DialogDescription>
            Generate a code for attendance or registration.
          </DialogDescription>
        </DialogHeader>

        {groupId && (
            <Tabs value={qrType} onValueChange={(v) => setQrType(v as any)} className="w-full">
                <TabsList className="grid w-full grid-cols-2 h-auto p-1 bg-muted/50">
                    <TabsTrigger value="attendance" className="flex items-center gap-2 py-2 text-[10px] font-black uppercase tracking-widest">
                        <CalendarCheck className="h-3 w-3" /> Attendance
                    </TabsTrigger>
                    <TabsTrigger value="registration" className="flex items-center gap-2 py-2 text-[10px] font-black uppercase tracking-widest">
                        <UserPlus className="h-3 w-3" /> Register
                    </TabsTrigger>
                </TabsList>
            </Tabs>
        )}

        <div className="flex flex-col items-center space-y-6 py-4">
          <div className="bg-white p-4 rounded-2xl shadow-xl border-4 border-primary/5">
            {targetUrl && (
              <QRCodeSVG 
                value={targetUrl} 
                size={220}
                level="H"
                includeMargin={true}
                imageSettings={{ src: logo.url, height: 44, width: 44, excavate: true }}
              />
            )}
          </div>
          
          <div className="w-full space-y-4">
            <div className="space-y-2 text-center">
                <p className="text-xs font-bold text-primary italic">
                    {qrType === 'attendance' 
                        ? "Members enter phone to mark attendance. New ones will be asked to register." 
                        : "Direct link for new members to register."}
                </p>
            </div>

            <div className="space-y-2">
                <Label className="text-[10px] uppercase tracking-widest text-muted-foreground font-black">QR Target Link</Label>
                <div className="flex gap-2">
                    <Input value={targetUrl} readOnly className="bg-muted/50 text-[11px] h-10 font-mono" />
                    <Button size="icon" variant="outline" className="h-10 w-10 shrink-0" onClick={handleCopy}>
                        {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                    </Button>
                </div>
            </div>

            <Collapsible>
                <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-full text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        <Settings2 className="h-3 w-3 mr-2" />
                        Configure Domain
                    </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-3 space-y-3">
                    <div className="space-y-1.5 p-3 rounded-lg border bg-muted/30">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Base Domain</Label>
                        <div className="flex gap-2">
                            <Input 
                                value={customBaseUrl} 
                                onChange={(e) => setCustomBaseUrl(e.target.value)}
                                placeholder="https://your-custom-domain.com"
                                className="h-8 text-xs bg-background"
                            />
                            <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => setCustomBaseUrl(window.location.origin)} title="Reset to Current">
                                <RefreshCw className="h-3 w-3" />
                            </Button>
                        </div>
                        {customBaseUrl !== productionUrl && (
                            <Button 
                                variant="link" 
                                size="sm" 
                                className="h-auto p-0 px-1 text-[10px] font-black underline text-primary" 
                                onClick={() => setCustomBaseUrl(productionUrl)}
                            >
                                Switch to Production Domain
                            </Button>
                        )}
                        <p className="text-[9px] text-muted-foreground leading-tight pt-1">
                            Note: Ensure you have added this domain in the Firebase Hosting domain console.
                        </p>
                    </div>
                </CollapsibleContent>
            </Collapsible>
          </div>
        </div>

        <DialogFooter className="sm:justify-between gap-2 border-t pt-4">
          <Button variant="ghost" className="text-xs font-bold" onClick={() => window.open(targetUrl, '_blank')}>
            <ExternalLink className="mr-2 h-3 w-3" /> Preview
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>Close</Button>
            <Button onClick={handleShare} className="font-bold">
              <Share2 className="mr-2 h-4 w-4" /> Share
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
