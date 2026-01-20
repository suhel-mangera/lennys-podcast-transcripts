// pipeline/src/lib/logger.ts

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export class Logger {
  private context: Record<string, unknown>;
  private mode: string;

  constructor(mode: string = 'live', context: Record<string, unknown> = {}) {
    this.mode = mode;
    this.context = context;
  }

  child(additionalContext: Record<string, unknown>): Logger {
    return new Logger(this.mode, { ...this.context, ...additionalContext });
  }

  private log(level: LogLevel, message: string, data?: unknown) {
    const timestamp = new Date().toISOString();
    const prefix = this.mode === 'dry-run' ? '[DRY-RUN] ' : '';
    const contextStr = Object.keys(this.context).length 
      ? ` ${JSON.stringify(this.context)}` 
      : '';
    
    const logLine = `${timestamp} [${level.toUpperCase()}]${contextStr} ${prefix}${message}`;
    
    const logFn = level === 'debug' ? console.log : console[level];
    
    if (data !== undefined) {
      logFn(logLine, data);
    } else {
      logFn(logLine);
    }
  }

  debug(message: string, data?: unknown) { this.log('debug', message, data); }
  info(message: string, data?: unknown) { this.log('info', message, data); }
  warn(message: string, data?: unknown) { this.log('warn', message, data); }
  error(message: string, data?: unknown) { this.log('error', message, data); }
}
