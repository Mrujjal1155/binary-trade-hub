import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { MessageCircle, Clock, CheckCircle, AlertCircle, Send, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

const AdminSupportTickets: React.FC = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const queryClient = useQueryClient();

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['admin-tickets', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('support_tickets')
        .select('*, profiles:user_id(full_name, email)')
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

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
      const { error } = await supabase
        .from('ticket_replies')
        .insert({
          ticket_id: selectedTicket.id,
          user_id: user?.id,
          message: replyMessage,
          is_admin_reply: true,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ticket-replies'] });
      setReplyMessage('');
      toast.success('Reply sent');
    },
  });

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
    <div className="min-h-screen bg-background">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 bg-card border-b border-border items-center justify-between px-6">
          <h1 className="text-xl font-bold text-foreground">Support Tickets</h1>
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
                      <p className="font-medium text-foreground">{ticket.subject}</p>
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
            </div>

            {/* Replies */}
            {replies?.map((reply) => (
              <div
                key={reply.id}
                className={`p-3 rounded-lg ${
                  reply.is_admin_reply
                    ? 'bg-primary/10 border border-primary/30 ml-4'
                    : 'bg-secondary/30 border border-border/50 mr-4'
                }`}
              >
                <p className="text-sm text-muted-foreground mb-1">
                  {reply.is_admin_reply ? '🛡️ Admin' : 'User'} • {format(new Date(reply.created_at), 'MMM d, h:mm a')}
                </p>
                <p className="text-foreground">{reply.message}</p>
              </div>
            ))}
          </div>

          {/* Reply Input */}
          <div className="flex gap-2 pt-4 border-t border-border">
            <Input
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              placeholder="Type admin reply..."
              className="flex-1"
            />
            <Button
              onClick={() => sendReplyMutation.mutate()}
              disabled={!replyMessage.trim() || sendReplyMutation.isPending}
            >
              <Send className="w-4 h-4 mr-2" />
              Send
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSupportTickets;
