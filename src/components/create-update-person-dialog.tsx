
"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { Person, CustomField, AppUser, FolkStage } from "@/lib/types";
import { Camera, Upload, SwitchCamera, Loader2, AlertCircle, ChevronDown, UserCircle2 } from "lucide-react";
import { 
  getEnablers, 
  getContactSources, 
  getCustomPersonFields, 
  getOccupationStatuses, 
  getStayingWithOptions, 
  type EnablerOption, 
  getCurrentFolkStages 
} from "@/services/settings-service";
import { getFolkGuides } from "@/services/user-service";
import { checkDuplicatePhone, upsertPerson } from "@/services/people-service";
import { useAuth } from "@/contexts/auth-context";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const personFormSchema = z.object({
    fullName: z.string().min(2, { message: "Full name must be at least 2 characters." }),
    phone: z.string().regex(/^[6-9]\d{9}$/, { message: "Please enter a valid 10-digit Indian mobile number." }),
    age: z.coerce.number().min(16, "Must be at least 16").max(40, "Must be at most 40"),
    currentFolkStage: z.string().optional(),
    location: z.string().optional(),
    stayingWith: z.string().min(1, { message: "This field is required."}),
    occupation: z.string().min(1, { message: "This field is required."}),
    organisation: z.string().optional(),
    rentDetails: z.coerce.number().optional(),
    nativePlace: z.string().optional(),
    sgRating: z.coerce.number().min(0).max(5).optional(),
    contactSource: z.array(z.string()).default([]),
    chantingStatus: z.coerce.number().optional(),
    fromOtherCamp: z.boolean().default(false),
    enablerInTouchWith: z.string().optional(),
    folkGuideId: z.string().optional(),
    folkId: z.string().optional(),
    relationshipStatus: z.enum(['Single', 'Married']).default('Single'),
    verifiedByFg: z.enum(['Yes', 'No']).default('No'),
});

type PersonFormValues = z.infer<typeof personFormSchema>;

const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 600;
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

const ageOptions = Array.from({ length: 25 }, (_, i) => i + 16);
const chantingRoundOptions = Array.from({ length: 17 }, (_, i) => i);

