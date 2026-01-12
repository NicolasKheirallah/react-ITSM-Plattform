import { SPHttpClient } from "@microsoft/sp-http";
import { IIncidentTemplate, IPostIncidentReview, IMajorIncidentCommunication, ICreatePIRRequest, IUpdatePIRRequest, IOperationResult, } from "../../models";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
export class IncidentManagementProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getIncidentTemplates(): Promise<IOperationResult<IIncidentTemplate[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('IncidentTemplates')/items`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    console.warn(`[Resilient] IncidentTemplates list not found or invalid schema (HTTP ${response.status})`);
                    return this.ctx.success([]);
                }
                throw new Error(response.statusText);
            }
            const json = await response.json();
            const items = json.value.map((i: any) => ({
                id: i.Id.toString(),
                name: i.TemplateName,
                description: i.Description,
                category: i.Category,
                subcategory: i.Subcategory,
                priority: i.Priority,
                subjectTemplate: i.SubjectFormat,
                descriptionTemplate: i.DescriptionFormat,
                defaultAssignmentGroupId: i.DefaultAssignmentGroup,
                iconName: i.IconName || "QuickNote",
                color: i.Color,
                isActive: i.IsActive,
                usageCount: i.UsageCount || 0,
            } as IIncidentTemplate));
            return this.ctx.success(items);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async createIncidentTemplate(template: Omit<IIncidentTemplate, "id" | "createdOn" | "modifiedOn" | "usageCount">): Promise<IOperationResult<IIncidentTemplate>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('IncidentTemplates')/items`;
            const payload = {
                TemplateName: template.name,
                Description: template.description || "",
                Category: template.category,
                Subcategory: template.subcategory,
                Priority: template.priority,
                SubjectFormat: template.subjectTemplate,
                DescriptionFormat: template.descriptionTemplate,
                DefaultAssignmentGroup: template.defaultAssignmentGroupId,
                IconName: template.iconName,
                Color: template.color,
                IsActive: template.isActive,
                UsageCount: 0,
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            return this.ctx.success({
                ...template,
                id: data.Id.toString(),
            } as IIncidentTemplate);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async updateIncidentTemplate(template: IIncidentTemplate): Promise<IOperationResult<IIncidentTemplate>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('IncidentTemplates')/items(${template.id})`;
            const payload = {
                TemplateName: template.name,
                Description: template.description,
                Category: template.category,
                Subcategory: template.subcategory,
                Priority: template.priority,
                SubjectFormat: template.subjectTemplate,
                DescriptionFormat: template.descriptionTemplate,
                DefaultAssignmentGroup: template.defaultAssignmentGroupId,
                IconName: template.iconName,
                Color: template.color,
                IsActive: template.isActive,
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                    "X-HTTP-Method": "MERGE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            return this.ctx.success(template);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async deleteIncidentTemplate(id: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('IncidentTemplates')/items(${id})`;
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                headers: {
                    "X-HTTP-Method": "DELETE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            return this.ctx.success(undefined);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getPIR(ticketId: string): Promise<IOperationResult<IPostIncidentReview | null>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('PostIncidentReviews')/items?$filter=TicketId eq '${sanitizeODataString(ticketId)}'`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success(null);
                }
                throw new Error(response.statusText);
            }
            const json = await response.json();
            if (json.value.length === 0)
                return this.ctx.success(null);
            const i = json.value[0];
            const pir: IPostIncidentReview = {
                id: i.Id.toString(),
                ticketId: i.TicketId,
                status: i.PIRStatus,
                rootCause: i.RootCause,
                impactSummary: i.ImpactAnalysis,
                timelineOfEvents: i.TimelineJson ? JSON.parse(i.TimelineJson) : [],
                actionItems: i.ActionItemsJson ? JSON.parse(i.ActionItemsJson) : [],
                leadInvestigatorId: i.LeadInvestigatorId,
                createdOn: i.Created,
                modifiedOn: i.Modified,
            } as any;
            return this.ctx.success(pir);
        }
        catch (e) {
            console.error("Error fetching PIR", e);
            return this.ctx.success(null);
        }
    }
    public async createPIR(request: ICreatePIRRequest): Promise<IOperationResult<IPostIncidentReview>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('PostIncidentReviews')/items`;
            const payload = {
                TicketId: request.ticketId,
                PIRStatus: "Draft",
                LeadInvestigatorId: request.leadInvestigatorId,
                ScheduledDate: request.dueDate,
                TimelineJson: "[]",
                ActionItemsJson: "[]",
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            const pir: IPostIncidentReview = {
                id: data.Id.toString(),
                ticketId: request.ticketId,
                status: "Draft",
                timelineOfEvents: [],
                actionItems: [],
                leadInvestigatorId: request.leadInvestigatorId,
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as any;
            return this.ctx.success(pir);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async updatePIR(pirId: string, request: IUpdatePIRRequest): Promise<IOperationResult<IPostIncidentReview>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('PostIncidentReviews')/items(${pirId})`;
            const payload: any = {};
            if (request.status)
                payload.PIRStatus = request.status;
            if (request.rootCause !== undefined)
                payload.RootCause = request.rootCause;
            if (request.impactSummary !== undefined)
                payload.ImpactAnalysis = request.impactSummary;
            if (request.timelineOfEvents)
                payload.TimelineJson = JSON.stringify(request.timelineOfEvents);
            if (request.actionItems)
                payload.ActionItemsJson = JSON.stringify(request.actionItems);
            if (request.lessonsLearned !== undefined)
                payload.LessonsLearnedJson = request.lessonsLearned;
            if (request.leadInvestigatorId)
                payload.LeadInvestigatorId = request.leadInvestigatorId;
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                    "X-HTTP-Method": "MERGE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            return this.ctx.success({ id: pirId, ...request } as any);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getMajorIncidentCommunications(ticketId: string): Promise<IOperationResult<IMajorIncidentCommunication[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('MajorIncidentCommunications')/items?$filter=TicketId eq '${sanitizeODataString(ticketId)}'&$orderby=Created desc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success([]);
                }
                throw new Error(response.statusText);
            }
            const json = await response.json();
            const items = json.value.map((i: any) => ({
                id: i.Id.toString(),
                ticketId: i.TicketId,
                communicationType: i.MessageType,
                subject: i.Subject || "",
                body: i.MessageContent,
                channel: i.SentMethod,
                recipientUsers: [],
                sentDate: i.SentDate,
                createdOn: i.Created,
                modifiedOn: i.Modified,
            } as unknown as IMajorIncidentCommunication));
            return this.ctx.success(items);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async addMajorIncidentCommunication(comm: Omit<IMajorIncidentCommunication, "id" | "ticketNumber" | "sentDate" | "sentBy" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IMajorIncidentCommunication>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('MajorIncidentCommunications')/items`;
            const payload = {
                TicketId: comm.ticketId,
                MessageType: comm.communicationType,
                Subject: comm.subject,
                MessageContent: comm.body,
                SentMethod: comm.channel,
                SentDate: new Date().toISOString(),
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            return this.ctx.success({
                ...comm,
                id: data.Id.toString(),
                ticketNumber: "",
                sentDate: payload.SentDate,
                sentBy: { id: "system", displayName: "System", email: "" },
                status: "sent",
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IMajorIncidentCommunication);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
}
