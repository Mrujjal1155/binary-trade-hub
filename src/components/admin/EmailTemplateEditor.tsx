import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Eye, Edit3, Save, Loader2, RotateCcw, UserPlus, ArrowDownCircle, ArrowUpCircle, XCircle, CheckCircle, ShieldCheck, ShieldX, Copy, TrendingUp, DollarSign, BarChart3 } from 'lucide-react';

interface EmailTemplate {
  subject: string;
  heading: string;
  body: string;
  buttonText: string;
  buttonUrl: string;
}

type TemplateType = 'registration' | 'deposit_approved' | 'deposit_rejected' | 'withdrawal_approved' | 'withdrawal_rejected' | 'kyc_approved' | 'kyc_rejected' | 'copy_trade_commission' | 'copy_trade_completed' | 'deposit_commission' | 'trade_commission';

const templateMeta: Record<TemplateType, { label: string; icon: React.ReactNode; color: string }> = {
  registration: { label: 'Registration', icon: <UserPlus className="w-4 h-4" />, color: '#6366f1' },
  deposit_approved: { label: 'Deposit Approved', icon: <CheckCircle className="w-4 h-4" />, color: '#22c55e' },
  deposit_rejected: { label: 'Deposit Rejected', icon: <XCircle className="w-4 h-4" />, color: '#ef4444' },
  withdrawal_approved: { label: 'Withdrawal Approved', icon: <ArrowUpCircle className="w-4 h-4" />, color: '#22c55e' },
  withdrawal_rejected: { label: 'Withdrawal Rejected', icon: <ArrowDownCircle className="w-4 h-4" />, color: '#ef4444' },
  kyc_approved: { label: 'KYC Approved', icon: <ShieldCheck className="w-4 h-4" />, color: '#22c55e' },
  kyc_rejected: { label: 'KYC Rejected', icon: <ShieldX className="w-4 h-4" />, color: '#ef4444' },
  deposit_commission: { label: 'Deposit Commission', icon: <DollarSign className="w-4 h-4" />, color: '#f59e0b' },
  trade_commission: { label: 'Trade Commission', icon: <BarChart3 className="w-4 h-4" />, color: '#8b5cf6' },
  copy_trade_commission: { label: 'Copy Trade Commission', icon: <Copy className="w-4 h-4" />, color: '#10b981' },
  copy_trade_completed: { label: 'Copy Trade Completed', icon: <TrendingUp className="w-4 h-4" />, color: '#3b82f6' },
};

