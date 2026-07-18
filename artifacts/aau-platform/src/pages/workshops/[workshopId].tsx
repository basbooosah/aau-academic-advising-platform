import { useRoute, Link } from "wouter";
import { useState } from "react";
import { 
  useGetWorkshop, 
  useGetWorkshopMaterials, 
  useGenerateWorkshopMaterials,
  useDeleteWorkshop,
  useUpdateWorkshop
} from "@workspace/api-client-react";
import { getGetWorkshopQueryKey, getGetWorkshopMaterialsQueryKey, getListWorkshopsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, 
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, 
  AlertDialogTitle, AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, Calendar, Clock, MapPin, Video, Copy, Wand2,
  Share2, MessageCircle, Mail, FileText, Check, Trash2, Edit
} from "lucide-react";
import { WorkshopTypeBadge, WorkshopStatusBadge } from "./index";
import { UpdateWorkshopRequestStatus } from "@workspace/api-client-react";

function CopyTextarea({ value, label }: { value: string | null | undefined, label: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    toast({ title: "Copied to clipboard", duration: 2000 });
    setTimeout(() => setCopied(false), 2000);
  };

  if (!value) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground bg-muted/20 rounded-md border border-dashed">
        <Wand2 className="w-8 h-8 text-muted-foreground/30 mb-3" />
        <p>Material not generated yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{label}</h3>
        <Button size="sm" variant="secondary" className="gap-1.5 h-8" onClick={handleCopy}>
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied!" : "Copy Text"}
        </Button>
      </div>
      <Textarea 
        readOnly 
        value={value} 
        className="min-h-[300px] font-mono text-sm leading-relaxed resize-none bg-muted/30 focus-visible:ring-0 focus-visible:ring-offset-0 border-border"
      />
    </div>
  );
}

