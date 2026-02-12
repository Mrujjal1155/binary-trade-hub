import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Mail, Send, Loader2, Save, Settings, Palette } from 'lucide-react';
import EmailTemplateEditor from '@/components/admin/EmailTemplateEditor';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

interface SmtpSettings {
  method: string;
  host: string;
  port: string;
  encryption: string;
  username: string;
  password: string;
  from_name: string;
  from_email: string;
}

const defaultSettings: SmtpSettings = {
  method: 'smtp',
  host: '',
  port: '465',
  encryption: 'ssl',
  username: '',
  password: '',
  from_name: '',
  from_email: '',
};

const AdminEmailSettings: React.FC = () => {
  const queryClient = useQueryClient();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [formData, setFormData] = useState<SmtpSettings>(defaultSettings);
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [isSending, setIsSending] = useState(false);

  const { data: settings, isLoading } = useQuery({
    queryKey: ['email-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('*')
        .eq('key', 'email_smtp_settings')
        .maybeSingle();
      if (error) throw error;
      return data?.value as unknown as SmtpSettings | null;
    },
  });

  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async (data: SmtpSettings) => {
      const { error } = await supabase
        .from('platform_settings')
        .upsert({
          key: 'email_smtp_settings',
          value: data as any,
          is_public: false,
        }, { onConflict: 'key' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-settings'] });
      toast({ title: 'Success', description: 'Email settings saved successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  const handleSendTestMail = async () => {
    if (!testEmail) return;
    setIsSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          to: testEmail,
          subject: 'Test Email from Platform',
          html: '<h2>Test Email</h2><p>This is a test email to verify your SMTP configuration is working correctly.</p><p>If you received this email, your email settings are configured properly! ✅</p>',
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast({ title: 'Success', description: 'Test email sent successfully!' });
      setTestDialogOpen(false);
      setTestEmail('');
    } catch (error: any) {
      toast({ title: 'Failed', description: error.message || 'Failed to send test email', variant: 'destructive' });
    } finally {
      setIsSending(false);
    }
  };

  const updateField = (field: keyof SmtpSettings, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <main className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'} pt-16 lg:pt-0`}>
        <div className="p-4 lg:p-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-admin-primary/20">
                <Mail className="w-6 h-6 text-admin-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold admin-gradient-text">Email Notification Settings</h1>
                <p className="text-admin-muted-foreground text-sm">Configure SMTP for sending emails</p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => setTestDialogOpen(true)}
              className="gap-2"
            >
              <Send className="w-4 h-4" />
              Send Test Mail
            </Button>
          </div>

          {/* Tabs for SMTP Settings & Email Templates */}
          <Tabs defaultValue="smtp" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2 max-w-md">
              <TabsTrigger value="smtp" className="gap-2">
                <Settings className="w-4 h-4" /> SMTP Settings
              </TabsTrigger>
              <TabsTrigger value="templates" className="gap-2">
                <Palette className="w-4 h-4" /> Email Templates
              </TabsTrigger>
            </TabsList>

            <TabsContent value="smtp">
              <div className="bg-card rounded-xl border border-border p-6">
                {isLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Email Send Method */}
                    <div className="space-y-2">
                      <Label className="font-semibold">Email Send Method</Label>
                      <Select value={formData.method} onValueChange={(v) => updateField('method', v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="smtp">SMTP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* SMTP Configuration */}
                    <div>
                      <h3 className="text-lg font-semibold text-primary mb-4">SMTP Configuration</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className="space-y-2">
                          <Label className="font-semibold">Host</Label>
                          <Input value={formData.host} onChange={(e) => updateField('host', e.target.value)} placeholder="smtp.example.com" />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-semibold">Port</Label>
                          <Input value={formData.port} onChange={(e) => updateField('port', e.target.value)} placeholder="465" />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-semibold">Encryption</Label>
                          <Select value={formData.encryption} onValueChange={(v) => updateField('encryption', v)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ssl">SSL</SelectItem>
                              <SelectItem value="tls">TLS</SelectItem>
                              <SelectItem value="none">None</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="space-y-2">
                          <Label className="font-semibold">Username</Label>
                          <Input value={formData.username} onChange={(e) => updateField('username', e.target.value)} placeholder="user@example.com" />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-semibold">Password</Label>
                          <Input type="password" value={formData.password} onChange={(e) => updateField('password', e.target.value)} placeholder="••••••••" />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="font-semibold">From Name</Label>
                          <Input value={formData.from_name} onChange={(e) => updateField('from_name', e.target.value)} placeholder="Platform Name" />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-semibold">From Email</Label>
                          <Input type="email" value={formData.from_email} onChange={(e) => updateField('from_email', e.target.value)} placeholder="noreply@example.com" />
                        </div>
                      </div>
                    </div>

                    <Button type="submit" className="w-full admin-primary-btn gap-2" disabled={saveMutation.isPending}>
                      {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Save Settings
                    </Button>
                  </form>
                )}
              </div>
            </TabsContent>

            <TabsContent value="templates">
              <EmailTemplateEditor />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Test Email Dialog */}
      <Dialog open={testDialogOpen} onOpenChange={setTestDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Test Email</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Recipient Email</Label>
              <Input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="test@example.com"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTestDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSendTestMail} disabled={isSending || !testEmail} className="gap-2">
              {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminEmailSettings;
