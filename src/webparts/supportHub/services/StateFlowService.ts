import { TicketStatus, ITicket, VALID_STATE_TRANSITIONS, IReopenPolicy, DEFAULT_REOPEN_POLICY } from '../data/models';
import { Logger } from '../utils/Logger';
import * as strings from 'SupportHubWebPartStrings';
export interface IStateTransitionResult {
    allowed: boolean;
    reason?: string;
    requiresReason?: boolean;
    isReopen?: boolean;
}
export interface IStateTransitionContext {
    ticket: ITicket;
    newStatus: TicketStatus;
    reason?: string;
    userId: string;
}
export class StateFlowService {
    private static instance: StateFlowService;
    private reopenPolicy: IReopenPolicy = DEFAULT_REOPEN_POLICY;
    private constructor() { }
    public static getInstance(): StateFlowService {
        if (!StateFlowService.instance) {
            StateFlowService.instance = new StateFlowService();
        }
        return StateFlowService.instance;
    }
    public setReopenPolicy(policy: IReopenPolicy): void {
        this.reopenPolicy = policy;
    }
    public getReopenPolicy(): IReopenPolicy {
        return { ...this.reopenPolicy };
    }
    public canTransition(fromStatus: TicketStatus, toStatus: TicketStatus): boolean {
        const validTransitions = VALID_STATE_TRANSITIONS[fromStatus] || [];
        return validTransitions.includes(toStatus);
    }
    public getValidTransitions(currentStatus: TicketStatus): TicketStatus[] {
        return VALID_STATE_TRANSITIONS[currentStatus] || [];
    }
    public validateTransition(context: IStateTransitionContext): IStateTransitionResult {
        const { ticket, newStatus, reason } = context;
        const currentStatus = ticket.status;
        if (currentStatus === newStatus) {
            return {
                allowed: true
            };
        }
        if (!this.canTransition(currentStatus, newStatus)) {
            return {
                allowed: false,
                reason: strings.StateTransitionError.replace('{0}', this.getStatusLabel(currentStatus)).replace('{1}', this.getStatusLabel(newStatus))
            };
        }
        if (currentStatus === TicketStatus.Resolved && newStatus === TicketStatus.InProgress) {
            return this.validateReopen(ticket, reason);
        }
        if (newStatus === TicketStatus.Resolved && ticket.isMajorIncident) {
            Logger.info(`Major incident ${ticket.ticketNumber} being resolved - PIR will be required`);
        }
        return {
            allowed: true
        };
    }
    private validateReopen(ticket: ITicket, reason?: string): IStateTransitionResult {
        if (ticket.status !== TicketStatus.Resolved) {
            return {
                allowed: false,
                reason: strings.ReopenResolvedOnly
            };
        }
        const reopenCount = ticket.reopenCount ?? 0;
        if (reopenCount >= this.reopenPolicy.maxReopens) {
            return {
                allowed: false,
                reason: strings.ReopenMaxCountReached.replace('{0}', String(reopenCount)).replace('{1}', String(this.reopenPolicy.maxReopens))
            };
        }
        if (ticket.resolvedOn) {
            const resolvedDate = new Date(ticket.resolvedOn);
            const daysSinceResolution = Math.floor((Date.now() - resolvedDate.getTime()) / (1000 * 60 * 60 * 24));
            if (daysSinceResolution > this.reopenPolicy.reopenWindowDays) {
                return {
                    allowed: false,
                    reason: strings.ReopenWindowExpired.replace('{0}', String(daysSinceResolution)).replace('{1}', String(this.reopenPolicy.reopenWindowDays))
                };
            }
        }
        if (this.reopenPolicy.requireReopenReason && !reason?.trim()) {
            return {
                allowed: false,
                reason: strings.ReopenReasonRequired,
                requiresReason: true,
                isReopen: true
            };
        }
        return {
            allowed: true,
            isReopen: true
        };
    }
    public getStatusLabel(status: TicketStatus): string {
        const labels: Record<TicketStatus, string> = {
            [TicketStatus.New]: strings.StatusLabelNew,
            [TicketStatus.InProgress]: strings.StatusLabelInProgress,
            [TicketStatus.OnHold]: strings.StatusLabelOnHold,
            [TicketStatus.WaitingForCustomer]: strings.StatusLabelWaitingForCustomer,
            [TicketStatus.Resolved]: strings.StatusLabelResolved,
            [TicketStatus.Closed]: strings.StatusLabelClosed,
            [TicketStatus.Cancelled]: strings.StatusLabelCancelled
        };
        return labels[status] || status;
    }
    public getStatusColor(status: TicketStatus): string {
        const colors: Record<TicketStatus, string> = {
            [TicketStatus.New]: '#0078d4',
            [TicketStatus.InProgress]: '#8764b8',
            [TicketStatus.OnHold]: '#ffaa44',
            [TicketStatus.WaitingForCustomer]: '#ffc83d',
            [TicketStatus.Resolved]: '#107c10',
            [TicketStatus.Closed]: '#737373',
            [TicketStatus.Cancelled]: '#a80000'
        };
        return colors[status] || '#737373';
    }
    public getStatusIcon(status: TicketStatus): string {
        const icons: Record<TicketStatus, string> = {
            [TicketStatus.New]: 'Add',
            [TicketStatus.InProgress]: 'Processing',
            [TicketStatus.OnHold]: 'Pause',
            [TicketStatus.WaitingForCustomer]: 'Clock',
            [TicketStatus.Resolved]: 'CheckMark',
            [TicketStatus.Closed]: 'Completed',
            [TicketStatus.Cancelled]: 'Cancel'
        };
        return icons[status] || 'StatusCircleQuestionMark';
    }
    public isTerminalStatus(status: TicketStatus): boolean {
        return status === TicketStatus.Closed || status === TicketStatus.Cancelled;
    }
    public canEditTicket(status: TicketStatus): boolean {
        return !this.isTerminalStatus(status);
    }
    public getTransitionActionText(fromStatus: TicketStatus, toStatus: TicketStatus): string {
        if (fromStatus === TicketStatus.Resolved && toStatus === TicketStatus.InProgress) {
            return strings.ActionReopen;
        }
        const actionTexts: Partial<Record<TicketStatus, string>> = {
            [TicketStatus.InProgress]: strings.ActionStartWork,
            [TicketStatus.OnHold]: strings.ActionOnHold,
            [TicketStatus.WaitingForCustomer]: strings.ActionAwaitCustomer,
            [TicketStatus.Resolved]: strings.ActionResolve,
            [TicketStatus.Closed]: strings.ActionClose,
            [TicketStatus.Cancelled]: strings.ActionCancel
        };
        return actionTexts[toStatus] || strings.ActionChangeTo.replace('{0}', this.getStatusLabel(toStatus));
    }
}
export default StateFlowService;