export default function WorkshopDetail() {
  const [, params] = useRoute("/workshops/:workshopId");
  const [, setLocation] = useLocation();
  const workshopId = parseInt(params?.workshopId || "0", 10);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: workshop, isLoading: loadingWorkshop } = useGetWorkshop(workshopId, {
    query: { enabled: !!workshopId, queryKey: getGetWorkshopQueryKey(workshopId) }
  });

  const { data: materials, isLoading: loadingMaterials } = useGetWorkshopMaterials(workshopId, {
    query: { enabled: !!workshopId && !!workshop?.hasMaterials, queryKey: getGetWorkshopMaterialsQueryKey(workshopId) }
  });

  const generateMaterials = useGenerateWorkshopMaterials();
  const deleteWorkshop = useDeleteWorkshop();
  const updateWorkshop = useUpdateWorkshop();

  const handleGenerate = () => {
    generateMaterials.mutate({ workshopId }, {
      onSuccess: () => {
        toast({ title: "Materials generated successfully", description: "AI has drafted your marketing copy." });
        queryClient.invalidateQueries({ queryKey: getGetWorkshopQueryKey(workshopId) });
        queryClient.invalidateQueries({ queryKey: getGetWorkshopMaterialsQueryKey(workshopId) });
      },
      onError: () => {
        toast({ 
          title: "Generation failed", 
          description: "An error occurred while generating materials.",
          variant: "destructive" 
        });
      }
    });
  };

  const handleDelete = () => {
    deleteWorkshop.mutate({ workshopId }, {
      onSuccess: () => {
        toast({ title: "Event deleted successfully" });
        queryClient.invalidateQueries({ queryKey: getListWorkshopsQueryKey() });
        setLocation("/workshops");
      },
      onError: () => {
        toast({ 
          title: "Failed to delete", 
          description: "An error occurred while deleting the event.",
          variant: "destructive" 
        });
      }
    });
  };

  const toggleStatus = () => {
    if (!workshop) return;
    const newStatus = workshop.status === 'published' 
      ? UpdateWorkshopRequestStatus.draft 
      : UpdateWorkshopRequestStatus.published;
      
    updateWorkshop.mutate({
      workshopId,
      data: { status: newStatus }
    }, {
      onSuccess: () => {
        toast({ title: `Event marked as ${newStatus}` });
        queryClient.invalidateQueries({ queryKey: getGetWorkshopQueryKey(workshopId) });
        queryClient.invalidateQueries({ queryKey: getListWorkshopsQueryKey() });
      }
    });
  };

  if (loadingWorkshop) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full space-y-6">
        <Skeleton className="h-12 w-1/3" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (!workshop) {
    return (
      <div className="p-4 md:p-8 text-center">
        <h2 className="text-2xl font-bold">Event not found</h2>
        <Link href="/workshops">
          <Button variant="link" className="mt-4">Return to Events</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full">
      <div className="flex items-start gap-2 mb-6">
        <Link href="/workshops">
          <Button variant="ghost" size="icon" className="h-8 w-8 mt-1 text-muted-foreground hover:text-foreground shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="text-3xl font-serif font-bold text-primary tracking-tight leading-tight">
              {workshop.title}
            </h1>
            <WorkshopTypeBadge type={workshop.type} />
            <WorkshopStatusBadge status={workshop.status} />
          </div>
          <p className="text-muted-foreground flex items-center gap-2">
            Created {format(new Date(workshop.createdAt), 'MMM d, yyyy')} • {workshop.semester} {workshop.academicYear}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={toggleStatus}>
            {workshop.status === 'published' ? 'Unpublish' : 'Publish'}
          </Button>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                <Trash2 className="w-4 h-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Event</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this event? This will also delete all generated marketing materials. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Card className="lg:col-span-1 shadow-sm border-t-4 border-t-secondary h-fit">
          <CardHeader className="bg-muted/10 pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="w-5 h-5 text-secondary" />
              Event Details
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            {workshop.description && (
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Description</h4>
                <p className="text-sm text-foreground/90 leading-relaxed">{workshop.description}</p>
              </div>
            )}
            
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Logistics</h4>
              
              {workshop.date && (
                <div className="flex items-start gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4 text-primary" />
                  </div>
                  <div className="pt-1.5 font-medium">{format(new Date(workshop.date), 'EEEE, MMMM d, yyyy')}</div>
                </div>
              )}
              
              {workshop.time && (
                <div className="flex items-start gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-primary" />
                  </div>
                  <div className="pt-1.5 font-medium">{workshop.time}</div>
                </div>
              )}
              
              {workshop.location && (
                <div className="flex items-start gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-secondary/20 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-secondary-foreground" />
                  </div>
                  <div className="pt-1.5 font-medium">{workshop.location}</div>
                </div>
              )}
              
              {workshop.teamsLink && (
                <div className="flex items-start gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <Video className="w-4 h-4 text-blue-700" />
                  </div>
                  <div className="pt-1.5">
                    <a href={workshop.teamsLink} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-medium break-all">
                      Virtual Meeting Link
                    </a>
                  </div>
                </div>
              )}
            </div>

            {workshop.presenters && workshop.presenters.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Presenters</h4>
                <div className="flex flex-wrap gap-2">
                  {workshop.presenters.map(p => (
                    <span key={p} className="bg-muted px-2.5 py-1 rounded-md text-sm font-medium">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {workshop.audience && (
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Target Audience</h4>
                <p className="text-sm font-medium">{workshop.audience}</p>
              </div>
            )}
            
            {workshop.registrationLink && (
              <div className="pt-2">
                <Button className="w-full gap-2" variant="secondary" asChild>
                  <a href={workshop.registrationLink} target="_blank" rel="noreferrer">
                    View Registration Form
                  </a>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 shadow-sm border-t-4 border-t-primary flex flex-col">
          <CardHeader className="bg-muted/10 pb-4 border-b flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-primary" />
                Marketing Materials
              </CardTitle>
              <CardDescription>AI-generated copy for promotion and communication</CardDescription>
            </div>
            <Button 
              onClick={handleGenerate} 
              disabled={generateMaterials.isPending}
              className="gap-2 shadow-sm"
            >
              <Wand2 className="w-4 h-4" /> 
              {generateMaterials.isPending ? "Generating..." : workshop.hasMaterials ? "Regenerate All" : "Generate Materials"}
            </Button>
          </CardHeader>
          <CardContent className="p-0 flex-1 flex flex-col">
            {loadingMaterials && workshop.hasMaterials ? (
              <div className="p-8 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-[300px] w-full" />
              </div>
            ) : !workshop.hasMaterials && !materials ? (
              <div className="flex-1 flex flex-col items-center justify-center py-24 px-4 text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
                  <Wand2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No materials generated yet</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  Click the button above to automatically generate email invitations, WhatsApp texts, and social media captions based on the event details.
                </p>
                <Button onClick={handleGenerate} disabled={generateMaterials.isPending} className="gap-2">
                  <Wand2 className="w-4 h-4" /> Generate Now
                </Button>
              </div>
            ) : materials ? (
              <Tabs defaultValue="invitation" className="w-full flex-1 flex flex-col">
                <div className="px-6 pt-4 border-b">
                  <TabsList className="w-full justify-start h-auto p-1 bg-muted/50 overflow-x-auto">
                    <TabsTrigger value="invitation" className="data-[state=active]:bg-background py-2">
                      <Mail className="w-4 h-4 mr-2" /> Email Invite
                    </TabsTrigger>
                    <TabsTrigger value="reminder" className="data-[state=active]:bg-background py-2">
                      <Clock className="w-4 h-4 mr-2" /> Reminder
                    </TabsTrigger>
                    <TabsTrigger value="whatsapp" className="data-[state=active]:bg-background py-2">
                      <MessageCircle className="w-4 h-4 mr-2" /> WhatsApp
                    </TabsTrigger>
                    <TabsTrigger value="social" className="data-[state=active]:bg-background py-2">
                      <Share2 className="w-4 h-4 mr-2" /> Social Media
                    </TabsTrigger>
                    <TabsTrigger value="flyer" className="data-[state=active]:bg-background py-2">
                      <FileText className="w-4 h-4 mr-2" /> Flyer Copy
                    </TabsTrigger>
                  </TabsList>
                </div>
                
                <div className="p-6 flex-1">
                  <TabsContent value="invitation" className="mt-0 h-full">
                    <CopyTextarea value={materials.emailInvitation} label="Email Invitation Template" />
                  </TabsContent>
                  <TabsContent value="reminder" className="mt-0 h-full">
                    <CopyTextarea value={materials.reminderEmail} label="Reminder Email Template" />
                  </TabsContent>
                  <TabsContent value="whatsapp" className="mt-0 h-full">
                    <CopyTextarea value={materials.whatsappText} label="WhatsApp Broadcast Text" />
                  </TabsContent>
                  <TabsContent value="social" className="mt-0 h-full">
                    <CopyTextarea value={materials.socialMediaCaption} label="Instagram / LinkedIn Caption" />
                  </TabsContent>
                  <TabsContent value="flyer" className="mt-0 h-full">
                    <CopyTextarea value={materials.flyerText} label="Flyer/Poster Text Content" />
                  </TabsContent>
                </div>
              </Tabs>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
// Using generic location hook at bottom to satisfy imports if not placed at top
import { useLocation } from "wouter";
