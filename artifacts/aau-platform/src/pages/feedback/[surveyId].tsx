import React, { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { 
  useGetSurvey, useGetSurveyAnalytics, useUpdateSurvey 
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Edit2, Save, QrCode, Copy, Star, MessageSquare, List, Calendar } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from "recharts";
import { toast } from "sonner";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";

const getCount = (dist: any, key: string | number) => {
  if (!dist) return 0;
  return typeof dist[key] === 'number' ? dist[key] : 0;
};

export default function SurveyDetail() {
  const params = useParams<{ surveyId: string }>();
  const numericId = Number(params.surveyId);
  
  const { data: survey, isLoading: loadingSurvey } = useGetSurvey(numericId);
  const { data: analytics, isLoading: loadingAnalytics } = useGetSurveyAnalytics(numericId);
  const updateSurvey = useUpdateSurvey();
  const queryClient = useQueryClient();

  const [isEditMode, setIsEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editIsActive, setEditIsActive] = useState(false);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [activeQrUrl, setActiveQrUrl] = useState<string | null>(null);
  const [activeShareLink, setActiveShareLink] = useState<string | null>(null);

  useEffect(() => {
    if (survey && !isEditMode) {
      setEditTitle(survey.title || "");
      setEditDescription(survey.description || "");
      setEditIsActive(!!survey.isActive);
    }
  }, [survey, isEditMode]);

  const handleSave = () => {
    if (!editTitle) {
      toast.error("Title is required");
      return;
    }
    
    updateSurvey.mutate({
      surveyId: numericId,
      data: {
        title: editTitle,
        description: editDescription,
        isActive: editIsActive
      }
    } as any, {
      onSuccess: () => {
        toast.success("Survey updated successfully");
        setIsEditMode(false);
        // Using simple invalidation 
        queryClient.invalidateQueries({ queryKey: ["surveys"] });
      },
      onError: () => toast.error("Failed to update survey")
    });
  };

  const handleOpenQr = async () => {
    try {
      const res = await fetch(`/api/surveys/${numericId}/qr`);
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
    <div className="p-4 md:p-8 max-w-5xl mx-auto w-full space-y-6">
      <div className="mb-2">
        <Link href="/feedback">
          <Button variant="ghost" size="sm" className="gap-2 -ml-3 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" /> Back to Surveys
          </Button>
        </Link>
      </div>

      {/* Survey Header Card */}
      <Card className="shadow-sm border-t-4 border-t-primary relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-5 pointer-events-none">
          <List className="w-48 h-48 -mt-8 -mr-8 text-primary" />
        </div>
        <CardContent className="p-6 md:p-8 relative z-10">
          {loadingSurvey ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-10 w-full mt-6" />
            </div>
          ) : survey && (
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="flex-1 space-y-4">
                {isEditMode ? (
                  <div className="space-y-4 max-w-2xl bg-muted/20 p-4 rounded-lg border">
                    <div className="space-y-2">
                      <Label className="text-foreground">Survey Title</Label>
                      <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="bg-background" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-foreground">Description</Label>
                      <Textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} className="bg-background" />
                    </div>
                    <div className="flex items-center space-x-2 pt-2">
                      <Switch id="active-status" checked={editIsActive} onCheckedChange={setEditIsActive} />
                      <Label htmlFor="active-status" className="text-foreground font-medium">
                        {editIsActive ? "Currently Accepting Responses" : "Closed for Responses"}
                      </Label>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant="outline" className={survey.isActive ? "bg-green-50 text-green-700 border-green-200" : "bg-muted text-muted-foreground"}>
                          {survey.isActive ? "Active" : "Inactive"}
                        </Badge>
                        <span className="text-xs font-medium text-muted-foreground flex items-center gap-1 bg-muted/50 px-2 py-1 rounded-md">
                          <MessageSquare className="w-3.5 h-3.5" /> {survey.responseCount} Responses
                        </span>
                      </div>
                      <h1 className="text-3xl font-serif font-bold text-foreground mb-2">{survey.title}</h1>
                      {survey.workshopTitle && (
                        <div className="flex items-center gap-2 text-secondary font-medium text-sm">
                          <Calendar className="w-4 h-4" /> Linked to: {survey.workshopTitle}
                        </div>
                      )}
                      {survey.description && (
                        <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-relaxed">{survey.description}</p>
                      )}
                    </div>
                  </>
                )}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto mt-4 md:mt-0">
                {isEditMode ? (
                  <>
                    <Button variant="outline" onClick={() => setIsEditMode(false)} className="flex-1 md:flex-none">Cancel</Button>
                    <Button onClick={handleSave} disabled={updateSurvey.isPending} className="flex-1 md:flex-none gap-2 bg-primary">
                      <Save className="w-4 h-4" /> Save Changes
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => setIsEditMode(true)} className="flex-1 md:flex-none gap-2 border-border/80 text-foreground hover:bg-muted/50">
                      <Edit2 className="w-4 h-4" /> Edit Details
                    </Button>
                    <Button onClick={handleOpenQr} className="flex-1 md:flex-none gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90">
                      <QrCode className="w-4 h-4" /> Share QR Code
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Overview Stats Row */}
      {(!loadingAnalytics && analytics) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="shadow-sm border-none bg-muted/30">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Responses</p>
                <div className="text-3xl font-bold text-foreground">{analytics.totalResponses}</div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="shadow-sm border-none bg-muted/30">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0">
                <Star className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">Avg Satisfaction</p>
                <div className="text-3xl font-bold text-foreground flex items-end gap-1">
                  {analytics.averageSatisfaction ? analytics.averageSatisfaction.toFixed(1) : "-"}
                  <span className="text-lg text-muted-foreground mb-0.5">/ 5</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none bg-muted/30">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-secondary/20 flex items-center justify-center text-secondary shrink-0">
                <List className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">Questions</p>
                <div className="text-3xl font-bold text-foreground">{analytics.questions.length}</div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Per-Question Analytics */}
      <div>
        <h2 className="text-xl font-serif font-bold text-foreground mb-4">Response Breakdown</h2>
        {loadingAnalytics ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-64 w-full" /><Skeleton className="h-64 w-full" />
          </div>
        ) : analytics?.questions && analytics.questions.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {analytics.questions.map((q, idx) => (
              <Card key={q.questionId} className="shadow-sm border-t-4 border-t-secondary/60 flex flex-col">
                <CardHeader className="pb-3 border-b border-border/50 bg-muted/5">
                  <CardTitle className="text-base leading-snug font-semibold text-foreground">
                    {idx + 1}. {q.text}
                  </CardTitle>
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-medium"><MessageSquare className="w-3.5 h-3.5" /> {q.responseCount} answers</span>
                    {q.type === 'scale' && q.averageRating && (
                      <span className="flex items-center gap-1 font-bold text-primary bg-primary/5 px-2 py-0.5 rounded-md">
                        <Star className="w-3.5 h-3.5 fill-primary" /> {q.averageRating.toFixed(1)} Avg
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-6 flex-1 flex flex-col justify-center">
                  {q.type === 'scale' && (
                    <div className="h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={[1,2,3,4,5].map(rating => ({ 
                            rating: `${rating} ★`, 
                            count: getCount(q.distribution, rating)
                          }))} 
                          layout="vertical" 
                          margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" opacity={0.5} />
                          <XAxis type="number" hide />
                          <YAxis dataKey="rating" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 13, fontWeight: 500, fill: 'var(--color-foreground)' }} width={55} />
                          <Tooltip cursor={{ fill: 'var(--color-muted)', opacity: 0.4 }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                          <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={26}>
                            {[1,2,3,4,5].map((_, index) => (
                              <Cell key={`cell-${index}`} fill={index > 2 ? 'var(--color-primary)' : 'var(--color-secondary)'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {q.type === 'yesno' && (
                    <div className="h-[180px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={['Yes', 'No'].map(opt => ({ 
                            option: opt, 
                            count: getCount(q.distribution, opt)
                          }))}
                          margin={{ top: 20, right: 20, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.5} />
                          <XAxis dataKey="option" axisLine={false} tickLine={false} tick={{ fontSize: 14, fontWeight: 600, fill: 'var(--color-foreground)' }} />
                          <YAxis type="number" hide />
                          <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                          <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={70}>
                            <Cell fill="var(--color-primary)" />
                            <Cell fill="var(--color-destructive)" />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {q.type === 'text' && (
                    <div className="space-y-3 max-h-56 overflow-y-auto pr-2 custom-scrollbar w-full">
                      {q.textResponses && q.textResponses.length > 0 ? (
                        q.textResponses.map((resp, i) => (
                          <div key={i} className="bg-muted/10 border border-border/60 p-4 rounded-lg text-sm text-foreground italic relative shadow-sm">
                            <span className="absolute top-2 left-2 text-4xl text-secondary/30 font-serif leading-none">"</span>
                            <p className="relative z-10 pl-6 pt-1 text-muted-foreground">{resp}</p>
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-muted-foreground text-center py-8 bg-muted/20 rounded-lg border border-dashed flex flex-col items-center">
                          <MessageSquare className="w-8 h-8 text-muted-foreground/30 mb-2" />
                          No written responses provided.
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed bg-transparent shadow-none">
            <CardContent className="py-12 text-center text-muted-foreground">
              No questions found for this survey.
            </CardContent>
          </Card>
        )}
      </div>

      {/* Recent Responses Table */}
      {!loadingAnalytics && analytics && (
        <Card className="shadow-sm border-none overflow-hidden">
          <CardHeader className="bg-foreground text-background">
            <CardTitle className="text-lg">Recent Submissions</CardTitle>
            <CardDescription className="text-background/70">Latest records collected</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {analytics.recentResponses && analytics.recentResponses.length > 0 ? (
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow className="border-b-border/60">
                    <TableHead className="font-semibold text-foreground pl-6">Respondent</TableHead>
                    <TableHead className="text-right font-semibold text-foreground pr-6">Submitted At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analytics.recentResponses.map(resp => (
                    <TableRow key={resp.id} className="hover:bg-muted/30 transition-colors border-b-border/40">
                      <TableCell className="font-medium text-foreground pl-6 py-4">
                        {resp.respondentName || <span className="text-muted-foreground italic font-normal">Anonymous Participant</span>}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground text-sm pr-6">
                        {format(new Date(resp.submittedAt), "MMM d, yyyy '·' h:mm a")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-12 text-muted-foreground bg-background">
                No submissions received yet. Share the QR code to start collecting feedback.
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* QR Code Modal */}
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="sm:max-w-[400px] text-center flex flex-col items-center">
          <DialogHeader className="w-full text-center mb-4">
            <DialogTitle className="text-xl font-serif text-foreground">Share Survey</DialogTitle>
            <DialogDescription>Have participants scan this code with their phones.</DialogDescription>
          </DialogHeader>
          
          {activeQrUrl ? (
            <div className="bg-white p-4 rounded-xl shadow-sm border border-border mb-6">
              <img src={activeQrUrl} alt="Survey QR Code" className="w-56 h-56 mx-auto" />
            </div>
          ) : (
            <Skeleton className="w-56 h-56 rounded-xl mb-6" />
          )}

          <div className="w-full space-y-2 text-left">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Direct Share Link</Label>
            <div className="flex gap-2">
              <Input value={activeShareLink || ""} readOnly className="bg-muted text-sm font-mono focus-visible:ring-0" />
              <Button variant="outline" size="icon" onClick={copyLink} className="shrink-0 border-secondary text-secondary hover:bg-secondary hover:text-secondary-foreground transition-colors">
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