export function CreateUpdatePersonDialog({
  isOpen,
  setIsOpen,
  onSave,
  person,
}: {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onSave: (data: Partial<Person>) => Promise<{success: boolean, message?: string}>;
  person?: Person;
  allPeople: Person[];
}) {
  const { toast } = useToast();
  const { appUser } = useAuth();
  const isAdmin = appUser?.role.includes('Admin') ?? false;
  const isPrivileged = appUser?.role.includes('Admin') || appUser?.role.includes('Folk Guide');
  
  const form = useForm<PersonFormValues>({
    resolver: zodResolver(personFormSchema),
    defaultValues: {
      fullName: "", phone: "", age: 18, currentFolkStage: "Fresh Lead", location: "", stayingWith: "",
      occupation: "", organisation: "", rentDetails: 0, nativePlace: "", sgRating: 0,
      contactSource: [], chantingStatus: 0, fromOtherCamp: false,
      enablerInTouchWith: "", folkGuideId: "", folkId: "NA", relationshipStatus: 'Single', verifiedByFg: 'No',
    },
  });

  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
  const [showCamera, setShowCamera] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = React.useState(false);
  const [cameraMode, setCameraMode] = React.useState<'user' | 'environment'>('user');
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  
  const [enablerOptions, setEnablerOptions] = React.useState<EnablerOption[]>([]);
  const [contactSourceOptions, setContactSourceOptions] = React.useState<string[]>([]);
  const [occupationOptions, setOccupationOptions] = React.useState<string[]>([]);
  const [stayingWithOptions, setStayingWithOptions] = React.useState<string[]>([]);
  const [customFields, setCustomFields] = React.useState<CustomField[]>([]);
  const [customData, setCustomData] = React.useState<{ [key: string]: any }>({});
  const [folkGuides, setFolkGuides] = React.useState<AppUser[]>([]);
  const [currentFolkStages, setCurrentFolkStages] = React.useState<FolkStage[]>([]);

  // Duplicate Check State
  const watchedPhone = form.watch('phone');
  const [duplicatePerson, setDuplicatePerson] = React.useState<Person | null>(null);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = React.useState(false);

  React.useEffect(() => {
    const checkDuplicate = async () => {
        if (watchedPhone?.length === 10) {
            setIsCheckingDuplicate(true);
            try {
                const match = await checkDuplicatePhone(watchedPhone, person?.id);
                setDuplicatePerson(match);
            } catch (e) {
                console.error("Duplicate check failed", e);
            } finally {
                setIsCheckingDuplicate(false);
            }
        } else {
            setDuplicatePerson(null);
        }
    };

    const timer = setTimeout(checkDuplicate, 500);
    return () => clearTimeout(timer);
  }, [watchedPhone, person?.id]);

  React.useEffect(() => {
    if (!isOpen) return;
    const loadOptions = async () => {
        if (!appUser) return;
        try {
            const [enablers, sources, occupations, stayings, fields, guides, stages] = await Promise.all([
                getEnablers(appUser, 'assignment'),
                getContactSources(appUser),
                getOccupationStatuses(appUser),
                getStayingWithOptions(appUser),
                getCustomPersonFields(appUser),
                isAdmin ? getFolkGuides() : Promise.resolve([]),
                getCurrentFolkStages()
            ]);
            setEnablerOptions(enablers);
            setContactSourceOptions(sources);
            setOccupationOptions(occupations);
            setStayingWithOptions(stayings);
            setCustomFields(fields);
            setFolkGuides(guides || []);
            setCurrentFolkStages(stages as FolkStage[]);
        } catch (error) {
            console.error('Failed to load dropdown options', error);
        }
    };
    loadOptions();
    setShowCamera(false);
    setIsSubmitting(false);
  }, [isOpen, appUser, isAdmin]);

  React.useEffect(() => {
    if (person && isOpen) {
      const enablerVal = enablerOptions.find(o => o.label === person.enablerInTouchWith || o.value === person.enablerInTouchWith)?.value || person.enablerInTouchWith || "";
      form.reset({
        fullName: person.fullName || "", 
        phone: person.phone || "", 
        age: person.age || 18,
        currentFolkStage: person.currentFolkStage || "Fresh Lead", 
        location: person.location || "",
        stayingWith: person.stayingWith || "", 
        occupation: person.occupation || "",
        organisation: person.organisation || "", 
        rentDetails: person.rentDetails || 0,
        nativePlace: person.nativePlace || "", 
        sgRating: person.sgRating || 0,
        contactSource: Array.isArray(person.contactSource) ? person.contactSource : person.contactSource ? [person.contactSource] : [],
        chantingStatus: person.chantingStatus || 0, 
        fromOtherCamp: person.fromOtherCamp || false,
        enablerInTouchWith: enablerVal,
        folkGuideId: person.folkGuideId || "", 
        folkId: person.folkId || 'NA',
        relationshipStatus: person.relationshipStatus || 'Single',
        verifiedByFg: person.verifiedByFg || 'No',
      });
      setPhotoPreview(person.photoUrl || null);
      setCustomData(person.customData || {});
    } else if (isOpen) {
      // Default Primary Enabler to current user if they are an Enabler
      const defaultEnabler = (!isPrivileged && appUser) ? `${appUser.name}::${appUser.id}` : "";
      
      form.reset({
        fullName: "", phone: "", age: 18, currentFolkStage: "Fresh Lead", location: "", stayingWith: "",
        occupation: "", organisation: "", rentDetails: 0, nativePlace: "", sgRating: 0,
        contactSource: [], chantingStatus: 0, fromOtherCamp: false,
        enablerInTouchWith: defaultEnabler, folkGuideId: "", folkId: "NA", relationshipStatus: 'Single', verifiedByFg: 'No'
      });
      setPhotoPreview(null);
      setCustomData({});
    }
  }, [person, isOpen, form, enablerOptions, isPrivileged, appUser]);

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
            const compressed = await compressImage(new File([blob], "capture.jpg", { type: "image/jpeg" }));
            setPhotoPreview(compressed);
            setShowCamera(false);
          } catch (e) { toast({ variant: 'destructive', title: 'Capture failed' }); }
          finally { setIsProcessingPhoto(false); }
        }
      }, 'image/jpeg', 0.7);
    }
  };

  const onSubmit = async (data: PersonFormValues) => {
    setIsSubmitting(true);
    try {
      const selectedEnablerName = data.enablerInTouchWith ? data.enablerInTouchWith.split('::')[0] : '';
      
      const saveData: Partial<Person> = {
        ...data,
        currentFolkStage: (data.currentFolkStage || "Fresh Lead") as FolkStage,
        rentDetails: Number(data.rentDetails || 0),
        enablerInTouchWith: selectedEnablerName,
        sgRating: Number(data.sgRating || 0),
        chantingStatus: Number(data.chantingStatus || 0),
        photoUrl: photoPreview || person?.photoUrl || `https://placehold.co/100x100.png`,
        customData: customData,
      };

      if (isAdmin) {
          const selectedGuide = folkGuides.find(g => g.id === data.folkGuideId);
          saveData.folkGuideId = selectedGuide ? selectedGuide.id : '';
          saveData.folkGuide = selectedGuide ? `${selectedGuide.name} (${selectedGuide.fgCode || 'N/A'})` : '';
      }

      // If we found a duplicate globally, use upsert logic to merge instead of creating a new one
      const result = duplicatePerson 
        ? await upsertPerson(saveData, appUser!)
        : await onSave(saveData);

      if (result.success) {
        toast({ title: duplicatePerson ? 'Contact Updated' : (person ? 'Contact Saved' : 'Contact Created') });
        setIsOpen(false);
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
    } catch(e) {
        toast({ variant: 'destructive', title: 'Save Failed' });
    } finally { 
        setIsSubmitting(false); 
    }
  };

  const renderCustomField = (field: CustomField) => {
    const { id, type, options = [] } = field;
    const value = customData[id];
    
    if (type === 'dropdown') {
        return (
            <Select key={id} value={value ?? ''} onValueChange={v => setCustomData(prev => ({ ...prev, [id]: v }))}>
                <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                <SelectContent>{options.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}</SelectContent>
            </Select>
        );
    }
    if (type === 'boolean') return <Checkbox key={id} checked={!!value} onCheckedChange={checked => setCustomData(prev => ({ ...prev, [id]: checked }))} />;
    if (type === 'textarea') return <Textarea key={id} value={value ?? ''} onChange={e => setCustomData(prev => ({ ...prev, [id]: e.target.value }))} />;
    return <Input key={id} type={type === 'number' ? 'number' : 'text'} value={value ?? ''} onChange={e => setCustomData(prev => ({ ...prev, [id]: type === 'number' ? e.target.valueAsNumber : e.target.value }))} />;
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{person ? "Edit Person" : "Add Person"}</DialogTitle>
          <DialogDescription>{person ? "Update details for this contact." : "Register a new contact."}</DialogDescription>
        </DialogHeader>

        {showCamera ? (
          <div className="space-y-4 py-4">
            <video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted playsInline />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowCamera(false)}>Cancel</Button>
              <Button size="sm" onClick={handleCapture} disabled={isProcessingPhoto}>{isProcessingPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Capture'}</Button>
            </div>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <ScrollArea className="h-[60vh]">
                <div className="space-y-4 pr-6">
                  {/* Duplicate Warning */}
                  {duplicatePerson && (
                    <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 animate-in fade-in zoom-in-95">
                        <UserCircle2 className="h-4 w-4" />
                        <AlertTitle className="text-[10px] font-black uppercase tracking-widest">Duplicate Detected</AlertTitle>
                        <AlertDescription className="text-[11px] font-bold">
                            <span className="text-destructive">{duplicatePerson.fullName}</span> is already registered with this phone number. Saving will update their existing record.
                        </AlertDescription>
                    </Alert>
                  )}

                  <div className="flex flex-col items-center gap-4 pt-2">
                    <Avatar className="h-24 w-24 border-2 border-primary/10">
                      <AvatarImage src={photoPreview || person?.photoUrl} />
                      <AvatarFallback className="bg-primary/5 text-primary">{form.watch("fullName")?.charAt(0) || '?'}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isProcessingPhoto}><Upload className="mr-2 h-4 w-4" /> Gallery</Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowCamera(true)} disabled={isProcessingPhoto}><Camera className="mr-2 h-4 w-4" /> Camera</Button>
                      </div>
                      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                    </div>
                  </div>

                  <FormField control={form.control} name="fullName" render={({ field }) => (<FormItem><FormLabel>Full Name</FormLabel><FormControl><Input placeholder="Name..." {...field} /></FormControl><FormMessage /></FormItem>)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="phone" render={({ field }) => (
                        <FormItem>
                            <FormLabel className="flex items-center justify-between">
                                Phone Number
                                {isCheckingDuplicate && <Loader2 className="h-3 w-3 animate-spin opacity-50" />}
                            </FormLabel>
                            <FormControl><Input placeholder="10 digits..." {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="age" render={({ field }) => (<FormItem><FormLabel>Age</FormLabel><Select onValueChange={(value) => field.onChange(Number(value))} value={String(field.value)}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent>{ageOptions.map(age => <SelectItem key={age} value={String(age)}>{age}</SelectItem>)}</SelectContent></Select></FormItem>)} />
                  </div>
                  <FormField control={form.control} name="currentFolkStage" render={({ field }) => (<FormItem><FormLabel>Folk Stage</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{currentFolkStages.map(stage => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="relationshipStatus" render={({ field }) => (<FormItem><FormLabel>Relationship</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="Single">Single</SelectItem><SelectItem value="Married">Married</SelectItem></SelectContent></Select></FormItem>)} />
                    <FormField control={form.control} name="verifiedByFg" render={({ field }) => (<FormItem><FormLabel>Verified by FG?</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={!isPrivileged}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent></Select></FormItem>)} />
                  </div>

                  <FormField control={form.control} name="location" render={({ field }) => (<FormItem><FormLabel>Location</FormLabel><FormControl><Input placeholder="City/Area..." {...field} /></FormControl></FormItem>)} />
                  <FormField control={form.control} name="stayingWith" render={({ field }) => (<FormItem><FormLabel>Staying With</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{stayingWithOptions.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="occupation" render={({ field }) => (<FormItem><FormLabel>Occupation</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{occupationOptions.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="organisation" render={({ field }) => (<FormItem><FormLabel>Organisation</FormLabel><FormControl><Input placeholder="College/Company..." {...field} /></FormControl></FormItem>)} />
                  </div>

                  <FormField control={form.control} name="sgRating" render={({ field }) => (<FormItem><FormLabel>Rating ({Number(field.value || 0).toFixed(1)})</FormLabel><FormControl><Slider value={[field.value || 0]} onValueChange={(v) => field.onChange(v[0])} min={0} max={5} step={0.5} /></FormControl></FormItem>)} />
                  
                  <FormField control={form.control} name="contactSource" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Sources</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-between font-normal h-10 px-3 py-2 text-left">
                            <span className="truncate">
                              {(field.value || []).length > 0 
                                ? `${field.value.length} sources selected` 
                                : "Select sources..."}
                            </span>
                            <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[240px] p-0" align="start">
                          <div className="p-2 max-h-[300px] overflow-y-auto">
                            {contactSourceOptions.map((o) => (
                              <div key={o} className="flex items-center space-x-2 p-2 hover:bg-muted rounded-md cursor-pointer" onClick={() => {
                                  const current = field.value || [];
                                  const next = current.includes(o) ? current.filter(s => s !== o) : [...current, o];
                                  field.onChange(next);
                                }}>
                                <Checkbox checked={(field.value || []).includes(o)} onCheckedChange={() => {}} />
                                <span className="text-sm">{o}</span>
                              </div>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </FormItem>
                  )} />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="folkId" render={({ field }) => (<FormItem><FormLabel>Folk ID</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="chantingStatus" render={({ field }) => (<FormItem><FormLabel>Chanting Rounds</FormLabel><Select onValueChange={(v) => field.onChange(Number(v))} value={String(field.value || 0)}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{chantingRoundOptions.map(r => <SelectItem key={r} value={String(r)}>{r}</SelectItem>)}</SelectContent></Select></FormItem>)} />
                  </div>

                  <FormField control={form.control} name="enablerInTouchWith" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Primary Enabler</FormLabel>
                      <Select onValueChange={(v) => field.onChange(v === '__NONE__' ? '' : v)} value={field.value || '__NONE__'} disabled={!isPrivileged}>
                        <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                        <SelectContent><SelectItem value="__NONE__">None</SelectItem>{enablerOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}</SelectContent>
                      </Select>
                    </FormItem>
                  )} />

                  {customFields.length > 0 && (
                    <div className="space-y-4 pt-4 border-t">
                      <h3 className="text-lg font-medium">Custom Fields</h3>
                      {customFields.map(field => (
                        <div key={field.id} className="space-y-1">
                          <Label>{field.label}</Label>
                          {renderCustomField(field)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </ScrollArea>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting || isProcessingPhoto}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Contact'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
