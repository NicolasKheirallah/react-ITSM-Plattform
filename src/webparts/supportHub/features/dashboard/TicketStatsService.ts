import { ITicket, TicketStatus, TicketPriority } from "../../data/models";
export interface IDashboardStats {
    openTickets: number;
    unassignedTickets: number;
    breachedSlaTickets: number;
    criticalTickets: number;
    ticketsByPriority: Record<TicketPriority, number>;
    ticketsByStatus: Record<TicketStatus, number>;
}
export class TicketStatsService {
    public static calculateStats(tickets: ITicket[]): IDashboardStats {
        const stats: IDashboardStats = {
            openTickets: 0,
            unassignedTickets: 0,
            breachedSlaTickets: 0,
            criticalTickets: 0,
            ticketsByPriority: {
                [TicketPriority.Critical]: 0,
                [TicketPriority.High]: 0,
                [TicketPriority.Medium]: 0,
                [TicketPriority.Low]: 0,
            },
            ticketsByStatus: {
                [TicketStatus.New]: 0,
                [TicketStatus.InProgress]: 0,
                [TicketStatus.OnHold]: 0,
                [TicketStatus.WaitingForCustomer]: 0,
                [TicketStatus.Resolved]: 0,
                [TicketStatus.Closed]: 0,
                [TicketStatus.Cancelled]: 0,
            },
        };
        tickets.forEach((ticket) => {
            if (ticket.status !== TicketStatus.Resolved &&
                ticket.status !== TicketStatus.Closed &&
                ticket.status !== TicketStatus.Cancelled) {
                stats.openTickets++;
                if (!ticket.assignedToId) {
                    stats.unassignedTickets++;
                }
                if (ticket.priority === TicketPriority.Critical) {
                    stats.criticalTickets++;
                }
            }
            if (stats.ticketsByPriority[ticket.priority] !== undefined) {
                stats.ticketsByPriority[ticket.priority]++;
            }
            if (stats.ticketsByStatus[ticket.status] !== undefined) {
                stats.ticketsByStatus[ticket.status]++;
            }
        });
        return stats;
    }
    public static getTrendData(tickets: ITicket[], days: number = 30): {
        date: string;
        created: number;
        resolved: number;
    }[] {
        const counts: Record<string, {
            created: number;
            resolved: number;
        }> = {};
        const getDateKey = (dateStr: string): string => {
            return new Date(dateStr).toISOString().split("T")[0];
        };
        tickets.forEach((t) => {
            if (t.createdOn) {
                const key = getDateKey(t.createdOn);
                if (!counts[key])
                    counts[key] = { created: 0, resolved: 0 };
                counts[key].created++;
            }
            if (t.resolvedOn) {
                const key = getDateKey(t.resolvedOn);
                if (!counts[key])
                    counts[key] = { created: 0, resolved: 0 };
                counts[key].resolved++;
            }
        });
        const trends: {
            date: string;
            created: number;
            resolved: number;
        }[] = [];
        const today = new Date();
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const key = d.toISOString().split("T")[0];
            const displayDate = `${d.getMonth() + 1}/${d.getDate()}`;
            trends.push({
                date: displayDate,
                created: counts[key]?.created || 0,
                resolved: counts[key]?.resolved || 0,
            });
        }
        return trends;
    }
}
