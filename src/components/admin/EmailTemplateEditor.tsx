import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Eye, Edit3, Save, Loader2, RotateCcw, UserPlus, ArrowDownCircle, ArrowUpCircle, XCircle, CheckCircle, ShieldCheck, ShieldX, Copy, TrendingUp, DollarSign, BarChart3, Monitor, Smartphone } from 'lucide-react';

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

function getStatusIcon(heading: string): string {
  const h = heading.toLowerCase();
  let color = '', bgColor = '', borderColor = '', symbol = '';
  if (h.includes('approved') || h.includes('welcome') || h.includes('earned')) {
    color = '#16a34a'; bgColor = '#f0fdf4'; borderColor = '#bbf7d0'; symbol = '&#10003;';
  } else if (h.includes('rejected')) {
    color = '#dc2626'; bgColor = '#fef2f2'; borderColor = '#fecaca'; symbol = '&#10007;';
  } else if (h.includes('completed')) {
    color = '#2563eb'; bgColor = '#eff6ff'; borderColor = '#bfdbfe'; symbol = '&#9733;';
  } else {
    return '';
  }
  return `<table cellpadding="0" cellspacing="0" style="margin:0 auto 20px;">
<tr><td align="center" valign="middle" class="icon-cell"
 style="width:56px;height:56px;border-radius:28px;background:${bgColor};border:2px solid ${borderColor};text-align:center;font-size:28px;color:${color};line-height:56px;">
${symbol}</td></tr></table>`;
}

