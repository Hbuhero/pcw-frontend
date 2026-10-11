import { environment } from '../../environments/environment';

export class LoggingService {
  static log(...args: unknown[]): void {
    if (environment.enableLogs) {
      console.log(...args);
    }
  }

  static warn(...args: unknown[]): void {
    if (environment.enableLogs) {
      console.warn(...args);
    }
  }

  static error(...args: unknown[]): void {
    if (environment.enableLogs) {
      console.error(...args);
    }
  }
}
