import { ITelemetryEvent, ITelemetryException } from '../data/models';
export interface ITelemetryService {
    trackEvent(event: ITelemetryEvent): void;
    trackException(exception: ITelemetryException): void;
    trackPageView(name: string, properties?: Record<string, string>): void;
    trackMetric(name: string, value: number, properties?: Record<string, string>): void;
    setUser(userId: string, email?: string): void;
    flush(): void;
}
export class ConsoleTelemetryService implements ITelemetryService {
    private userId?: string;
    private userEmail?: string;
    private enabled: boolean;
    constructor(enabled: boolean = true) {
        this.enabled = enabled;
    }
    public trackEvent(event: ITelemetryEvent): void {
        if (!this.enabled)
            return;
        console.log('[Telemetry] Event:', event.name, {
            properties: event.properties,
            measurements: event.measurements,
            user: this.userId
        });
    }
    public trackException(exception: ITelemetryException): void {
        if (!this.enabled)
            return;
        console.error('[Telemetry] Exception:', {
            error: exception.error.message,
            stack: exception.error.stack,
            properties: exception.properties,
            severity: exception.severityLevel,
            user: this.userId
        });
    }
    public trackPageView(name: string, properties?: Record<string, string>): void {
        if (!this.enabled)
            return;
        console.log('[Telemetry] Page View:', name, {
            properties,
            user: this.userId,
            timestamp: new Date().toISOString()
        });
    }
    public trackMetric(name: string, value: number, properties?: Record<string, string>): void {
        if (!this.enabled)
            return;
        console.log('[Telemetry] Metric:', name, value, {
            properties,
            user: this.userId
        });
    }
    public setUser(userId: string, email?: string): void {
        this.userId = userId;
        this.userEmail = email;
        if (this.enabled) {
            console.log('[Telemetry] User set:', { userId, email });
        }
    }
    public flush(): void {
        if (this.enabled) {
            console.log('[Telemetry] Flush called');
        }
    }
}
export class NoOpTelemetryService implements ITelemetryService {
    public trackEvent(): void { }
    public trackException(): void { }
    public trackPageView(): void { }
    public trackMetric(): void { }
    public setUser(): void { }
    public flush(): void { }
}
export const TelemetryEvents = {
    TICKET_CREATED: 'Ticket.Created',
    TICKET_UPDATED: 'Ticket.Updated',
    TICKET_VIEWED: 'Ticket.Viewed',
    TICKET_COMMENTED: 'Ticket.Commented',
    TICKET_ASSIGNED: 'Ticket.Assigned',
    TICKET_RESOLVED: 'Ticket.Resolved',
    CHANGE_CREATED: 'Change.Created',
    CHANGE_UPDATED: 'Change.Updated',
    CHANGE_VIEWED: 'Change.Viewed',
    CHANGE_SUBMITTED: 'Change.SubmittedForApproval',
    CHANGE_APPROVED: 'Change.Approved',
    CHANGE_REJECTED: 'Change.Rejected',
    CHANGE_CONFLICT_DETECTED: 'Change.ConflictDetected',
    CI_VIEWED: 'CI.Viewed',
    CI_SEARCHED: 'CI.Searched',
    CI_IMPACT_ANALYZED: 'CI.ImpactAnalyzed',
    SLA_AT_RISK: 'SLA.AtRisk',
    SLA_BREACHED: 'SLA.Breached',
    TAB_CHANGED: 'Navigation.TabChanged',
    FILTER_APPLIED: 'Navigation.FilterApplied',
    SEARCH_PERFORMED: 'Navigation.SearchPerformed',
    API_ERROR: 'Error.ApiError',
    VALIDATION_ERROR: 'Error.ValidationError',
    INITIALIZATION_ERROR: 'Error.InitializationError'
};
let telemetryServiceInstance: ITelemetryService | null = null;
export function initializeTelemetry(enabled: boolean = true): ITelemetryService {
    if (!telemetryServiceInstance) {
        telemetryServiceInstance = new ConsoleTelemetryService(enabled);
    }
    return telemetryServiceInstance;
}
export function getTelemetry(): ITelemetryService {
    if (!telemetryServiceInstance) {
        telemetryServiceInstance = new ConsoleTelemetryService(true);
    }
    return telemetryServiceInstance;
}
export async function trackTiming<T>(operationName: string, operation: () => Promise<T>, properties?: Record<string, string>): Promise<T> {
    const telemetry = getTelemetry();
    const startTime = performance.now();
    try {
        const result = await operation();
        const duration = performance.now() - startTime;
        telemetry.trackMetric(`${operationName}.Duration`, duration, {
            ...properties,
            success: 'true'
        });
        return result;
    }
    catch (error) {
        const duration = performance.now() - startTime;
        telemetry.trackMetric(`${operationName}.Duration`, duration, {
            ...properties,
            success: 'false'
        });
        telemetry.trackException({
            error: error as Error,
            properties: {
                operation: operationName,
                ...properties
            }
        });
        throw error;
    }
}
