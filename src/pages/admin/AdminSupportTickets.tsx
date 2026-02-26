import React, { useState, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { MessageCircle, Clock, CheckCircle, AlertCircle, Send, User, Paperclip, X, FileText, Image as ImageIcon, Download, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

const AdminSupportTickets: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading: authLoading, user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [replyFile, setReplyFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const replyFileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Debug logging
  console.log('AdminSupportTickets - Auth State:', { 
    authLoading, 
    isAuthenticated, 
    isAdmin, 
    userId: user?.id 
  });

  const { data: tickets, isLoading, error: ticketsError } = useQuery({
    queryKey: ['admin-tickets', statusFilter],
    queryFn: async () => {
      console.log('Fetching admin tickets...');
      
      // First fetch tickets
      let ticketQuery = supabase
        .from('support_tickets')
        .select('*')
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        ticketQuery = ticketQuery.eq('status', statusFilter);
      }

      const { data: ticketsData, error: ticketsError } = await ticketQuery;
      if (ticketsError) {
        console.error('Error fetching tickets:', ticketsError);
        throw ticketsError;
      }
      
      if (!ticketsData || ticketsData.length === 0) {
        return [];
      }
      
      // Get unique user IDs
      const userIds = [...new Set(ticketsData.map(t => t.user_id))];
      
      // Fetch profiles for those users
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);
      
      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        // Continue without profile data
      }
      
      // Create a map of user_id to profile
      const profilesMap = new Map();
      profilesData?.forEach(p => profilesMap.set(p.id, p));
      
      // Merge tickets with profile data
      const ticketsWithProfiles = ticketsData.map(ticket => ({
        ...ticket,
        profiles: profilesMap.get(ticket.user_id) || null
      }));
      
      console.log('Tickets fetched:', ticketsWithProfiles?.length);
      return ticketsWithProfiles;
    },
    enabled: isAuthenticated && isAdmin && !authLoading,
  });

  // Log any query errors
  if (ticketsError) {
    console.error('Tickets query error:', ticketsError);
  }

  const { data: replies } = useQuery({
    queryKey: ['admin-ticket-replies', selectedTicket?.id],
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
      const fileName = `admin/${user?.id}/${Date.now()}.${fileExt}`;
      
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

  const updateStatusMutation = useMutation({
    mutationFn: async ({ ticketId, status }: { ticketId: string; status: string }) => {
      const { error } = await supabase
        .from('support_tickets')
        .update({ status })
        .eq('id', ticketId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] });
      toast.success('Status updated');
    },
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
          is_admin_reply: true,
          attachment_url: attachmentUrl,
          attachment_name: attachmentName,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ticket-replies'] });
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

  // Show loading state while auth is being checked
  if (authLoading) {
    return (
      <div className="min-h-screen admin-layout flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-admin-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-destructive/20 text-destructive';
      case 'high': return 'bg-warning/20 text-warning';
      case 'normal': return 'bg-primary/20 text-primary';
      case 'low': return 'bg-muted text-muted-foreground';
      default: return 'bg-secondary text-foreground';
    }
  };

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <h1 className="text-xl font-bold admin-gradient-text">Support Tickets</h1>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tickets</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </header>
        
        <main className="p-4 lg:p-6">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
          ) : tickets?.length === 0 ? (
            <div className="text-center py-12">
              <MessageCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No tickets found</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {tickets?.map((ticket: any) => (
                <div
                  key={ticket.id}
                  onClick={() => setSelectedTicket(ticket)}
                  className="p-4 rounded-xl bg-card border border-border/50 cursor-pointer hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {ticket.profiles?.full_name || ticket.profiles?.email || 'Unknown User'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground">{ticket.subject}</p>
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
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Ticket Detail Dialog */}
      <Dialog open={!!selectedTicket} onOpenChange={(open) => !open && setSelectedTicket(null)}>
        <DialogContent className="bg-card border-border max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-foreground">{selectedTicket?.subject}</DialogTitle>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="text-sm text-muted-foreground">
                From: {selectedTicket?.profiles?.full_name || selectedTicket?.profiles?.email}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(selectedTicket?.priority || '')}`}>
                {selectedTicket?.priority}
              </span>
            </div>
          </DialogHeader>

          {/* Status Changer */}
          <div className="flex items-center gap-2 py-2 border-b border-border">
            <span className="text-sm text-muted-foreground">Status:</span>
            <Select
              value={selectedTicket?.status}
              onValueChange={(status) => {
                updateStatusMutation.mutate({ ticketId: selectedTicket.id, status });
                setSelectedTicket({ ...selectedTicket, status });
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 my-4">
            {/* Original Message */}
            <div className="p-3 rounded-lg bg-secondary/30 border border-border/50">
              <p className="text-sm text-muted-foreground mb-1">
                User • {selectedTicket && format(new Date(selectedTicket.created_at), 'MMM d, h:mm a')}
              </p>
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
                  {reply.is_admin_reply ? <><ShieldCheck className="w-3.5 h-3.5 inline text-primary mr-1" />Admin</> : 'User'} {String.fromCharCode(8226)} {format(new Date(reply.created_at), 'MMM d, h:mm a')}
                </p>
                <p className="text-foreground">{reply.message}</p>
                {reply.attachment_url && reply.attachment_name && (
                  <AttachmentPreview url={reply.attachment_url} name={reply.attachment_name} />
                )}
              </div>
            ))}
          </div>

          {/* Reply Input */}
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
                placeholder="Type admin reply..."
                className="flex-1"
              />
              <Button
                onClick={() => sendReplyMutation.mutate()}
                disabled={!replyMessage.trim() || sendReplyMutation.isPending || isUploading}
              >
                <Send className="w-4 h-4 mr-2" />
                Send
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSupportTickets;