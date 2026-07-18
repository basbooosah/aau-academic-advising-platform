import { useGetDeanListStats, useGetWorkshopStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  FileText, GraduationCap, CheckCircle2, XCircle, 
  Mail, Users, Calendar, ArrowRight, Activity
} from "lucide-react";
import { CertificateBatchStatus } from "@workspace/api-client-react";

export default function Dashboard() {
  const { data: deanStats, isLoading: loadingDean } = useGetDeanListStats();
  const { data: workshopStats, isLoading: loadingWorkshops } = useGetWorkshopStats();

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-primary tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of Academic Advising operations.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Dean's List Module Summary */}
        <Card className="border-t-4 border-t-secondary shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="w-5 h-5 text-primary" />
                Dean's List Processing
              </CardTitle>
              <Link href="/dean-list">
                <Button variant="ghost" size="sm" className="h-8 gap-1">
                  View All <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
            <CardDescription>Certificate generation and distribution stats</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingDean ? (
              <div className="space-y-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : deanStats ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted rounded-lg p-4 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mb-1">
                    <Users className="w-4 h-4" /> Certificates
                  </div>
                  <div className="text-3xl font-bold text-foreground">{deanStats.totalCertificates}</div>
                </div>
                <div className="bg-muted rounded-lg p-4 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mb-1">
                    <Activity className="w-4 h-4" /> Batches
                  </div>
                  <div className="text-3xl font-bold text-foreground">{deanStats.totalBatches}</div>
                </div>
                <div className="bg-primary/5 rounded-lg p-4 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-primary text-sm font-medium mb-1">
                    <CheckCircle2 className="w-4 h-4" /> Emails Sent
                  </div>
                  <div className="text-3xl font-bold text-primary">{deanStats.totalSent}</div>
                </div>
                <div className="bg-destructive/5 rounded-lg p-4 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-destructive text-sm font-medium mb-1">
                    <XCircle className="w-4 h-4" /> Failed
                  </div>
                  <div className="text-3xl font-bold text-destructive">{deanStats.totalFailed}</div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">Unable to load statistics.</div>
            )}
          </CardContent>
        </Card>

        {/* Workshops Module Summary */}
        <Card className="border-t-4 border-t-primary shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <GraduationCap className="w-5 h-5 text-primary" />
                Workshops & Events
              </CardTitle>
              <Link href="/workshops">
                <Button variant="ghost" size="sm" className="h-8 gap-1">
                  View All <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
            <CardDescription>Academic events and orientation statistics</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingWorkshops ? (
              <div className="space-y-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : workshopStats ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted rounded-lg p-4 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mb-1">
                    <Calendar className="w-4 h-4" /> Total Events
                  </div>
                  <div className="text-3xl font-bold text-foreground">{workshopStats.totalWorkshops}</div>
                </div>
                <div className="bg-muted rounded-lg p-4 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mb-1">
                    <CheckCircle2 className="w-4 h-4" /> Completed
                  </div>
                  <div className="text-3xl font-bold text-foreground">{workshopStats.completedCount}</div>
                </div>
                <div className="col-span-2 bg-secondary/10 rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-primary font-medium mb-1">
                      <Calendar className="w-4 h-4" /> Upcoming Events
                    </div>
                    <div className="text-sm text-muted-foreground">Scheduled in the system</div>
                  </div>
                  <div className="text-3xl font-bold text-primary">{workshopStats.upcomingCount}</div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">Unable to load statistics.</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Dean's List Batches</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingDean ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : deanStats?.recentBatches && deanStats.recentBatches.length > 0 ? (
              <div className="rounded-md border overflow-hidden">
                <div className="hidden md:grid grid-cols-5 bg-muted p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <div className="col-span-2">Batch Name</div>
                  <div>Semester</div>
                  <div>Students</div>
                  <div>Status</div>
                </div>
                <div className="divide-y">
                  {deanStats.recentBatches.map(batch => (
                    <Link key={batch.id} href={`/dean-list/${batch.id}`}>
                      <div className="flex flex-col md:grid md:grid-cols-5 p-3 hover:bg-muted/50 transition-colors cursor-pointer text-sm items-start md:items-center gap-2 md:gap-0">
                        <div className="col-span-2 font-medium text-primary break-all">{batch.batchName}</div>
                        <div className="text-muted-foreground">{batch.semester} {batch.academicYear}</div>
                        <div className="font-mono text-muted-foreground">{batch.studentCount}</div>
                        <div>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                            batch.status === CertificateBatchStatus.completed ? 'bg-green-50 text-green-700 border-green-200' :
                            batch.status === CertificateBatchStatus.failed ? 'bg-red-50 text-red-700 border-red-200' :
                            batch.status === CertificateBatchStatus.processing ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                            batch.status === CertificateBatchStatus.sending ? 'bg-orange-50 text-orange-700 border-orange-200' :
                            'bg-blue-50 text-blue-700 border-blue-200'
                          }`}>
                            {batch.status.charAt(0).toUpperCase() + batch.status.slice(1)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
                <FileText className="w-8 h-8 mx-auto text-muted-foreground/50 mb-3" />
                <p>No batches found</p>
                <Link href="/dean-list">
                  <Button variant="link" className="mt-2 text-primary">Upload First Batch</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
