import React, { useState } from "react";
import { useGetOperationsStats, useGetOperationsTrends } from "@workspace/api-client-react";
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
  Download, Calendar, Users, FileText, Mail, 
  CheckCircle2, XCircle, MessageSquare, Star, 
  PieChart as PieChartIcon, BarChart3, TrendingUp, Filter
} from "lucide-react";
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  PieChart, Pie, Cell, AreaChart, Area 
} from "recharts";

const COLORS = {
  primary: "#1B4A2E",
  teal: "#6EAFB2",
  navy: "#05204a",
  lightBlue: "#002d58",
  beige: "#fcfaf0"
};

const PIE_COLORS = [COLORS.primary, COLORS.teal, COLORS.navy, COLORS.lightBlue];

export default function OperationsDashboard() {
  const [academicYear, setAcademicYear] = useState("");
  const [semester, setSemester] = useState("");
  const [campus, setCampus] = useState("");
  const [eventType, setEventType] = useState("");
  const [audience, setAudience] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Hook params expect specific types but we can pass as any for now, or match if possible
  const params = {
    ...(academicYear && { academicYear }),
    ...(semester && { semester }),
    ...(campus && { campus }),
    ...(eventType && { eventType: eventType as any }),
    ...(audience && { audience })
  };

  const { data: stats, isLoading: loadingStats } = useGetOperationsStats(params);
  const { data: trends, isLoading: loadingTrends } = useGetOperationsTrends({ academicYear });

  const handleExport = () => {
    let url = "/api/operations/export?";
    const searchParams = new URLSearchParams();
    if (academicYear) searchParams.append("academicYear", academicYear);
    if (semester) searchParams.append("semester", semester);
    window.open(url + searchParams.toString(), "_blank");
  };

  const pieData = stats?.workshops?.byType 
    ? Object.entries(stats.workshops.byType).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
    : [];

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-sans font-bold text-primary tracking-tight">Operations Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Internal operations and resource utilization.</p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button 
            variant="outline" 
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="md:hidden flex-1"
          >
            <Filter className="w-4 h-4 mr-2" /> Filters
          </Button>
          <Button onClick={handleExport} className="w-full md:w-auto gap-2">
            <Download className="w-4 h-4" /> Export to Excel
          </Button>
        </div>
      </div>

      {/* Filter Panel */}
      <div className={`grid grid-cols-1 md:grid-cols-5 gap-4 bg-white p-4 rounded-lg border border-border shadow-sm ${isFilterOpen ? "block" : "hidden md:grid"}`}>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Academic Year</Label>
          <Input 
            placeholder="e.g. 2024-2025" 
            value={academicYear} 
            onChange={(e) => setAcademicYear(e.target.value)} 
            className="h-9"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Semester</Label>
          <Select value={semester} onValueChange={setSemester}>
            <SelectTrigger className="h-9">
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
          <Label className="text-xs text-muted-foreground">Campus</Label>
          <Input 
            placeholder="e.g. Main" 
            value={campus} 
            onChange={(e) => setCampus(e.target.value)} 
            className="h-9"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Event Type</Label>
          <Select value={eventType} onValueChange={setEventType}>
            <SelectTrigger className="h-9">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="workshop">Workshop</SelectItem>
              <SelectItem value="orientation">Orientation</SelectItem>
              <SelectItem value="event">Event</SelectItem>
              <SelectItem value="seminar">Seminar</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Audience</Label>
          <Input 
            placeholder="e.g. Freshmen" 
            value={audience} 
            onChange={(e) => setAudience(e.target.value)} 
            className="h-9"
          />
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center min-h-[100px]">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <Calendar className="w-4 h-4 text-primary" /> Total Workshops
            </div>
            {loadingStats ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold text-foreground">{stats?.workshops?.total || 0}</div>}
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center min-h-[100px]">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <FileText className="w-4 h-4 text-teal" /> Total Certificates
            </div>
            {loadingStats ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold text-foreground">{stats?.deanList?.totalCertificates || 0}</div>}
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center min-h-[100px]">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <Mail className="w-4 h-4 text-navy" /> Emails Sent
            </div>
            {loadingStats ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold text-foreground">{stats?.emails?.totalSent || 0}</div>}
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center min-h-[100px]">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <CheckCircle2 className="w-4 h-4 text-primary" /> Email Success
            </div>
            {loadingStats ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold text-foreground">{stats?.deanList?.successRate ? Math.round(stats.deanList.successRate) : 0}%</div>}
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center min-h-[100px]">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <MessageSquare className="w-4 h-4 text-lightBlue" /> Surveys
            </div>
            {loadingStats ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold text-foreground">{stats?.feedback?.totalSurveys || 0}</div>}
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center min-h-[100px]">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <Star className="w-4 h-4 text-amber-500" /> Avg Satisfaction
            </div>
            {loadingStats ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold text-foreground">{stats?.feedback?.averageSatisfaction ? stats.feedback.averageSatisfaction.toFixed(1) : "-"} / 5</div>}
          </CardContent>
        </Card>
      </div>

      {/* Workshop Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><PieChartIcon className="w-4 h-4 text-primary" /> Events by Type</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingStats ? (
              <div className="h-[300px] flex items-center justify-center">
                <Skeleton className="w-[200px] h-[200px] rounded-full" />
              </div>
            ) : pieData.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value">
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">No data available</div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="w-4 h-4 text-primary" /> Events by Semester</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingStats ? (
              <div className="h-[300px] flex items-end gap-2 px-8">
                {[1,2,3].map(i => <Skeleton key={i} className="flex-1 h-full" style={{ height: `${Math.max(20, Math.random() * 100)}%` }} />)}
              </div>
            ) : stats?.workshops?.bySemester && stats.workshops.bySemester.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.workshops.bySemester} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="semester" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: '#fcfaf0' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="count" fill={COLORS.teal} radius={[4, 4, 0, 0]} barSize={40} name="Events" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">No data available</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Monthly Trends */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary" /> Monthly Operations Trends</CardTitle>
          <CardDescription>Workshops delivered, emails sent, and certificates generated</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingTrends ? (
            <div className="h-[300px] w-full pt-4">
              <Skeleton className="w-full h-full" />
            </div>
          ) : trends?.monthly && trends.monthly.length > 0 ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends.monthly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorWorkshops" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorEmails" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.teal} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorCertificates" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.navy} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={COLORS.navy} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Legend verticalAlign="top" height={36} />
                  <Area type="monotone" dataKey="workshops" stroke={COLORS.primary} fillOpacity={1} fill="url(#colorWorkshops)" name="Workshops" />
                  <Area type="monotone" dataKey="emailsSent" stroke={COLORS.teal} fillOpacity={1} fill="url(#colorEmails)" name="Emails Sent" />
                  <Area type="monotone" dataKey="certificates" stroke={COLORS.navy} fillOpacity={1} fill="url(#colorCertificates)" name="Certificates" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">No data available</div>
          )}
        </CardContent>
      </Card>

      {/* Dean's List Summary */}
      <Card className="shadow-sm border-t-4 border-t-primary">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Dean's List Processing Summary</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingStats ? (
            <Skeleton className="h-16 w-full" />
          ) : stats?.deanList ? (
            <div className="flex flex-wrap items-center gap-4 bg-muted/50 p-4 rounded-lg border border-border/50">
              <div className="flex items-center gap-2 min-w-[120px]">
                <div className="w-2 h-2 rounded-full bg-navy"></div>
                <div>
                  <div className="text-xs text-muted-foreground">Total Batches</div>
                  <div className="font-semibold text-lg">{stats.deanList.totalBatches}</div>
                </div>
              </div>
              <div className="w-px h-8 bg-border hidden sm:block"></div>
              <div className="flex items-center gap-2 min-w-[120px]">
                <div className="w-2 h-2 rounded-full bg-teal"></div>
                <div>
                  <div className="text-xs text-muted-foreground">Certificates</div>
                  <div className="font-semibold text-lg">{stats.deanList.totalCertificates}</div>
                </div>
              </div>
              <div className="w-px h-8 bg-border hidden sm:block"></div>
              <div className="flex items-center gap-2 min-w-[120px]">
                <div className="w-2 h-2 rounded-full bg-primary"></div>
                <div>
                  <div className="text-xs text-muted-foreground">Successfully Sent</div>
                  <div className="font-semibold text-lg text-primary">{stats.deanList.totalSent}</div>
                </div>
              </div>
              <div className="w-px h-8 bg-border hidden sm:block"></div>
              <div className="flex items-center gap-2 min-w-[120px]">
                <div className="w-2 h-2 rounded-full bg-destructive"></div>
                <div>
                  <div className="text-xs text-muted-foreground">Failed Delivery</div>
                  <div className="font-semibold text-lg text-destructive">{stats.deanList.totalFailed}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground py-4">No Dean's List statistics available.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
