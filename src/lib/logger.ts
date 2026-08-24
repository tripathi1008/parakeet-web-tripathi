import "server-only";

/**
 * Structured logging utility for production environments.
 * Provides consistent log format with context, levels, and metadata.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  userId?: string;
  sessionId?: string;
  requestId?: string;
  action?: string;
  durationMs?: number;
  [key: string]: unknown;
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context: LogContext;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

class Logger {
  private static instance: Logger;
  private logLevel: LogLevel = 'info';

  private constructor() {
    // Set log level from environment
    const envLevel = process.env.LOG_LEVEL?.toLowerCase();
    if (envLevel && ['debug', 'info', 'warn', 'error'].includes(envLevel)) {
      this.logLevel = envLevel as LogLevel;
    }
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  setLevel(level: LogLevel) {
    this.logLevel = level;
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
    return levels[level] >= levels[this.logLevel];
  }

  private formatEntry(level: LogLevel, message: string, context: LogContext, error?: Error): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: {
        ...context,
        env: process.env.NODE_ENV || 'development',
        version: process.env.npm_package_version || 'unknown',
      },
      error: error ? {
        name: error.name,
        message: error.message,
        stack: error.stack,
      } : undefined,
    };
  }

  private output(entry: LogEntry) {
    const output = JSON.stringify(entry);
    
    // In production, write to stdout (collected by logging infrastructure)
    // In development, pretty print to console
    if (process.env.NODE_ENV === 'production') {
      process.stdout.write(output + '\n');
    } else {
      const colors = {
        debug: '\x1b[36m',    // cyan
        info: '\x1b[32m',     // green
        warn: '\x1b[33m',     // yellow
        error: '\x1b[31m',    // red
        reset: '\x1b[0m',
      };
      const color = colors[entry.level] || colors.reset;
      console.log(`${color}[${entry.level.toUpperCase()}]${colors.reset} ${entry.message}`, entry.context);
      if (entry.error) {
        console.error(entry.error.stack);
      }
    }
  }

  debug(message: string, context: LogContext = {}) {
    if (this.shouldLog('debug')) {
      this.output(this.formatEntry('debug', message, context));
    }
  }

  info(message: string, context: LogContext = {}) {
    if (this.shouldLog('info')) {
      this.output(this.formatEntry('info', message, context));
    }
  }

  warn(message: string, context: LogContext = {}) {
    if (this.shouldLog('warn')) {
      this.output(this.formatEntry('warn', message, context));
    }
  }

  error(message: string, context: LogContext = {}, error?: Error) {
    if (this.shouldLog('error')) {
      this.output(this.formatEntry('error', message, context, error));
    }
  }

  // Convenience methods for common patterns
  requestStart(requestId: string, method: string, url: string, userId?: string) {
    this.info('Request started', {
      requestId,
      action: 'request_start',
      method,
      url,
      userId,
    });
  }

  requestEnd(requestId: string, statusCode: number, durationMs: number, userId?: string) {
    this.info('Request completed', {
      requestId,
      action: 'request_end',
      statusCode,
      durationMs,
      userId,
    });
  }

  apiError(requestId: string, error: Error, context: LogContext = {}) {
    this.error('API error', {
      ...context,
      requestId,
      action: 'api_error',
    }, error);
  }

  dbQuery(query: string, durationMs: number, context: LogContext = {}) {
    this.debug('Database query', {
      ...context,
      action: 'db_query',
      durationMs,
      query: query.slice(0, 200),
    });
  }

  authEvent(event: 'login' | 'logout' | 'signup' | 'failed', userId?: string, context: LogContext = {}) {
    this.info(`Auth: ${event}`, {
      ...context,
      action: `auth_${event}`,
      userId,
    });
  }
}

export const logger = Logger.getInstance();

// Convenience export
export const { debug, info, warn, error } = logger;