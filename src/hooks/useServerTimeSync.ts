import { useEffect, useRef, useCallback } from 'react';

/**
 * Server Time Sync Module
 * 
 * Syncs client clock with server to ensure all users generate
 * identical OTC prices via seeded PRNG.
 * 
 * Uses a singleton offset so all components share the same sync.
 */

// Singleton state - shared across all hook instances
let serverTimeOffset = 0; // serverTime - clientTime
let isSynced = false;
let syncInProgress = false;
let lastSyncAt = 0;
const SYNC_INTERVAL = 30_000; // re-sync every 30 seconds
const MIN_SYNC_GAP = 5_000;

async function performSync(): Promise<void> {
  if (syncInProgress) return;
  syncInProgress = true;

  try {
    const clientBefore = Date.now();
    
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    
    const response = await fetch(
      `${supabaseUrl}/functions/v1/otc-price-engine`,
      {
        method: 'POST',
        headers: {
          'apikey': anonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mode: 'time' }),
      }
    );

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.status}`);
    }

    const result = await response.json();
    const clientAfter = Date.now();

    // Estimate one-way latency as half of round-trip
    const roundTrip = clientAfter - clientBefore;
    const estimatedServerTime = result.serverTime + Math.floor(roundTrip / 2);
    
    // Offset = how much to add to client time to get server time
    serverTimeOffset = estimatedServerTime - clientAfter;
    isSynced = true;
    lastSyncAt = clientAfter;

    console.log(`[TimeSync] Synced. Offset: ${serverTimeOffset}ms, RTT: ${roundTrip}ms`);
  } catch (err) {
    console.warn('[TimeSync] Sync failed, using local time:', err);
    // On failure, keep using previous offset or 0
    isSynced = serverTimeOffset !== 0;
  } finally {
    syncInProgress = false;
  }
}

/**
 * Get the current server-synchronized time.
 * Falls back to local Date.now() if not yet synced.
 */
export function getServerTime(): number {
  return Date.now() + serverTimeOffset;
}

/**
 * Check if time is synced with server.
 */
export function isTimeSynced(): boolean {
  return isSynced;
}

/**
 * Get the current time offset (for debugging).
 */
export function getTimeOffset(): number {
  return serverTimeOffset;
}

/**
 * Hook to initialize and maintain server time sync.
 * Should be used once at the app/trading level.
 */
export function useServerTimeSync() {
  const intervalRef = useRef<number | null>(null);

  const sync = useCallback(async () => {
    const now = Date.now();
    if (now - lastSyncAt < MIN_SYNC_GAP) return;
    await performSync();
  }, []);

  useEffect(() => {
    // Initial sync
    sync();

    // Periodic re-sync
    intervalRef.current = window.setInterval(sync, SYNC_INTERVAL);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [sync]);

  return {
    getServerTime,
    isTimeSynced,
    offset: serverTimeOffset,
    resync: sync,
  };
}
