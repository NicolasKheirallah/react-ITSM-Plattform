import { ITicket, ISlaDefinition, ISlaCalculationResult, IBusinessHoursConfig, SlaStatus, TicketStatus, TicketPriority } from '../data/models';
import * as strings from 'SupportHubWebPartStrings';
export const DEFAULT_BUSINESS_HOURS: IBusinessHoursConfig = {
    startTime: '09:00',
    endTime: '17:00',
    businessDays: [1, 2, 3, 4, 5],
    holidays: []
};
export const DEFAULT_SLA_DEFINITIONS: Record<TicketPriority, {
    responseMinutes: number;
    resolutionMinutes: number;
}> = {
    [TicketPriority.Critical]: { responseMinutes: 15, resolutionMinutes: 60 },
    [TicketPriority.High]: { responseMinutes: 30, resolutionMinutes: 240 },
    [TicketPriority.Medium]: { responseMinutes: 60, resolutionMinutes: 480 },
    [TicketPriority.Low]: { responseMinutes: 480, resolutionMinutes: 2880 }
};
export const AT_RISK_THRESHOLD = 0.8;
export class SlaCalculator {
    private businessHours: IBusinessHoursConfig;
    private businessStartMinutes: number;
    private businessEndMinutes: number;
    private businessMinutesPerDay: number;
    constructor(businessHours: IBusinessHoursConfig = DEFAULT_BUSINESS_HOURS) {
        this.businessHours = businessHours;
        this.businessStartMinutes = this.parseTimeToMinutes(businessHours.startTime);
        this.businessEndMinutes = this.parseTimeToMinutes(businessHours.endTime);
        this.businessMinutesPerDay = this.businessEndMinutes - this.businessStartMinutes;
    }
    public calculateSla(ticket: ITicket, slaDefinition?: ISlaDefinition, now: Date = new Date()): ISlaCalculationResult {
        const slaDef = slaDefinition || this.getDefaultSlaDefinition(ticket.priority);
        const createdOn = new Date(ticket.createdOn);
        if (!ticket.createdOn || isNaN(createdOn.getTime())) {
            return {
                responseStatus: SlaStatus.OnTrack,
                resolutionStatus: SlaStatus.OnTrack,
                responseTimeRemaining: 0,
                resolutionTimeRemaining: 0,
                responseDue: now,
                resolutionDue: now,
                isResponseMet: true,
                isResolutionMet: true
            };
        }
        const responseResult = this.calculateResponseSla(ticket, slaDef, now);
        const resolutionResult = this.calculateResolutionSla(ticket, slaDef, now);
        const responseStatus = this.determineStatus(responseResult.timeRemaining, slaDef.responseTimeMinutes * 60 * 1000, responseResult.isMet);
        const resolutionStatus = this.determineStatus(resolutionResult.timeRemaining, slaDef.resolutionTimeMinutes * 60 * 1000, resolutionResult.isMet);
        return {
            responseStatus,
            resolutionStatus,
            responseTimeRemaining: responseResult.timeRemaining,
            resolutionTimeRemaining: resolutionResult.timeRemaining,
            responseDue: responseResult.dueDate,
            resolutionDue: resolutionResult.dueDate,
            isResponseMet: responseResult.isMet,
            isResolutionMet: resolutionResult.isMet
        };
    }
    private calculateResponseSla(ticket: ITicket, slaDef: ISlaDefinition, now: Date): {
        timeRemaining: number;
        dueDate: Date;
        isMet: boolean;
    } {
        const createdOn = new Date(ticket.createdOn);
        const responseMinutes = slaDef.responseTimeMinutes;
        const dueDate = this.addBusinessMinutes(createdOn, responseMinutes);
        if (ticket.firstResponseOn) {
            const respondedOn = new Date(ticket.firstResponseOn);
            const isMet = respondedOn <= dueDate;
            return {
                timeRemaining: 0,
                dueDate,
                isMet
            };
        }
        if (ticket.status !== TicketStatus.New) {
            return {
                timeRemaining: 0,
                dueDate,
                isMet: true
            };
        }
        const businessMinutesElapsed = this.calculateBusinessMinutesBetween(createdOn, now);
        const remainingMinutes = responseMinutes - businessMinutesElapsed;
        const timeRemaining = remainingMinutes * 60 * 1000;
        return {
            timeRemaining,
            dueDate,
            isMet: false
        };
    }
    private calculateResolutionSla(ticket: ITicket, slaDef: ISlaDefinition, now: Date): {
        timeRemaining: number;
        dueDate: Date;
        isMet: boolean;
    } {
        const createdOn = new Date(ticket.createdOn);
        const resolutionMinutes = slaDef.resolutionTimeMinutes;
        const totalPauseMs = ticket.totalOnHoldTime || 0;
        const totalPauseMinutes = totalPauseMs / (60 * 1000);
        const adjustedResolutionMinutes = resolutionMinutes + totalPauseMinutes;
        let dueDate = this.addBusinessMinutes(createdOn, adjustedResolutionMinutes);
        if (ticket.onHoldStart && !ticket.resolvedOn) {
            const currentPauseStart = new Date(ticket.onHoldStart);
            const currentPauseMinutes = this.calculateBusinessMinutesBetween(currentPauseStart, now);
            dueDate = this.addBusinessMinutes(dueDate, currentPauseMinutes);
        }
        if (ticket.resolvedOn) {
            const resolvedOn = new Date(ticket.resolvedOn);
            const isMet = resolvedOn <= dueDate;
            return {
                timeRemaining: 0,
                dueDate,
                isMet
            };
        }
        if (ticket.status === TicketStatus.Closed || ticket.status === TicketStatus.Cancelled) {
            return {
                timeRemaining: 0,
                dueDate,
                isMet: true
            };
        }
        if (ticket.status === TicketStatus.OnHold || ticket.status === TicketStatus.WaitingForCustomer) {
            const pauseStart = ticket.onHoldStart ? new Date(ticket.onHoldStart) : now;
            const businessMinutesElapsed = this.calculateBusinessMinutesBetween(createdOn, pauseStart);
            const adjustedElapsed = businessMinutesElapsed - (totalPauseMinutes - (ticket.onHoldStart ? 0 : 0));
            const remainingMinutes = resolutionMinutes - adjustedElapsed;
            return {
                timeRemaining: remainingMinutes * 60 * 1000,
                dueDate,
                isMet: false
            };
        }
        const businessMinutesElapsed = this.calculateBusinessMinutesBetween(createdOn, now);
        const effectiveElapsed = businessMinutesElapsed - totalPauseMinutes;
        const remainingMinutes = resolutionMinutes - effectiveElapsed;
        const timeRemaining = remainingMinutes * 60 * 1000;
        return {
            timeRemaining,
            dueDate,
            isMet: false
        };
    }
    private determineStatus(timeRemaining: number, totalSlaTime: number, isMet: boolean): SlaStatus {
        if (isMet) {
            return SlaStatus.OnTrack;
        }
        if (timeRemaining <= 0) {
            return SlaStatus.Breached;
        }
        const percentRemaining = timeRemaining / totalSlaTime;
        if (percentRemaining <= (1 - AT_RISK_THRESHOLD)) {
            return SlaStatus.AtRisk;
        }
        return SlaStatus.OnTrack;
    }
    public calculateBusinessMinutesBetween(start: Date, end: Date): number {
        if (end <= start)
            return 0;
        let totalMinutes = 0;
        const current = new Date(start);
        while (current < end) {
            if (this.isBusinessTime(current)) {
                const nextMinute = new Date(current);
                nextMinute.setMinutes(nextMinute.getMinutes() + 1);
                nextMinute.setSeconds(0);
                nextMinute.setMilliseconds(0);
                if (nextMinute <= end) {
                    totalMinutes++;
                    current.setTime(nextMinute.getTime());
                }
                else {
                    break;
                }
            }
            else {
                const nextBusiness = this.getNextBusinessStart(current);
                if (nextBusiness >= end)
                    break;
                current.setTime(nextBusiness.getTime());
            }
        }
        return totalMinutes;
    }
    public addBusinessMinutes(start: Date, minutes: number): Date {
        let result = new Date(start);
        let remainingMinutes = minutes;
        while (remainingMinutes > 0) {
            if (!this.isBusinessTime(result)) {
                result = this.getNextBusinessStart(result);
            }
            const minutesInDay = result.getHours() * 60 + result.getMinutes();
            const minutesUntilClose = this.businessEndMinutes - minutesInDay;
            if (minutesUntilClose <= 0) {
                result = this.getNextBusinessStart(result);
                continue;
            }
            if (remainingMinutes <= minutesUntilClose) {
                result.setMinutes(result.getMinutes() + remainingMinutes);
                remainingMinutes = 0;
            }
            else {
                remainingMinutes -= minutesUntilClose;
                result.setHours(Math.floor(this.businessEndMinutes / 60));
                result.setMinutes(this.businessEndMinutes % 60);
                result = this.getNextBusinessStart(result);
            }
        }
        return result;
    }
    public isBusinessTime(date: Date): boolean {
        const dayOfWeek = date.getDay();
        const adjustedDay = dayOfWeek === 0 ? 7 : dayOfWeek;
        if (!this.businessHours.businessDays.includes(adjustedDay)) {
            return false;
        }
        const dateStr = date.toISOString().split('T')[0];
        if (this.businessHours.holidays?.includes(dateStr)) {
            return false;
        }
        const currentMinutes = date.getHours() * 60 + date.getMinutes();
        return currentMinutes >= this.businessStartMinutes && currentMinutes < this.businessEndMinutes;
    }
    public getNextBusinessStart(date: Date): Date {
        const result = new Date(date);
        const currentMinutes = result.getHours() * 60 + result.getMinutes();
        const dayOfWeek = result.getDay();
        const adjustedDay = dayOfWeek === 0 ? 7 : dayOfWeek;
        if (this.businessHours.businessDays.includes(adjustedDay) &&
            currentMinutes < this.businessStartMinutes &&
            !this.businessHours.holidays?.includes(result.toISOString().split('T')[0])) {
            result.setHours(Math.floor(this.businessStartMinutes / 60));
            result.setMinutes(this.businessStartMinutes % 60);
            result.setSeconds(0);
            result.setMilliseconds(0);
            return result;
        }
        result.setDate(result.getDate() + 1);
        result.setHours(Math.floor(this.businessStartMinutes / 60));
        result.setMinutes(this.businessStartMinutes % 60);
        result.setSeconds(0);
        result.setMilliseconds(0);
        let attempts = 0;
        while (attempts < 10) {
            const nextDayOfWeek = result.getDay();
            const nextAdjustedDay = nextDayOfWeek === 0 ? 7 : nextDayOfWeek;
            const dateStr = result.toISOString().split('T')[0];
            if (this.businessHours.businessDays.includes(nextAdjustedDay) &&
                !this.businessHours.holidays?.includes(dateStr)) {
                return result;
            }
            result.setDate(result.getDate() + 1);
            attempts++;
        }
        return result;
    }
    private parseTimeToMinutes(time: string): number {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
    }
    private getDefaultSlaDefinition(priority: TicketPriority): ISlaDefinition {
        const def = DEFAULT_SLA_DEFINITIONS[priority];
        return {
            id: `default-${priority}`,
            name: `Default ${priority} SLA`,
            priority,
            responseTimeMinutes: def.responseMinutes,
            resolutionTimeMinutes: def.resolutionMinutes,
            isActive: true,
            createdOn: new Date().toISOString(),
            modifiedOn: new Date().toISOString()
        };
    }
    public static formatTimeRemaining(milliseconds: number): string {
        const isNegative = milliseconds < 0;
        const absMs = Math.abs(milliseconds);
        const minutes = Math.floor(absMs / (60 * 1000));
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        let result: string;
        if (days > 0) {
            result = strings.DurationDaysHours.replace('{0}', String(days)).replace('{1}', String(hours % 24));
        }
        else if (hours > 0) {
            result = strings.DurationHoursMinutes.replace('{0}', String(hours)).replace('{1}', String(minutes % 60));
        }
        else {
            result = strings.DurationMinutes.replace('{0}', String(minutes));
        }
        return isNegative ? `-${result}` : result;
    }
    public static getSlaStatusColor(status: SlaStatus): string {
        switch (status) {
            case SlaStatus.OnTrack:
                return '#107C10';
            case SlaStatus.AtRisk:
                return '#FF8C00';
            case SlaStatus.Breached:
                return '#D13438';
            default:
                return '#605E5C';
        }
    }
    public static getSlaStatusIcon(status: SlaStatus): string {
        switch (status) {
            case SlaStatus.OnTrack:
                return 'CompletedSolid';
            case SlaStatus.AtRisk:
                return 'WarningSolid';
            case SlaStatus.Breached:
                return 'ErrorBadge';
            default:
                return 'Clock';
        }
    }
}
export type SlaEscalationType = 'at_risk' | 'breached';
export type SlaEscalationCallback = (ticket: ITicket, escalationType: SlaEscalationType, slaType: 'response' | 'resolution') => void;
export class SlaMonitor {
    private calculator: SlaCalculator;
    private onEscalation: SlaEscalationCallback;
    private checkedTickets: Map<string, {
        atRisk: boolean;
        breached: boolean;
    }> = new Map();
    constructor(businessHours: IBusinessHoursConfig = DEFAULT_BUSINESS_HOURS, onEscalation: SlaEscalationCallback) {
        this.calculator = new SlaCalculator(businessHours);
        this.onEscalation = onEscalation;
    }
    public checkTicket(ticket: ITicket, slaDefinition?: ISlaDefinition): void {
        const result = this.calculator.calculateSla(ticket, slaDefinition);
        const previousState = this.checkedTickets.get(ticket.id) || { atRisk: false, breached: false };
        if (result.responseStatus === SlaStatus.AtRisk && !previousState.atRisk) {
            this.onEscalation(ticket, 'at_risk', 'response');
        }
        if (result.responseStatus === SlaStatus.Breached && !previousState.breached) {
            this.onEscalation(ticket, 'breached', 'response');
        }
        if (result.resolutionStatus === SlaStatus.AtRisk && !previousState.atRisk) {
            this.onEscalation(ticket, 'at_risk', 'resolution');
        }
        if (result.resolutionStatus === SlaStatus.Breached && !previousState.breached) {
            this.onEscalation(ticket, 'breached', 'resolution');
        }
        this.checkedTickets.set(ticket.id, {
            atRisk: result.responseStatus === SlaStatus.AtRisk || result.resolutionStatus === SlaStatus.AtRisk,
            breached: result.responseStatus === SlaStatus.Breached || result.resolutionStatus === SlaStatus.Breached
        });
    }
    public clearTicket(ticketId: string): void {
        this.checkedTickets.delete(ticketId);
    }
}
