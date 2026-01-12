import { IOperationResult, IOperationError, ICurrentUser, ICategoryRoutingRule, } from "../models";
import { IDataProviderConfig } from "./IDataProvider";
export abstract class BaseDataProvider {
    protected config: IDataProviderConfig;
    protected _isInitialized: boolean = false;
    constructor(config: IDataProviderConfig) {
        this.config = config;
    }
    abstract initialize(): Promise<void>;
    abstract dispose(): void;
    abstract getCurrentUser(): Promise<ICurrentUser>;
    abstract getGraphClient(): Promise<any>;
    public isInitialized(): boolean {
        return this._isInitialized;
    }
    protected success<T>(data: T): IOperationResult<T> {
        return {
            success: true,
            data,
        };
    }
    protected logError(error: Error | string, context?: string): void {
        const message = typeof error === "string" ? error : error.message;
        const stack = typeof error === "string" ? undefined : error.stack;
        const prefix = context ? `[${context}] ` : "";
        console.error(`${prefix}${message}`, stack);
    }
    protected failure<T>(code: string, message: string, isRetryable: boolean = false, details?: string): IOperationResult<T> {
        this.logError(message, code);
        return {
            success: false,
            error: {
                code,
                message,
                details,
                isRetryable,
            },
        };
    }
    protected fromException<T>(error: Error, isRetryable: boolean = false): IOperationResult<T> {
        return this.failure("EXCEPTION", error.message, isRetryable, error.stack);
    }
    protected async withRetry<T>(operation: () => Promise<IOperationResult<T>>, maxRetries: number = 3, baseDelayMs: number = 1000): Promise<IOperationResult<T>> {
        let lastResult: IOperationResult<T>;
        let retryCount = 0;
        while (retryCount <= maxRetries) {
            lastResult = await operation();
            if (lastResult.success || !lastResult.error?.isRetryable) {
                return lastResult;
            }
            if (retryCount < maxRetries) {
                const delay = baseDelayMs * Math.pow(2, retryCount);
                await this.delay(delay);
            }
            retryCount++;
        }
        return lastResult!;
    }
    protected delay(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    protected generateId(): string {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    protected generateTicketNumber(): string {
        const timestamp = Date.now().toString().slice(-8);
        return `INC${timestamp}`;
    }
    protected generateChangeNumber(): string {
        const timestamp = Date.now().toString().slice(-8);
        return `CHG${timestamp}`;
    }
    protected generateCINumber(): string {
        const timestamp = Date.now().toString().slice(-8);
        return `CI${timestamp}`;
    }
    protected now(): string {
        return new Date().toISOString();
    }
    protected validateRequired(obj: Record<string, unknown>, fields: string[]): IOperationError | null {
        const missing = fields.filter((f) => !obj[f]);
        if (missing.length > 0) {
            return {
                code: "VALIDATION_ERROR",
                message: `Missing required fields: ${missing.join(", ")}`,
                isRetryable: false,
            };
        }
        return null;
    }
    protected paginate<T>(items: T[], pageSize: number = 25, pageToken?: string): {
        items: T[];
        nextPageToken?: string;
        hasMore: boolean;
    } {
        const startIndex = pageToken ? parseInt(pageToken, 10) : 0;
        const endIndex = startIndex + pageSize;
        const paginatedItems = items.slice(startIndex, endIndex);
        const hasMore = endIndex < items.length;
        return {
            items: paginatedItems,
            nextPageToken: hasMore ? endIndex.toString() : undefined,
            hasMore,
        };
    }
    protected sortBy<T>(items: T[], orderBy: string, direction: "asc" | "desc" = "desc"): T[] {
        return [...items].sort((a, b) => {
            const aVal = (a as Record<string, unknown>)[orderBy];
            const bVal = (b as Record<string, unknown>)[orderBy];
            if (aVal === bVal)
                return 0;
            if (aVal === null || aVal === undefined)
                return 1;
            if (bVal === null || bVal === undefined)
                return -1;
            let comparison: number;
            if (typeof aVal === "string" && typeof bVal === "string") {
                comparison = aVal.localeCompare(bVal);
            }
            else {
                comparison = aVal < bVal ? -1 : 1;
            }
            return direction === "desc" ? -comparison : comparison;
        });
    }
    protected filterByText<T>(items: T[], searchText: string, searchFields: string[]): T[] {
        if (!searchText)
            return items;
        const lowerSearch = searchText.toLowerCase();
        return items.filter((item) => {
            return searchFields.some((field) => {
                const value = (item as Record<string, unknown>)[field];
                if (typeof value === "string") {
                    return value.toLowerCase().includes(lowerSearch);
                }
                return false;
            });
        });
    }
    abstract getRoutingRules(): Promise<IOperationResult<ICategoryRoutingRule[]>>;
}
