import { ITicket, MajorIncidentStatus, IUpdateTicketRequest, IUserReference, } from "../data/models";
import { IDataProvider } from "../data/providers/IDataProvider";
import { Logger } from "../utils/Logger";
import * as strings from "SupportHubWebPartStrings";
export class MajorIncidentService {
    private static instance: MajorIncidentService;
    private constructor() { }
    public static getInstance(): MajorIncidentService {
        if (!MajorIncidentService.instance) {
            MajorIncidentService.instance = new MajorIncidentService();
        }
        return MajorIncidentService.instance;
    }
    public async declareMajorIncident(dataProvider: IDataProvider, ticket: ITicket, commanderId?: string, commander?: IUserReference): Promise<ITicket> {
        if (ticket.isMajorIncident) {
            return ticket;
        }
        Logger.info(strings.MimDeclareLog.replace("{0}", ticket.ticketNumber));
        const updates: IUpdateTicketRequest = {
            isMajorIncident: true,
            majorIncidentStatus: MajorIncidentStatus.Declared,
            incidentCommanderId: commanderId,
        };
        const result = await dataProvider.updateTicket(ticket.id, updates);
        if (!result.success || !result.data) {
            throw new Error(result.error?.message || strings.MimDeclareError);
        }
        return result.data;
    }
    public async demoteMajorIncident(dataProvider: IDataProvider, ticket: ITicket): Promise<ITicket> {
        if (!ticket.isMajorIncident)
            return ticket;
        Logger.info(strings.MimDemoteLog.replace("{0}", ticket.ticketNumber));
        const updates: IUpdateTicketRequest = {
            isMajorIncident: false,
            majorIncidentStatus: undefined,
            incidentCommanderId: undefined,
            communicationLeadId: undefined,
        };
        const result = await dataProvider.updateTicket(ticket.id, updates);
        if (!result.success || !result.data) {
            throw new Error(result.error?.message || strings.MimDemoteError);
        }
        return result.data;
    }
    public async updateStatus(dataProvider: IDataProvider, ticket: ITicket, status: MajorIncidentStatus, impactedServices?: string[], affectedUserCount?: number): Promise<ITicket> {
        if (!ticket.isMajorIncident) {
            throw new Error(strings.MimNotMajorError);
        }
        const updates: IUpdateTicketRequest = {
            majorIncidentStatus: status,
            impactedServices,
            affectedUserCount,
        };
        const result = await dataProvider.updateTicket(ticket.id, updates);
        if (!result.success || !result.data) {
            throw new Error(result.error?.message || strings.MimUpdateStatusError);
        }
        return result.data;
    }
    public async assignRoles(dataProvider: IDataProvider, ticket: ITicket, commanderId?: string, commsLeadId?: string): Promise<ITicket> {
        if (!ticket.isMajorIncident) {
            throw new Error(strings.MimNotMajorError);
        }
        const updates: IUpdateTicketRequest = {};
        if (commanderId !== undefined)
            updates.incidentCommanderId = commanderId;
        if (commsLeadId !== undefined)
            updates.communicationLeadId = commsLeadId;
        const result = await dataProvider.updateTicket(ticket.id, updates);
        if (!result.success || !result.data) {
            throw new Error(result.error?.message || strings.MimAssignRolesError);
        }
        return result.data;
    }
    public getStatusLabel(status: MajorIncidentStatus): string {
        switch (status) {
            case MajorIncidentStatus.Declared:
                return strings.MimStatusDeclared;
            case MajorIncidentStatus.Investigating:
                return strings.MimStatusInvestigating;
            case MajorIncidentStatus.Identified:
                return strings.MimStatusIdentified;
            case MajorIncidentStatus.Monitoring:
                return strings.MimStatusMonitoring;
            case MajorIncidentStatus.Resolved:
                return strings.MimStatusResolved;
            case MajorIncidentStatus.PIRPending:
                return strings.MimStatusPirPending;
            case MajorIncidentStatus.Closed:
                return strings.MimStatusClosed;
            default:
                return status || "-";
        }
    }
    public getNextValidStatuses(current: MajorIncidentStatus): MajorIncidentStatus[] {
        switch (current) {
            case MajorIncidentStatus.Declared:
                return [
                    MajorIncidentStatus.Investigating,
                    MajorIncidentStatus.Resolved,
                ];
            case MajorIncidentStatus.Investigating:
                return [MajorIncidentStatus.Identified, MajorIncidentStatus.Resolved];
            case MajorIncidentStatus.Identified:
                return [MajorIncidentStatus.Monitoring, MajorIncidentStatus.Resolved];
            case MajorIncidentStatus.Monitoring:
                return [
                    MajorIncidentStatus.Resolved,
                    MajorIncidentStatus.Investigating,
                ];
            case MajorIncidentStatus.Resolved:
                return [
                    MajorIncidentStatus.PIRPending,
                    MajorIncidentStatus.Investigating,
                ];
            case MajorIncidentStatus.PIRPending:
                return [MajorIncidentStatus.Closed];
            default:
                return [];
        }
    }
}
