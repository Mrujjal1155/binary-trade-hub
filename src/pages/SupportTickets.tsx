import React, { useState, useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, MessageCircle, Clock, CheckCircle, AlertCircle, Send, Paperclip, X, FileText, Image as ImageIcon, Download } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppSidebar from '@/components/dashboard/AppSidebar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

const SupportTickets: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [newTicket, setNewTicket] = useState({ subject: '', message: '', priority: 'normal' });
  const [replyMessage, setReplyMessage] = useState('');
  const [ticketFile, setTicketFile] = useState<File | null>(null);
  const [replyFile, setReplyFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const ticketFileRef = useRef<HTMLInputElement>(null);
  const replyFileRef = useRef<HTMLInputElement>(null);

  const { data: tickets, isLoading: ticketsLoading } = useQuery({
    queryKey: ['user-tickets', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: replies } = useQuery({
    queryKey: ['ticket-replies', selectedTicket?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ticket_replies')
        .select('*')
        .eq('ticket_id', selectedTicket.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!selectedTicket?.id,
  });

  const uploadFile = async (file: File): Promise<{ url: string; name: string } | null> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('ticket-attachments')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('ticket-attachments')
        .getPublicUrl(fileName);

      return { url: data.publicUrl, name: file.name };
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload file');
      return null;
    }
  };

  const createTicketMutation = useMutation({
    mutationFn: async () => {
      setIsUploading(true);
      let attachmentUrl = null;
      let attachmentName = null;

      if (ticketFile) {
        const uploaded = await uploadFile(ticketFile);
        if (uploaded) {
          attachmentUrl = uploaded.url;
          attachmentName = uploaded.name;
        }
      }

      const { error } = await supabase
        .from('support_tickets')
        .insert({
          user_id: user?.id,
          subject: newTicket.subject,
          message: newTicket.message,
          priority: newTicket.priority,
          attachment_url: attachmentUrl,
          attachment_name: attachmentName,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-tickets'] });
      setCreateDialogOpen(false);
      setNewTicket({ subject: '', message: '', priority: 'normal' });
      setTicketFile(null);
      toast.success('Ticket created successfully');
    },
    onError: () => toast.error('Failed to create ticket'),
    onSettled: () => setIsUploading(false),
  });

  const sendReplyMutation = useMutation({
    mutationFn: async () => {
      setIsUploading(true);
      let attachmentUrl = null;
      let attachmentName = null;

      if (replyFile) {
        const uploaded = await uploadFile(replyFile);
        if (uploaded) {
          attachmentUrl = uploaded.url;
          attachmentName = uploaded.name;
        }
      }

      const { error } = await supabase
        .from('ticket_replies')
        .insert({
          ticket_id: selectedTicket.id,
          user_id: user?.id,
          message: replyMessage,
          is_admin_reply: false,
          attachment_url: attachmentUrl,
          attachment_name: attachmentName,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket-replies'] });
      setReplyMessage('');
      setReplyFile(null);
      toast.success('Reply sent');
    },
    onError: () => toast.error('Failed to send reply'),
    onSettled: () => setIsUploading(false),
  });

  const isImageFile = (fileName: string) => {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    return imageExtensions.includes(ext);
  };

  const AttachmentPreview: React.FC<{ url: string; name: string }> = ({ url, name }) => (
    <div className="mt-3 p-2 rounded-lg bg-background/50 border border-border/50">
      {isImageFile(name) ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="block">
          <img src={url} alt={name} className="max-w-full max-h-48 rounded-lg object-contain" />
        </a>
      ) : (
        <a 
          href={url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-primary hover:underline"
        >
          <FileText className="w-4 h-4" />
          <span className="text-sm truncate">{name}</span>
          <Download className="w-4 h-4 ml-auto" />
        </a>
      )}
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <AlertCircle className="w-4 h-4 text-warning" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-primary" />;
      case 'resolved': return <CheckCircle className="w-4 h-4 text-success" />;
      case 'closed': return <CheckCircle className="w-4 h-4 text-muted-foreground" />;
      default: return <MessageCircle className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-warning/20 text-warning';
      case 'in_progress': return 'bg-primary/20 text-primary';
      case 'resolved': return 'bg-success/20 text-success';
      case 'closed': return 'bg-muted text-muted-foreground';
      default: return 'bg-secondary text-foreground';
    }
  };

  const CreateTicketForm = () => (
    <div className="space-y-4 mt-4">
      <div>
        <label className="text-sm font-medium text-foreground">Subject</label>
        <Input
          value={newTicket.subject}
          onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
          placeholder="Brief description of your issue"
          className="mt-1"
        />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Priority</label>
        <Select
          value={newTicket.priority}
          onValueChange={(value) => setNewTicket({ ...newTicket, priority: value })}
        >
          <SelectTrigger className="mt-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Message</label>
        <Textarea
          value={newTicket.message}
          onChange={(e) => setNewTicket({ ...newTicket, message: e.target.value })}
          placeholder="Describe your issue in detail..."
          className="mt-1 min-h-[120px]"
        />
      </div>
      
      {/* File Attachment */}
      <div>
        <label className="text-sm font-medium text-foreground">Attachment (optional)</label>
        <input
          type="file"
          ref={ticketFileRef}
          onChange={(e) => setTicketFile(e.target.files?.[0] || null)}
          className="hidden"
          accept="image/*,.pdf,.doc,.docx,.txt"
        />
        {ticketFile ? (
          <div className="mt-1 flex items-center gap-2 p-2 rounded-lg bg-secondary/50 border border-border">
            {isImageFile(ticketFile.name) ? (
              <ImageIcon className="w-4 h-4 text-primary" />
            ) : (
              <FileText className="w-4 h-4 text-primary" />
            )}
            <span className="text-sm text-foreground flex-1 truncate">{ticketFile.name}</span>
            <button
              onClick={() => setTicketFile(null)}
              className="p-1 rounded hover:bg-destructive/20 text-destructive"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="mt-1 w-full gap-2"
            onClick={() => ticketFileRef.current?.click()}
          >
            <Paperclip className="w-4 h-4" />
            Attach File
          </Button>
        )}
      </div>

      <Button 
        className="w-full"
        onClick={() => createTicketMutation.mutate()}
        disabled={!newTicket.subject || !newTicket.message || createTicketMutation.isPending || isUploading}
      >
        {createTicketMutation.isPending || isUploading ? 'Creating...' : 'Create Ticket'}
      </Button>
    </div>
  );

  const PageContent = () => (
    <div>
      {ticketsLoading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : tickets?.length === 0 ? (
        <div className="text-center py-12">
          <MessageCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No support tickets yet</p>
          <p className="text-sm text-muted-foreground mt-1">Create a ticket if you need help</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets?.map((ticket) => (
            <button
              key={ticket.id}
              onClick={() => setSelectedTicket(ticket)}
              className="w-full p-4 rounded-xl bg-card border border-border/50 text-left hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-foreground truncate">{ticket.subject}</p>
                    {ticket.attachment_url && (
                      <Paperclip className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{ticket.message}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {format(new Date(ticket.created_at), 'MMM d, yyyy h:mm a')}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(ticket.status)}`}>
                    {getStatusIcon(ticket.status)}
                    {ticket.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <AppSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Support Tickets</h1>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                New
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Support Ticket</DialogTitle>
              </DialogHeader>
              <CreateTicketForm />
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Mobile Layout */}
      <div className="lg:hidden pb-20">
        <div className="p-4">
          <PageContent />
        </div>
        <TradingBottomNav />
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Support Tickets</h1>
              <p className="text-muted-foreground">Get help from our support team</p>
            </div>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  New Ticket
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Support Ticket</DialogTitle>
                </DialogHeader>
                <CreateTicketForm />
              </DialogContent>
            </Dialog>
          </div>
          <div className="max-w-4xl">
            <PageContent />
          </div>
        </main>
      </div>

      {/* Ticket Detail Dialog */}
      <Dialog open={!!selectedTicket} onOpenChange={(open) => !open && setSelectedTicket(null)}>
        <DialogContent className="bg-card border-border max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-foreground">{selectedTicket?.subject}</DialogTitle>
            <div className="flex items-center gap-2 mt-2">
              <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(selectedTicket?.status || '')}`}>
                {getStatusIcon(selectedTicket?.status || '')}
                {selectedTicket?.status?.replace('_', ' ')}
              </span>
              <span className="text-xs text-muted-foreground">
                {selectedTicket && format(new Date(selectedTicket.created_at), 'MMM d, yyyy')}
              </span>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 my-4">
            {/* Original Message */}
            <div className="p-3 rounded-lg bg-secondary/30 border border-border/50">
              <p className="text-sm text-muted-foreground mb-1">You</p>
              <p className="text-foreground">{selectedTicket?.message}</p>
              {selectedTicket?.attachment_url && selectedTicket?.attachment_name && (
                <AttachmentPreview url={selectedTicket.attachment_url} name={selectedTicket.attachment_name} />
              )}
            </div>

            {/* Replies */}
            {replies?.map((reply: any) => (
              <div
                key={reply.id}
                className={`p-3 rounded-lg ${
                  reply.is_admin_reply
                    ? 'bg-primary/10 border border-primary/30 ml-4'
                    : 'bg-secondary/30 border border-border/50 mr-4'
                }`}
              >
                <p className="text-sm text-muted-foreground mb-1">
                  {reply.is_admin_reply ? '🛡️ Support Team' : 'You'}
                </p>
                <p className="text-foreground">{reply.message}</p>
                {reply.attachment_url && reply.attachment_name && (
                  <AttachmentPreview url={reply.attachment_url} name={reply.attachment_name} />
                )}
                <p className="text-xs text-muted-foreground mt-2">
                  {format(new Date(reply.created_at), 'MMM d, h:mm a')}
                </p>
              </div>
            ))}
          </div>

          {/* Reply Input */}
          {selectedTicket?.status !== 'closed' && (
            <div className="pt-4 border-t border-border space-y-2">
              {/* File Attachment Preview */}
              {replyFile && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50 border border-border">
                  {isImageFile(replyFile.name) ? (
                    <ImageIcon className="w-4 h-4 text-primary" />
                  ) : (
                    <FileText className="w-4 h-4 text-primary" />
                  )}
                  <span className="text-sm text-foreground flex-1 truncate">{replyFile.name}</span>
                  <button
                    onClick={() => setReplyFile(null)}
                    className="p-1 rounded hover:bg-destructive/20 text-destructive"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              
              <div className="flex gap-2">
                <input
                  type="file"
                  ref={replyFileRef}
                  onChange={(e) => setReplyFile(e.target.files?.[0] || null)}
                  className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.txt"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => replyFileRef.current?.click()}
                  className="flex-shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                </Button>
                <Input
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Type your reply..."
                  className="flex-1"
                />
                <Button
                  onClick={() => sendReplyMutation.mutate()}
                  disabled={!replyMessage.trim() || sendReplyMutation.isPending || isUploading}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SupportTickets;