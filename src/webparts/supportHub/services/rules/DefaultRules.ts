import { IAutomationRule } from './types';
import { TicketPriority, TicketStatus, TicketType } from '../../data/models';
export const DefaultRules: IAutomationRule[] = [
    {
        id: 'RULE_005',
        name: 'Create Asset on Request Approval',
        trigger: 'ticket_updated',
        isActive: true,
        priority: 1,
        condition: (ctx) => {
            const isRequest = ctx.ticket?.type === TicketType.Request;
            const newStatus = ctx.ticket?.requestVariables?.approvalStatus;
            const oldStatus = ctx.oldTicket?.requestVariables?.approvalStatus;
            return isRequest && newStatus === 'approved' && oldStatus !== 'approved';
        },
        actions: [
            {
                type: 'create_asset',
                params: {
                    status: 'In Stock',
                    notes: 'Auto-created from Service Request {{ticketNumber}}'
                }
            },
            {
                type: 'notify',
                params: {
                    message: 'Asset creation initiated for Request {{ticketNumber}}',
                    type: 'success'
                }
            }
        ]
    },
    {
        id: 'RULE_001',
        name: 'Notify Manager on Critical Incident',
        trigger: 'ticket_created',
        isActive: true,
        priority: 1,
        condition: (ctx) => ctx.ticket?.priority === TicketPriority.Critical,
        actions: [
            {
                type: 'notify',
                params: {
                    message: 'CRITICAL Incident Created: {{ticketNumber}}',
                    type: 'error'
                }
            },
            {
                type: 'send_email',
                params: {
                    to: 'manager@contoso.com',
                    subject: 'CRITICAL INCIDENT: {{subject}}',
                    body: 'A critical incident {{ticketNumber}} has been reported by {{requesterName}}.'
                }
            }
        ]
    },
    {
        id: 'RULE_002',
        name: 'Notify Assignee on Assignment',
        trigger: 'ticket_created',
        isActive: true,
        priority: 2,
        condition: (ctx) => !!ctx.ticket?.assignedTo,
        actions: [
            {
                type: 'send_email',
                params: {
                    to: '{{assignedToEmail}}',
                    subject: 'New Ticket Assigned: {{ticketNumber}}',
                    body: 'You have been assigned ticket {{ticketNumber}}: {{subject}}'
                }
            }
        ]
    },
    {
        id: 'RULE_003',
        name: 'Notify Requester on Resolution',
        trigger: 'ticket_updated',
        isActive: true,
        priority: 1,
        condition: (ctx) => ctx.ticket?.status === TicketStatus.Resolved && ctx.oldTicket?.status !== TicketStatus.Resolved,
        actions: [
            {
                type: 'send_email',
                params: {
                    to: '{{requesterEmail}}',
                    subject: 'Ticket Resolved: {{ticketNumber}}',
                    body: 'Your ticket {{ticketNumber}} has been resolved.'
                }
            },
            {
                type: 'notify',
                params: {
                    message: 'Ticket {{ticketNumber}} resolved',
                    type: 'success'
                }
            }
        ]
    },
    {
        id: 'RULE_004',
        name: 'Escalate SLA Breach',
        trigger: 'sla_breach',
        isActive: true,
        priority: 1,
        condition: (ctx) => true,
        actions: [
            {
                type: 'notify',
                params: {
                    message: 'SLA BREACH DETECTED: {{ticketNumber}}',
                    type: 'blocked'
                }
            },
            {
                type: 'send_email',
                params: {
                    to: 'manager@contoso.com',
                    subject: 'SLA BREACH: {{ticketNumber}}',
                    body: 'Ticket {{ticketNumber}} has breached its SLA. Please investigate immediately.'
                }
            }
        ]
    }
];
