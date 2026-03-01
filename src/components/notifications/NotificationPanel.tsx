import React from 'react';
import { Bell, Megaphone, ExternalLink, CheckCheck, X, RefreshCw, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, formatDistanceToNow } from 'date-fns';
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

const PULL_THRESHOLD = 60;

const NotificationPanel: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [pullDistance, setPullDistance] = React.useState(0);
  const [isPulling, setIsPulling] = React.useState(false);
  const touchStartY = React.useRef(0);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  // Realtime subscription for new notifications
  React.useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  const handleRefresh = React.useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      queryClient.invalidateQueries({ queryKey: ['notification-reads'] }),
    ]);
    await new Promise(r => setTimeout(r, 500));
    setIsRefreshing(false);
  }, [queryClient]);

  const handleTouchStart = React.useCallback((e: React.TouchEvent) => {
    const viewport = scrollRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (viewport && viewport.scrollTop === 0) {
      touchStartY.current = e.touches[0].clientY;
      setIsPulling(true);
    }
  }, []);

  const handleTouchMove = React.useCallback((e: React.TouchEvent) => {
    if (!isPulling || isRefreshing) return;
    const viewport = scrollRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (viewport && viewport.scrollTop > 0) {
      setPullDistance(0);
      setIsPulling(false);
      return;
    }
    const diff = e.touches[0].clientY - touchStartY.current;
    if (diff > 0) {
      setPullDistance(Math.min(diff * 0.5, 100));
    }
  }, [isPulling, isRefreshing]);

  const handleTouchEnd = React.useCallback(() => {
    if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
      handleRefresh();
    }
    setPullDistance(0);
    setIsPulling(false);
  }, [pullDistance, isRefreshing, handleRefresh]);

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
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 bg-background border-l border-border/50 flex flex-col h-full [&>button[class*='absolute']]:hidden">
        <div className="px-4 py-3 border-b border-border flex flex-row items-center justify-between bg-card/80 backdrop-blur-xl flex-shrink-0 min-h-[52px]">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary" />
            <span className="text-base font-semibold text-foreground">Notifications</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-destructive/20 text-destructive">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => markAllAsReadMutation.mutate()}
                className="text-primary hover:text-primary/80 text-xs font-medium h-7 gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={() => setOpen(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <SheetTitle className="sr-only">Notifications</SheetTitle>
        
        <ScrollArea 
          ref={scrollRef}
          className="flex-1 min-h-0 [&_[data-radix-scroll-area-viewport]]:!overflow-y-auto [&_[data-radix-scroll-area-scrollbar]]:opacity-100"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Pull-to-refresh indicator */}
          <div 
            className="flex items-center justify-center overflow-hidden transition-all duration-200"
            style={{ height: isRefreshing ? 48 : pullDistance > 0 ? pullDistance : 0 }}
          >
            {isRefreshing ? (
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
            ) : pullDistance > 0 ? (
              <div className="flex flex-col items-center gap-1">
                <RefreshCw 
                  className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${pullDistance >= PULL_THRESHOLD ? 'text-primary' : ''}`}
                  style={{ transform: `rotate(${pullDistance * 3}deg)` }}
                />
                <span className="text-[10px] text-muted-foreground">
                  {pullDistance >= PULL_THRESHOLD ? 'ছেড়ে দিন' : 'টানুন'}
                </span>
              </div>
            ) : null}
          </div>

          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4">
              <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                <Bell className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">No notifications yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">We'll notify you when something happens</p>
            </div>
          ) : (
            <div className="p-3 space-y-2">
              {notifications.map((notification) => {
                const isRead = readIds.has(notification.id);
                const timeAgo = formatDistanceToNow(new Date(notification.created_at), { addSuffix: true });
                
                return (
                  <div
                    key={notification.id}
                    className={`relative rounded-xl border transition-all duration-200 cursor-pointer group overflow-hidden ${
                      isRead 
                        ? 'bg-card/30 border-border/30 hover:bg-card/50' 
                        : 'bg-card/80 border-primary/20 hover:border-primary/40 shadow-sm shadow-primary/5'
                    }`}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    {/* Unread accent bar */}
                    {!isRead && (
                      <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary rounded-full" />
                    )}
                    
                    <div className="p-3.5 pl-4 overflow-hidden">
                      {/* Image banner */}
                      {notification.image_url && (
                        <div className="mb-3 rounded-lg overflow-hidden border border-border/30">
                          <img
                            src={notification.image_url}
                            alt=""
                            className="w-full h-auto object-cover max-h-40"
                            loading="lazy"
                          />
                        </div>
                      )}
                      
                      {/* Header row */}
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className={`flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center ${
                            isRead ? 'bg-muted/50' : 'bg-primary/15'
                          }`}>
                            <Megaphone className={`w-3.5 h-3.5 ${isRead ? 'text-muted-foreground' : 'text-primary'}`} />
                          </div>
                          <h4 className={`font-semibold text-sm break-words ${isRead ? 'text-muted-foreground' : 'text-foreground'}`} style={{ overflowWrap: 'anywhere' }}>
                            {notification.title}
                          </h4>
                        </div>
                        <span className="text-[10px] text-muted-foreground/60 flex-shrink-0 mt-0.5 whitespace-nowrap">
                          {timeAgo}
                        </span>
                      </div>
                      
                      {/* Content - with proper word wrapping */}
                      <div 
                        className={`text-xs leading-relaxed ml-9 notification-content break-words overflow-wrap-anywhere ${isRead ? 'text-muted-foreground/60' : 'text-muted-foreground'}`}
                        style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(notification.content) }}
                      />
                      
                      {/* Link button */}
                      {notification.link_text && notification.link_url && (
                        <div className="ml-9 mt-2">
                          <a
                            href={notification.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink className="w-3 h-3" />
                            {notification.link_text}
                          </a>
                        </div>
                      )}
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