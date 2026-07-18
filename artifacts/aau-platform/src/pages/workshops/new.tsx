import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateWorkshop } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListWorkshopsQueryKey } from "@workspace/api-client-react";
import { 
  Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save } from "lucide-react";
import { CreateWorkshopRequestType } from "@workspace/api-client-react";

export default function WorkshopNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createWorkshop = useCreateWorkshop();

  const [formData, setFormData] = useState({
    title: "",
    type: CreateWorkshopRequestType.workshop,
    description: "",
    audience: "",
    presentersText: "", // comma separated string locally
    date: "",
    time: "",
    location: "",
    teamsLink: "",
    registrationLink: "",
    semester: "Fall",
    academicYear: "2023-2024"
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.semester || !formData.academicYear) {
      toast({
        title: "Missing required fields",
        description: "Please fill in all required fields marked with an asterisk.",
        variant: "destructive"
      });
      return;
    }

    const presenters = formData.presentersText
      .split(',')
      .map(p => p.trim())
      .filter(p => p.length > 0);

    createWorkshop.mutate({
      data: {
        title: formData.title,
        type: formData.type as CreateWorkshopRequestType,
        description: formData.description || undefined,
        audience: formData.audience || undefined,
        presenters: presenters.length > 0 ? presenters : undefined,
        date: formData.date || undefined,
        time: formData.time || undefined,
        location: formData.location || undefined,
        teamsLink: formData.teamsLink || undefined,
        registrationLink: formData.registrationLink || undefined,
        semester: formData.semester,
        academicYear: formData.academicYear
      }
    }, {
      onSuccess: (data) => {
        toast({ title: "Event created successfully" });
        queryClient.invalidateQueries({ queryKey: getListWorkshopsQueryKey() });
        setLocation(`/workshops/${data.id}`);
      },
      onError: () => {
        toast({
          title: "Failed to create event",
          description: "There was an error saving the event data. Please try again.",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto w-full">
      <div className="flex items-center gap-2 mb-6">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setLocation("/workshops")}
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-serif font-bold text-primary">Create New Event</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Fill in the details for a new workshop, orientation, or seminar</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="shadow-sm border-t-4 border-t-primary">
          <CardHeader className="bg-muted/10 pb-4">
            <CardTitle className="text-lg">Event Details</CardTitle>
            <CardDescription>Core information that will be used to generate marketing materials.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 grid gap-6">
            
            <div className="grid gap-2">
              <Label htmlFor="title">Event Title <span className="text-destructive">*</span></Label>
              <Input 
                id="title" 
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Navigating Final Exams Successfully" 
                className="text-lg py-5"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="grid gap-2">
                <Label htmlFor="type">Event Type <span className="text-destructive">*</span></Label>
                <Select 
                  value={formData.type} 
                  onValueChange={(val) => handleSelectChange("type", val)}
                >
                  <SelectTrigger id="type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={CreateWorkshopRequestType.workshop}>Workshop</SelectItem>
                    <SelectItem value={CreateWorkshopRequestType.orientation}>Orientation</SelectItem>
                    <SelectItem value={CreateWorkshopRequestType.seminar}>Seminar</SelectItem>
                    <SelectItem value={CreateWorkshopRequestType.event}>General Event</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="audience">Target Audience</Label>
                <Input 
                  id="audience" 
                  name="audience"
                  value={formData.audience}
                  onChange={handleChange}
                  placeholder="e.g. First-year IT students" 
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description" 
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Brief summary of what will be covered..." 
                rows={3}
                className="resize-none"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="presentersText">Presenters <span className="text-muted-foreground font-normal text-xs">(comma separated)</span></Label>
              <Input 
                id="presentersText" 
                name="presentersText"
                value={formData.presentersText}
                onChange={handleChange}
                placeholder="Dr. Ahmed Ali, Prof. Sarah Smith" 
              />
            </div>

            <div className="h-px bg-border my-2"></div>

            <h3 className="font-semibold text-foreground">Logistics</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="grid gap-2">
                <Label htmlFor="date">Date</Label>
                <Input 
                  id="date" 
                  name="date"
                  type="date"
                  value={formData.date}
                  onChange={handleChange}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="time">Time</Label>
                <Input 
                  id="time" 
                  name="time"
                  type="time"
                  value={formData.time}
                  onChange={handleChange}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="location">Physical Location</Label>
                <Input 
                  id="location" 
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g. Auditorium A" 
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="teamsLink">Virtual Link (Teams/Zoom)</Label>
                <Input 
                  id="teamsLink" 
                  name="teamsLink"
                  value={formData.teamsLink}
                  onChange={handleChange}
                  placeholder="https://teams.microsoft.com/..." 
                />
              </div>

              <div className="grid gap-2 md:col-span-2">
                <Label htmlFor="registrationLink">Registration Link</Label>
                <Input 
                  id="registrationLink" 
                  name="registrationLink"
                  value={formData.registrationLink}
                  onChange={handleChange}
                  placeholder="https://forms.office.com/..." 
                />
              </div>
            </div>

            <div className="h-px bg-border my-2"></div>
            
            <h3 className="font-semibold text-foreground">Academic Context</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="grid gap-2">
                <Label htmlFor="semester">Semester <span className="text-destructive">*</span></Label>
                <Select 
                  value={formData.semester} 
                  onValueChange={(val) => handleSelectChange("semester", val)}
                >
                  <SelectTrigger id="semester">
                    <SelectValue placeholder="Select semester" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fall">Fall</SelectItem>
                    <SelectItem value="Spring">Spring</SelectItem>
                    <SelectItem value="Summer">Summer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="academicYear">Academic Year <span className="text-destructive">*</span></Label>
                <Input 
                  id="academicYear" 
                  name="academicYear"
                  value={formData.academicYear}
                  onChange={handleChange}
                  placeholder="e.g. 2023-2024" 
                  required
                />
              </div>
            </div>

          </CardContent>
          <CardFooter className="bg-muted/10 border-t py-4 flex justify-end gap-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setLocation("/workshops")}
              disabled={createWorkshop.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createWorkshop.isPending} className="gap-2">
              <Save className="w-4 h-4" /> 
              {createWorkshop.isPending ? "Saving..." : "Create Event"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
