import { Skeleton } from "@/components/ui/skeleton";

/**
 * Trading platform loading skeletons.
 * Layouts mirror the real page composition so the transition
 * from skeleton -> content is seamless (no layout shift, no flash).
 */
export type SkeletonVariant =
  | "default"
  | "dashboard"
  | "trading"
  | "admin"
  | "wallet"
  | "market"
  | "trades"
  | "signals"
  | "copy"
  | "tournaments"
  | "profile"
  | "auth"
  | "landing"
  | "section";

const Row = ({ className = "" }: { className?: string }) => (
  <div className={`flex items-center justify-between gap-3 py-3 border-b border-border/40 ${className}`}>
    <div className="flex items-center gap-3 flex-1 min-w-0">
      <Skeleton className="h-9 w-9 rounded-full shrink-0" />
      <div className="space-y-2 flex-1 min-w-0">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-1/4" />
      </div>
    </div>
    <div className="space-y-2 text-right">
      <Skeleton className="h-3.5 w-16 ml-auto" />
      <Skeleton className="h-3 w-10 ml-auto" />
    </div>
  </div>
);

const StatCards = ({ count = 4 }: { count?: number }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="rounded-xl border border-border/40 bg-card/40 p-4 space-y-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-3 w-20" />
      </div>
    ))}
  </div>
);

const MobileBottomNav = () => (
  <div className="md:hidden fixed bottom-0 inset-x-0 h-16 border-t border-border/40 bg-background/95 backdrop-blur flex items-center justify-around px-2">
    {Array.from({ length: 5 }).map((_, i) => (
      <div key={i} className="flex flex-col items-center gap-1">
        <Skeleton className="h-5 w-5 rounded" />
        <Skeleton className="h-2.5 w-8" />
      </div>
    ))}
  </div>
);