const defaultTemplates: Record<TemplateType, EmailTemplate> = {
  registration: {
    subject: 'Welcome to {{siteName}} - Account Created',
    heading: 'Welcome to {{siteName}}',
    body: 'Dear <strong>{{name}}</strong>,\n\nThank you for registering with <strong>{{siteName}}</strong>. Your account has been successfully created.\n\nYou can now log in to explore the platform, make your first deposit, and start trading.',
    buttonText: 'Log In to Your Account',
    buttonUrl: '{{loginUrl}}',
  },
  deposit_approved: {
    subject: 'Deposit Approved - ${{amount}}',
    heading: 'Deposit Approved',
    body: 'Dear <strong>{{name}}</strong>,\n\nYour deposit of <strong style="color:#22c55e;">${{amount}}</strong> has been approved and credited to your account.\n\nPayment Method: {{method}}\n\nYour updated balance is now available in your wallet.',
    buttonText: 'View Wallet',
    buttonUrl: '{{loginUrl}}',
  },
  deposit_rejected: {
    subject: 'Deposit Rejected - ${{amount}}',
    heading: 'Deposit Request Rejected',
    body: 'Dear <strong>{{name}}</strong>,\n\nYour deposit request of <strong>${{amount}}</strong> has been rejected.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nIf you have any questions, please contact our support team for assistance.',
    buttonText: 'Contact Support',
    buttonUrl: '{{loginUrl}}',
  },
  withdrawal_approved: {
    subject: 'Withdrawal Approved - ${{amount}}',
    heading: 'Withdrawal Approved',
    body: 'Dear <strong>{{name}}</strong>,\n\nYour withdrawal request of <strong style="color:#22c55e;">${{amount}}</strong> has been approved and is now being processed.\n\nPayment Method: {{method}}\n\nThe funds will be transferred to your designated account shortly.',
    buttonText: 'View Transactions',
    buttonUrl: '{{loginUrl}}',
  },
  withdrawal_rejected: {
    subject: 'Withdrawal Rejected - ${{amount}}',
    heading: 'Withdrawal Request Rejected',
    body: 'Dear <strong>{{name}}</strong>,\n\nYour withdrawal request of <strong>${{amount}}</strong> has been rejected.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nYour account balance has been restored. Please contact support if you require further assistance.',
    buttonText: 'Contact Support',
    buttonUrl: '{{loginUrl}}',
  },
  kyc_approved: {
    subject: 'Identity Verification Approved',
    heading: 'KYC Verification Approved',
    body: 'Dear <strong>{{name}}</strong>,\n\nYour identity verification ({{document_type}}) has been successfully approved.\n\nYou now have full access to all platform features and services.',
    buttonText: 'Go to Dashboard',
    buttonUrl: '{{loginUrl}}',
  },
  kyc_rejected: {
    subject: 'Identity Verification Rejected',
    heading: 'KYC Verification Rejected',
    body: 'Dear <strong>{{name}}</strong>,\n\nYour identity verification ({{document_type}}) has been rejected.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nPlease re-submit your documents with clear, legible images. Contact support if you need assistance.',
    buttonText: 'Re-submit Documents',
    buttonUrl: '{{loginUrl}}',
  },
  copy_trade_commission: {
    subject: 'Commission Earned - ${{amount}}',
    heading: 'Commission Earned',
    body: 'Dear <strong>{{name}}</strong>,\n\nA copy trade commission of <strong style="color:#22c55e;">${{amount}}</strong> has been credited to your referral wallet.\n\nLevel: {{level}}\nCommission Rate: {{percentage}}%\nProfit Reference: ${{reference_amount}}',
    buttonText: 'View Referral Wallet',
    buttonUrl: '{{loginUrl}}',
  },
  copy_trade_completed: {
    subject: 'Copy Trade Completed - {{result}} ${{profit}}',
    heading: 'Copy Trade Completed',
    body: 'Dear <strong>{{name}}</strong>,\n\nYour copy trade has been completed. Please find the summary below.\n\n<strong>Trade Summary</strong>\nTrader: <strong>{{trader_name}}</strong>\nInvestment Amount: <strong>${{amount}}</strong>\nDuration: {{duration}}\n\n<strong>Result</strong>\n<strong style="color:{{profit_color}};">{{profit_sign}}${{profit}} USD</strong> ({{profit_percentage}}%)\n\n<strong>Trading Activity</strong>\nTotal Trades: {{total_trades}} | Win Rate: {{win_rate}}%\nWins: <strong style="color:#22c55e;">{{winning_trades}}</strong> | Losses: <strong style="color:#ef4444;">{{losing_trades}}</strong>\n\nYour account balance has been updated accordingly.',
    buttonText: 'View Copy Trades',
    buttonUrl: '{{loginUrl}}',
  },
  deposit_commission: {
    subject: 'Referral Commission Earned - ${{amount}}',
    heading: 'Deposit Commission Earned',
    body: 'Dear <strong>{{name}}</strong>,\n\nGreat news! You have earned a referral commission from a deposit made by one of your referrals.\n\n<strong>Commission Details</strong>\nCommission Amount: <strong style="color:#22c55e;">${{amount}}</strong>\nLevel: {{level}}\nCommission Rate: {{percentage}}%\nDeposit Amount: ${{reference_amount}}\n\nThe commission has been credited to your referral wallet.',
    buttonText: 'View Referral Wallet',
    buttonUrl: '{{loginUrl}}',
  },
  trade_commission: {
    subject: 'Trade Commission Earned - ${{amount}}',
    heading: 'Trade Commission Earned',
    body: 'Dear <strong>{{name}}</strong>,\n\nYou have earned a referral commission from a profitable trade made by one of your referrals.\n\n<strong>Commission Details</strong>\nCommission Amount: <strong style="color:#22c55e;">${{amount}}</strong>\nLevel: {{level}}\nCommission Rate: {{percentage}}%\nTrade Profit: ${{reference_amount}}\n\nThe commission has been credited to your referral wallet.',
    buttonText: 'View Referral Wallet',
    buttonUrl: '{{loginUrl}}',
  },
};

