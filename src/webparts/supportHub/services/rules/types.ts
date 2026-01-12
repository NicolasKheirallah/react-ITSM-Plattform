import { ITicket } from "../../data/models";
export type TriggerType = 'ticket_created' | 'ticket_updated' | 'sla_breach';
export interface IAutomationContext {
    ticket?: ITicket;
    oldTicket?: ITicket;
    user?: any;
}
export interface IActionParams {
    [key: string]: any;
}
export interface IAutomationAction {
    type: 'send_email' | 'notify' | 'log' | 'create_asset';
    params: IActionParams;
}
export interface IAutomationRule {
    id: string;
    name: string;
    trigger: TriggerType;
    isActive: boolean;
    condition: (context: IAutomationContext) => boolean;
    actions: IAutomationAction[];
    priority: number;
}
