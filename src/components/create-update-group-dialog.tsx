"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { Group, UserRole, AppUser } from "@/lib/types";
import { userRoles } from "@/lib/types";
import { Camera, Upload, SwitchCamera, Loader2, User, Users, UserPlus } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useEffect } from "react";
import { Checkbox } from "./ui/checkbox";
import { useAuth } from "@/contexts/auth-context";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "./ui/scroll-area";
import { getAssignableUsersForAssignments } from "@/services/user-service";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "./ui/separator";

const groupFormSchema = z.object({
  name: z.string().min(2, {
    message: "Group name must be at least 2 characters.",
  }),
  description: z.string().max(160, {
    message: "Description must not be longer than 160 characters.",
  }).optional(),
  visibility: z.array(z.string()).default([]),
  assignedToId: z.string().optional(),
});

type GroupFormValues = z.infer<typeof groupFormSchema>;

const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const scaleSize = Math.min(1, MAX_WIDTH / img.width);
        canvas.width = img.width * scaleSize;
        canvas.height = img.height * scaleSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('Canvas context not available')); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    };
    reader.onerror = reject;
  });
};

type CreateUpdateGroupDialogProps = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onSave: (data: any) => void;
  group?: Group;
};

export function CreateUpdateGroupDialog({
  isOpen,
  setIsOpen,
  onSave,
  group,
}: CreateUpdateGroupDialogProps) {
  const { toast } = useToast();
  const { appUser } = useAuth();
  const isPrivileged = appUser?.role.includes('Admin') || appUser?.role.includes('Folk Guide');

  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
  const [showCamera, setShowCamera] = React.useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = React.useState(false);
  const [cameraMode, setCameraMode] = React.useState<'user' | 'environment'>('user');
  const [assignableUsers, setAssignableUsers] = React.useState<AppUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = React.useState(false);

  const videoRef = React.useRef<HTMLVideoElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const form = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: {
      name: "",
      description: "",
      visibility: [],
      assignedToId: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (group) {
        form.reset({
          name: group.name,
          description: group.description,
          visibility: group.visibility || [],
          assignedToId: group.sharedWithUserIds?.[0] || "",
        });
        setPhotoPreview(group.photoUrl || null);
      } else {
        form.reset({
          name: "",
          description: "",
          visibility: [],
          assignedToId: "",
        });
        setPhotoPreview(null);
      }
      setShowCamera(false);

      if (isPrivileged && appUser) {
        setIsLoadingUsers(true);
        getAssignableUsersForAssignments(appUser)
          .then(setAssignableUsers)
          .finally(() => setIsLoadingUsers(false));
      }
    }
  }, [group, form, isOpen, isPrivileged, appUser]);

  useEffect(() => {
    if (!showCamera) return;
    let activeStream: MediaStream | null = null;
    const startCam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cameraMode } });
        activeStream = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (e) {
        toast({ variant: 'destructive', title: 'Camera Error' });
        setShowCamera(false);
      }
    };
    startCam();
    return () => activeStream?.getTracks().forEach(t => t.stop());
  }, [showCamera, cameraMode, toast]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setIsProcessingPhoto(true);
      try {
        const compressed = await compressImage(file);
        setPhotoPreview(compressed);
      } catch (e) {
        toast({ variant: 'destructive', title: 'Upload failed' });
      } finally {
        setIsProcessingPhoto(false);
        if (event.target) event.target.value = '';
      }
    }
  };

  const handleCapture = async () => {
    if (videoRef.current) {
      setIsProcessingPhoto(true);
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(async (blob) => {
        if (blob) {
          try {
            const compressed = await compressImage(new File([blob], "group.jpg", { type: "image/jpeg" }));
            setPhotoPreview(compressed);
            setShowCamera(false);
          } catch (e) { toast({ variant: 'destructive', title: 'Capture failed' }); }
          finally { setIsProcessingPhoto(false); }
        }
      }, 'image/jpeg', 0.7);
    }
  };

  const onSubmit = (data: GroupFormValues) => {
    const isActuallyAssigned = data.assignedToId && data.assignedToId !== 'UNASSIGNED';
    const selectedAssignee = assignableUsers.find(u => u.id === data.assignedToId);
    
    const saveData: any = {
        name: data.name,
        description: data.description || '',
        visibility: data.visibility as UserRole[],
        photoUrl: photoPreview || '',
        sharedWithUserIds: isActuallyAssigned ? [data.assignedToId!] : [],
        assignedToName: isActuallyAssigned ? (selectedAssignee?.name || '') : null,
    };

    // Only set creator info on initial creation
    if (!group) {
        saveData.createdBy = appUser?.id;
        saveData.createdByName = appUser?.name;
    }
    
    onSave(saveData);
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{group ? "Edit Group Details" : "Create New Group"}</DialogTitle>
          <DialogDescription>
            {group
              ? "Update settings and manage assignments for this group."
              : "Set up a fresh group to organize your outreach."}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[75vh] px-1">
          <div className="space-y-6 py-4 pr-3">
            <div className="flex flex-col items-center gap-4">
              <div className="relative group/photo">
                <Avatar className="h-32 w-32 rounded-2xl border-2 border-primary/20 bg-muted shadow-md">
                  <AvatarImage src={photoPreview || ''} className="object-cover" />
                  <AvatarFallback className="rounded-2xl">
                    <Users className="h-12 w-12 text-muted-foreground opacity-50" />
                  </AvatarFallback>
                </Avatar>
                {isProcessingPhoto && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-2xl">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                )}
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" className="h-8 rounded-full" onClick={() => fileInputRef.current?.click()} disabled={isProcessingPhoto}>
                    <Upload className="mr-2 h-4 w-4" /> Gallery
                  </Button>
                  <Button type="button" variant="outline" size="sm" className="h-8 rounded-full" onClick={() => setShowCamera(true)} disabled={isProcessingPhoto}>
                    <Camera className="mr-2 h-4 w-4" /> Camera
                  </Button>
                </div>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
              </div>
              
              {showCamera && (
                <div className="w-full space-y-2 animate-in fade-in zoom-in-95">
                  <video ref={videoRef} className="w-full aspect-video rounded-xl bg-black object-cover shadow-inner" autoPlay muted playsInline />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setShowCamera(false)} className="rounded-lg">Cancel</Button>
                    <Button type="button" variant="outline" size="sm" className="rounded-lg" onClick={() => setCameraMode(p => p === 'user' ? 'environment' : 'user')}>
                      <SwitchCamera className="h-4 w-4" />
                    </Button>
                    <Button size="sm" onClick={handleCapture} className="rounded-lg" disabled={isProcessingPhoto}>Capture Photo</Button>
                  </div>
                </div>
              )}
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Group Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. ITPL Outreach Batch" {...field} className="h-11 border-2 focus-visible:ring-primary rounded-xl" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Brief context about this group..."
                            className="resize-none rounded-xl border-2 min-h-[80px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator />

                {isPrivileged && (
                  <div className="space-y-6">
                    <FormField
                      control={form.control}
                      name="assignedToId"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center gap-2 mb-2">
                            <UserPlus className="h-4 w-4 text-primary" />
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-primary">Assign to Team Member</FormLabel>
                          </div>
                          <FormDescription className="text-[10px] leading-tight mb-2">
                            Delegate this group task to a specific enabler.
                          </FormDescription>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-11 border-2 border-primary/20 rounded-xl">
                                <SelectValue placeholder="Select Assignee..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="UNASSIGNED" className="font-bold text-destructive">Unassigned (None)</SelectItem>
                              {assignableUsers.map(u => (
                                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="visibility"
                      render={() => (
                        <FormItem>
                          <div className="mb-2">
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Role Visibility</FormLabel>
                          </div>
                          <div className="grid grid-cols-1 gap-2 bg-muted/20 p-4 rounded-2xl border-2 border-dashed">
                            {userRoles.map((role) => (
                              <FormField
                                key={role}
                                control={form.control}
                                name="visibility"
                                render={({ field }) => {
                                  return (
                                    <FormItem
                                      key={role}
                                      className="flex flex-row items-center space-x-3 space-y-0"
                                    >
                                      <FormControl>
                                        <Checkbox
                                          checked={field.value?.includes(role)}
                                          onCheckedChange={(checked) => {
                                            return checked
                                              ? field.onChange([...field.value, role])
                                              : field.onChange(
                                                  field.value?.filter(
                                                    (value) => value !== role
                                                  )
                                                )
                                          }}
                                        />
                                      </FormControl>
                                      <FormLabel className="text-xs font-bold cursor-pointer">
                                        All {role}s
                                      </FormLabel>
                                    </FormItem>
                                  )
                                }}
                              />
                            ))}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                <DialogFooter className="pt-2 gap-2 flex-col sm:flex-row">
                  <Button variant="ghost" type="button" onClick={() => setIsOpen(false)} className="rounded-xl font-bold">Cancel</Button>
                  <Button type="submit" className="w-full sm:w-auto px-8 font-black uppercase tracking-widest text-xs h-11 rounded-xl shadow-lg" disabled={isProcessingPhoto}>
                    {group ? "Save Changes" : "Create Group"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
