import { useState, useEffect } from "react";
import { useGetEmailSettings, useUpdateEmailSettings, useTestEmailSettings } from "@workspace/api-client-react";
import { getGetEmailSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Save, Send, Server, Shield, Mail, CheckCircle2 } from "lucide-react";

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useGetEmailSettings();
  const updateSettings = useUpdateEmailSettings();
  const testSettings = useTestEmailSettings();

  const [formData, setFormData] = useState({
    host: "",
    port: "587",
    secure: false,
    username: "",
    password: "", // Always empty initially for security
    fromName: "Academic Advising Unit",
    fromEmail: "advising@aou.edu",
  });
  
  const [testEmail, setTestEmail] = useState("");
  const [isTesting, setIsTesting] = useState(false);

  // Initialize form when settings load
  useEffect(() => {
    if (settings) {
      setFormData({
        host: settings.host || "",
        port: settings.port?.toString() || "587",
        secure: settings.secure || false,
        username: settings.username || "",
        password: "", // Keep empty
        fromName: settings.fromName || "Academic Advising Unit",
        fromEmail: settings.fromEmail || "advising@aou.edu",
      });
    }
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSwitchChange = (checked: boolean) => {
    setFormData(prev => ({ ...prev, secure: checked }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    updateSettings.mutate({
      data: {
        host: formData.host,
        port: parseInt(formData.port, 10) || 587,
        secure: formData.secure,
        username: formData.username,
        password: formData.password,
        fromName: formData.fromName,
        fromEmail: formData.fromEmail,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Settings saved successfully" });
        queryClient.invalidateQueries({ queryKey: getGetEmailSettingsQueryKey() });
        // Don't clear password here, user might want to test immediately
      },
      onError: () => {
        toast({
          title: "Failed to save settings",
          description: "Please check your inputs and try again.",
          variant: "destructive"
        });
      }
    });
  };

  const handleTest = () => {
    if (!testEmail) {
      toast({ title: "Test email required", variant: "destructive" });
      return;
    }

    setIsTesting(true);
    testSettings.mutate({
      data: { to: testEmail }
    }, {
      onSuccess: (data) => {
        if (data.success) {
          toast({ 
            title: "Test Successful", 
            description: data.message || "Email sent successfully." 
          });
        } else {
          toast({ 
            title: "Test Failed", 
            description: data.message,
            variant: "destructive"
          });
        }
        setIsTesting(false);
      },
      onError: (err) => {
        toast({
          title: "Connection Failed",
          description: "Could not connect to the SMTP server. Please verify your settings.",
          variant: "destructive"
        });
        setIsTesting(false);
      }
    });
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto w-full space-y-6">
        <Skeleton className="h-10 w-1/3 mb-8" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-primary tracking-tight">Platform Settings</h1>
        <p className="text-muted-foreground mt-1">Configure external services and institutional defaults</p>
      </div>

      <div className="grid gap-8">
        <Card className="shadow-sm border-t-4 border-t-primary">
          <form onSubmit={handleSave}>
            <CardHeader className="bg-muted/10 pb-4 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Server className="w-5 h-5 text-primary" />
                    SMTP Configuration
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Required for sending automated Dean's List certificates.
                  </CardDescription>
                </div>
                {settings?.configured && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> Configured
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-6 grid gap-8">
              
              {/* Server Details */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Server className="w-4 h-4" /> Server Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="grid gap-2 md:col-span-2">
                    <Label htmlFor="host">SMTP Host</Label>
                    <Input 
                      id="host" 
                      name="host"
                      value={formData.host}
                      onChange={handleChange}
                      placeholder="smtp.office365.com" 
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="port">Port</Label>
                    <Input 
                      id="port" 
                      name="port"
                      type="number"
                      value={formData.port}
                      onChange={handleChange}
                      placeholder="587" 
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Authentication */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Authentication
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="grid gap-2">
                    <Label htmlFor="username">Username / Email</Label>
                    <Input 
                      id="username" 
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      placeholder="advising@aou.edu" 
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="password">App Password</Label>
                    <Input 
                      id="password" 
                      name="password"
                      type="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder={settings?.configured ? "•••••••• (Leave blank to keep existing)" : "Enter password"}
                      required={!settings?.configured}
                    />
                  </div>
                  <div className="flex items-center space-x-2 md:col-span-2 mt-2">
                    <Switch 
                      id="secure" 
                      checked={formData.secure}
                      onCheckedChange={handleSwitchChange}
                    />
                    <Label htmlFor="secure" className="font-normal cursor-pointer">Use Secure Connection (TLS/SSL)</Label>
                  </div>
                </div>
              </div>

              {/* Sender Details */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Mail className="w-4 h-4" /> Sender Identity
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="grid gap-2">
                    <Label htmlFor="fromName">From Name</Label>
                    <Input 
                      id="fromName" 
                      name="fromName"
                      value={formData.fromName}
                      onChange={handleChange}
                      placeholder="Academic Advising Unit" 
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="fromEmail">From Email (Must match username usually)</Label>
                    <Input 
                      id="fromEmail" 
                      name="fromEmail"
                      type="email"
                      value={formData.fromEmail}
                      onChange={handleChange}
                      placeholder="advising@aou.edu" 
                      required
                    />
                  </div>
                </div>
              </div>

            </CardContent>
            <CardFooter className="bg-muted/10 border-t py-4 flex justify-end">
              <Button type="submit" disabled={updateSettings.isPending} className="gap-2 shadow-sm">
                <Save className="w-4 h-4" /> 
                {updateSettings.isPending ? "Saving..." : "Save Configuration"}
              </Button>
            </CardFooter>
          </form>
        </Card>

        {/* Test Tool - Only show if configured */}
        {settings?.configured && (
          <Card className="shadow-sm border-t-4 border-t-secondary">
            <CardHeader className="bg-muted/10 pb-4 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Send className="w-5 h-5 text-secondary" />
                Connection Test
              </CardTitle>
              <CardDescription>Send a test email to verify your SMTP configuration.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-4 items-end">
                <div className="grid gap-2 w-full sm:max-w-md">
                  <Label htmlFor="testEmail">Send test email to:</Label>
                  <Input 
                    id="testEmail" 
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="your-email@example.com" 
                  />
                </div>
                <Button 
                  type="button" 
                  variant="secondary"
                  onClick={handleTest} 
                  disabled={isTesting || testSettings.isPending || !testEmail}
                  className="gap-2"
                >
                  <Send className="w-4 h-4" /> 
                  {isTesting || testSettings.isPending ? "Testing..." : "Send Test Email"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
