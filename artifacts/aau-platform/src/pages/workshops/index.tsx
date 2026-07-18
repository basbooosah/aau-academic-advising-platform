import { useListWorkshops } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { 
  Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, Calendar, Clock, MapPin, Video, 
  GraduationCap, AlertCircle, ArrowRight
} from "lucide-react";
import { WorkshopType, WorkshopStatus } from "@workspace/api-client-react";

export function WorkshopTypeBadge({ type }: { type: WorkshopType }) {
  const styles = {
    [WorkshopType.workshop]: "bg-blue-50 text-blue-700 border-blue-200",
    [WorkshopType.orientation]: "bg-purple-50 text-purple-700 border-purple-200",
    [WorkshopType.event]: "bg-amber-50 text-amber-700 border-amber-200",
    [WorkshopType.seminar]: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${styles[type]}`}>
      {type.charAt(0).toUpperCase() + type.slice(1)}
    </span>
  );
}

export function WorkshopStatusBadge({ status }: { status: WorkshopStatus }) {
  const styles = {
    [WorkshopStatus.published]: "bg-primary text-primary-foreground border-primary",
    [WorkshopStatus.draft]: "bg-muted text-muted-foreground border-muted-foreground/20",
    [WorkshopStatus.completed]: "bg-green-100 text-green-800 border-green-300",
    [WorkshopStatus.cancelled]: "bg-destructive/10 text-destructive border-destructive/20",
  };

  return (
    <Badge variant="outline" className={`${styles[status]} font-medium`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}

export default function WorkshopsList() {
  const { data: workshops, isLoading } = useListWorkshops();

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-primary tracking-tight">Workshops & Events</h1>
          <p className="text-muted-foreground mt-1">Manage academic advising events and marketing materials</p>
        </div>
        
        <Link href="/workshops/new">
          <Button className="gap-2 shadow-sm whitespace-nowrap">
            <Plus className="w-4 h-4" /> Create Event
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => (
            <Card key={i} className="h-[280px]">
              <CardHeader className="pb-2">
                <Skeleton className="h-6 w-24 mb-2" />
                <Skeleton className="h-6 w-full" />
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2 mt-4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : workshops && workshops.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workshops.map((workshop) => (
            <Card key={workshop.id} className="flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200 border-t-4 border-t-transparent hover:border-t-secondary">
              <CardHeader className="pb-3 border-b bg-muted/10">
                <div className="flex justify-between items-start mb-2">
                  <WorkshopTypeBadge type={workshop.type} />
                  <WorkshopStatusBadge status={workshop.status} />
                </div>
                <CardTitle className="text-xl line-clamp-2 leading-tight">
                  <Link href={`/workshops/${workshop.id}`} className="hover:text-secondary hover:underline decoration-secondary/50 underline-offset-4">
                    {workshop.title}
                  </Link>
                </CardTitle>
                <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                  {workshop.semester} {workshop.academicYear}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 flex-1">
                <div className="space-y-2.5 text-sm">
                  {workshop.date && (
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <Calendar className="w-4 h-4 mt-0.5 text-primary/60 shrink-0" />
                      <span>{format(new Date(workshop.date), 'EEEE, MMMM d, yyyy')}</span>
                    </div>
                  )}
                  {workshop.time && (
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <Clock className="w-4 h-4 mt-0.5 text-primary/60 shrink-0" />
                      <span>{workshop.time}</span>
                    </div>
                  )}
                  {workshop.location && (
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <MapPin className="w-4 h-4 mt-0.5 text-primary/60 shrink-0" />
                      <span className="line-clamp-1">{workshop.location}</span>
                    </div>
                  )}
                  {workshop.teamsLink && (
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <Video className="w-4 h-4 mt-0.5 text-primary/60 shrink-0" />
                      <span className="line-clamp-1 text-blue-600">Virtual (Teams)</span>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="pt-0 border-t bg-muted/5 p-4 mt-auto">
                <Link href={`/workshops/${workshop.id}`} className="w-full">
                  <Button variant="outline" className="w-full justify-between bg-background">
                    <span>Manage Event</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-16 px-4 text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">No events found</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Create your first workshop, seminar, or orientation session to generate marketing materials and registration links.
            </p>
            <Link href="/workshops/new">
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> Create First Event
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