function getHeadingColor(heading: string): string {
  const h = heading.toLowerCase();
  if (h.includes('approved') || h.includes('welcome') || h.includes('earned')) return '#16a34a';
  if (h.includes('rejected')) return '#dc2626';
  if (h.includes('completed')) return '#2563eb';
  return '#1a1a2e';
}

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
  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const year = new Date().getFullYear();
  const statusIcon = getStatusIcon(heading);
  const headingColor = getHeadingColor(heading);
  const iconPad = statusIcon ? '8px' : '40px';
  const iconAlign = statusIcon ? 'center' : 'left';

  const logoHtml = logoUrl
    ? `<table cellpadding="0" cellspacing="0"><tr>
        <td style="vertical-align:middle;padding-right:12px;">
          <img src="${logoUrl}" alt="${siteName}" width="44" height="44" style="width:44px;height:44px;border-radius:12px;object-fit:contain;display:block;border:0;" />
        </td>
        <td style="vertical-align:middle;">
          <span class="logo-name" style="color:#1a1a2e;font-size:20px;font-weight:800;letter-spacing:-0.4px;">${siteName}</span>
        </td>
      </tr></table>`
    : `<span class="logo-name" style="color:#4f46e5;font-size:22px;font-weight:800;letter-spacing:-0.5px;">${siteName}</span>`;

  const buttonHtml = buttonText ? `
<table cellpadding="0" cellspacing="0" style="margin:28px 0 12px;">
<tr><td class="btn-cell" style="background:linear-gradient(135deg,#4f46e5,#6366f1);border-radius:10px;padding:14px 40px;box-shadow:0 4px 14px rgba(79,70,229,0.3);">
<a href="#" style="color:#ffffff;text-decoration:none;font-weight:800;font-size:14px;letter-spacing:0.3px;display:inline-block;">${buttonText}</a>
</td></tr></table>` : '';

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<style type="text/css">
:root{color-scheme:light only;}
[data-ogsc] body,[data-ogsb] body{background:#f4f6f9 !important;color:#1a1a2e !important}
[data-ogsc] .email-card,[data-ogsb] .email-card{background:#ffffff !important}
[data-ogsc] .body-text,[data-ogsb] .body-text{color:#4b5563 !important}
@media (prefers-color-scheme:dark){
body,table,td,div,p,span,h1{background-color:#f4f6f9 !important}
.email-card,.email-card td{background-color:#ffffff !important}
.body-text{color:#4b5563 !important}
.footer-text{color:#9ca3af !important}
.sec-tip-box{background-color:#fefce8 !important}
.sec-tip-text{color:#92400e !important}
}
@media only screen and (max-width:620px){
.outer-pad{padding:24px 8px !important}
.card-pad{padding-left:20px !important;padding-right:20px !important}
.card-heading{font-size:20px !important}
.card-body{font-size:13px !important}
.sec-tip{padding:12px 14px !important}
.logo-name{font-size:17px !important}
.btn-cell{padding:12px 28px !important}
.icon-cell{width:48px !important;height:48px !important;font-size:24px !important;line-height:48px !important;border-radius:24px !important}
}
</style>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;color:#1a1a2e;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f4f6f9;">
<tr><td align="center" class="outer-pad" style="padding:48px 16px;">
<table width="100%" style="max-width:580px;" cellpadding="0" cellspacing="0" role="presentation">

<!-- Header -->
<tr><td style="padding:0 0 32px;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td style="padding:20px 0;">${logoHtml}</td>
<td style="text-align:right;padding:20px 0;">
<span class="footer-text" style="color:#9ca3af;font-size:11px;font-weight:500;letter-spacing:0.3px;text-transform:uppercase;">${dateStr}</span>
</td>
</tr></table>
</td></tr>

<!-- Main Card -->
<tr><td class="email-card" style="background-color:#ffffff;border-radius:16px;border:1px solid #e5e7ec;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation">

<!-- Accent -->
<tr><td style="height:3px;background:linear-gradient(90deg,#4f46e5 0%,#6366f1 50%,#4f46e5 100%);"></td></tr>

${statusIcon ? `<!-- Status Icon -->
<tr><td class="card-pad" style="padding:40px 40px 0;text-align:center;">${statusIcon}</td></tr>` : ''}

<!-- Heading -->
<tr><td class="card-pad" style="padding:${iconPad} 40px 0;text-align:${iconAlign};">
<h1 class="card-heading heading-text" style="margin:0;color:${headingColor};font-size:24px;font-weight:800;line-height:1.35;">${heading}</h1>
</td></tr>

<!-- Divider -->
<tr><td class="card-pad" style="padding:16px 40px 0;">
<div style="height:1px;background-color:#e5e7ec;"></div>
</td></tr>

<!-- Body -->
<tr><td class="card-pad card-body body-text" style="padding:20px 40px 36px;color:#4b5563;font-size:14px;line-height:1.85;letter-spacing:0.1px;">
${body}
${buttonHtml}
</td></tr>

<!-- Security Notice -->
<tr><td class="card-pad" style="padding:0 40px 32px;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" class="sec-tip-box" style="background-color:#fefce8;border-radius:12px;border:1px solid #fde68a;">
<tr><td class="sec-tip" style="padding:16px 20px;">
<table cellpadding="0" cellspacing="0" role="presentation"><tr>
<td style="vertical-align:top;padding-right:12px;padding-top:1px;">
<div style="width:20px;height:20px;background-color:#f59e0b;border-radius:50%;text-align:center;line-height:20px;font-size:11px;font-weight:900;color:#ffffff;">!</div>
</td>
<td class="sec-tip-text" style="color:#92400e;font-size:12px;line-height:1.6;">
<strong style="color:#78350f;">Security Tip:</strong> Never share your password or 2FA codes. ${siteName} will never ask for your credentials via email.
</td></tr></table>
</td></tr></table>
</td></tr>

</table>
</td></tr>

<!-- Stay Connected -->
<tr><td style="padding:32px 0 0;text-align:center;">
<p class="footer-text" style="margin:0 0 16px;color:#9ca3af;font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;">Stay Connected</p>
<table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto;"><tr>
<td style="padding:0 6px;">
<a href="https://t.me/BitoriaOption" style="display:inline-block;text-decoration:none;">
<table cellpadding="0" cellspacing="0" role="presentation" style="border-radius:10px;background-color:#ffffff;border:1px solid #e5e7ec;">
<tr><td style="padding:10px 22px;vertical-align:middle;">
<table cellpadding="0" cellspacing="0" role="presentation"><tr>
<td style="vertical-align:middle;padding-right:8px;">
<img src="https://cdn-icons-png.flaticon.com/512/2111/2111646.png" alt="Telegram" width="16" height="16" style="display:block;width:16px;height:16px;opacity:0.7;" />
</td>
<td style="vertical-align:middle;">
<span style="color:#4b5563;font-size:12px;font-weight:600;">Telegram</span>
</td></tr></table>
</td></tr></table>
</a></td></tr></table>
</td></tr>

<!-- Footer -->
<tr><td style="padding:32px 0 8px;text-align:center;">
<div style="height:1px;background-color:#e5e7ec;margin-bottom:24px;"></div>
<p class="footer-text" style="margin:0;color:#9ca3af;font-size:11px;line-height:1.7;letter-spacing:0.2px;">&copy; ${year} ${siteName}. All rights reserved.</p>
<p class="footer-text" style="margin:6px 0 0;color:#d1d5db;font-size:10px;">This is an automated notification. Please do not reply.</p>
</td></tr>

</table>
</td></tr></table>
</body></html>`;
}

const EmailTemplateEditor: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeType, setActiveType] = useState<TemplateType>('registration');
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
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
    <div className="space-y-4 sm:space-y-6">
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
              className="gap-1.5 text-xs whitespace-nowrap"
            >
              {meta.icon}
              {meta.label}
            </Button>
          );
        })}
      </div>

      {/* Mode Toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <Tabs value={mode} onValueChange={(v) => setMode(v as 'preview' | 'edit')}>
          <TabsList>
            <TabsTrigger value="preview" className="gap-1.5 text-xs sm:text-sm">
              <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Preview
            </TabsTrigger>
            <TabsTrigger value="edit" className="gap-1.5 text-xs sm:text-sm">
              <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Edit
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1 flex-1 sm:flex-none text-xs sm:text-sm">
            <RotateCcw className="w-3 h-3" /> Reset
          </Button>
          <Button size="sm" onClick={handleSave} disabled={isSaving} className="gap-1 flex-1 sm:flex-none admin-primary-btn text-xs sm:text-sm">
            {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
            Save
          </Button>
        </div>
      </div>

      {mode === 'edit' ? (
        <div className="bg-card rounded-xl border border-border p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <Label className="font-semibold text-sm">Subject Line</Label>
              <Input
                value={currentTemplate.subject}
                onChange={(e) => updateTemplate('subject', e.target.value)}
                placeholder="Email subject..."
                className="text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold text-sm">Heading</Label>
              <Input
                value={currentTemplate.heading}
                onChange={(e) => updateTemplate('heading', e.target.value)}
                placeholder="Email heading..."
                className="text-sm"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="font-semibold text-sm">Body Content</Label>
            <Textarea
              value={currentTemplate.body}
              onChange={(e) => updateTemplate('body', e.target.value)}
              placeholder="Email body content..."
              rows={6}
              className="font-mono text-xs sm:text-sm"
            />
            <p className="text-[10px] sm:text-xs text-muted-foreground leading-relaxed">
              Variables: <code className="bg-muted px-1 rounded">{'{{name}}'}</code> <code className="bg-muted px-1 rounded">{'{{amount}}'}</code> <code className="bg-muted px-1 rounded">{'{{method}}'}</code> <code className="bg-muted px-1 rounded">{'{{note}}'}</code> <code className="bg-muted px-1 rounded">{'{{siteName}}'}</code>
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <Label className="font-semibold text-sm">Button Text</Label>
              <Input
                value={currentTemplate.buttonText}
                onChange={(e) => updateTemplate('buttonText', e.target.value)}
                placeholder="Click here →"
                className="text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold text-sm">Button URL</Label>
              <Input
                value={currentTemplate.buttonUrl}
                onChange={(e) => updateTemplate('buttonUrl', e.target.value)}
                placeholder="{{loginUrl}}"
                className="text-sm"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="p-2.5 sm:p-3 border-b border-border flex items-center justify-between bg-muted/30">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-500/70" />
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-yellow-500/70" />
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-500/70" />
              </div>
              <span className="text-[10px] sm:text-xs text-muted-foreground ml-1 sm:ml-2 truncate max-w-[200px]">
                {currentTemplate.subject.replace(/\{\{(\w+)\}\}/g, (_, k) => sampleData[`{{${k}}}`] || k)}
              </span>
            </div>
            <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
              <Button
                variant={previewDevice === 'desktop' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => setPreviewDevice('desktop')}
                title="Desktop Preview"
              >
                <Monitor className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={previewDevice === 'mobile' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => setPreviewDevice('mobile')}
                title="Mobile Preview"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
          <div className="flex justify-center bg-muted/10 p-4" style={{ minHeight: '620px' }}>
            <div
              className="transition-all duration-300 ease-in-out"
              style={{
                width: previewDevice === 'mobile' ? '375px' : '100%',
                maxWidth: previewDevice === 'mobile' ? '375px' : '100%',
                boxShadow: previewDevice === 'mobile' ? '0 0 40px rgba(0,0,0,0.15)' : 'none',
                borderRadius: previewDevice === 'mobile' ? '24px' : '0',
                overflow: 'hidden',
                border: previewDevice === 'mobile' ? '8px solid hsl(var(--border))' : 'none',
              }}
            >
              <iframe
                srcDoc={previewHtml}
                className="w-full border-0"
                style={{ height: '600px', background: '#f4f6f9' }}
                title="Email Preview"
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailTemplateEditor;
