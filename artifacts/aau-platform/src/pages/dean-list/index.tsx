import { useState, useRef } from "react";
import { useListBatches, useDeleteBatch } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { 
  FileText, Upload, Plus, Trash2, Eye, 
  CheckCircle2, XCircle, Clock, AlertCircle, FileUp
} from "lucide-react";
import { CertificateBatchStatus } from "@workspace/api-client-react";
import { getListBatchesQueryKey } from "@workspace/api-client-react";

export function BatchStatusBadge({ status }: { status: CertificateBatchStatus }) {
  const styles = {
    [CertificateBatchStatus.completed]: "bg-green-50 text-green-700 border-green-200",
    [CertificateBatchStatus.failed]: "bg-red-50 text-red-700 border-red-200",
    [CertificateBatchStatus.processing]: "bg-yellow-50 text-yellow-700 border-yellow-200",
    [CertificateBatchStatus.sending]: "bg-orange-50 text-orange-700 border-orange-200",
    [CertificateBatchStatus.ready]: "bg-blue-50 text-blue-700 border-blue-200",
  };

  const icons = {
    [CertificateBatchStatus.completed]: <CheckCircle2 className="w-3 h-3 mr-1" />,
    [CertificateBatchStatus.failed]: <XCircle className="w-3 h-3 mr-1" />,
    [CertificateBatchStatus.processing]: <Clock className="w-3 h-3 mr-1" />,
    [CertificateBatchStatus.sending]: <Upload className="w-3 h-3 mr-1" />,
    [CertificateBatchStatus.ready]: <CheckCircle2 className="w-3 h-3 mr-1" />,
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status]}`}>
      {icons[status]}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export default function DeanListBatches() {
  const { data: batches, isLoading } = useListBatches();
  const deleteBatch = useDeleteBatch();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Form refs
  const excelRef = useRef<HTMLInputElement>(null);
  const templateRef = useRef<HTMLInputElement>(null);
  const [batchName, setBatchName] = useState("");
  const [semester, setSemester] = useState("");
  const [academicYear, setAcademicYear] = useState("");

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!excelRef.current?.files?.[0] || !batchName || !semester || !academicYear) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields and select an Excel file.",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append("excelFile", excelRef.current.files[0]);
      if (templateRef.current?.files?.[0]) {
        formData.append("templateFile", templateRef.current.files[0]);
      }
      formData.append("batchName", batchName);
      formData.append("semester", semester);
      formData.append("academicYear", academicYear);

      const response = await fetch('/api/dean-list/batches', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      toast({
        title: "Batch uploaded",
        description: "The certificate batch has been created successfully.",
      });
      
      setIsUploadOpen(false);
      queryClient.invalidateQueries({ queryKey: getListBatchesQueryKey() });
      
      // Reset form
      setBatchName("");
      setSemester("");
      setAcademicYear("");
      if (excelRef.current) excelRef.current.value = "";
      if (templateRef.current) templateRef.current.value = "";
      
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "There was an error uploading the batch. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (id: number) => {
    deleteBatch.mutate({ batchId: id }, {
      onSuccess: () => {
        toast({ title: "Batch deleted successfully" });
        queryClient.invalidateQueries({ queryKey: getListBatchesQueryKey() });
      },
      onError: () => {
        toast({ 
          title: "Failed to delete", 
          description: "An error occurred while deleting the batch.",
          variant: "destructive" 
        });
      }
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-primary tracking-tight">Certificate Batches</h1>
          <p className="text-muted-foreground mt-1">Manage and process Dean's List certificates</p>
        </div>
        
        <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-sm whitespace-nowrap">
              <Plus className="w-4 h-4" /> Upload New Batch
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <form onSubmit={handleUpload}>
              <DialogHeader>
                <DialogTitle>Upload Certificate Batch</DialogTitle>
                <DialogDescription>
                  Upload an Excel file containing student data. Optionally, provide a custom Word template.
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-6">
                <div className="grid gap-2">
                  <Label htmlFor="batchName">Batch Name <span className="text-destructive">*</span></Label>
                  <Input 
                    id="batchName" 
                    placeholder="e.g. Fall 2023 FCS IT" 
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="semester">Semester <span className="text-destructive">*</span></Label>
                    <Input 
                      id="semester" 
                      placeholder="e.g. Fall" 
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="academicYear">Academic Year <span className="text-destructive">*</span></Label>
                    <Input 
                      id="academicYear" 
                      placeholder="e.g. 2023-2024" 
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-2 pt-2">
                  <Label htmlFor="excel">Excel Data File (.xlsx) <span className="text-destructive">*</span></Label>
                  <div className="flex items-center gap-2">
                    <Input 
                      id="excel" 
                      type="file" 
                      accept=".xlsx,.xls" 
                      ref={excelRef}
                      required
                      className="file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                    />
                  </div>
                </div>

                <div className="grid gap-2 pt-2">
                  <Label htmlFor="template">Word Template (.docx) <span className="text-muted-foreground font-normal">(Optional)</span></Label>
                  <div className="flex items-center gap-2">
                    <Input 
                      id="template" 
                      type="file" 
                      accept=".docx" 
                      ref={templateRef}
                      className="file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-secondary/20 file:text-secondary-foreground hover:file:bg-secondary/30"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">If omitted, the default institutional template will be used.</p>
                </div>
              </div>
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsUploadOpen(false)} disabled={isUploading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isUploading}>
                  {isUploading ? "Uploading..." : "Upload Batch"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : batches && batches.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[300px]">Batch Info</TableHead>
                    <TableHead>Semester</TableHead>
                    <TableHead className="text-center">Students</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batches.map((batch) => (
                    <TableRow key={batch.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="font-medium text-primary break-words line-clamp-2">
                          {batch.batchName}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(batch.createdAt), 'MMM d, yyyy h:mm a')}
                          {batch.hasTemplate && (
                            <span className="ml-2 inline-flex items-center text-secondary-foreground">
                              <FileUp className="w-3 h-3 mr-0.5" /> Custom Template
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {batch.semester}
                          <div className="text-xs text-muted-foreground">{batch.academicYear}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="font-mono bg-muted/50 px-2 py-1 rounded inline-block text-sm">
                          {batch.studentCount}
                        </div>
                        {batch.status === CertificateBatchStatus.completed && (
                          <div className="text-xs mt-1 text-green-600 font-medium">
                            {batch.sentCount} sent
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <BatchStatusBadge status={batch.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/dean-list/${batch.id}`}>
                            <Button variant="outline" size="sm" className="h-8 shadow-sm">
                              <Eye className="w-4 h-4 mr-1" /> View
                            </Button>
                          </Link>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Batch</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete this batch? This will remove all associated certificates and email logs. This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleDelete(batch.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-16 px-4">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">No batches found</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Upload your first Excel file containing student data to start generating Dean's List certificates.
              </p>
              <Button onClick={() => setIsUploadOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" /> Upload First Batch
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
