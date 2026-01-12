import { IPostIncidentReview, PIRStatus, ICreatePIRRequest, IUpdatePIRRequest, IPIRTimelineEvent, IPIRActionItem, ITicket, } from "../data/models";
import { IDataProvider } from "../data/providers/IDataProvider";
import { Logger } from "../utils/Logger";
import { Text } from "@microsoft/sp-core-library";
import * as strings from "SupportHubWebPartStrings";
export class PIRService {
    private static instance: PIRService;
    private pirs: IPostIncidentReview[] = [];
    private constructor() { }
    public static getInstance(): PIRService {
        if (!PIRService.instance) {
            PIRService.instance = new PIRService();
        }
        return PIRService.instance;
    }
    public async getPIRByTicketId(dataProvider: IDataProvider, ticketId: string): Promise<IPostIncidentReview | null> {
        const pir = this.pirs.find((p) => p.ticketId === ticketId);
        return pir || null;
    }
    public async createPIR(dataProvider: IDataProvider, ticket: ITicket, request: ICreatePIRRequest): Promise<IPostIncidentReview> {
        const currentUser = await dataProvider.getCurrentUser();
        const newPIR: IPostIncidentReview = {
            id: `pir-${Date.now()}`,
            ticketId: ticket.id,
            ticketNumber: ticket.ticketNumber,
            title: strings.PirTitlePrefix + ticket.subject,
            status: PIRStatus.NotStarted,
            dueDate: request.dueDate,
            leadInvestigatorId: request.leadInvestigatorId,
            leadInvestigator: request.leadInvestigatorId
                ? await this.getUser(dataProvider, request.leadInvestigatorId)
                : undefined,
            timelineOfEvents: this.generateInitialTimeline(ticket),
            rootCause: "",
            impactSummary: Text.format(strings.PirImpactSummaryTemplate, (ticket.mimDeclaredOn || ticket.createdOn)?.toString(), ticket.affectedUserCount || 0, (ticket.impactedServices || []).join(", ")),
            whatWorkedWell: "",
            areasForImprovement: "",
            lessonsLearned: "",
            preventionMeasures: "",
            actionItems: [],
            createdOn: new Date().toISOString(),
            createdBy: currentUser,
            modifiedOn: new Date().toISOString(),
            modifiedBy: currentUser,
        };
        this.pirs.push(newPIR);
        Logger.info(strings.PirCreatedLog.replace("{0}", ticket.ticketNumber));
        return newPIR;
    }
    public async updatePIR(dataProvider: IDataProvider, pirId: string, updates: IUpdatePIRRequest): Promise<IPostIncidentReview> {
        const index = this.pirs.findIndex((p) => p.id === pirId);
        if (index === -1) {
            throw new Error(strings.PirNotFound.replace("{0}", pirId));
        }
        const currentUser = await dataProvider.getCurrentUser();
        const currentPIR = this.pirs[index];
        let leadInvestigator = currentPIR.leadInvestigator;
        if (updates.leadInvestigatorId &&
            updates.leadInvestigatorId !== currentPIR.leadInvestigatorId) {
            leadInvestigator = await this.getUser(dataProvider, updates.leadInvestigatorId);
        }
        const updatedPIR: IPostIncidentReview = {
            ...currentPIR,
            ...updates,
            leadInvestigator,
            leadInvestigatorId: updates.leadInvestigatorId || currentPIR.leadInvestigatorId,
            modifiedOn: new Date().toISOString(),
            modifiedBy: currentUser,
        };
        this.pirs[index] = updatedPIR;
        Logger.info(strings.PirUpdatedLog.replace("{0}", pirId));
        return updatedPIR;
    }
    public async submitForReview(dataProvider: IDataProvider, pirId: string): Promise<IPostIncidentReview> {
        return this.updatePIR(dataProvider, pirId, {
            status: PIRStatus.PendingReview,
        });
    }
    public async publishPIR(dataProvider: IDataProvider, pirId: string): Promise<IPostIncidentReview> {
        const currentUser = await dataProvider.getCurrentUser();
        const pir = this.pirs.find((p) => p.id === pirId);
        if (!pir)
            throw new Error(strings.PirNotFound.replace("{0}", pirId));
        const updatedPIR = await this.updatePIR(dataProvider, pirId, {
            status: PIRStatus.Published,
        });
        updatedPIR.reviewedBy = currentUser;
        updatedPIR.reviewedById = currentUser.id;
        updatedPIR.reviewedOn = new Date().toISOString();
        updatedPIR.publishedOn = new Date().toISOString();
        return updatedPIR;
    }
    private generateInitialTimeline(ticket: ITicket): IPIRTimelineEvent[] {
        const events: IPIRTimelineEvent[] = [
            {
                timestamp: ticket.createdOn,
                description: strings.PirTimelineIncidentCreated.replace("{0}", ticket.ticketNumber),
                eventType: "detection",
            },
        ];
        if (ticket.mimDeclaredOn) {
            events.push({
                timestamp: ticket.mimDeclaredOn,
                description: strings.PirTimelineMimDeclared,
                eventType: "escalation",
            });
        }
        if (ticket.resolvedOn) {
            events.push({
                timestamp: ticket.resolvedOn,
                description: strings.PirTimelineResolved,
                eventType: "resolution",
            });
        }
        return events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    }
    private async getUser(dataProvider: IDataProvider, userId: string) {
        return undefined;
    }
}
