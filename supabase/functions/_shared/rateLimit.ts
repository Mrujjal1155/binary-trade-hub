// Rate limiting utility for edge functions
// Uses sliding window algorithm with Supabase storage

import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface RateLimitConfig {
  windowMs: number;      // Time window in milliseconds
  maxRequests: number;   // Max requests per window
  keyPrefix?: string;    // Prefix for rate limit keys
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;       // Unix timestamp when limit resets
  retryAfter?: number;   // Seconds to wait before retry (if blocked)
}

// Default configs for different function types
export const RATE_LIMIT_CONFIGS = {
  // Trading operations - moderate limit
  trading: {
    windowMs: 60 * 1000,     // 1 minute
    maxRequests: 30,          // 30 trades per minute
    keyPrefix: 'rl:trade',
  },
  // Financial operations - stricter limit
  financial: {
    windowMs: 60 * 1000,     // 1 minute
    maxRequests: 10,          // 10 requests per minute
    keyPrefix: 'rl:financial',
  },
  // Background jobs - relaxed limit
  background: {
    windowMs: 10 * 1000,     // 10 seconds
    maxRequests: 10,          // 10 requests per 10 seconds (was 5)
    keyPrefix: 'rl:background',
  },
  // Auth operations - strict to prevent brute force
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,            // 5 attempts per 15 minutes
    keyPrefix: 'rl:auth',
  },
  // General API - standard limit
  api: {
    windowMs: 60 * 1000,     // 1 minute
    maxRequests: 60,          // 60 requests per minute
    keyPrefix: 'rl:api',
  },
} as const;

// In-memory cache for rate limit data (per edge function instance)
const memoryCache = new Map<string, { count: number; windowStart: number }>();

/**
 * Check rate limit using in-memory cache (fast, per-instance)
 * Good for basic protection, but doesn't persist across instances
 */
export function checkRateLimitMemory(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const key = `${config.keyPrefix || 'rl'}:${identifier}`;
  const now = Date.now();
  
  const cached = memoryCache.get(key);
  
  if (!cached || (now - cached.windowStart) >= config.windowMs) {
    // New window
    memoryCache.set(key, { count: 1, windowStart: now });
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetAt: now + config.windowMs,
    };
  }
  
  // Within existing window
  if (cached.count >= config.maxRequests) {
    const resetAt = cached.windowStart + config.windowMs;
    return {
      allowed: false,
      remaining: 0,
      resetAt,
      retryAfter: Math.ceil((resetAt - now) / 1000),
    };
  }
  
  // Increment count
  cached.count++;
  memoryCache.set(key, cached);
  
  return {
    allowed: true,
    remaining: config.maxRequests - cached.count,
    resetAt: cached.windowStart + config.windowMs,
  };
}

/**
 * Check rate limit using Supabase for persistence across instances
 * Uses atomic database function for accurate cross-instance limiting
 */
export async function checkRateLimitPersistent(
  identifier: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const key = `${config.keyPrefix || 'rl'}:${identifier}`;
  
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Use RPC function for atomic rate limit check
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_key: key,
      p_window_ms: config.windowMs,
      p_max_requests: config.maxRequests,
    });
    
    if (error) {
      // If RPC fails, fall back to memory-based limiting
      console.warn('Rate limit RPC failed, using memory fallback:', error.message);
      return checkRateLimitMemory(identifier, config);
    }
    
    return {
      allowed: data.allowed,
      remaining: data.remaining,
      resetAt: data.reset_at,
      retryAfter: data.retry_after,
    };
  } catch (e) {
    // Fallback to memory-based limiting
    console.warn('Rate limit check error, using memory fallback:', e);
    return checkRateLimitMemory(identifier, config);
  }
}

/**
 * Create rate limit response headers
 */
export function getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.resetAt.toString(),
  };
  
  if (!result.allowed && result.retryAfter) {
    headers['Retry-After'] = result.retryAfter.toString();
  }
  
  return headers;
}

/**
 * Log blocked request to database for monitoring
 */
export async function logBlockedRequest(
  endpoint: string,
  identifier: string,
  config: RateLimitConfig,
  result: RateLimitResult,
  req: Request,
  userId?: string | null
): Promise<void> {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Extract IP address
    const forwarded = req.headers.get('x-forwarded-for');
    const ipAddress = forwarded?.split(',')[0]?.trim() || 
                      req.headers.get('x-real-ip') || 
                      'unknown';
    
    await supabase.from('rate_limit_logs').insert({
      user_id: userId || null,
      ip_address: ipAddress,
      endpoint: endpoint,
      request_count: config.maxRequests + 1, // They exceeded
      limit_threshold: config.maxRequests,
      window_seconds: Math.floor(config.windowMs / 1000),
      user_agent: req.headers.get('user-agent') || 'unknown',
      metadata: {
        identifier: identifier,
        retry_after: result.retryAfter,
        key_prefix: config.keyPrefix,
      }
    });
  } catch (e) {
    // Silent fail - don't break the request flow for logging
    console.warn('Failed to log blocked request:', e);
  }
}

/**
 * Create a 429 Too Many Requests response
 */
export function createRateLimitResponse(
  result: RateLimitResult,
  corsHeaders: Record<string, string>
): Response {
  return new Response(
    JSON.stringify({
      error: 'Too many requests',
      message: `Rate limit exceeded. Please try again in ${result.retryAfter} seconds.`,
      retry_after: result.retryAfter,
    }),
    {
      status: 429,
      headers: {
        ...corsHeaders,
        ...getRateLimitHeaders(result),
        'Content-Type': 'application/json',
      },
    }
  );
}

/**
 * Extract identifier from request (user ID, IP, or combination)
 */
export function getRequestIdentifier(
  req: Request,
  userId?: string | null
): string {
  // Prefer user ID for authenticated requests
  if (userId) {
    return `user:${userId}`;
  }
  
  // Fall back to IP address
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || 
             req.headers.get('x-real-ip') || 
             'unknown';
  
  return `ip:${ip}`;
}

/**
 * Convenience function for applying rate limiting to a request (memory-based, fast)
 */
export function applyRateLimit(
  req: Request,
  userId: string | null | undefined,
  config: RateLimitConfig
): { result: RateLimitResult; identifier: string } {
  const identifier = getRequestIdentifier(req, userId);
  const result = checkRateLimitMemory(identifier, config);
  return { result, identifier };
}

/**
 * Apply persistent rate limiting (database-based, accurate across instances)
 */
export async function applyRateLimitPersistent(
  req: Request,
  userId: string | null | undefined,
  config: RateLimitConfig
): Promise<{ result: RateLimitResult; identifier: string }> {
  const identifier = getRequestIdentifier(req, userId);
  const result = await checkRateLimitPersistent(identifier, config);
  return { result, identifier };
}

// Clean up old entries periodically (every 5 minutes)
setInterval(() => {
  const now = Date.now();
  const maxAge = 30 * 60 * 1000; // 30 minutes
  
  for (const [key, value] of memoryCache.entries()) {
    if (now - value.windowStart > maxAge) {
      memoryCache.delete(key);
    }
  }
}, 5 * 60 * 1000);
