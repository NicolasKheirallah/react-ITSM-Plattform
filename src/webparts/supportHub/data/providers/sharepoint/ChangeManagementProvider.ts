import { SPHttpClient } from "@microsoft/sp-http";
import { IChangeRequest, IChangeApproval, IStandardChangeTemplate, IChangeFilter, ICreateChangeRequest, IUpdateChangeRequest, ChangeStatus, ChangeType, RiskLevel, IOperationResult, IPagedResult, IQueryOptions, } from "../../models";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { CHANGE_REQUESTS_LIST_NAME, CHANGE_APPROVALS_LIST_NAME, STANDARD_CHANGE_TEMPLATES_LIST_NAME, } from "../../provisioning/ListDefinitions";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
import { SharePointQueryBuilder } from "../../../utils/SharePointQueryBuilder";
export class ChangeManagementProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    private normalizeChangeOrderBy(orderBy: string, hasPlannedStart: boolean): string {
        const normalized = orderBy ? orderBy.toLowerCase() : "";
        if (normalized === "plannedstartdate" || normalized === "plannedstart") {
            return hasPlannedStart ? "PlannedStartDate" : "Created";
        }
        if (normalized === "created" || normalized === "createdon") {
            return "Created";
        }
        if (normalized === "modified" || normalized === "modifiedon") {
            return "Modified";
        }
        return orderBy || "Created";
    }
    private mapChangeRequest(item: any): IChangeRequest {
        const requester = item.Author || {};
        const assignedTo = item.AssignedTo || undefined;
        let affectedCIIds: string[] | undefined;
        if (item.AffectedCIIds) {
            const raw = String(item.AffectedCIIds);
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    affectedCIIds = parsed.map((x) => String(x)).filter(Boolean);
                }
            }
            catch {
                affectedCIIds = raw
                    .split(",")
                    .map((x) => x.trim())
                    .filter(Boolean);
            }
        }
        return {
            id: String(item.Id),
            changeNumber: item.ChangeNumber || `CHG${item.Id}`,
            type: item.ChangeType || item.Type || "normal",
            subject: item.Title || "",
            description: item.Description || "",
            status: (item.Status as ChangeStatus) || ChangeStatus.New,
            riskLevel: (item.RiskLevel as RiskLevel) || RiskLevel.Low,
            requesterId: requester.Id ? String(requester.Id) : "",
            requester: {
                id: requester.Id ? String(requester.Id) : "",
                displayName: requester.Title || "Unknown",
                email: requester.EMail || requester.Email || "",
            },
            assignmentGroupId: item.AssignmentGroupId || "",
            assignedToId: assignedTo?.Id ? String(assignedTo.Id) : undefined,
            assignedTo: assignedTo
                ? {
                    id: String(assignedTo.Id),
                    displayName: assignedTo.Title,
                    email: assignedTo.EMail || assignedTo.Email || "",
                }
                : undefined,
            affectedServiceId: item.AffectedServiceId,
            affectedServiceName: item.AffectedServiceName,
            affectedCIIds,
            plannedStartDate: item.PlannedStartDate,
            plannedEndDate: item.PlannedEndDate,
            actualStartDate: item.ActualStartDate,
            actualEndDate: item.ActualEndDate,
            implementationPlan: item.ImplementationPlan || "",
            backoutPlan: item.BackoutPlan || "",
            standardChangeTemplateId: item.StandardChangeTemplateId,
            postImplementationReview: item.PostImplementationReview,
            postImplementationReviewDue: item.PostImplementationReviewDue,
            cabMeetingId: item.CabMeetingId,
            riskAssessmentId: item.RiskAssessmentId,
            createdOn: item.Created,
            modifiedOn: item.Modified || item.Created,
        } as IChangeRequest;
    }
    public async getChangeApprovals(changeId: string): Promise<IChangeApproval[]> {
        try {
            const builder = new SharePointQueryBuilder()
                .select("Id", "Title", "ChangeRequestId", "ApproverId", "ApproverName", "ApproverEmail", "Status", "Comments", "RespondedOn", "ApprovalType", "Created", "Modified")
                .filter(`ChangeRequestId eq '${sanitizeODataString(changeId)}'`)
                .orderBy("Created", "desc");
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_APPROVALS_LIST_NAME}')/items?${builder.build()}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    return [];
                }
                throw new Error(await response.text());
            }
            const data = await response.json();
            return (data.value || []).map((item: any) => ({
                id: String(item.Id),
                changeRequestId: item.ChangeRequestId,
                approverId: item.ApproverId || "",
                approver: {
                    id: item.ApproverId || "",
                    displayName: item.ApproverName || "Approver",
                    email: item.ApproverEmail || "",
                },
                status: item.Status || "pending",
                comments: item.Comments,
                respondedOn: item.RespondedOn,
                approvalType: item.ApprovalType || "manager",
                createdOn: item.Created,
                modifiedOn: item.Modified || item.Created,
            })) as IChangeApproval[];
        }
        catch {
            return [];
        }
    }
    public async getChangeRequest(id: string): Promise<IOperationResult<IChangeRequest>> {
        try {
            const hasAssignedTo = await this.ctx.hasListField(CHANGE_REQUESTS_LIST_NAME, "AssignedTo");
            const builder = new SharePointQueryBuilder();
            builder
                .select("Id", "Title", "Description", "Status", "ChangeType", "RiskLevel", "AssignmentGroupId", "AffectedServiceId", "AffectedServiceName", "AffectedCIIds", "PlannedStartDate", "PlannedEndDate", "ActualStartDate", "ActualEndDate", "ImplementationPlan", "BackoutPlan", "StandardChangeTemplateId", "PostImplementationReview", "PostImplementationReviewDue", "CabMeetingId", "RiskAssessmentId", "ChangeNumber", "Created", "Modified", "Author/Id", "Author/Title", "Author/EMail")
                .expand("Author");
            if (hasAssignedTo) {
                builder
                    .select("AssignedTo/Id", "AssignedTo/Title", "AssignedTo/EMail")
                    .expand("AssignedTo");
            }
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_REQUESTS_LIST_NAME}')/items(${id})?${builder.build()}`;
            let response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok &&
                (response.status === 400 || response.status === 500)) {
                const fallbackSelect = [
                    "Id",
                    "Title",
                    "Description",
                    "Status",
                    "ChangeType",
                    "RiskLevel",
                    "AssignmentGroupId",
                    "PlannedStartDate",
                    "PlannedEndDate",
                    "Created",
                    "Modified",
                    "Author/Id",
                    "Author/Title",
                    "Author/EMail",
                ].join(",");
                const fallbackUrl = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_REQUESTS_LIST_NAME}')/items(${id})?$select=${fallbackSelect}&$expand=Author`;
                response = await this.ctx.spHttpClient.get(fallbackUrl, SPHttpClient.configurations.v1);
            }
            if (!response.ok) {
                if (response.status === 404) {
                    return this.ctx.failure("NOT_FOUND", "Change request not found");
                }
                return this.ctx.failure("SP_ERROR", response.statusText);
            }
            const data = await response.json();
            const change = this.mapChangeRequest(data);
            const approvals = await this.getChangeApprovals(change.id);
            return this.ctx.success({ ...change, approvals });
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getChangeRequests(filter?: IChangeFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IChangeRequest>>> {
        try {
            const hasAssignedTo = await this.ctx.hasListField(CHANGE_REQUESTS_LIST_NAME, "AssignedTo");
            const hasPlannedStart = await this.ctx.hasListField(CHANGE_REQUESTS_LIST_NAME, "PlannedStartDate");
            const builder = new SharePointQueryBuilder();
            builder
                .select("Id", "Title", "Description", "Status", "ChangeType", "RiskLevel", "AssignmentGroupId", "AffectedServiceId", "AffectedServiceName", "AffectedCIIds", "PlannedStartDate", "PlannedEndDate", "ActualStartDate", "ActualEndDate", "ImplementationPlan", "BackoutPlan", "StandardChangeTemplateId", "PostImplementationReview", "PostImplementationReviewDue", "CabMeetingId", "RiskAssessmentId", "ChangeNumber", "Created", "Modified", "Author/Id", "Author/Title", "Author/EMail")
                .expand("Author");
            if (hasAssignedTo) {
                builder
                    .select("AssignedTo/Id", "AssignedTo/Title", "AssignedTo/EMail")
                    .expand("AssignedTo");
            }
            if (filter?.status?.length) {
                const statusConditions = filter.status.map((s) => `Status eq '${sanitizeODataString(String(s))}'`);
                builder.filter(`(${statusConditions.join(" or ")})`);
            }
            if (filter?.type?.length) {
                const typeConditions = filter.type.map((t) => `ChangeType eq '${sanitizeODataString(String(t))}'`);
                builder.filter(`(${typeConditions.join(" or ")})`);
            }
            if (filter?.assignmentGroupId) {
                builder.filter(`AssignmentGroupId eq '${sanitizeODataString(filter.assignmentGroupId)}'`);
            }
            if (filter?.assignedToId &&
                /^\d+$/.test(String(filter.assignedToId)) &&
                hasAssignedTo) {
                builder.filter(`AssignedToId eq ${filter.assignedToId}`);
            }
            if (filter?.requesterId && /^\d+$/.test(String(filter.requesterId))) {
                builder.filter(`AuthorId eq ${filter.requesterId}`);
            }
            if (filter?.searchText) {
                const search = sanitizeODataString(filter.searchText);
                builder.filter(`(substringof('${search}', Title) or substringof('${search}', Description) or substringof('${search}', ChangeNumber))`);
            }
            if (filter?.plannedStartAfter) {
                builder.filter(`PlannedStartDate ge datetime'${filter.plannedStartAfter}'`);
            }
            if (filter?.plannedStartBefore) {
                builder.filter(`PlannedStartDate le datetime'${filter.plannedStartBefore}'`);
            }
            if (filter?.affectedCIId) {
                const search = sanitizeODataString(filter.affectedCIId);
                builder.filter(`substringof('${search}', AffectedCIIds)`);
            }
            const top = options?.pageSize || 25;
            const requestedOrderBy = options?.orderBy || (hasPlannedStart ? "PlannedStartDate" : "Created");
            const orderBy = this.normalizeChangeOrderBy(requestedOrderBy, hasPlannedStart);
            const orderDir = options?.orderDirection || "desc";
            builder.top(top).orderBy(orderBy, orderDir === "asc" ? "asc" : "desc");
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_REQUESTS_LIST_NAME}')/items?${builder.build()}`;
            let response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok &&
                (response.status === 400 || response.status === 500)) {
                const fallbackSelect = [
                    "Id",
                    "Title",
                    "Description",
                    "Status",
                    "ChangeType",
                    "RiskLevel",
                    "AssignmentGroupId",
                    "PlannedStartDate",
                    "PlannedEndDate",
                    "Created",
                    "Modified",
                    "Author/Id",
                    "Author/Title",
                    "Author/EMail",
                ].join(",");
                const safeOrderBy = orderBy === "PlannedStartDate" ? "Created" : orderBy;
                const fallbackUrl = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_REQUESTS_LIST_NAME}')/items?$select=${fallbackSelect}&$expand=Author&$top=${top}&$orderby=${safeOrderBy} ${orderDir}`;
                response = await this.ctx.spHttpClient.get(fallbackUrl, SPHttpClient.configurations.v1);
            }
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    console.warn(`[Resilient] ${CHANGE_REQUESTS_LIST_NAME} list not found or invalid schema (HTTP ${response.status})`);
                    return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
                }
                return this.ctx.failure("SP_ERROR", response.statusText);
            }
            const data = await response.json();
            const items = (data.value || []).map((item: any) => this.mapChangeRequest(item));
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: false,
            });
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getChangeCalendar(start: Date, end: Date): Promise<IOperationResult<IChangeRequest[]>> {
        try {
            const startIso = start.toISOString();
            const endIso = end.toISOString();
            const result = await this.getChangeRequests({ plannedStartAfter: startIso, plannedStartBefore: endIso }, { pageSize: 100, orderBy: "PlannedStartDate", orderDirection: "asc" });
            if (!result.success || !result.data) {
                return this.ctx.failure("SP_ERROR", result.error?.message || "Failed to load change calendar");
            }
            const items = result.data.items.filter((item) => {
                if (!item.plannedStartDate)
                    return false;
                const date = new Date(item.plannedStartDate).toISOString();
                return date >= startIso && date <= endIso;
            });
            return this.ctx.success(items);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async createChangeRequest(req: ICreateChangeRequest): Promise<IOperationResult<IChangeRequest>> {
        try {
            const payload: Record<string, unknown> = {
                Title: req.subject,
                Description: req.description,
                Status: ChangeStatus.New,
                ChangeType: req.type,
                RiskLevel: req.riskLevel,
                AssignmentGroupId: req.assignmentGroupId,
                AssignedToId: req.assignedToId,
                AffectedServiceId: req.affectedServiceId,
                AffectedCIIds: req.affectedCIIds
                    ? JSON.stringify(req.affectedCIIds)
                    : undefined,
                PlannedStartDate: req.plannedStartDate,
                PlannedEndDate: req.plannedEndDate,
                ImplementationPlan: req.implementationPlan,
                BackoutPlan: req.backoutPlan,
                StandardChangeTemplateId: req.standardChangeTemplateId,
            };
            const result = await this.ctx.createListItem(CHANGE_REQUESTS_LIST_NAME, this.ctx.cleanPayload(payload));
            if (!result.success) {
                if (result.error?.code === "NOT_FOUND") {
                    return this.ctx.failure("NOT_FOUND", `${CHANGE_REQUESTS_LIST_NAME} list not found`);
                }
                throw new Error(result.error?.message || "Unknown error");
            }
            const data = result.data;
            const changeId = String(data.Id);
            const created = {
                id: changeId,
                changeNumber: data.ChangeNumber || `CHG${data.Id}`,
                type: req.type,
                subject: req.subject,
                description: req.description,
                status: ChangeStatus.New,
                riskLevel: req.riskLevel,
                requesterId: "",
                requester: { id: "", displayName: "", email: "" },
                assignmentGroupId: req.assignmentGroupId,
                affectedServiceId: req.affectedServiceId,
                affectedCIIds: req.affectedCIIds,
                plannedStartDate: req.plannedStartDate,
                plannedEndDate: req.plannedEndDate,
                implementationPlan: req.implementationPlan,
                backoutPlan: req.backoutPlan,
                standardChangeTemplateId: req.standardChangeTemplateId,
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IChangeRequest;
            return this.ctx.success(created);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async updateChangeRequest(id: string, req: IUpdateChangeRequest): Promise<IOperationResult<IChangeRequest>> {
        try {
            const payload: Record<string, unknown> = {
                Title: req.subject,
                Description: req.description,
                Status: req.status,
                RiskLevel: req.riskLevel,
                AssignmentGroupId: req.assignmentGroupId,
                AssignedToId: req.assignedToId,
                AffectedServiceId: req.affectedServiceId,
                AffectedCIIds: req.affectedCIIds
                    ? JSON.stringify(req.affectedCIIds)
                    : undefined,
                PlannedStartDate: req.plannedStartDate,
                PlannedEndDate: req.plannedEndDate,
                ImplementationPlan: req.implementationPlan,
                BackoutPlan: req.backoutPlan,
                PostImplementationReview: req.postImplementationReview,
                CabMeetingId: req.cabMeetingId,
                RiskAssessmentId: req.riskAssessmentId,
            };
            const result = await this.ctx.updateListItem(CHANGE_REQUESTS_LIST_NAME, id, this.ctx.cleanPayload(payload));
            if (!result.success) {
                if (result.error?.code === "NOT_FOUND") {
                    return this.ctx.failure("NOT_FOUND", "Change request not found");
                }
                throw new Error(result.error?.message || "Unknown error");
            }
            return this.getChangeRequest(id);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async submitForApproval(changeId: string): Promise<IOperationResult<IChangeRequest>> {
        return this.updateChangeRequest(changeId, {
            status: ChangeStatus.Assess,
        } as IUpdateChangeRequest);
    }
    public async recordApproval(changeId: string, approved: boolean, comments?: string): Promise<IOperationResult<IChangeApproval>> {
        try {
            const currentUser = await this.ctx.getCurrentUser();
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_APPROVALS_LIST_NAME}')/items`;
            const payload = {
                Title: `Approval for ${changeId}`,
                ChangeRequestId: changeId,
                ApproverId: currentUser.id,
                ApproverName: currentUser.displayName,
                ApproverEmail: currentUser.email,
                Status: approved ? "approved" : "rejected",
                Comments: comments,
                RespondedOn: new Date().toISOString(),
                ApprovalType: "manager",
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
            if (approved) {
                await this.updateChangeRequest(changeId, {
                    status: ChangeStatus.Scheduled,
                } as IUpdateChangeRequest);
            }
            else {
                await this.updateChangeRequest(changeId, {
                    status: ChangeStatus.New,
                } as IUpdateChangeRequest);
            }
            return this.ctx.success({
                id: String(data.Id),
                changeRequestId: changeId,
                approverId: currentUser.id,
                approver: {
                    id: currentUser.id,
                    displayName: currentUser.displayName,
                    email: currentUser.email,
                },
                status: approved ? "approved" : "rejected",
                comments,
                respondedOn: payload.RespondedOn,
                approvalType: "manager",
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IChangeApproval);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getStandardChangeTemplates(): Promise<IOperationResult<IStandardChangeTemplate[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${STANDARD_CHANGE_TEMPLATES_LIST_NAME}')/items?$select=Id,Title,Description,Category,RiskLevel,ImplementationPlan,BackoutPlan,DefaultAssignmentGroupId,EstimatedDuration,IsActive&$filter=IsActive eq 1`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success([]);
                }
                throw new Error(response.statusText);
            }
            const data = await response.json();
            const templates = (data.value || []).map((item: any) => ({
                id: String(item.Id),
                name: item.Title,
                description: item.Description || "",
                category: item.Category,
                riskLevel: item.RiskLevel || RiskLevel.Low,
                implementationPlan: item.ImplementationPlan || "",
                backoutPlan: item.BackoutPlan || "",
                defaultAssignmentGroupId: item.DefaultAssignmentGroupId,
                estimatedDuration: item.EstimatedDuration,
                isActive: item.IsActive,
            })) as IStandardChangeTemplate[];
            return this.ctx.success(templates);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async createChangeFromTemplate(templateId: string): Promise<IOperationResult<IChangeRequest>> {
        try {
            const templatesResult = await this.getStandardChangeTemplates();
            if (!templatesResult.success || !templatesResult.data) {
                return this.ctx.failure("NOT_FOUND", "Templates not available");
            }
            const template = templatesResult.data.find((t) => t.id === templateId);
            if (!template) {
                return this.ctx.failure("NOT_FOUND", "Template not found");
            }
            return this.createChangeRequest({
                subject: template.name,
                description: template.description,
                type: ChangeType.Standard,
                riskLevel: template.riskLevel,
                assignmentGroupId: template.defaultAssignmentGroupId,
                implementationPlan: template.implementationPlan,
                backoutPlan: template.backoutPlan,
                testPlan: template.testPlan || "",
                standardChangeTemplateId: templateId,
            });
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
}
