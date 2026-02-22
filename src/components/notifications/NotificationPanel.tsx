import React from 'react';
import { Bell } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';
import { sanitizeHtml } from '@/lib/sanitize';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

interface Notification {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  link_text: string | null;
  link_url: string | null;
  created_at: string;
}

interface NotificationRead {
  notification_id: string;
}

const NotificationPanel: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);

  // Fetch notifications
  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Notification[];
    },
    enabled: !!user,
  });

  // Fetch read status
  const { data: readNotifications = [] } = useQuery({
    queryKey: ['notification-reads'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_notification_reads')
        .select('notification_id')
        .eq('user_id', user?.id);
      
      if (error) throw error;
      return data as NotificationRead[];
    },
    enabled: !!user,
  });

  const readIds = new Set(readNotifications.map(r => r.notification_id));
  const unreadCount = notifications.filter(n => !readIds.has(n.id)).length;

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('user_notification_reads')
        .insert({ user_id: user?.id, notification_id: notificationId });
      
      if (error && !error.message.includes('duplicate')) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-reads'] });
    },
  });

  // Mark all as read
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const unreadIds = notifications
        .filter(n => !readIds.has(n.id))
        .map(n => ({ user_id: user?.id, notification_id: n.id }));
      
      if (unreadIds.length === 0) return;
      
      const { error } = await supabase
        .from('user_notification_reads')
        .upsert(unreadIds, { onConflict: 'user_id,notification_id' });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-reads'] });
    },
  });

  const handleNotificationClick = (notification: Notification) => {
    if (!readIds.has(notification.id)) {
      markAsReadMutation.mutate(notification.id);
    }
    if (notification.link_url) {
      window.open(notification.link_url, '_blank');
    }
  };

  if (!user) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="relative p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
          <Bell className="w-5 h-5 text-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs font-bold rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 bg-background">
        <SheetHeader className="p-4 border-b border-border flex flex-row items-center justify-between">
          <SheetTitle className="text-lg font-semibold">Notifications</SheetTitle>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllAsReadMutation.mutate()}
              className="text-primary hover:text-primary/80 text-sm font-medium"
            >
              MARK ALL AS READ
            </Button>
          )}
        </SheetHeader>
        
        <ScrollArea className="h-[calc(100vh-80px)]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4">
              <Bell className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((notification) => {
                const isRead = readIds.has(notification.id);
                return (
                  <div
                    key={notification.id}
                    className="relative flex gap-3 p-4 hover:bg-secondary/30 cursor-pointer transition-colors"
                    onClick={() => handleNotificationClick(notification)}
                  >
                    {/* Unread indicator */}
                    {!isRead && (
                      <div className="absolute top-4 right-4 w-2.5 h-2.5 bg-destructive rounded-full" />
                    )}
                    
                    {/* Icon */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <Bell className="w-5 h-5 text-primary" />
                    </div>
                    
                    <div className="flex-1 min-w-0 pr-4">
                      {/* Image banner */}
                      {notification.image_url && (
                        <div className="mb-3 rounded-lg overflow-hidden">
                          <img
                            src={notification.image_url}
                            alt=""
                            className="w-full h-auto object-cover"
                            loading="lazy"
                          />
                        </div>
                      )}
                      
                      {/* Title */}
                      <h4 className={`font-semibold text-sm mb-1 ${isRead ? 'text-muted-foreground' : 'text-foreground'}`}>
                        {notification.title}
                      </h4>
                      
                      {/* Content - Render sanitized HTML from rich text editor */}
                      <div 
                        className={`text-sm notification-content ${isRead ? 'text-muted-foreground/70' : 'text-muted-foreground'}`}
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(notification.content) }}
                      />
                      
                      {/* Link */}
                      {notification.link_text && notification.link_url && (
                        <a
                          href={notification.link_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline text-sm mt-2 inline-block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {notification.link_text}
                        </a>
                      )}
                      
                      {/* Timestamp */}
                      <p className="text-xs text-muted-foreground mt-2">
                        {format(new Date(notification.created_at), 'dd/MM/yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};

export default NotificationPanel;