const SidebarShell = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-background flex">
    <div className="hidden md:flex w-[60px] lg:w-56 border-r border-border/40 p-3 flex-col gap-2">
      <Skeleton className="h-10 w-full mb-3" />
      {Array.from({ length: 10 }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
    <div className="flex-1 min-w-0">{children}</div>
  </div>
);

export default function PageSkeleton({
  variant = "default",
}: {
  variant?: SkeletonVariant;
}) {
  if (variant === "section") {
    return (
      <div className="w-full py-12 px-4 md:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-full max-w-2xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-40 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "trading") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Top bar */}
        <div className="h-14 border-b border-border/40 flex items-center gap-3 px-3 md:px-4">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <Skeleton className="h-8 w-40" />
          <div className="flex-1" />
          <Skeleton className="h-9 w-24 hidden md:block" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-9 rounded-lg md:hidden" />
        </div>
        {/* Terminal grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-px bg-border/40">
          {/* Chart area */}
          <div className="bg-background p-3 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-7 w-14 rounded-md" />
              ))}
            </div>
            <Skeleton className="h-[320px] md:h-[440px] w-full rounded-lg" />
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-6 w-24" />
            </div>
          </div>
          {/* Order panel */}
          <div className="bg-background p-3 space-y-3">
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-16 w-full rounded-md" />
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-14 rounded-md" />
              <Skeleton className="h-14 rounded-md" />
            </div>
            <Skeleton className="h-14 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md bg-success/20" />
            <Skeleton className="h-12 w-full rounded-md bg-destructive/20" />
          </div>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  if (variant === "admin") {
    return (
      <div className="min-h-screen bg-background flex">
        <div className="hidden md:block w-60 border-r border-border/40 p-4 space-y-2">
          <Skeleton className="h-10 w-full mb-3" />
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
        <div className="flex-1 p-4 md:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-9 w-32" />
          </div>
          <StatCards count={4} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-xl border border-border/40 bg-card/40 p-4 space-y-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-64 w-full" />
            </div>
            <div className="rounded-xl border border-border/40 bg-card/40 p-4 space-y-3">
              <Skeleton className="h-5 w-32" />
              {Array.from({ length: 5 }).map((_, i) => <Row key={i} />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "wallet") {
    return (
      <SidebarShell>
        <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-8 w-24" />
          </div>
          {/* Balance card */}
          <div className="rounded-2xl border border-border/40 bg-gradient-to-br from-card/60 to-card/20 p-5 space-y-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-10 w-48" />
            <div className="flex gap-2 pt-2">
              <Skeleton className="h-10 flex-1 rounded-lg" />
              <Skeleton className="h-10 flex-1 rounded-lg" />
              <Skeleton className="h-10 flex-1 rounded-lg" />
            </div>
          </div>
          {/* Tabs */}
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-24" />
          </div>
          <div className="rounded-xl border border-border/40 bg-card/40 divide-y divide-border/40">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="px-4"><Row /></div>
            ))}
          </div>
        </div>
        <MobileBottomNav />
      </SidebarShell>
    );
  }

  if (variant === "dashboard") {
    return (
      <SidebarShell>
        <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-3 w-28" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-9 w-9 rounded-full" />
            </div>
          </div>
          {/* Balance hero */}
          <div className="rounded-2xl border border-border/40 bg-gradient-to-br from-card/60 to-card/20 p-5 space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-56" />
            <div className="grid grid-cols-4 gap-2 pt-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          </div>
          <StatCards count={4} />
          {/* Two-column widgets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border/40 bg-card/40 p-4 space-y-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-48 w-full" />
            </div>
            <div className="rounded-xl border border-border/40 bg-card/40 p-4 space-y-2">
              <Skeleton className="h-5 w-32 mb-2" />
              {Array.from({ length: 5 }).map((_, i) => <Row key={i} />)}
            </div>
          </div>
        </div>
        <MobileBottomNav />
      </SidebarShell>
    );
  }

  if (variant === "market") {
    return (
      <SidebarShell>
        <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-9 w-40" />
          </div>
          <Skeleton className="h-10 w-full max-w-md rounded-lg" />
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-20 rounded-full shrink-0" />
            ))}
          </div>
          <div className="rounded-xl border border-border/40 bg-card/40 divide-y divide-border/40">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="px-4"><Row /></div>
            ))}
          </div>
        </div>
        <MobileBottomNav />
      </SidebarShell>
    );
  }

  if (variant === "trades") {
    return (
      <SidebarShell>
        <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6">
          <Skeleton className="h-8 w-40" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-24" />
            ))}
          </div>
          <StatCards count={4} />
          <div className="rounded-xl border border-border/40 bg-card/40 divide-y divide-border/40">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="px-4"><Row /></div>
            ))}
          </div>
        </div>
        <MobileBottomNav />
      </SidebarShell>
    );
  }

  if (variant === "signals" || variant === "copy") {
    return (
      <SidebarShell>
        <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-9 w-32" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border/40 bg-card/40 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="h-24 w-full rounded-lg" />
                <div className="grid grid-cols-3 gap-2">
                  <Skeleton className="h-10 rounded-md" />
                  <Skeleton className="h-10 rounded-md" />
                  <Skeleton className="h-10 rounded-md" />
                </div>
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
            ))}
          </div>
        </div>
        <MobileBottomNav />
      </SidebarShell>
    );
  }

  if (variant === "tournaments") {
    return (
      <SidebarShell>
        <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border/40 bg-card/40 overflow-hidden">
                <Skeleton className="h-32 w-full rounded-none" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-5 w-40" />
                  <div className="grid grid-cols-3 gap-2">
                    <Skeleton className="h-12 rounded-md" />
                    <Skeleton className="h-12 rounded-md" />
                    <Skeleton className="h-12 rounded-md" />
                  </div>
                  <Skeleton className="h-9 w-full rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <MobileBottomNav />
      </SidebarShell>
    );
  }

  if (variant === "profile") {
    return (
      <SidebarShell>
        <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6 max-w-3xl">
          <div className="rounded-2xl border border-border/40 bg-card/40 p-5 flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-9 w-24" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border/40 bg-card/40 p-4 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-40" />
              </div>
            ))}
          </div>
        </div>
        <MobileBottomNav />
      </SidebarShell>
    );
  }

  if (variant === "auth") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center">
            <Skeleton className="h-16 w-40" />
          </div>
          <div className="space-y-4 rounded-2xl border border-border/40 bg-card/40 p-6">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-11 w-full rounded-md" />
            <Skeleton className="h-11 w-full rounded-md" />
            <Skeleton className="h-11 w-full rounded-md" />
            <Skeleton className="h-4 w-40 mx-auto" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "landing") {
    return (
      <div className="min-h-screen bg-background">
        <div className="h-16 border-b border-border/40 flex items-center px-4 md:px-8 gap-4">
          <Skeleton className="h-9 w-32" />
          <div className="flex-1" />
          <Skeleton className="h-9 w-20 hidden md:block" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="px-4 md:px-8 py-16 max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <Skeleton className="h-12 w-3/4 mx-auto" />
            <Skeleton className="h-5 w-1/2 mx-auto" />
            <div className="flex justify-center gap-3 pt-4">
              <Skeleton className="h-11 w-32 rounded-md" />
              <Skeleton className="h-11 w-32 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-72 w-full rounded-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // default — generic app shell
  return (
    <SidebarShell>
      <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6">
        <Skeleton className="h-8 w-40" />
        <StatCards count={4} />
        <div className="rounded-xl border border-border/40 bg-card/40 p-4 space-y-3">
          <Skeleton className="h-5 w-32" />
          {Array.from({ length: 6 }).map((_, i) => <Row key={i} />)}
        </div>
      </div>
      <MobileBottomNav />
    </SidebarShell>
  );
}
