export interface Logger {
  info(msg: string, data?: object): void;
  error(msg: string, error: Error, context?: { trace_id: string; error_code?: string }): void;
  warn(msg: string, data?: object): void;
}

export interface LogEntry {
  msg: string;
  timestamp: string;
  [key: string]: unknown;
}
