import { ITicket, ITicketActivityEntry, TicketStatus, TicketType, } from "../../../models";
export class TicketMapper {
    public static mapToTicket(item: any): ITicket {
        const requester = item.Requester || item.Author || {};
        let assignedToId: string | undefined;
        let assignedToObj: {
            id: string;
            displayName: string;
            email: string;
        } | undefined;
        if (item.AssignedTo) {
            if (item.AssignedTo.Id) {
                assignedToId = String(item.AssignedTo.Id);
                assignedToObj = {
                    id: assignedToId,
                    displayName: item.AssignedTo.Title || "Unknown",
                    email: item.AssignedTo.Email || item.AssignedTo.EMail || "",
                };
            }
            else if (item.AssignedToId) {
                assignedToId = String(item.AssignedToId);
            }
        }
        else if (item.Assigned_x0020_To) {
            if (item.Assigned_x0020_To.Id) {
                assignedToId = String(item.Assigned_x0020_To.Id);
                assignedToObj = {
                    id: assignedToId,
                    displayName: item.Assigned_x0020_To.Title || "Unknown",
                    email: item.Assigned_x0020_To.Email || item.Assigned_x0020_To.EMail || "",
                };
            }
        }
        let childIds: string[] = [];
        if (item.ChildTicketIds) {
            const raw = String(item.ChildTicketIds);
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    childIds = parsed.map((x) => String(x)).filter(Boolean);
                }
                else {
                    childIds = this.splitAndTrim(raw);
                }
            }
            catch {
                childIds = this.splitAndTrim(raw);
            }
        }
        let requestVariables: Record<string, unknown> | undefined;
        if (item.RequestVariables) {
            try {
                requestVariables = JSON.parse(item.RequestVariables);
            }
            catch {
                console.warn(`[TicketMapper] Failed to parse RequestVariables for ticket ${item.Id}`);
            }
        }
        let activityHistory: ITicketActivityEntry[] | undefined;
        if (item.ActivityHistoryJson) {
            try {
                const parsed = JSON.parse(item.ActivityHistoryJson);
                if (Array.isArray(parsed)) {
                    activityHistory = parsed as ITicketActivityEntry[];
                }
            }
            catch {
                console.warn(`[TicketMapper] Failed to parse ActivityHistoryJson for ticket ${item.Id}`);
            }
        }
        let impactedServices: string[] | undefined;
        if (item.ImpactedServices) {
            const raw = String(item.ImpactedServices);
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    impactedServices = parsed.map(String).filter(Boolean);
                }
            }
            catch {
                impactedServices = this.splitAndTrim(raw);
            }
        }
        return {
            id: String(item.Id),
            ticketNumber: item.TicketNumber || item.Ticket_x0020_Number || `INC${item.Id}`,
            type: item.TicketType ||
                item.Ticket_x0020_Type ||
                item.Type ||
                TicketType.Incident,
            subject: item.Title || "",
            description: item.Description || "",
            status: item.Status as TicketStatus,
            priority: item.Priority,
            category: item.Category || "",
            subcategory: item.Subcategory || "",
            assignmentGroupId: item.AssignmentGroupId || "",
            assignedToId: assignedToId,
            assignedTo: assignedToObj,
            requesterId: requester.Id
                ? String(requester.Id)
                : item.RequesterId
                    ? String(item.RequesterId)
                    : "",
            requester: {
                id: requester.Id
                    ? String(requester.Id)
                    : item.RequesterId
                        ? String(item.RequesterId)
                        : "",
                displayName: requester.Title || "Unknown",
                email: requester.Email || requester.EMail || "",
            },
            createdOn: item.Created,
            modifiedOn: item.Modified || item.Created,
            parentTicketId: item.ParentTicketId,
            childTicketIds: childIds.length > 0 ? childIds : undefined,
            serviceCatalogItemId: item.ServiceCatalogItemId,
            requestVariables,
            slaResponseDue: item.SlaResponseDue || item.SLA_x0020_Response_x0020_Due,
            slaResolutionDue: item.SlaResolutionDue || item.SLA_x0020_Resolution_x0020_Due,
            slaResponseMet: item.SlaResponseMet,
            slaResolutionMet: item.SlaResolutionMet,
            firstResponseOn: item.FirstResponseOn,
            resolvedOn: item.ResolvedOn,
            isMajorIncident: item.IsMajorIncident,
            majorIncidentStatus: item.MajorIncidentStatus,
            mimDeclaredOn: item.MIMDeclaredDate,
            mimResolvedOn: item.MIMResolvedDate,
            incidentCommanderId: item.IncidentCommanderId,
            communicationLeadId: item.CommunicationLeadId,
            impactedServices,
            affectedUserCount: item.AffectedUserCount,
            pirRequired: item.PIRRequired,
            pirStatus: item.PIRStatus,
            pirDueDate: item.PIRDueDate,
            lastActivityOn: item.LastActivityOn,
            activityHistory,
        } as ITicket;
    }
    private static splitAndTrim(str: string): string[] {
        return str
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
    }
}
