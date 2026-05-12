
'use client';

import * as React from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, CheckCircle2, Camera, Upload, SwitchCamera, User, AlertCircle } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { upsertPerson } from '@/services/people-service';
import { addPeopleToGroup } from '@/services/groups-service';
import { markAttendance } from '@/services/attendance-service';
import { getStayingWithOptions, getOccupationStatuses } from '@/services/settings-service';
import type { AppUser, Person } from '@/lib/types';
import { createInitialProgress } from '@/lib/data';
import Image from 'next/image';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import placeholderData from '@/app/lib/placeholder-images.json';

const registrationSchema = z.object({
  fullName: z.string().min(2, 'Full name is required.'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number.'),
  age: z.coerce.number().min(16, 'Must be at least 16').max(40, 'Must be at most 40'),
  location: z.string().min(2, 'Location is required.'),
  stayingWith: z.string().min(1, 'Please select who you are staying with.'),
  occupation: z.string().min(1, 'Occupation is required.'),
  organisation: z.string().optional(),
  nativePlace: z.string().optional(),
  relationshipStatus: z.enum(['Single', 'Married']).default('Single'),
});

type RegistrationValues = z.infer<typeof registrationSchema>;

const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 600;
        const scaleSize = Math.min(1, MAX_WIDTH / img.width);
        
        canvas.width = img.width * scaleSize;
        canvas.height = img.height * scaleSize;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context not available'));
          return;
        }
        
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    };
    reader.onerror = reject;
  });
};

