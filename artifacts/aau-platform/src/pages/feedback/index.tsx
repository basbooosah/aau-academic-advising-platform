import React, { useState } from "react";
import { Link } from "wouter";
import { 
  useListSurveys, 
  useCreateSurvey, 
  useDeleteSurvey,
  SurveyQuestionType
} from "@workspace/api-client-react";
import { 
  Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { 
  MessageSquare, Plus, QrCode, BarChart3, Trash2, Calendar, CheckCircle2, Copy
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function SurveysList() {
  const { data: surveys, isLoading } = useListSurveys();
  const createSurvey = useCreateSurvey();
  const deleteSurvey = useDeleteSurvey();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newWorkshopId, setNewWorkshopId] = useState("");

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [activeQrUrl, setActiveQrUrl] = useState<string | null>(null);
  const [activeShareLink, setActiveShareLink] = useState<string | null>(null);

  const handleCreate = () => {
    if (!newTitle) {
      toast.error("Title is required");
      return;
    }

    // Creating with default questions as specified
    const defaultQuestions = [
      { text: "Overall, how would you rate this session?", type: SurveyQuestionType.scale, required: true },
      { text: "Was the material presented clearly?", type: SurveyQuestionType.scale, required: true },
      { text: "Would you recommend this session to others?", type: SurveyQuestionType.yesno, required: true },
      { text: "What could be improved?", type: SurveyQuestionType.text, required: false }
    ];

    createSurvey.mutate({
      workshopId: newWorkshopId ? parseInt(newWorkshopId, 10) : undefined,
      data: {
        title: newTitle,
        description: newDescription || undefined,
        questions: defaultQuestions
      }
    }, {
      onSuccess: () => {
        toast.success("Survey created successfully");
        setIsCreateOpen(false);
        setNewTitle("");
        setNewDescription("");
        setNewWorkshopId("");
        queryClient.invalidateQueries({ queryKey: ["surveys"] }); // Simple invalidation for the list
      },
      onError: () => toast.error("Failed to create survey")
    });
  };

  const handleDelete = (id: number) => {
    deleteSurvey.mutate({ surveyId: id }, {
      onSuccess: () => {
        toast.success("Survey deleted");
        queryClient.invalidateQueries({ queryKey: ["surveys"] });
      },
      onError: () => toast.error("Failed to delete survey")
    });
  };

  const handleOpenQr = async (id: number) => {
    try {
      const res = await fetch(`/api/surveys/${id}/qr`);
      if (!res.ok) throw new Error("Failed to load QR code");
      const data = await res.json();
      setActiveQrUrl(data.qrDataUrl);
      setActiveShareLink(data.shareableLink);
      setQrModalOpen(true);
    } catch (err) {
      toast.error("Could not generate QR code");
    }
  };

  const copyLink = () => {
    if (activeShareLink) {
      navigator.clipboard.writeText(activeShareLink);
      toast.success("Link copied to clipboard");
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-primary tracking-tight">Feedback Surveys</h1>
          <p className="text-muted-foreground mt-1">Manage feedback forms and collect responses from students.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-sm whitespace-nowrap bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4" /> Create Survey
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-primary">Create New Survey</DialogTitle>
              <DialogDescription>
                Set up a new feedback form. Default questions will be added automatically. You can customize them after creation.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-navy font-semibold">Survey Title <span className="text-destructive">*</span></Label>
                <Input 
                  id="title" 
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. End of Semester Feedback" 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="workshop" className="text-navy font-semibold">Link to Workshop ID (Optional)</Label>
                <Input 
                  id="workshop" 
                  type="number"
                  value={newWorkshopId}
                  onChange={(e) => setNewWorkshopId(e.target.value)}
                  placeholder="Enter numeric Workshop ID" 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc" className="text-navy font-semibold">Description (Optional)</Label>
                <Textarea 
                  id="desc" 
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Brief description for the respondents..." 
                  className="resize-none"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={createSurvey.isPending}>
                {createSurvey.isPending ? "Creating..." : "Create Survey"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4].map(i => (
            <Card key={i} className="h-[250px]">
              <CardHeader><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/2" /></CardHeader>
              <CardContent><Skeleton className="h-20 w-full" /></CardContent>
            </Card>
          ))}
        </div>
      ) : surveys && surveys.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {surveys.map((survey) => (
            <Card key={survey.id} className="flex flex-col hover:shadow-md transition-shadow bg-white border-t-4 border-t-teal">
              <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="outline" className={survey.isActive ? "bg-green-50 text-green-700 border-green-200" : "bg-muted text-muted-foreground"}>
                    {survey.isActive ? "Active" : "Inactive"}
                  </Badge>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-navy bg-navy/5 px-2 py-1 rounded-md">
                    <MessageSquare className="w-3 h-3" /> {survey.responseCount}
                  </div>
                </div>
                <CardTitle className="text-lg text-navy line-clamp-1">{survey.title}</CardTitle>
                {survey.workshopTitle && (
                  <CardDescription className="text-xs font-medium text-teal flex items-center gap-1 mt-1 truncate">
                    <Calendar className="w-3 h-3" /> {survey.workshopTitle}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="pt-4 pb-2 flex-1">
                <div className="text-sm text-muted-foreground flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-4 h-4 text-primary/60" /> Created {format(new Date(survey.createdAt), "MMM d, yyyy")}
                </div>
              </CardContent>
              <CardFooter className="pt-2 pb-4 px-4 flex flex-wrap gap-2 border-t border-border/50 mt-auto bg-muted/5">
                <Link href={`/feedback/${survey.id}`} className="flex-1">
                  <Button variant="default" size="sm" className="w-full gap-1.5 bg-primary">
                    <BarChart3 className="w-3.5 h-3.5" /> Analytics
                  </Button>
                </Link>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1 gap-1.5 border-teal text-teal hover:bg-teal hover:text-white"
                  onClick={() => handleOpenQr(survey.id)}
                >
                  <QrCode className="w-3.5 h-3.5" /> Share
                </Button>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Survey?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete the survey and all collected responses. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction className="bg-destructive text-white" onClick={() => handleDelete(survey.id)}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed border-2 bg-beige/30">
          <CardContent className="py-16 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
              <MessageSquare className="w-8 h-8 text-teal" />
            </div>
            <h3 className="text-xl font-serif text-navy mb-2">No surveys found</h3>
            <p className="text-muted-foreground max-w-sm mb-6">Create feedback surveys to measure satisfaction and gather insights from your events.</p>
            <Button className="bg-primary gap-2" onClick={() => setIsCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Create First Survey
            </Button>
          </CardContent>
        </Card>
      )}

      {/* QR Code Modal */}
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="sm:max-w-[400px] text-center flex flex-col items-center">
          <DialogHeader className="w-full text-center mb-4">
            <DialogTitle className="text-xl text-navy">Share Survey</DialogTitle>
            <DialogDescription>Have students scan this code to participate.</DialogDescription>
          </DialogHeader>
          
          {activeQrUrl ? (
            <div className="bg-white p-4 rounded-xl shadow-sm border border-border mb-6">
              <img src={activeQrUrl} alt="Survey QR Code" className="w-48 h-48 mx-auto" />
            </div>
          ) : (
            <Skeleton className="w-48 h-48 rounded-xl mb-6" />
          )}

          <div className="w-full space-y-2 text-left">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Direct Link</Label>
            <div className="flex gap-2">
              <Input value={activeShareLink || ""} readOnly className="bg-muted text-sm font-mono" />
              <Button variant="outline" size="icon" onClick={copyLink} className="shrink-0 border-teal text-teal hover:bg-teal hover:text-white">
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
