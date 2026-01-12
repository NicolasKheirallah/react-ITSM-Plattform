import { ITicket } from '../data/models';
import { IDataProvider } from '../data/providers/IDataProvider';
import { EmailService } from './EmailService';
import { NotificationService } from './NotificationService';
import { DefaultRules } from './rules/DefaultRules';
import { IAutomationRule, IAutomationContext, TriggerType, IAutomationAction } from './rules/types';
import * as strings from 'SupportHubWebPartStrings';
export class AutomationService {
    private static instance: AutomationService;
    private emailService = EmailService.getInstance();
    private notificationService = NotificationService.getInstance();
    private dataProvider: IDataProvider | null = null;
    private rules: IAutomationRule[] = [...DefaultRules];
    private constructor() { }
    public initialize(dataProvider: IDataProvider): void {
        this.dataProvider = dataProvider;
    }
    public static getInstance(): AutomationService {
        if (!AutomationService.instance) {
            AutomationService.instance = new AutomationService();
        }
        return AutomationService.instance;
    }
    public async onTicketCreated(ticket: ITicket): Promise<void> {
        await this.evaluateRules('ticket_created', { ticket });
    }
    public async onTicketUpdated(oldTicket: ITicket, newTicket: ITicket): Promise<void> {
        await this.evaluateRules('ticket_updated', { ticket: newTicket, oldTicket });
    }
    public async onSlaBreached(ticket: ITicket): Promise<void> {
        await this.evaluateRules('sla_breach', { ticket });
    }
    private async evaluateRules(trigger: TriggerType, context: IAutomationContext): Promise<void> {
        const matchingRules = this.rules
            .filter(r => r.trigger === trigger && r.isActive)
            .sort((a, b) => a.priority - b.priority);
        for (const rule of matchingRules) {
            try {
                if (rule.condition(context)) {
                    await this.executeActions(rule.actions, context);
                }
            }
            catch (error) {
                console.error(`[Automation] Error processing rule ${rule.name}:`, error);
            }
        }
    }
    private async executeActions(actions: IAutomationAction[], context: IAutomationContext): Promise<void> {
        for (const action of actions) {
            const params = this.interpolateParams(action.params, context);
            switch (action.type) {
                case 'notify':
                    this.notificationService.notify(params.message, params.type as any || 'info');
                    break;
                case 'send_email':
                    if (params.to) {
                        await this.emailService.sendEmail(params.to, params.subject, params.body);
                    }
                    break;
                case 'create_asset':
                    if (this.dataProvider && context.ticket) {
                        try {
                            const vars = context.ticket.requestVariables || {};
                            const asset: any = {
                                assetTag: `TAG-${Date.now().toString().slice(-6)}`,
                                serialNumber: `SN-${Date.now().toString().slice(-6)}`,
                                status: 'In Stock',
                                ...params,
                                assetType: vars.itemType || strings.AutomationDefaultType,
                                model: vars.model || strings.AutomationDefaultModel,
                                manufacturer: vars.manufacturer || strings.AutomationDefaultManufacturer,
                                cost: typeof vars.cost === 'number' ? vars.cost : 0,
                                location: vars.location || strings.AutomationDefaultLocation
                            };
                            await this.dataProvider.createAsset(asset);
                        }
                        catch (err) {
                            console.error('[Automation] Failed to create asset', err);
                            this.notificationService.notify(strings.AutomationAssetCreationError, 'error');
                        }
                    }
                    break;
            }
        }
    }
    private interpolateParams(params: Record<string, any>, context: IAutomationContext): Record<string, any> {
        const result: Record<string, any> = {};
        for (const key in params) {
            if (typeof params[key] === 'string') {
                result[key] = this.interpolate(params[key], context);
            }
            else {
                result[key] = params[key];
            }
        }
        return result;
    }
    private interpolate(text: string, context: IAutomationContext): string {
        if (!text || !context.ticket)
            return text;
        const ticket = context.ticket;
        let result = text;
        result = result.replace(/{{ticketNumber}}/g, ticket.ticketNumber || '');
        result = result.replace(/{{subject}}/g, ticket.subject || '');
        result = result.replace(/{{requesterName}}/g, ticket.requester?.displayName || 'Unknown');
        result = result.replace(/{{requesterEmail}}/g, ticket.requester?.email || '');
        result = result.replace(/{{assignedToEmail}}/g, ticket.assignedTo?.email || '');
        return result;
    }
}
