import { useRoute, Link } from "wouter";
import { useState } from "react";
import { useGetBatch, useSendBatchEmails, useListCertificates } from "@workspace/api-client-react";
import { getGetBatchQueryKey, getListCertificatesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, Mail, FileText, CheckCircle2, XCircle, 
  Clock, AlertCircle, RefreshCw 
} from "lucide-react";
import { BatchStatusBadge } from "./index";
import { CertificateBatchStatus, CertificateStatus } from "@workspace/api-client-react";

export default function DeanListBatchDetail() {
  const [, params] = useRoute("/dean-list/:batchId");
  const batchId = parseInt(params?.batchId || "0", 10);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: batch, isLoading: loadingBatch } = useGetBatch(batchId, {
    query: { enabled: !!batchId, queryKey: getGetBatchQueryKey(batchId) }
  });

  const { data: certificates, isLoading: loadingCerts } = useListCertificates(
    { batchId }, 
    { query: { enabled: !!batchId, queryKey: getListCertificatesQueryKey({ batchId }) } }
  );

  const sendEmails = useSendBatchEmails();
  
  const [isSendOpen, setIsSendOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState("Congratulations on making the Dean's List!");
  const [emailBody, setEmailBody] = useState("Dear {studentName},\n\nCongratulations on your outstanding academic achievement. You have been placed on the Dean's List for the {semester} {academicYear} semester.\n\nPlease find your certificate attached.\n\nBest regards,\nAcademic Advising Unit\nArab Open University");
  const [replyTo, setReplyTo] = useState("");

  const handleSendEmails = () => {
    if (!emailSubject || !emailBody) {
      toast({
        title: "Missing fields",
        description: "Subject and body are required.",
        variant: "destructive"
      });
      return;
    }

    sendEmails.mutate({
      batchId,
      data: {
        emailSubject,
        emailBody,
        replyTo: replyTo || undefined
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Emails Queued",
          description: "The certificates are being sent to students.",
        });
        setIsSendOpen(false);
        queryClient.invalidateQueries({ queryKey: getGetBatchQueryKey(batchId) });
        queryClient.invalidateQueries({ queryKey: getListCertificatesQueryKey({ batchId }) });
      },
      onError: (err) => {
        toast({
          title: "Failed to send",
          description: "An error occurred while queueing the emails.",
          variant: "destructive"
        });
      }
    });
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: getGetBatchQueryKey(batchId) });
    queryClient.invalidateQueries({ queryKey: getListCertificatesQueryKey({ batchId }) });
    toast({ title: "Data refreshed", duration: 2000 });
  };

  if (loadingBatch) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full space-y-6">
        <Skeleton className="h-12 w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="p-4 md:p-8 text-center">
        <h2 className="text-2xl font-bold">Batch not found</h2>
        <Link href="/dean-list">
          <Button variant="link" className="mt-4">Return to Batches</Button>
        </Link>
      </div>
    );
  }

  const isReadyToSend = batch.status === CertificateBatchStatus.ready || 
                        batch.status === CertificateBatchStatus.completed ||
                        batch.status === CertificateBatchStatus.failed;
                        
  const isSending = batch.status === CertificateBatchStatus.sending || 
                    batch.status === CertificateBatchStatus.processing;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center gap-2 mb-6">
        <Link href="/dean-list">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-serif font-bold text-primary">{batch.batchName}</h1>
            <BatchStatusBadge status={batch.status} />
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {batch.semester} {batch.academicYear} • Created on {format(new Date(batch.createdAt), 'MMMM d, yyyy')}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={handleRefresh} className="h-9 w-9">
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </Button>
          
          <Dialog open={isSendOpen} onOpenChange={setIsSendOpen}>
            <DialogTrigger asChild>
              <Button 
                disabled={!isReadyToSend || isSending} 
                className="gap-2 shadow-sm"
              >
                <Mail className="w-4 h-4" /> Send Emails
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Send Certificates</DialogTitle>
                <DialogDescription>
                  This will email the personalized certificates to all {batch.studentCount} students in this batch.
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="bg-muted p-3 rounded-md text-sm mb-2">
                  <p className="font-semibold mb-1 text-foreground">Available variables:</p>
                  <div className="flex flex-wrap gap-2 text-xs font-mono text-primary">
                    <span>{`{studentName}`}</span>
                    <span>{`{studentId}`}</span>
                    <span>{`{semester}`}</span>
                    <span>{`{academicYear}`}</span>
                    <span>{`{college}`}</span>
                    <span>{`{gpa}`}</span>
                  </div>
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="subject">Email Subject</Label>
                  <Input 
                    id="subject" 
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="replyTo">Reply-To Email <span className="text-muted-foreground font-normal">(Optional)</span></Label>
                  <Input 
                    id="replyTo" 
                    placeholder="advising@aou.edu"
                    value={replyTo}
                    onChange={(e) => setReplyTo(e.target.value)}
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="body">Email Body</Label>
                  <Textarea 
                    id="body" 
                    rows={8}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    className="font-mono text-sm resize-none"
                  />
                </div>
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsSendOpen(false)}>Cancel</Button>
                <Button onClick={handleSendEmails} disabled={sendEmails.isPending}>
                  {sendEmails.isPending ? "Queueing..." : `Send to ${batch.studentCount} Students`}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Students</p>
              <h3 className="text-2xl font-bold mt-1">{batch.studentCount}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <FileText className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Successfully Sent</p>
              <h3 className="text-2xl font-bold mt-1 text-green-600">{batch.sentCount}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Failed to Send</p>
              <h3 className="text-2xl font-bold mt-1 text-destructive">{batch.failedCount}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-destructive">
              <XCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Pending</p>
              <h3 className="text-2xl font-bold mt-1 text-blue-600">
                {batch.studentCount - batch.sentCount - batch.failedCount}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="py-4 border-b">
          <CardTitle className="text-lg">Student Certificates</CardTitle>
          <CardDescription>
            Preview the extracted data and status of individual certificates.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loadingCerts ? (
            <div className="p-8 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : certificates && certificates.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>ID</TableHead>
                    <TableHead>College</TableHead>
                    <TableHead className="text-center">GPA / Credits</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {certificates.map((cert) => (
                    <TableRow key={cert.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="font-medium">{cert.studentName}</div>
                        <div className="text-xs text-muted-foreground">{cert.email}</div>
                      </TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">{cert.studentId}</TableCell>
                      <TableCell className="text-sm">{cert.college}</TableCell>
                      <TableCell className="text-center">
                        <div className="font-mono text-sm font-semibold">{cert.gpa.toFixed(2)}</div>
                        <div className="text-xs text-muted-foreground">{cert.creditHours} cr</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          {cert.status === CertificateStatus.sent ? (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 gap-1 font-normal">
                              <CheckCircle2 className="w-3 h-3" /> Sent
                            </Badge>
                          ) : cert.status === CertificateStatus.failed ? (
                            <div className="flex flex-col gap-1">
                              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 gap-1 font-normal w-fit">
                                <XCircle className="w-3 h-3" /> Failed
                              </Badge>
                              {cert.errorMessage && (
                                <span className="text-[10px] text-destructive max-w-[150px] truncate" title={cert.errorMessage}>
                                  {cert.errorMessage}
                                </span>
                              )}
                            </div>
                          ) : (
                            <Badge variant="outline" className="bg-muted text-muted-foreground font-normal">
                              Pending
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <AlertCircle className="w-8 h-8 mx-auto text-muted-foreground/50 mb-3" />
              <p>No certificates found for this batch.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
