import React, { useState } from "react";
import { useGetImpactSummary, useGetImpactTimeline } from "@workspace/api-client-react";
import { 
  Card, CardContent, CardDescription, CardHeader, CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { 
  Download, Users, FileText, CheckCircle2, 
  Presentation, Target, Award, Star, MessageSquare, Filter, LayoutDashboard
} from "lucide-react";
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  PieChart, Pie, Cell
} from "recharts";

const COLORS = {
  primary: "#1B4A2E",
  teal: "#6EAFB2",
  navy: "#05204a",
  lightBlue: "#002d58",
  beige: "#fcfaf0",
  gold: "#d4af37" // Added a beige-gold tone for the 4th type
};

const PIE_COLORS = [COLORS.primary, COLORS.teal, COLORS.navy, COLORS.gold];

export default function ImpactDashboard() {
  const [academicYear, setAcademicYear] = useState("");
  const [semester, setSemester] = useState("");
  const [campus, setCampus] = useState("");
  const [audience, setAudience] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const params = {
    ...(academicYear && { academicYear }),
    ...(semester && { semester }),
    ...(campus && { campus }),
    ...(audience && { audience })
  };

  const { data: summary, isLoading: loadingSummary } = useGetImpactSummary(params);
  const { data: timelineData, isLoading: loadingTimeline } = useGetImpactTimeline({ academicYear });

  const handleExport = () => {
    let url = "/api/impact/export?";
    const searchParams = new URLSearchParams();
    if (academicYear) searchParams.append("academicYear", academicYear);
    window.open(url + searchParams.toString(), "_blank");
  };

  const pieData = summary?.byType 
    ? Object.entries(summary.byType).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
    : [];

  const timeline = timelineData || summary?.bySemester || [];

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full space-y-8 bg-beige/30 min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-navy tracking-tight">Impact Showcase</h1>
          <p className="text-muted-foreground text-sm mt-2 max-w-2xl">
            Presentation-ready dashboard highlighting Academic Advising Unit achievements, reach, and student satisfaction.
          </p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button 
            variant="outline" 
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="flex-1 md:flex-none border-navy/20 text-navy hover:bg-navy/5"
          >
            <Filter className="w-4 h-4 mr-2" /> View Filters
          </Button>
          <Button onClick={handleExport} className="w-full md:w-auto gap-2 bg-primary hover:bg-primary/90">
            <Download className="w-4 h-4" /> Export Report
          </Button>
        </div>
      </div>

      {/* Filter Panel */}
      <div className={`grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-5 rounded-xl shadow-sm border border-navy/10 ${isFilterOpen ? "block" : "hidden md:grid"}`}>
        <div className="space-y-1.5">
          <Label className="text-xs text-navy font-semibold uppercase tracking-wider">Academic Year</Label>
          <Input 
            placeholder="e.g. 2024-2025" 
            value={academicYear} 
            onChange={(e) => setAcademicYear(e.target.value)} 
            className="h-10 border-navy/20 focus-visible:ring-primary"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-navy font-semibold uppercase tracking-wider">Semester</Label>
          <Select value={semester} onValueChange={setSemester}>
            <SelectTrigger className="h-10 border-navy/20 focus-visible:ring-primary">
              <SelectValue placeholder="All Semesters" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Fall">Fall</SelectItem>
              <SelectItem value="Spring">Spring</SelectItem>
              <SelectItem value="Summer">Summer</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-navy font-semibold uppercase tracking-wider">Campus</Label>
          <Input 
            placeholder="e.g. Main Campus" 
            value={campus} 
            onChange={(e) => setCampus(e.target.value)} 
            className="h-10 border-navy/20 focus-visible:ring-primary"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-navy font-semibold uppercase tracking-wider">Audience</Label>
          <Input 
            placeholder="e.g. First Year" 
            value={audience} 
            onChange={(e) => setAudience(e.target.value)} 
            className="h-10 border-navy/20 focus-visible:ring-primary"
          />
        </div>
      </div>

      {/* Hero Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-md border-0 bg-gradient-to-br from-white to-beige overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Presentation className="w-24 h-24 text-primary" />
          </div>
          <CardContent className="p-6 relative z-10">
            <div className="text-sm font-semibold text-primary uppercase tracking-wider mb-2">Total Events</div>
            {loadingSummary ? <Skeleton className="h-12 w-24" /> : (
              <div className="text-5xl font-bold text-navy">
                {(summary?.totalWorkshops || 0) + (summary?.totalOrientations || 0) + (summary?.totalEvents || 0) + (summary?.totalSeminars || 0)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-2 font-medium">Delivered across all campuses</p>
          </CardContent>
        </Card>
        
        <Card className="shadow-md border-0 bg-gradient-to-br from-white to-teal/10 overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Users className="w-24 h-24 text-teal" />
          </div>
          <CardContent className="p-6 relative z-10">
            <div className="text-sm font-semibold text-teal uppercase tracking-wider mb-2">Students Reached</div>
            {loadingSummary ? <Skeleton className="h-12 w-24" /> : (
              <div className="text-5xl font-bold text-navy">{summary?.totalStudentsReached || 0}</div>
            )}
            <p className="text-xs text-muted-foreground mt-2 font-medium">Through advising sessions</p>
          </CardContent>
        </Card>

        <Card className="shadow-md border-0 bg-gradient-to-br from-white to-gold/10 overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Award className="w-24 h-24 text-gold" />
          </div>
          <CardContent className="p-6 relative z-10">
            <div className="text-sm font-semibold text-yellow-700 uppercase tracking-wider mb-2">Certificates Issued</div>
            {loadingSummary ? <Skeleton className="h-12 w-24" /> : (
              <div className="text-5xl font-bold text-navy">{summary?.totalCertificates || 0}</div>
            )}
            <p className="text-xs text-muted-foreground mt-2 font-medium">To honor roll students</p>
          </CardContent>
        </Card>

        <Card className="shadow-md border-0 bg-gradient-to-br from-white to-navy/5 overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Target className="w-24 h-24 text-navy" />
          </div>
          <CardContent className="p-6 relative z-10">
            <div className="text-sm font-semibold text-navy uppercase tracking-wider mb-2">Communication Success</div>
            {loadingSummary ? <Skeleton className="h-12 w-24" /> : (
              <div className="text-5xl font-bold text-navy">{summary?.successRate ? Math.round(summary.successRate) : 0}%</div>
            )}
            <p className="text-xs text-muted-foreground mt-2 font-medium">Of {summary?.totalEmailed || 0} total emails sent</p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: "Workshops", value: summary?.totalWorkshops, icon: LayoutDashboard },
          { label: "Orientations", value: summary?.totalOrientations, icon: Users },
          { label: "Seminars", value: summary?.totalSeminars, icon: Presentation },
          { label: "Other Events", value: summary?.totalEvents, icon: Star },
          { label: "Dean's Campaigns", value: summary?.totalCampaigns, icon: Award },
          { label: "Avg Satisfaction", value: summary?.averageSatisfaction ? `${summary.averageSatisfaction.toFixed(1)}/5` : "-", icon: Star },
          { label: "Survey Responses", value: summary?.totalSurveyResponses, icon: MessageSquare },
        ].map((metric, idx) => (
          <Card key={idx} className="bg-white border-none shadow-sm rounded-lg">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center h-full">
              <metric.icon className="w-5 h-5 text-muted-foreground mb-2" />
              <div className="text-xl font-bold text-navy mb-1">
                {loadingSummary ? <Skeleton className="h-6 w-12" /> : (metric.value || 0)}
              </div>
              <div className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">{metric.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity by Type (Pie + Legend) */}
        <Card className="lg:col-span-1 shadow-sm border-none">
          <CardHeader className="bg-navy/5 pb-4">
            <CardTitle className="text-lg font-serif text-navy">Events Portfolio</CardTitle>
            <CardDescription>Breakdown of session types</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {loadingSummary ? (
              <div className="h-[250px] flex items-center justify-center"><Skeleton className="w-[200px] h-[200px] rounded-full" /></div>
            ) : pieData.length > 0 ? (
              <div className="flex flex-col items-center">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie 
                        data={pieData} 
                        cx="50%" cy="50%" 
                        innerRadius={60} outerRadius={90} 
                        paddingAngle={5} 
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full mt-4 space-y-2">
                  {pieData.map((item, idx) => {
                    const total = pieData.reduce((acc, curr) => acc + curr.value, 0);
                    const percentage = total > 0 ? Math.round((item.value / total) * 100) : 0;
                    return (
                      <div key={item.name} className="flex items-center justify-between text-sm p-2 rounded-md hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                          <span className="font-medium text-navy">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-muted-foreground">{item.value}</span>
                          <span className="font-bold text-navy w-8 text-right">{percentage}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground">No events recorded</div>
            )}
          </CardContent>
        </Card>

        {/* Timeline Stacked Bar Chart */}
        <Card className="lg:col-span-2 shadow-sm border-none">
          <CardHeader className="bg-navy/5 pb-4">
            <CardTitle className="text-lg font-serif text-navy">Timeline of Activities</CardTitle>
            <CardDescription>Event delivery progression by semester</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {loadingTimeline || loadingSummary ? (
              <div className="h-[300px] flex items-end gap-4 px-4">
                {[1,2,3,4].map(i => <Skeleton key={i} className="flex-1 h-full" style={{ height: `${Math.random() * 100}%` }} />)}
              </div>
            ) : timeline && timeline.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timeline} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis 
                      dataKey={(d) => `${d.semester} ${d.academicYear}`} 
                      tick={{ fontSize: 12, fill: COLORS.navy }} 
                      axisLine={false} 
                      tickLine={false} 
                      dy={10}
                    />
                    <YAxis tick={{ fontSize: 12, fill: COLORS.navy }} axisLine={false} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                      cursor={{ fill: 'transparent' }}
                    />
                    <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '20px' }} />
                    <Bar dataKey="workshops" stackId="a" fill={COLORS.primary} name="Workshops" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="orientations" stackId="a" fill={COLORS.teal} name="Orientations" />
                    <Bar dataKey="events" stackId="a" fill={COLORS.navy} name="Events" />
                    <Bar dataKey="seminars" stackId="a" fill={COLORS.gold} name="Seminars" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">No timeline data available</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Certificates & Emails Grouped Bar Chart */}
      <Card className="shadow-sm border-none">
        <CardHeader className="bg-navy/5 pb-4">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-lg font-serif text-navy">Dean's List Distribution Reach</CardTitle>
              <CardDescription>Certificates generated vs. Emails successfully delivered</CardDescription>
            </div>
            <div className="text-xs text-muted-foreground max-w-[200px] text-right italic">
              This view is optimized for printing. Use the Export button for Excel.
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {loadingTimeline || loadingSummary ? (
            <div className="h-[300px] w-full pt-4">
              <Skeleton className="w-full h-full" />
            </div>
          ) : timeline && timeline.length > 0 ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeline} margin={{ top: 20, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis 
                    dataKey={(d) => `${d.semester} ${d.academicYear}`} 
                    tick={{ fontSize: 12, fill: COLORS.navy }} 
                    axisLine={false} 
                    tickLine={false}
                    dy={10}
                  />
                  <YAxis tick={{ fontSize: 12, fill: COLORS.navy }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                    cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                  />
                  <Legend verticalAlign="top" height={36} />
                  <Bar dataKey="certificates" fill={COLORS.teal} name="Certificates Generated" radius={[4, 4, 0, 0]} barSize={32} />
                  <Bar dataKey="emailsSent" fill={COLORS.primary} name="Emails Sent" radius={[4, 4, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">No data available</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
