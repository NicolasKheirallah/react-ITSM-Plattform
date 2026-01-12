export enum LogLevel {
    Debug = 0,
    Info = 1,
    Warn = 2,
    Error = 3,
    None = 4
}
interface ILoggerConfig {
    minLevel: LogLevel;
    prefix: string;
    enableConsole: boolean;
}
const defaultConfig: ILoggerConfig = {
    minLevel: process.env.NODE_ENV === 'production' ? LogLevel.Warn : LogLevel.Debug,
    prefix: '[M365 Support Hub]',
    enableConsole: true
};
class LoggerService {
    private config: ILoggerConfig;
    private static instance: LoggerService;
    private constructor(config: Partial<ILoggerConfig> = {}) {
        this.config = { ...defaultConfig, ...config };
    }
    public static getInstance(): LoggerService {
        if (!LoggerService.instance) {
            LoggerService.instance = new LoggerService();
        }
        return LoggerService.instance;
    }
    public configure(config: Partial<ILoggerConfig>): void {
        this.config = { ...this.config, ...config };
    }
    public debug(message: string, ...data: unknown[]): void {
        this.log(LogLevel.Debug, message, ...data);
    }
    public info(message: string, ...data: unknown[]): void {
        this.log(LogLevel.Info, message, ...data);
    }
    public warn(message: string, ...data: unknown[]): void {
        this.log(LogLevel.Warn, message, ...data);
    }
    public error(message: string, error?: Error | unknown, ...data: unknown[]): void {
        if (error instanceof Error) {
            this.log(LogLevel.Error, message, {
                errorMessage: error.message,
                stack: error.stack,
                ...data
            });
        }
        else {
            this.log(LogLevel.Error, message, error, ...data);
        }
    }
    private log(level: LogLevel, message: string, ...data: unknown[]): void {
        if (level < this.config.minLevel || !this.config.enableConsole) {
            return;
        }
        const timestamp = new Date().toISOString();
        const levelName = LogLevel[level];
        const formattedMessage = `${this.config.prefix} [${levelName}] ${timestamp}: ${message}`;
        switch (level) {
            case LogLevel.Debug:
                console.debug(formattedMessage, ...data);
                break;
            case LogLevel.Info:
                console.info(formattedMessage, ...data);
                break;
            case LogLevel.Warn:
                console.warn(formattedMessage, ...data);
                break;
            case LogLevel.Error:
                console.error(formattedMessage, ...data);
                break;
        }
    }
    public createChild(childPrefix: string): ILogger {
        const parentPrefix = this.config.prefix;
        return {
            debug: (msg, ...data) => this.log(LogLevel.Debug, `${parentPrefix}${childPrefix} ${msg}`, ...data),
            info: (msg, ...data) => this.log(LogLevel.Info, `${parentPrefix}${childPrefix} ${msg}`, ...data),
            warn: (msg, ...data) => this.log(LogLevel.Warn, `${parentPrefix}${childPrefix} ${msg}`, ...data),
            error: (msg, err, ...data) => {
                if (err instanceof Error) {
                    this.log(LogLevel.Error, `${parentPrefix}${childPrefix} ${msg}`, { error: err.message }, ...data);
                }
                else {
                    this.log(LogLevel.Error, `${parentPrefix}${childPrefix} ${msg}`, err, ...data);
                }
            }
        };
    }
}
export interface ILogger {
    debug: (message: string, ...data: unknown[]) => void;
    info: (message: string, ...data: unknown[]) => void;
    warn: (message: string, ...data: unknown[]) => void;
    error: (message: string, error?: Error | unknown, ...data: unknown[]) => void;
}
export const Logger = LoggerService.getInstance();
export const logDebug = (message: string, ...data: unknown[]): void => Logger.debug(message, ...data);
export const logInfo = (message: string, ...data: unknown[]): void => Logger.info(message, ...data);
export const logWarn = (message: string, ...data: unknown[]): void => Logger.warn(message, ...data);
export const logError = (message: string, error?: Error | unknown): void => Logger.error(message, error);
