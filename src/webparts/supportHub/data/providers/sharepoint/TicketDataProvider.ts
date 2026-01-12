import { SPHttpClient } from "@microsoft/sp-http";
import { ITicket, ITicketComment, ITicketAttachment, ITicketFilter, ICreateTicketRequest, IUpdateTicketRequest, ITicketActivityEntry, IOperationResult, IPagedResult, IQueryOptions, } from "../../models";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { SharePointQueryBuilder } from "../../../utils/SharePointQueryBuilder";
import { TicketMapper } from "./mappers/TicketMapper";
import { TICKETS_LIST_NAME, REQUESTS_LIST_NAME, } from "../../provisioning/ListDefinitions";
import { TicketType } from "../../models";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
import { SettingsService } from "../../../services/SettingsService";
import { DEFAULT_APP_SETTINGS } from "../../models";
export class TicketDataProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    private configureStandardTicketFields(builder: SharePointQueryBuilder, fieldMap: Map<string, string>): void {
        const getField = (name: string) => fieldMap.get(name.toLowerCase());
        const desiredFields = [
            "Id",
            "TicketNumber",
            "Title",
            "Description",
            "Status",
            "Priority",
            "Category",
            "Subcategory",
            "TicketType",
            "AssignmentGroupId",
            "ParentTicketId",
            "ChildTicketIds",
            "ServiceCatalogItemId",
            "RequestVariables",
            "SlaResponseDue",
            "SlaResolutionDue",
            "SlaResponseMet",
            "SlaResolutionMet",
            "FirstResponseOn",
            "ResolvedOn",
            "IsMajorIncident",
            "MajorIncidentStatus",
            "MIMDeclaredDate",
            "MIMResolvedDate",
            "IncidentCommanderId",
            "CommunicationLeadId",
            "ImpactedServices",
            "AffectedUserCount",
            "PIRRequired",
            "PIRStatus",
            "PIRDueDate",
            "ActivityHistoryJson",
            "LastActivityOn",
            "Created",
            "Modified",
        ];
        desiredFields.forEach((f) => {
            const actual = getField(f);
            if (actual)
                builder.select(actual);
        });
        const authorField = getField("Author") || "Author";
        builder.select(`${authorField}/Id`, `${authorField}/Title`, `${authorField}/EMail`);
        builder.expand(authorField);
        const requesterField = getField("Requester");
        if (requesterField) {
            builder.select(`${requesterField}/Id`, `${requesterField}/Title`, `${requesterField}/EMail`);
            builder.expand(requesterField);
        }
        const assignedToField = getField("AssignedTo");
        if (assignedToField) {
            builder.select(`${assignedToField}/Id`, `${assignedToField}/Title`, `${assignedToField}/EMail`);
            builder.expand(assignedToField);
        }
    }
    private normalizeTicketOrderBy(orderBy: string): string {
        const normalized = orderBy ? orderBy.toLowerCase() : "";
        if (normalized === "created" || normalized === "createdon") {
            return "Created";
        }
        if (normalized === "modified" || normalized === "modifiedon") {
            return "Modified";
        }
        if (normalized === "priority") {
            return "Priority";
        }
        if (normalized === "status") {
            return "Status";
        }
        if (normalized === "category") {
            return "Category";
        }
        if (normalized === "ticketnumber") {
            return "TicketNumber";
        }
        return orderBy || "Created";
    }
    private mapTicket(item: any): ITicket {
        return TicketMapper.mapToTicket(item);
    }
    private async readTicketHistory(ticketId: string): Promise<ITicketActivityEntry[]> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${TICKETS_LIST_NAME}')/items(${ticketId})?$select=ActivityHistoryJson`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                return [];
            }
            const data = await response.json();
            if (!data?.ActivityHistoryJson) {
                return [];
            }
            const parsed = JSON.parse(data.ActivityHistoryJson);
            return Array.isArray(parsed) ? (parsed as ITicketActivityEntry[]) : [];
        }
        catch {
            return [];
        }
    }
    public async getTicketHistory(ticketId: string): Promise<IOperationResult<ITicketActivityEntry[]>> {
        try {
            const history = await this.readTicketHistory(ticketId);
            return this.ctx.success(history);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    private async appendTicketHistory(ticketId: string, entries: ITicketActivityEntry[]): Promise<void> {
        if (!entries.length)
            return;
        const existing = await this.readTicketHistory(ticketId);
        const merged = [...entries, ...existing].slice(0, 200);
        const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${TICKETS_LIST_NAME}')/items(${ticketId})`;
        await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
            body: JSON.stringify({
                ActivityHistoryJson: JSON.stringify(merged),
                LastActivityOn: new Date().toISOString(),
            }),
            headers: {
                Accept: "application/json;odata=nometadata",
                "Content-Type": "application/json;odata=nometadata",
                "X-HTTP-Method": "MERGE",
                "IF-MATCH": "*",
            },
        });
    }
    public async getTicket(id: string, type?: TicketType): Promise<IOperationResult<ITicket>> {
        try {
            let listTitle = TICKETS_LIST_NAME;
            if (type === TicketType.Request) {
                listTitle = REQUESTS_LIST_NAME;
            }
            const getField = (name: string) => {
                return name;
            };
            return this.getTicketFromList(id, listTitle).then((result) => {
                if (!result.success && !type && listTitle === TICKETS_LIST_NAME) {
                    return this.getTicketFromList(id, REQUESTS_LIST_NAME);
                }
                return result;
            });
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    private async getTicketFromList(id: string, listTitle: string): Promise<IOperationResult<ITicket>> {
        try {
            const fieldMap = await this.ctx.getListFieldMap(listTitle);
            const builder = new SharePointQueryBuilder();
            this.configureStandardTicketFields(builder, fieldMap);
            const query = builder.build();
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items(${id})?${query}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok)
                return this.ctx.failure("SP_ERROR", response.statusText);
            const data = await response.json();
            return this.ctx.success(this.mapTicket(data));
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getTickets(filter?: ITicketFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        try {
            let listTitle = TICKETS_LIST_NAME;
            if (filter?.type &&
                filter.type.length === 1 &&
                filter.type[0] === TicketType.Request) {
                listTitle = REQUESTS_LIST_NAME;
            }
            const fieldMap = await this.ctx.getListFieldMap(listTitle);
            const getField = (name: string) => fieldMap.get(name.toLowerCase());
            const builder = new SharePointQueryBuilder();
            this.configureStandardTicketFields(builder, fieldMap);
            const authorField = getField("Author") || "Author";
            const requesterField = getField("Requester");
            const assignedToField = getField("AssignedTo");
            if (filter?.ids && filter.ids.length > 0) {
                builder.filter(`(${filter.ids.map((id) => `Id eq ${id}`).join(" or ")})`);
            }
            if (filter?.status?.length) {
                const statusFilter = filter.status
                    .map((s) => `Status eq '${sanitizeODataString(String(s))}'`)
                    .join(" or ");
                builder.filter(`(${statusFilter})`);
            }
            if (filter?.priority?.length) {
                const priorityFilter = filter.priority
                    .map((p) => `Priority eq '${sanitizeODataString(String(p))}'`)
                    .join(" or ");
                builder.filter(`(${priorityFilter})`);
            }
            if (filter?.assignmentGroupId) {
                builder.filter(`AssignmentGroupId eq '${sanitizeODataString(filter.assignmentGroupId)}'`);
            }
            if (filter?.requesterId && /^\d+$/.test(String(filter.requesterId))) {
                if (requesterField) {
                    builder.filter(`${requesterField}Id eq ${filter.requesterId}`);
                }
                else {
                    builder.filter(`${authorField}Id eq ${filter.requesterId}`);
                }
            }
            if (filter?.assignedToId && /^\d+$/.test(String(filter.assignedToId))) {
                if (assignedToField) {
                    builder.filter(`${assignedToField}Id eq ${filter.assignedToId}`);
                }
            }
            if (filter?.category) {
                builder.filter(`Category eq '${sanitizeODataString(filter.category)}'`);
            }
            if (filter?.searchText) {
                const search = sanitizeODataString(filter.searchText);
                const ticketNumberField = getField("TicketNumber") || "TicketNumber";
                builder.filter(`(substringof('${search}', Title) or substringof('${search}', ${ticketNumberField}) or substringof('${search}', Description))`);
            }
            const top = options?.pageSize || 50;
            const orderBy = this.normalizeTicketOrderBy(options?.orderBy || "Created");
            builder.top(top);
            builder.orderBy(orderBy, options?.orderDirection || "desc");
            const query = builder.build();
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items?${query}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok)
                return this.ctx.failure("SP_ERROR", response.statusText);
            const data = await response.json();
            const items = data.value.map((item: any) => this.mapTicket(item));
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: !!data["odata.nextLink"],
                hasNext: !!data["odata.nextLink"],
                nextLink: data["odata.nextLink"],
            });
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async searchTickets(query: string): Promise<IOperationResult<ITicket[]>> {
        const result = await this.getTickets({ searchText: query }, { pageSize: 50 });
        if (result.success && result.data) {
            return this.ctx.success(result.data.items);
        }
        return this.ctx.failure(result.error?.code || "SEARCH_FAILED", result.error?.message || "Search failed", result.error?.isRetryable);
    }
    public async getMyTickets(options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        try {
            const currentUser = await this.ctx.getCurrentUser();
            return this.getTickets({ requesterId: currentUser.id }, options);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getTeamQueue(groupIds: string[], filter?: ITicketFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        if (!groupIds || groupIds.length === 0) {
            return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
        }
        try {
            const listTitle = TICKETS_LIST_NAME;
            const fieldMap = await this.ctx.getListFieldMap(listTitle);
            const getField = (name: string) => fieldMap.get(name.toLowerCase());
            const builder = new SharePointQueryBuilder();
            this.configureStandardTicketFields(builder, fieldMap);
            const authorField = getField("Author") || "Author";
            const requesterField = getField("Requester");
            const assignedToField = getField("AssignedTo");
            const groupFilter = groupIds
                .map((id) => `AssignmentGroupId eq '${sanitizeODataString(id)}'`)
                .join(" or ");
            builder.filter(`(${groupFilter})`);
            if (filter?.status?.length) {
                const vals = filter.status
                    .map((s) => `Status eq '${sanitizeODataString(String(s))}'`)
                    .join(" or ");
                builder.filter(`(${vals})`);
            }
            if (filter?.priority?.length) {
                const vals = filter.priority
                    .map((p) => `Priority eq '${sanitizeODataString(String(p))}'`)
                    .join(" or ");
                builder.filter(`(${vals})`);
            }
            if (filter?.requesterId && /^\d+$/.test(String(filter.requesterId))) {
                if (requesterField) {
                    builder.filter(`${requesterField}Id eq ${filter.requesterId}`);
                }
                else {
                    builder.filter(`${authorField}Id eq ${filter.requesterId}`);
                }
            }
            if (filter?.assignedToId && /^\d+$/.test(String(filter.assignedToId))) {
                if (assignedToField) {
                    builder.filter(`${assignedToField}Id eq ${filter.assignedToId}`);
                }
            }
            if (filter?.category) {
                builder.filter(`Category eq '${sanitizeODataString(filter.category)}'`);
            }
            if (filter?.searchText) {
                const search = sanitizeODataString(filter.searchText);
                builder.filter(`(substringof('${search}', Title) or substringof('${search}', Description))`);
            }
            const top = options?.pageSize || 50;
            const orderBy = this.normalizeTicketOrderBy(options?.orderBy || "Created");
            builder.top(top);
            builder.orderBy(orderBy, options?.orderDirection || "desc");
            const query = builder.build();
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items?${query}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok)
                return this.ctx.failure("SP_ERROR", response.statusText);
            const data = await response.json();
            const items = data.value.map((d: any) => this.mapTicket(d));
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: !!data["odata.nextLink"],
                hasNext: !!data["odata.nextLink"],
                nextLink: data["odata.nextLink"],
            });
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async createTicket(request: ICreateTicketRequest): Promise<IOperationResult<ITicket>> {
        try {
            const listTitle = request.type === TicketType.Request
                ? REQUESTS_LIST_NAME
                : TICKETS_LIST_NAME;
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items`;
            const currentUser = await this.ctx.getCurrentUser();
            const requesterId = request.requesterId || currentUser.id;
            const hasRequester = await this.ctx.hasListField(listTitle, "Requester");
            const createdEntry: ITicketActivityEntry = {
                id: `created-${Date.now()}`,
                type: "system",
                title: "Ticket created",
                timestamp: new Date().toISOString(),
                author: {
                    id: currentUser.id,
                    displayName: currentUser.displayName,
                    email: currentUser.email,
                },
            };
            const settingsService = SettingsService.getInstance();
            const settings = await settingsService.getSettings();
            const generalSettings = settings.generalSettings || DEFAULT_APP_SETTINGS.generalSettings;
            let ticketNumber = "";
            let nextNumber = 0;
            if (request.type === TicketType.Request) {
                const prefix = generalSettings.requestPrefix || "REQ-";
                nextNumber = generalSettings.nextRequestNumber || 10000;
                ticketNumber = `${prefix}${nextNumber}`;
            }
            else {
                const prefix = generalSettings.incidentPrefix || "INC-";
                nextNumber = generalSettings.nextIncidentNumber || 10000;
                ticketNumber = `${prefix}${nextNumber}`;
            }
            const payload: Record<string, unknown> = {
                Title: request.subject,
                TicketNumber: ticketNumber,
                Description: request.description,
                Priority: request.priority,
                Category: request.category,
                Status: request.status || "New",
                TicketType: listTitle === TICKETS_LIST_NAME ? TicketType.Incident : request.type,
                Subcategory: request.subcategory,
                AssignmentGroupId: request.assignmentGroupId,
                ParentTicketId: request.parentTicketId,
                TemplateId: request.templateId,
                Variables: request.requestVariables
                    ? JSON.stringify(request.requestVariables)
                    : undefined,
                ActivityHistoryJson: JSON.stringify([createdEntry]),
                LastActivityOn: createdEntry.timestamp,
                ServiceCatalogItemId: listTitle === REQUESTS_LIST_NAME
                    ? request.serviceCatalogItemId
                    : undefined,
            };
            if (hasRequester) {
                console.log(`[TicketDataProvider] Checking RequesterId. Provided: ${requesterId}, IsNumeric: ${/^\d+$/.test(String(requesterId))}, List: ${listTitle}, CurrentUser: ${currentUser.id}`);
                if (requesterId && /^\d+$/.test(String(requesterId))) {
                    payload.RequesterId = requesterId;
                }
                else {
                    console.warn(`[TicketDataProvider] Invalid or missing RequesterId: ${requesterId}. Defaulting to current user: ${currentUser.id}`);
                    if (/^\d+$/.test(String(currentUser.id))) {
                        payload.RequesterId = currentUser.id;
                    }
                }
            }
            const createResult = await this.ctx.createListItem(listTitle, payload);
            if (!createResult.success) {
                throw new Error(createResult.error ? createResult.error.message : "Unknown error");
            }
            const data = createResult.data;
            const ticketResult = await this.getTicket(String(data.Id), request.type);
            if (ticketResult.success && ticketResult.data) {
                try {
                    const newSettings = { ...settings };
                    if (request.type === TicketType.Request) {
                        newSettings.generalSettings.nextRequestNumber = nextNumber + 1;
                    }
                    else {
                        newSettings.generalSettings.nextIncidentNumber = nextNumber + 1;
                    }
                    await settingsService.saveSettings(newSettings);
                }
                catch (settingsErr) {
                    console.error("Failed to increment ticket number in settings", settingsErr);
                }
                return ticketResult;
            }
            return this.ctx.success({
                ...request,
                id: data.Id.toString(),
            } as ITicket);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async updateTicket(id: string, request: IUpdateTicketRequest): Promise<IOperationResult<ITicket>> {
        try {
            const currentResult = await this.getTicket(id);
            if (!currentResult.success || !currentResult.data) {
                return this.ctx.failure("SP_ERROR", "Ticket not found");
            }
            const currentTicket = currentResult.data;
            const listTitle = currentTicket.type === TicketType.Request
                ? REQUESTS_LIST_NAME
                : TICKETS_LIST_NAME;
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items(${id})`;
            const payload: any = {};
            const hasAssignedTo = await this.ctx.hasListField(listTitle, "AssignedTo");
            const historyEntries: ITicketActivityEntry[] = [];
            if (request.activityEntry) {
                historyEntries.push(request.activityEntry);
            }
            if (request.subject)
                payload.Title = request.subject;
            if (request.description)
                payload.Description = request.description;
            if (request.status)
                payload.Status = request.status;
            if (request.priority)
                payload.Priority = request.priority;
            if (request.category)
                payload.Category = request.category;
            if (request.subcategory)
                payload.Subcategory = request.subcategory;
            if (request.assignmentGroupId)
                payload.AssignmentGroupId = request.assignmentGroupId;
            if (hasAssignedTo &&
                request.assignedToId &&
                /^\d+$/.test(String(request.assignedToId))) {
                payload.AssignedToId = request.assignedToId;
            }
            if (request.parentTicketId)
                payload.ParentTicketId = request.parentTicketId;
            if (request.requestVariables)
                payload.RequestVariables = JSON.stringify(request.requestVariables);
            if (request.isMajorIncident !== undefined)
                payload.IsMajorIncident = request.isMajorIncident;
            if (request.majorIncidentStatus)
                payload.MajorIncidentStatus = request.majorIncidentStatus;
            if (request.incidentCommanderId)
                payload.IncidentCommanderId = request.incidentCommanderId;
            if (request.communicationLeadId)
                payload.CommunicationLeadId = request.communicationLeadId;
            if (request.affectedUserCount !== undefined)
                payload.AffectedUserCount = request.affectedUserCount;
            if (request.pirRequired !== undefined)
                payload.PIRRequired = request.pirRequired;
            if (request.pirStatus)
                payload.PIRStatus = request.pirStatus;
            if (request.pirDueDate)
                payload.PIRDueDate = request.pirDueDate;
            if (currentTicket) {
                if (request.status && request.status !== currentTicket.status) {
                    historyEntries.push({
                        id: `status-${Date.now()}`,
                        type: "status",
                        title: `Status changed: ${currentTicket.status} → ${request.status}`,
                        timestamp: new Date().toISOString(),
                    });
                }
                if (request.assignmentGroupId &&
                    request.assignmentGroupId !== currentTicket.assignmentGroupId) {
                    historyEntries.push({
                        id: `group-${Date.now()}`,
                        type: "assignment",
                        title: `Assignment group updated`,
                        content: `${currentTicket.assignmentGroupId || "-"} → ${request.assignmentGroupId}`,
                        timestamp: new Date().toISOString(),
                    });
                }
                if (request.assignedToId &&
                    request.assignedToId !== currentTicket.assignedToId) {
                    historyEntries.push({
                        id: `assignee-${Date.now()}`,
                        type: "assignment",
                        title: `Assignee updated`,
                        content: `${currentTicket.assignedToId || "-"} → ${request.assignedToId}`,
                        timestamp: new Date().toISOString(),
                    });
                }
            }
            if (historyEntries.length > 0) {
                const existingHistory = currentTicket?.activityHistory || (await this.readTicketHistory(id));
                const merged = [...historyEntries, ...(existingHistory || [])].slice(0, 200);
                payload.ActivityHistoryJson = JSON.stringify(merged);
                payload.LastActivityOn = new Date().toISOString();
            }
            const sanitizedPayload = await this.ctx.sanitizePayload(listTitle, payload);
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(sanitizedPayload),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                    "X-HTTP-Method": "MERGE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            const updated = await this.getTicket(id);
            return updated.success
                ? updated
                : this.ctx.success({ id, ...request } as any);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async deleteTicket(id: string): Promise<IOperationResult<void>> {
        return this.ctx.success(undefined);
    }
    public async getTicketComments(ticketId: string, includeWorkNotes?: boolean, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicketComment>>> {
        try {
            const top = options?.pageSize || 50;
            const filters = [`TicketId eq '${sanitizeODataString(ticketId)}'`];
            if (!includeWorkNotes) {
                filters.push("IsWorkNote eq false");
            }
            const filterQuery = filters.length
                ? `&$filter=${filters.join(" and ")}`
                : "";
            const select = [
                "Id",
                "Title",
                "Content",
                "IsWorkNote",
                "Created",
                "Modified",
                "Author/Id",
                "Author/Title",
                "Author/EMail",
            ].join(",");
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('TicketComments')/items?$select=${select}&$expand=Author&$top=${top}&$orderby=Created desc${filterQuery}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
                }
                throw new Error(await response.text());
            }
            const data = await response.json();
            const items: ITicketComment[] = (data.value || []).map((item: any) => ({
                id: String(item.Id),
                ticketId,
                content: item.Content || "",
                isWorkNote: Boolean(item.IsWorkNote),
                author: {
                    id: item.Author?.Id ? String(item.Author.Id) : "",
                    displayName: item.Author?.Title || "Unknown",
                    email: item.Author?.EMail || "",
                },
                createdOn: item.Created,
                modifiedOn: item.Modified || item.Created,
            }));
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: false,
            });
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async addTicketComment(ticketId: string, content: string, isWorkNote: boolean): Promise<IOperationResult<ITicketComment>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('TicketComments')/items`;
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify({
                    Title: `Ticket ${ticketId}`,
                    TicketId: ticketId,
                    Content: content,
                    IsWorkNote: isWorkNote,
                }),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            const currentUser = await this.ctx.getCurrentUser();
            const timestamp = new Date().toISOString();
            await this.appendTicketHistory(ticketId, [
                {
                    id: `comment-${data.Id || Date.now()}`,
                    type: "comment",
                    title: isWorkNote ? "Work note added" : "Comment added",
                    timestamp,
                    content,
                    isWorkNote,
                    author: {
                        id: currentUser.id,
                        displayName: currentUser.displayName,
                        email: currentUser.email,
                    },
                },
            ]);
            return this.ctx.success({
                id: String(data.Id || ""),
                ticketId,
                content,
                isWorkNote,
                author: {
                    id: currentUser.id,
                    displayName: currentUser.displayName,
                    email: currentUser.email,
                },
                createdOn: timestamp,
                modifiedOn: timestamp,
            });
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async getTicketAttachments(id: string): Promise<IOperationResult<ITicketAttachment[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('Tickets')/items(${id})/AttachmentFiles`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            const items: ITicketAttachment[] = (data.value || []).map((file: any) => ({
                id: file.FileName || file.UniqueId,
                ticketId: id,
                fileName: file.FileName,
                fileSize: file.Length || 0,
                mimeType: file.MimeType || "",
                url: file.ServerRelativeUrl || file.ServerRelativePath?.DecodedUrl || "",
                uploadedBy: { id: "", displayName: "", email: "" },
                createdOn: file.TimeCreated || new Date().toISOString(),
                modifiedOn: file.TimeLastModified || new Date().toISOString(),
            }));
            return this.ctx.success(items);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async uploadTicketAttachment(id: string, file: File): Promise<IOperationResult<ITicketAttachment>> {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('Tickets')/items(${id})/AttachmentFiles/add(FileName='${encodeURIComponent(file.name)}')`;
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                headers: { Accept: "application/json;odata=nometadata" },
                body: arrayBuffer,
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            return this.ctx.success({
                id: data.FileName || data.UniqueId || file.name,
                ticketId: id,
                fileName: data.FileName || file.name,
                fileSize: file.size,
                mimeType: file.type,
                url: data.ServerRelativeUrl || "",
                uploadedBy: { id: "", displayName: "", email: "" },
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            });
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async deleteTicketAttachment(id: string, attachmentId: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('Tickets')/items(${id})/AttachmentFiles('${encodeURIComponent(attachmentId)}')`;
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
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
}