function RegistrationForm() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const ownerId = params.id as string;
  const groupId = searchParams.get('groupId');

  const [owner, setOwner] = React.useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const [stayingWithOptions, setStayingWithOptions] = React.useState<string[]>([]);
  const [occupationOptions, setOccupationOptions] = React.useState<string[]>([]);

  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
  const [showCamera, setShowCamera] = React.useState(false);
  const [hasCameraPermission, setHasCameraPermission] = React.useState<boolean | null>(null);
  const [cameraMode, setCameraMode] = React.useState<'user' | 'environment'>('user');
  const [isProcessingPhoto, setIsProcessingPhoto] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const form = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      age: 18,
      location: '',
      stayingWith: '',
      occupation: 'Student',
      organisation: '',
      nativePlace: '',
      relationshipStatus: 'Single',
    },
  });

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const [userDoc, stayingData, occupationData] = await Promise.all([
          getDoc(doc(db, 'users', ownerId)),
          getStayingWithOptions(),
          getOccupationStatuses(),
        ]);

        if (userDoc.exists()) {
          setOwner({ id: userDoc.id, ...userDoc.data() } as AppUser);
        }
        setStayingWithOptions(stayingData);
        setOccupationOptions(occupationData);
      } catch (e) {
        console.error('Error fetching initial data', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [ownerId]);

  React.useEffect(() => {
    if (!showCamera) return;

    let activeStream: MediaStream | null = null;
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: cameraMode },
        });
        activeStream = stream;
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        setHasCameraPermission(false);
      }
    };

    getCameraPermission();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [showCamera, cameraMode]);

  const handleCapture = async () => {
    if (videoRef.current) {
      setIsProcessingPhoto(true);
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob(async (blob) => {
          if (blob) {
            const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
            try {
              const compressed = await compressImage(file);
              setPhotoPreview(compressed);
              setShowCamera(false);
            } catch (e) {
              toast({ variant: 'destructive', title: 'Processing failed', description: 'Could not process the captured photo.' });
            } finally {
              setIsProcessingPhoto(false);
            }
          }
        }, 'image/jpeg', 0.7);
      }
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setIsProcessingPhoto(true);
      try {
        const compressed = await compressImage(file);
        setPhotoPreview(compressed);
      } catch (e) {
        toast({ variant: 'destructive', title: 'Upload failed', description: 'Could not process the image.' });
      } finally {
        setIsProcessingPhoto(false);
        if (event.target) event.target.value = '';
      }
    }
  };

  const onSubmit = async (data: RegistrationValues) => {
    if (!owner) return;
    setIsSubmitting(true);

    try {
      const personData: Partial<Person> = {
        ...data,
        photoUrl: photoPreview || 'https://placehold.co/100x100/3F51B5/white?text=' + data.fullName.charAt(0),
        sgRating: 0,
        contactSource: ['Public Registration'],
        chantingStatus: 0,
        fromOtherCamp: false,
        enablerInTouchWith: owner.role.includes('Folk Enabler') ? owner.name : '',
        folkGuideId: owner.role.includes('Folk Guide') ? owner.id : (owner.reportsTo?.guideId || ''),
        folkGuide: owner.role.includes('Folk Guide') ? `${owner.name} (${owner.fgCode})` : (owner.reportsTo ? `${owner.reportsTo.guideName} (${owner.reportsTo.guideFgCode})` : ''),
        currentFolkStage: 'Fresh Lead',
        progress: createInitialProgress(),
        verifiedByFg: 'No', // Default
      };

      const actorInfo = { id: 'public-form', name: 'Public Lead', role: [] as any };
      const result = await upsertPerson(personData, actorInfo);

      if (result.success && result.person) {
        // If groupId is present, add them to the group AND mark attendance
        if (groupId) {
            await addPeopleToGroup(groupId, [result.person.id], actorInfo);
            const groupSnap = await getDoc(doc(db, 'groups', groupId));
            if (groupSnap.exists()) {
                await markAttendance(result.person.id, groupId, groupSnap.data().name);
            }
        }
        setIsSubmitted(true);
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
    } catch (e) {
      toast({ variant: 'destructive', title: 'Error', description: 'Submission failed. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const logo = placeholderData.app_logo;

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4 bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4 bg-background">
        <Card className="max-w-sm w-full text-center">
          <CardHeader>
            <CardTitle className="text-destructive">Link Invalid</CardTitle>
            <CardDescription>This registration link is no longer valid or has expired.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4 bg-background">
        <Card className="max-w-sm w-full text-center py-8">
          <CardHeader>
            <div className="mx-auto bg-green-100 p-3 rounded-full w-fit mb-4">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <CardTitle className="text-2xl font-bold">Registration Successful!</CardTitle>
            <CardDescription className="text-base pt-2">
              Thank you for sharing your details. Our team will get in touch with you soon.
            </CardDescription>
          </CardHeader>
          <CardContent>
             <p className="text-sm font-medium text-primary">Hare Krishna!</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 p-4 pb-12">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="bg-primary p-2 rounded-full shadow-lg border-2 border-primary/20 h-20 w-20 flex items-center justify-center overflow-hidden">
            <Image 
              src={logo.url} 
              alt={logo.alt} 
              width={64}
              height={64}
              className="object-contain"
              data-ai-hint={logo.hint}
            />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-black text-primary tracking-tight">FOLK SPIRITUAL GEMS</h1>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Contact Registration</p>
          </div>
        </div>

        <Card className="shadow-xl border-t-4 border-t-primary">
          <CardHeader>
            <CardTitle>Welcome!</CardTitle>
            <CardDescription>Please fill in your details to stay connected with our community.</CardDescription>
          </CardHeader>
          <CardContent>
            {showCamera ? (
              <div className="space-y-4 py-4">
                <video
                  ref={videoRef}
                  className="w-full aspect-square object-cover rounded-md bg-muted"
                  autoPlay
                  muted
                  playsInline
                />
                {hasCameraPermission === false && (
                  <Alert variant="destructive">
                    <AlertTitle>Camera Access Required</AlertTitle>
                    <AlertDescription>Please allow camera access in your browser to take a photo.</AlertDescription>
                  </Alert>
                )}
                <div className="flex justify-center gap-3">
                  <Button variant="outline" onClick={() => setShowCamera(false)}>Cancel</Button>
                  <Button variant="outline" onClick={() => setCameraMode(prev => prev === 'user' ? 'environment' : 'user')}>
                    <SwitchCamera className="h-4 w-4 mr-2" /> Flip
                  </Button>
                  <Button onClick={handleCapture} disabled={!hasCameraPermission || isProcessingPhoto}>
                    {isProcessingPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Capture'}
                  </Button>
                </div>
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="flex flex-col items-center gap-4 mb-6">
                    <div className="relative">
                      <Avatar className="h-24 w-24 border-2 border-primary/20">
                        <AvatarImage src={photoPreview || ''} />
                        <AvatarFallback className="bg-muted text-muted-foreground">
                          {isProcessingPhoto ? <Loader2 className="h-12 w-12 animate-spin" /> : <User className="h-12 w-12" />}
                        </AvatarFallback>
                      </Avatar>
                      {isProcessingPhoto && (
                        <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-full">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isProcessingPhoto}
                        >
                          <Upload className="mr-2 h-4 w-4" /> Gallery
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCamera(true)}
                          disabled={isProcessingPhoto}
                        >
                          <Camera className="mr-2 h-4 w-4" /> Camera
                        </Button>
                      </div>
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Max 2MB (Auto-compressed)
                      </p>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="image/*"
                      />
                    </div>
                  </div>

                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl><Input placeholder="Your name" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mobile Number</FormLabel>
                        <FormControl><Input placeholder="10-digit number" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="age"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Age</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Location</FormLabel>
                          <FormControl><Input placeholder="e.g. Pune" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="occupation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Occupation</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {occupationOptions.map(opt => (
                                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="stayingWith"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Staying With</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {stayingWithOptions.map(opt => (
                                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="relationshipStatus"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Relationship Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Single">Single</SelectItem>
                            <SelectItem value="Married">Married</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="organisation"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>College / Company</FormLabel>
                        <FormControl><Input placeholder="Name of institution" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="nativePlace"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Native Place</FormLabel>
                        <FormControl><Input placeholder="Home town" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full h-12 text-lg font-bold shadow-md mt-4" disabled={isSubmitting || isProcessingPhoto}>
                    {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
                    Submit Details
                  </Button>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
        
        <p className="text-center text-[10px] text-muted-foreground uppercase tracking-wider">
          Managed by {owner.name} • {owner.role.join(', ')}
        </p>
      </div>
    </div>
  );
}

export default function PublicRegistrationPage() {
  return (
    <React.Suspense fallback={<div className="flex min-h-screen items-center justify-center p-4 bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <RegistrationForm />
    </React.Suspense>
  );
}
