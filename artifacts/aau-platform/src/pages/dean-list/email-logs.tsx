import { useState } from "react";
import { useListEmailLogs } from "@workspace/api-client-react";
import { format } from "date-fns";
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription 
} from "@/components/ui/card";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  CheckCircle2, XCircle, Search, Mail
} from "lucide-react";
import { EmailLogStatus } from "@workspace/api-client-react";

export default function EmailLogs() {
  const [search, setSearch] = useState("");
  // In a real app we'd debounce the search and pass to API,
  // for this mockup we'll just fetch a page and filter locally
  const { data: logsData, isLoading } = useListEmailLogs({ limit: 100 });
  
  const logs = logsData?.logs || [];
  
  const filteredLogs = logs.filter(log => 
    log.recipientEmail.toLowerCase().includes(search.toLowerCase()) ||
    log.recipientName.toLowerCase().includes(search.toLowerCase()) ||
    log.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-primary tracking-tight">Email Delivery Logs</h1>
          <p className="text-muted-foreground mt-1">Track the status of sent certificates</p>
        </div>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="py-4 border-b bg-muted/20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Delivery History</CardTitle>
              <CardDescription>Most recent 100 email deliveries</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search emails or names..."
                className="pl-9 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : filteredLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Sent At</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="font-medium">{log.recipientName}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3" /> {log.recipientEmail}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm truncate max-w-[200px]" title={log.subject}>
                        {log.subject}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(log.sentAt), 'MMM d, yyyy h:mm:ss a')}
                      </TableCell>
                      <TableCell className="text-right">
                        {log.status === EmailLogStatus.sent ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Delivered
                          </span>
                        ) : (
                          <div className="flex flex-col items-end gap-1">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                              <XCircle className="w-3 h-3 mr-1" /> Failed
                            </span>
                            {log.errorMessage && (
                              <span className="text-[10px] text-destructive max-w-[150px] truncate" title={log.errorMessage}>
                                {log.errorMessage}
                              </span>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-16 px-4">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">No logs found</h3>
              <p className="text-muted-foreground">
                {search ? "No emails match your search." : "No emails have been sent yet."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
