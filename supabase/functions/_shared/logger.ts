// Structured logging utility for edge functions
// Provides consistent, searchable log format

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  function_name: string;
  request_id?: string;
  user_id?: string;
  [key: string]: unknown;
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  function_name: string;
  message: string;
  request_id?: string;
  user_id?: string;
  duration_ms?: number;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  data?: Record<string, unknown>;
}

// Generate unique request ID for tracing
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// Create a logger instance for a specific function
export function createLogger(functionName: string, requestId?: string) {
  const startTime = Date.now();
  let context: LogContext = {
    function_name: functionName,
    request_id: requestId || generateRequestId(),
  };

  const formatLog = (level: LogLevel, message: string, data?: Record<string, unknown>): LogEntry => {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      function_name: context.function_name,
      message,
      request_id: context.request_id,
      user_id: context.user_id as string | undefined,
      duration_ms: Date.now() - startTime,
    };

    if (data) {
      // Sanitize sensitive data
      const sanitized = sanitizeData(data);
      entry.data = sanitized;
    }

    return entry;
  };

  const log = (level: LogLevel, message: string, data?: Record<string, unknown>) => {
    const entry = formatLog(level, message, data);
    const output = JSON.stringify(entry);

    switch (level) {
      case 'debug':
        console.debug(output);
        break;
      case 'info':
        console.log(output);
        break;
      case 'warn':
        console.warn(output);
        break;
      case 'error':
        console.error(output);
        break;
    }
  };

  return {
    // Set additional context
    setUserId: (userId: string) => {
      context.user_id = userId;
    },

    setContext: (additionalContext: Record<string, unknown>) => {
      context = { ...context, ...additionalContext };
    },

    // Log methods
    debug: (message: string, data?: Record<string, unknown>) => log('debug', message, data),
    info: (message: string, data?: Record<string, unknown>) => log('info', message, data),
    warn: (message: string, data?: Record<string, unknown>) => log('warn', message, data),
    error: (message: string, error?: Error | unknown, data?: Record<string, unknown>) => {
      const errorData: Record<string, unknown> = { ...data };
      
      if (error instanceof Error) {
        errorData.error = {
          name: error.name,
          message: error.message,
          stack: error.stack,
        };
      } else if (error) {
        errorData.error = { message: String(error) };
      }

      log('error', message, errorData);
    },

    // Request/Response logging
    logRequest: (method: string, path: string, headers?: Record<string, string>) => {
      log('info', 'Request received', {
        method,
        path,
        origin: headers?.origin,
        user_agent: headers?.['user-agent'],
      });
    },

    logResponse: (statusCode: number, data?: Record<string, unknown>) => {
      const level = statusCode >= 400 ? 'error' : 'info';
      log(level, 'Response sent', {
        status_code: statusCode,
        ...data,
      });
    },

    // Performance logging
    logPerformance: (operation: string, durationMs: number, data?: Record<string, unknown>) => {
      log('info', `Performance: ${operation}`, {
        operation,
        operation_duration_ms: durationMs,
        ...data,
      });
    },

    // Get context for external use
    getRequestId: () => context.request_id,
    getDuration: () => Date.now() - startTime,
  };
}

// Sanitize sensitive data from logs
function sanitizeData(data: Record<string, unknown>): Record<string, unknown> {
  const sensitiveKeys = [
    'password',
    'token',
    'secret',
    'api_key',
    'apikey',
    'authorization',
    'credit_card',
    'card_number',
    'cvv',
    'ssn',
  ];

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    
    if (sensitiveKeys.some(sk => lowerKey.includes(sk))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      sanitized[key] = sanitizeData(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

// Helper to extract relevant headers
export function extractHeaders(req: Request): Record<string, string> {
  return {
    origin: req.headers.get('origin') || '',
    'user-agent': req.headers.get('user-agent') || '',
    'content-type': req.headers.get('content-type') || '',
  };
}
