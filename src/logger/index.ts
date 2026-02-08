import { Logger, LogEntry } from './types.js';
import { redact, redactErrorMessage } from './redactor.js';

export function createLogger(complianceMode: boolean): Logger {
  return {
    info(msg: string, data?: object): void {
      const payload: LogEntry = {
        msg,
        timestamp: new Date().toISOString(),
        level: 'info',
      };

      if (data) {
        const processedData = complianceMode ? redact(data) : data;
        Object.assign(payload, processedData);
      }

      console.log(JSON.stringify(payload));
    },

    warn(msg: string, data?: object): void {
      const payload: LogEntry = {
        msg,
        timestamp: new Date().toISOString(),
        level: 'warn',
      };

      if (data) {
        const processedData = complianceMode ? redact(data) : data;
        Object.assign(payload, processedData);
      }

      console.warn(JSON.stringify(payload));
    },

    error(msg: string, error: Error, context?: { trace_id: string; error_code?: string }): void {
      const payload: LogEntry = {
        msg,
        timestamp: new Date().toISOString(),
        level: 'error',
      };

      if (complianceMode) {
        payload.error = {
          name: error.name,
          message: redactErrorMessage(error.message),
        };
      } else {
        payload.error = {
          name: error.name,
          message: error.message,
          stack: error.stack,
        };
      }

      if (context) {
        payload.trace_id = context.trace_id;
        if (context.error_code) {
          payload.error_code = context.error_code;
        }
      }

      console.error(JSON.stringify(payload));
    },
  };
}

export type { Logger } from './types.js';