const sampleData: Record<string, string> = {
  '{{name}}': 'John Doe',
  '{{email}}': 'john@example.com',
  '{{siteName}}': 'Bitoria Option',
  '{{amount}}': '500.00',
  '{{method}}': 'Bank Transfer',
  '{{note}}': 'Invalid payment proof',
  '{{document_type}}': 'National ID',
  '{{level}}': 'Level 2',
  '{{percentage}}': '5',
  '{{reference_amount}}': '1000.00',
  '{{loginUrl}}': '#',
  '{{trader_name}}': 'Alex Trader_75',
  '{{duration}}': '1 minutes',
  '{{profit}}': '0.10',
  '{{profit_sign}}': '+',
  '{{profit_color}}': '#22c55e',
  '{{profit_percentage}}': '+1.00',
  '{{result}}': 'Profit',
  '{{total_trades}}': '9',
  '{{win_rate}}': '60.9',
  '{{winning_trades}}': '5',
  '{{losing_trades}}': '4',
};

function renderPreview(template: EmailTemplate, logoUrl: string, siteName: string): string {
  const replaceVars = (text: string) => {
    let result = text.replace(/\{\{siteName\}\}/g, siteName);
    Object.entries(sampleData).forEach(([key, val]) => {
      if (key !== '{{siteName}}') result = result.split(key).join(val);
    });
    result = result.replace(/\{\{#(\w+)\}\}(.*?)\{\{\/\1\}\}/gs, (_, key, content) => {
      return sampleData[`{{${key}}}`] ? content.replace(`{{${key}}}`, sampleData[`{{${key}}}`]) : '';
    });
    return result;
  };

  const heading = replaceVars(template.heading);
  const body = replaceVars(template.body).replace(/\n/g, '<br/>');
  const buttonText = replaceVars(template.buttonText);

  const logoHtml = logoUrl
    ? `<table cellpadding="0" cellspacing="0"><tr>
        <td style="vertical-align:middle;padding-right:10px;">
          <img src="${logoUrl}" alt="${siteName}" width="40" height="40" style="width:40px;height:40px;border-radius:10px;object-fit:contain;display:block;border:0;" />
        </td>
        <td style="vertical-align:middle;">
          <span style="color:#FFFFFF;font-size:18px;font-weight:700;letter-spacing:-0.3px;">${siteName}</span>
        </td>
      </tr></table>`
    : `<span style="color:#FCD535;font-size:20px;font-weight:800;letter-spacing:-0.5px;">${siteName}</span>`;

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0b0e11;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0b0e11;padding:40px 16px;">
<tr><td align="center">
<table width="100%" style="max-width:600px;" cellpadding="0" cellspacing="0">

<!-- Top Bar -->
<tr><td style="padding:0 0 24px;">
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td style="padding:16px 0;">${logoHtml}</td>
<td style="text-align:right;padding:16px 0;">
<span style="color:#848e9c;font-size:12px;">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
</td>
</tr>
</table>
<div style="height:1px;background:#1e2329;"></div>
</td></tr>

<!-- Main Card -->
<tr><td style="background:#181a20;border-radius:12px;border:1px solid #2b3139;overflow:hidden;">
<table width="100%" cellpadding="0" cellspacing="0">

<!-- Yellow Accent -->
<tr><td style="height:3px;background:linear-gradient(90deg,#FCD535,#F0B90B);"></td></tr>

<!-- Heading -->
<tr><td style="padding:36px 36px 0;">
<h1 style="margin:0;color:#eaecef;font-size:22px;font-weight:700;line-height:1.4;">${heading}</h1>
</td></tr>

<!-- Body -->
<tr><td style="padding:20px 36px 32px;color:#b7bdc6;font-size:14px;line-height:1.75;">
${body}
${buttonText ? `
<table cellpadding="0" cellspacing="0" style="margin:24px 0 8px;">
<tr><td style="background:#FCD535;border-radius:8px;padding:12px 32px;">
<a href="#" style="color:#181a20;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:0.2px;">${buttonText}</a>
</td></tr></table>` : ''}
</td></tr>

<!-- Security Notice -->
<tr><td style="padding:0 36px 24px;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#1e2329;border-radius:8px;border:1px solid #2b3139;">
<tr><td style="padding:14px 18px;">
<table cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:top;padding-right:10px;padding-top:2px;">
<div style="width:16px;height:16px;background:#FCD535;border-radius:50%;text-align:center;line-height:16px;font-size:10px;font-weight:900;color:#181a20;">!</div>
</td>
<td style="color:#848e9c;font-size:12px;line-height:1.5;">
<strong style="color:#eaecef;">Security Tip:</strong> Never share your password or 2FA codes. ${siteName} will never ask for your credentials via email.
</td>
</tr></table>
</td></tr></table>
</td></tr>

</table>
</td></tr>

<!-- Telegram Section -->
<tr><td style="padding:28px 0 0;text-align:center;">
<p style="margin:0 0 14px;color:#848e9c;font-size:12px;font-weight:500;">Stay connected with our community</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto;">
<tr>
<td style="padding:0 6px;">
<a href="https://t.me/BitoriaOption" style="display:inline-block;text-decoration:none;">
<table cellpadding="0" cellspacing="0" style="border-radius:8px;background:#1e2329;border:1px solid #2b3139;">
<tr><td style="padding:10px 20px;vertical-align:middle;">
<table cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:middle;padding-right:8px;">
<img src="https://cdn-icons-png.flaticon.com/512/2111/2111646.png" alt="Telegram" width="18" height="18" style="display:block;width:18px;height:18px;" />
</td>
<td style="vertical-align:middle;">
<span style="color:#eaecef;font-size:12px;font-weight:600;">Join Telegram</span>
</td>
</tr></table>
</td></tr></table>
</a>
</td>
</tr>
</table>
</td></tr>

<!-- Footer -->
<tr><td style="padding:28px 0 0;text-align:center;">
<div style="height:1px;background:#1e2329;margin-bottom:24px;"></div>
<p style="margin:0;color:#474d57;font-size:11px;line-height:1.6;">© ${new Date().getFullYear()} ${siteName}. All rights reserved.</p>
<p style="margin:4px 0 0;color:#363b44;font-size:10px;">This is an automated notification. Do not reply to this email.</p>
</td></tr>

</table>
</td></tr></table>
</body></html>`;
}

const EmailTemplateEditor: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeType, setActiveType] = useState<TemplateType>('registration');
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [templates, setTemplates] = useState<Record<TemplateType, EmailTemplate>>(defaultTemplates);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch saved templates
  const { data: savedTemplates } = useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'email_templates')
        .maybeSingle();
      if (error) throw error;
      return data?.value as unknown as Record<TemplateType, EmailTemplate> | null;
    },
  });

  // Fetch branding
  const { data: branding } = useQuery({
    queryKey: ['branding-settings'],
    queryFn: async () => {
      const { data } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'branding')
        .maybeSingle();
      return data?.value as unknown as { siteName?: string; logoUrl?: string } | null;
    },
  });

  useEffect(() => {
    if (savedTemplates) {
      setTemplates(prev => ({ ...prev, ...savedTemplates }));
    }
  }, [savedTemplates]);

  const currentTemplate = templates[activeType] || defaultTemplates[activeType];
  const siteName = branding?.siteName || 'Bitoria Option';
  const logoUrl = branding?.logoUrl || '';

  const updateTemplate = (field: keyof EmailTemplate, value: string) => {
    setTemplates(prev => ({
      ...prev,
      [activeType]: { ...prev[activeType], [field]: value },
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('platform_settings')
        .upsert({ key: 'email_templates', value: templates as any, is_public: false }, { onConflict: 'key' });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      toast({ title: 'Success', description: 'Email templates saved!' });
    } catch (e: any) {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setTemplates(prev => ({ ...prev, [activeType]: defaultTemplates[activeType] }));
    toast({ title: 'Reset', description: 'Template reset to default' });
  };

  const previewHtml = renderPreview(currentTemplate, logoUrl, siteName);

  return (
    <div className="space-y-6">
      {/* Template Type Selector */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(templateMeta) as TemplateType[]).map((type) => {
          const meta = templateMeta[type];
          return (
            <Button
              key={type}
              variant={activeType === type ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveType(type)}
              className="gap-2"
            >
              {meta.icon}
              {meta.label}
            </Button>
          );
        })}
      </div>

      {/* Mode Toggle */}
      <div className="flex items-center justify-between">
        <Tabs value={mode} onValueChange={(v) => setMode(v as 'preview' | 'edit')}>
          <TabsList>
            <TabsTrigger value="preview" className="gap-2">
              <Eye className="w-4 h-4" /> Preview
            </TabsTrigger>
            <TabsTrigger value="edit" className="gap-2">
              <Edit3 className="w-4 h-4" /> Edit
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1">
            <RotateCcw className="w-3 h-3" /> Reset
          </Button>
          <Button size="sm" onClick={handleSave} disabled={isSaving} className="gap-1 admin-primary-btn">
            {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
            Save Templates
          </Button>
        </div>
      </div>

      {mode === 'edit' ? (
        <div className="bg-card rounded-xl border border-border p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-semibold">Subject Line</Label>
              <Input
                value={currentTemplate.subject}
                onChange={(e) => updateTemplate('subject', e.target.value)}
                placeholder="Email subject..."
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Heading</Label>
              <Input
                value={currentTemplate.heading}
                onChange={(e) => updateTemplate('heading', e.target.value)}
                placeholder="Email heading..."
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="font-semibold">Body Content</Label>
            <Textarea
              value={currentTemplate.body}
              onChange={(e) => updateTemplate('body', e.target.value)}
              placeholder="Email body content..."
              rows={8}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Variables: <code className="bg-muted px-1 rounded">{'{{name}}'}</code> <code className="bg-muted px-1 rounded">{'{{email}}'}</code> <code className="bg-muted px-1 rounded">{'{{siteName}}'}</code> <code className="bg-muted px-1 rounded">{'{{amount}}'}</code> <code className="bg-muted px-1 rounded">{'{{method}}'}</code> <code className="bg-muted px-1 rounded">{'{{note}}'}</code> <code className="bg-muted px-1 rounded">{'{{document_type}}'}</code> <code className="bg-muted px-1 rounded">{'{{level}}'}</code> <code className="bg-muted px-1 rounded">{'{{percentage}}'}</code> <code className="bg-muted px-1 rounded">{'{{reference_amount}}'}</code> • Conditional: <code className="bg-muted px-1 rounded">{'{{#note}}...{{/note}}'}</code>
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-semibold">Button Text</Label>
              <Input
                value={currentTemplate.buttonText}
                onChange={(e) => updateTemplate('buttonText', e.target.value)}
                placeholder="Click here →"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Button URL</Label>
              <Input
                value={currentTemplate.buttonUrl}
                onChange={(e) => updateTemplate('buttonUrl', e.target.value)}
                placeholder="{{loginUrl}}"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="p-3 border-b border-border flex items-center gap-2 bg-muted/30">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/70" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
              <div className="w-3 h-3 rounded-full bg-green-500/70" />
            </div>
            <span className="text-xs text-muted-foreground ml-2 truncate">
              Subject: {currentTemplate.subject.replace(/\{\{(\w+)\}\}/g, (_, k) => sampleData[`{{${k}}}`] || k)}
            </span>
          </div>
          <iframe
            srcDoc={previewHtml}
            className="w-full border-0"
            style={{ height: '650px', background: '#0b0e11' }}
            title="Email Preview"
            sandbox="allow-same-origin"
          />
        </div>
      )}
    </div>
  );
};

export default EmailTemplateEditor;
