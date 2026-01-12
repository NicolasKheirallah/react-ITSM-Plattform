import { IOperationResult, ITicket, ITicketComment, ITicketAttachment, ITicketFilter, ICreateTicketRequest, IUpdateTicketRequest, IAssignmentGroup, IServiceCatalogItem, IChangeRequest, IChangeApproval, IStandardChangeTemplate, IChangeFilter, ICreateChangeRequest, IUpdateChangeRequest, IConfigurationItem, ICIRelationship, ICIFilter, ICIWithRelationships, IImpactPreview, ISlaDefinition, ICurrentUser, IPagedResult, IQueryOptions, IChangeConflict, IKBArticle, IKBArticleFilter, IKBCategory, IProblem, IProblemFilter, IAsset, IAssetFilter, IAssetHistory, IStockroom, IIncidentTemplate, IPostIncidentReview, IMajorIncidentCommunication, IServiceCatalogCategory, IServiceCatalogItemInput, IServiceCatalogCategoryInput, IServiceCatalogCartItem, IServiceCatalogCartItemInput, IServiceCatalogApprovalProfile, IServiceCatalogApprovalProfileInput, IServiceCatalogApprovalRequest, IServiceCatalogApprovalRequestInput, IKBAttachment, ICreatePIRRequest, IUpdatePIRRequest, IChangeTask, ICABMeeting, IBlackoutWindow, IRiskAssessment, IRiskAssessmentQuestion, UserRole, ICategoryRoutingRule, ICIAuditEntry, } from "../models";
import { IDataProvider } from "./IDataProvider";
type AccessEvaluator = (moduleId: string) => boolean;
export class AccessControlledDataProvider implements IDataProvider {
    private inner: IDataProvider;
    private canAccess: AccessEvaluator;
    private canAccessSettings?: () => boolean;
    private currentUser?: ICurrentUser;
    constructor(inner: IDataProvider, canAccess: AccessEvaluator, canAccessSettings?: () => boolean, currentUser?: ICurrentUser) {
        this.inner = inner;
        this.canAccess = canAccess;
        this.canAccessSettings = canAccessSettings;
        this.currentUser = currentUser;
    }
    private deny<T>(moduleId: string): IOperationResult<T> {
        return {
            success: false,
            error: {
                code: "ACCESS_DENIED",
                message: `Access denied for module '${moduleId}'`,
                isRetryable: false,
            },
        };
    }
    private guard<T>(moduleId: string, action: () => Promise<IOperationResult<T>>): Promise<IOperationResult<T>> {
        if (!this.canAccess(moduleId)) {
            return Promise.resolve(this.deny<T>(moduleId));
        }
        return action();
    }
    private guardAny<T>(moduleIds: string[], action: () => Promise<IOperationResult<T>>): Promise<IOperationResult<T>> {
        const allowed = moduleIds.some((id) => this.canAccess(id));
        if (!allowed) {
            return Promise.resolve(this.deny<T>(moduleIds.join("|")));
        }
        return action();
    }
    private guardSettings<T>(action: () => Promise<IOperationResult<T>>): Promise<IOperationResult<T>> {
        if (!this.canAccessSettings || !this.canAccessSettings()) {
            return Promise.resolve(this.deny<T>("settings"));
        }
        return action();
    }
    private isAgentUser(): boolean {
        const roles = this.currentUser?.roles || [];
        return roles.includes(UserRole.Agent) || roles.includes(UserRole.Admin);
    }
    private ensureUserContext<T>(): IOperationResult<T> | null {
        if (!this.currentUser?.id) {
            return this.deny<T>("tickets");
        }
        return null;
    }
    private sanitizeCreateTicketRequest(request: ICreateTicketRequest): ICreateTicketRequest {
        if (this.isAgentUser()) {
            return request;
        }
        const requesterId = this.currentUser?.id;
        return {
            type: request.type,
            subject: request.subject,
            description: request.description,
            priority: request.priority,
            category: request.category,
            subcategory: request.subcategory,
            serviceCatalogItemId: request.serviceCatalogItemId,
            templateId: request.templateId,
            requestVariables: request.requestVariables,
            requesterId,
        };
    }
    private sanitizeUpdateTicketRequest(request: IUpdateTicketRequest): IUpdateTicketRequest {
        if (this.isAgentUser()) {
            return request;
        }
        return {
            subject: request.subject,
            description: request.description,
            priority: request.priority,
            category: request.category,
            subcategory: request.subcategory,
            requestVariables: request.requestVariables,
            reopenReason: request.reopenReason,
            activityEntry: request.activityEntry,
        };
    }
    private async ensureTicketOwnership(ticketId: string): Promise<IOperationResult<ITicket> | null> {
        if (this.isAgentUser()) {
            return null;
        }
        const missingUser = this.ensureUserContext<ITicket>();
        if (missingUser) {
            return missingUser;
        }
        const ticketResult = await this.inner.getTicket(ticketId);
        if (!ticketResult.success || !ticketResult.data) {
            return ticketResult;
        }
        if (ticketResult.data.requesterId !== this.currentUser?.id) {
            return this.deny<ITicket>("tickets");
        }
        return null;
    }
    public initialize(): Promise<void> {
        return this.inner.initialize();
    }
    public isInitialized(): boolean {
        return this.inner.isInitialized();
    }
    public dispose(): void {
        this.inner.dispose();
    }
    public getCurrentUser(): Promise<ICurrentUser> {
        return this.inner.getCurrentUser();
    }
    public getGraphClient(): Promise<any> {
        return this.inner.getGraphClient();
    }
    public getTicket(id: string): Promise<IOperationResult<ITicket>> {
        return this.guardAny(["tickets", "portal"], async () => {
            if (!this.isAgentUser()) {
                const missingUser = this.ensureUserContext<ITicket>();
                if (missingUser) {
                    return missingUser;
                }
            }
            const result = await this.inner.getTicket(id);
            if (result.success && result.data && !this.isAgentUser()) {
                if (result.data.requesterId !== this.currentUser?.id) {
                    return this.deny<ITicket>("tickets");
                }
            }
            return result;
        });
    }
    public getTickets(filter?: ITicketFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        return this.guardAny(["tickets", "portal"], () => {
            if (!this.isAgentUser()) {
                const missingUser = this.ensureUserContext<IPagedResult<ITicket>>();
                if (missingUser) {
                    return Promise.resolve(missingUser);
                }
                const restrictedFilter: ITicketFilter = {
                    ...(filter || {}),
                    requesterId: this.currentUser?.id,
                };
                delete restrictedFilter.assignedToId;
                delete restrictedFilter.assignmentGroupId;
                return this.inner.getTickets(restrictedFilter, options);
            }
            return this.inner.getTickets(filter, options);
        });
    }
    public getMyTickets(options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.getMyTickets(options));
    }
    public getTeamQueue(assignmentGroupIds: string[], filter?: ITicketFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        return this.guard("tickets", () => {
            if (!this.isAgentUser()) {
                return Promise.resolve(this.deny<IPagedResult<ITicket>>("tickets"));
            }
            return this.inner.getTeamQueue(assignmentGroupIds, filter, options);
        });
    }
    public async searchTickets(query: string): Promise<IOperationResult<ITicket[]>> {
        const result = await this.getTickets({ searchText: query }, { pageSize: 50 });
        if (result.success && result.data) {
            return {
                success: true,
                data: result.data.items,
            };
        }
        return {
            success: false,
            error: result.error,
        };
    }
    public createTicket(request: ICreateTicketRequest): Promise<IOperationResult<ITicket>> {
        return this.guardAny(["tickets", "portal"], () => {
            const missingUser = this.ensureUserContext<ITicket>();
            if (missingUser) {
                return Promise.resolve(missingUser);
            }
            const sanitized = this.sanitizeCreateTicketRequest(request);
            return this.inner.createTicket(sanitized);
        });
    }
    public updateTicket(id: string, request: IUpdateTicketRequest): Promise<IOperationResult<ITicket>> {
        return this.guardAny(["tickets", "portal"], async () => {
            const ownershipCheck = await this.ensureTicketOwnership(id);
            if (ownershipCheck) {
                return ownershipCheck;
            }
            const sanitized = this.sanitizeUpdateTicketRequest(request);
            return this.inner.updateTicket(id, sanitized);
        });
    }
    public deleteTicket(id: string): Promise<IOperationResult<void>> {
        return this.guardAny(["tickets", "portal"], () => {
            if (!this.isAgentUser()) {
                return Promise.resolve(this.deny<void>("tickets"));
            }
            return this.inner.deleteTicket(id);
        });
    }
    public getTicketComments(ticketId: string, includeWorkNotes?: boolean, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicketComment>>> {
        return this.guardAny(["tickets", "portal"], () => {
            const safeIncludeWorkNotes = this.isAgentUser()
                ? includeWorkNotes
                : false;
            return this.inner.getTicketComments(ticketId, safeIncludeWorkNotes, options);
        });
    }
    public addTicketComment(ticketId: string, content: string, isWorkNote: boolean): Promise<IOperationResult<ITicketComment>> {
        return this.guardAny(["tickets", "portal"], () => {
            const safeIsWorkNote = this.isAgentUser() ? isWorkNote : false;
            return this.inner.addTicketComment(ticketId, content, safeIsWorkNote);
        });
    }
    public getTicketAttachments(ticketId: string): Promise<IOperationResult<ITicketAttachment[]>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.getTicketAttachments(ticketId));
    }
    public uploadTicketAttachment(ticketId: string, file: File): Promise<IOperationResult<ITicketAttachment>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.uploadTicketAttachment(ticketId, file));
    }
    public deleteTicketAttachment(ticketId: string, attachmentId: string): Promise<IOperationResult<void>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.deleteTicketAttachment(ticketId, attachmentId));
    }
    public getAssignmentGroups(): Promise<IOperationResult<IAssignmentGroup[]>> {
        return this.guard("tickets", () => this.inner.getAssignmentGroups());
    }
    public getAssignmentGroup(id: string): Promise<IOperationResult<IAssignmentGroup>> {
        return this.guard("tickets", () => this.inner.getAssignmentGroup(id));
    }
    public getAssignmentGroupMembers(groupId: string): Promise<IOperationResult<ICurrentUser[]>> {
        return this.guard("tickets", () => this.inner.getAssignmentGroupMembers(groupId));
    }
    public getServiceCatalogItems(): Promise<IOperationResult<IServiceCatalogItem[]>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.getServiceCatalogItems());
    }
    public getServiceCatalogItem(id: string): Promise<IOperationResult<IServiceCatalogItem>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.getServiceCatalogItem(id));
    }
    public getServiceCatalogCategories(): Promise<IOperationResult<IServiceCatalogCategory[]>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.getServiceCatalogCategories());
    }
    public createServiceCatalogItem(item: IServiceCatalogItemInput): Promise<IOperationResult<IServiceCatalogItem>> {
        return this.guardSettings(() => this.inner.createServiceCatalogItem(item));
    }
    public updateServiceCatalogItem(item: IServiceCatalogItem): Promise<IOperationResult<IServiceCatalogItem>> {
        return this.guardSettings(() => this.inner.updateServiceCatalogItem(item));
    }
    public deleteServiceCatalogItem(id: string): Promise<IOperationResult<void>> {
        return this.guardSettings(() => this.inner.deleteServiceCatalogItem(id));
    }
    public createServiceCatalogCategory(category: IServiceCatalogCategoryInput): Promise<IOperationResult<IServiceCatalogCategory>> {
        return this.guardSettings(() => this.inner.createServiceCatalogCategory(category));
    }
    public updateServiceCatalogCategory(category: IServiceCatalogCategory): Promise<IOperationResult<IServiceCatalogCategory>> {
        return this.guardSettings(() => this.inner.updateServiceCatalogCategory(category));
    }
    public deleteServiceCatalogCategory(id: string): Promise<IOperationResult<void>> {
        return this.guardSettings(() => this.inner.deleteServiceCatalogCategory(id));
    }
    public getServiceCatalogApprovalProfiles(): Promise<IOperationResult<IServiceCatalogApprovalProfile[]>> {
        return this.guardSettings(() => this.inner.getServiceCatalogApprovalProfiles());
    }
    public createServiceCatalogApprovalProfile(profile: IServiceCatalogApprovalProfileInput): Promise<IOperationResult<IServiceCatalogApprovalProfile>> {
        return this.guardSettings(() => this.inner.createServiceCatalogApprovalProfile(profile));
    }
    public updateServiceCatalogApprovalProfile(profile: IServiceCatalogApprovalProfile): Promise<IOperationResult<IServiceCatalogApprovalProfile>> {
        return this.guardSettings(() => this.inner.updateServiceCatalogApprovalProfile(profile));
    }
    public deleteServiceCatalogApprovalProfile(id: string): Promise<IOperationResult<void>> {
        return this.guardSettings(() => this.inner.deleteServiceCatalogApprovalProfile(id));
    }
    public getServiceCatalogApprovalRequests(ticketId: string): Promise<IOperationResult<IServiceCatalogApprovalRequest[]>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.getServiceCatalogApprovalRequests(ticketId));
    }
    public createServiceCatalogApprovalRequest(request: IServiceCatalogApprovalRequestInput): Promise<IOperationResult<IServiceCatalogApprovalRequest>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.createServiceCatalogApprovalRequest(request));
    }
    public updateServiceCatalogApprovalRequest(request: IServiceCatalogApprovalRequest): Promise<IOperationResult<IServiceCatalogApprovalRequest>> {
        return this.guardAny(["tickets", "portal"], () => this.inner.updateServiceCatalogApprovalRequest(request));
    }
    public getChangeRequest(id: string): Promise<IOperationResult<IChangeRequest>> {
        return this.guard("changes", () => this.inner.getChangeRequest(id));
    }
    public getChangeRequests(filter?: IChangeFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IChangeRequest>>> {
        return this.guard("changes", () => this.inner.getChangeRequests(filter, options));
    }
    public getChangeCalendar(startDate: Date, endDate: Date): Promise<IOperationResult<IChangeRequest[]>> {
        return this.guard("changes", () => this.inner.getChangeCalendar(startDate, endDate));
    }
    public createChangeRequest(request: ICreateChangeRequest): Promise<IOperationResult<IChangeRequest>> {
        return this.guard("changes", () => this.inner.createChangeRequest(request));
    }
    public updateChangeRequest(id: string, request: IUpdateChangeRequest): Promise<IOperationResult<IChangeRequest>> {
        return this.guard("changes", () => this.inner.updateChangeRequest(id, request));
    }
    public submitForApproval(changeId: string): Promise<IOperationResult<IChangeRequest>> {
        return this.guard("changes", () => this.inner.submitForApproval(changeId));
    }
    public recordApproval(changeId: string, approved: boolean, comments?: string): Promise<IOperationResult<IChangeApproval>> {
        return this.guard("changes", () => this.inner.recordApproval(changeId, approved, comments));
    }
    public detectChangeConflicts(changeId: string, plannedStartDate: Date, plannedEndDate: Date, affectedCIIds: string[]): Promise<IOperationResult<IChangeConflict[]>> {
        return this.guard("changes", () => this.inner.detectChangeConflicts(changeId, plannedStartDate, plannedEndDate, affectedCIIds));
    }
    public getStandardChangeTemplates(): Promise<IOperationResult<IStandardChangeTemplate[]>> {
        return this.guard("changes", () => this.inner.getStandardChangeTemplates());
    }
    public createChangeFromTemplate(templateId: string): Promise<IOperationResult<IChangeRequest>> {
        return this.guard("changes", () => this.inner.createChangeFromTemplate(templateId));
    }
    public getChangeTasks(changeId: string): Promise<IOperationResult<IChangeTask[]>> {
        return this.guard("changes", () => this.inner.getChangeTasks(changeId));
    }
    public createChangeTask(task: Omit<IChangeTask, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IChangeTask>> {
        return this.guard("changes", () => this.inner.createChangeTask(task));
    }
    public updateChangeTask(id: string, task: Partial<IChangeTask>): Promise<IOperationResult<IChangeTask>> {
        return this.guard("changes", () => this.inner.updateChangeTask(id, task));
    }
    public deleteChangeTask(id: string): Promise<IOperationResult<void>> {
        return this.guard("changes", () => this.inner.deleteChangeTask(id));
    }
    public getCABMeetings(startDate: Date, endDate: Date): Promise<IOperationResult<ICABMeeting[]>> {
        return this.guard("changes", () => this.inner.getCABMeetings(startDate, endDate));
    }
    public getCABMeeting(id: string): Promise<IOperationResult<ICABMeeting>> {
        return this.guard("changes", () => this.inner.getCABMeeting(id));
    }
    public createCABMeeting(meeting: Omit<ICABMeeting, "id" | "createdOn" | "modifiedOn" | "agendaItems">): Promise<IOperationResult<ICABMeeting>> {
        return this.guard("changes", () => this.inner.createCABMeeting(meeting));
    }
    public updateCABMeeting(id: string, meeting: Partial<ICABMeeting>): Promise<IOperationResult<ICABMeeting>> {
        return this.guard("changes", () => this.inner.updateCABMeeting(id, meeting));
    }
    public addChangeToCABMeeting(meetingId: string, changeId: string): Promise<IOperationResult<void>> {
        return this.guard("changes", () => this.inner.addChangeToCABMeeting(meetingId, changeId));
    }
    public removeChangeFromCABMeeting(meetingId: string, changeId: string): Promise<IOperationResult<void>> {
        return this.guard("changes", () => this.inner.removeChangeFromCABMeeting(meetingId, changeId));
    }
    public getBlackoutWindows(activeOnly?: boolean): Promise<IOperationResult<IBlackoutWindow[]>> {
        return this.guard("changes", () => this.inner.getBlackoutWindows(activeOnly));
    }
    public checkBlackoutConflict(startDate: Date, endDate: Date, serviceIds?: string[]): Promise<IOperationResult<IBlackoutWindow[]>> {
        return this.guard("changes", () => this.inner.checkBlackoutConflict(startDate, endDate, serviceIds));
    }
    public createBlackoutWindow(window: Omit<IBlackoutWindow, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IBlackoutWindow>> {
        return this.guard("changes", () => this.inner.createBlackoutWindow(window));
    }
    public updateBlackoutWindow(id: string, window: Partial<IBlackoutWindow>): Promise<IOperationResult<IBlackoutWindow>> {
        return this.guard("changes", () => this.inner.updateBlackoutWindow(id, window));
    }
    public deleteBlackoutWindow(id: string): Promise<IOperationResult<void>> {
        return this.guard("changes", () => this.inner.deleteBlackoutWindow(id));
    }
    public getRiskAssessmentQuestions(): Promise<IOperationResult<IRiskAssessmentQuestion[]>> {
        return this.guard("changes", () => this.inner.getRiskAssessmentQuestions());
    }
    public getRiskAssessment(changeId: string): Promise<IOperationResult<IRiskAssessment | null>> {
        return this.guard("changes", () => this.inner.getRiskAssessment(changeId));
    }
    public getChangeAffectedItems(changeId: string): Promise<IOperationResult<any[]>> {
        return this.guard("changes", () => this.inner.getChangeAffectedItems(changeId));
    }
    public addChangeAffectedItem(changeId: string, ciId: string): Promise<IOperationResult<any>> {
        return this.guard("changes", () => this.inner.addChangeAffectedItem(changeId, ciId));
    }
    public removeChangeAffectedItem(id: string): Promise<IOperationResult<void>> {
        return this.guard("changes", () => this.inner.removeChangeAffectedItem(id));
    }
    public getMaintenanceSchedules(ciId?: string): Promise<IOperationResult<any[]>> {
        return this.guard("changes", () => this.inner.getMaintenanceSchedules(ciId));
    }
    public createMaintenanceSchedule(schedule: any): Promise<IOperationResult<any>> {
        return this.guard("changes", () => this.inner.createMaintenanceSchedule(schedule));
    }
    public updateMaintenanceSchedule(id: string, schedule: any): Promise<IOperationResult<any>> {
        return this.guard("changes", () => this.inner.updateMaintenanceSchedule(id, schedule));
    }
    public deleteMaintenanceSchedule(id: string): Promise<IOperationResult<void>> {
        return this.guard("changes", () => this.inner.deleteMaintenanceSchedule(id));
    }
    public saveRiskAssessment(assessment: Omit<IRiskAssessment, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IRiskAssessment>> {
        return this.guard("changes", () => this.inner.saveRiskAssessment(assessment));
    }
    public getAssets(filter?: IAssetFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IAsset>>> {
        return this.guardAny(["itam", "assets"], () => this.inner.getAssets(filter, options));
    }
    public getAsset(id: string): Promise<IOperationResult<IAsset>> {
        return this.guardAny(["itam", "assets"], () => this.inner.getAsset(id));
    }
    public createAsset(asset: Partial<IAsset>): Promise<IOperationResult<IAsset>> {
        return this.guardAny(["itam", "assets"], () => this.inner.createAsset(asset));
    }
    public updateAsset(id: string, asset: Partial<IAsset>): Promise<IOperationResult<IAsset>> {
        return this.guardAny(["itam", "assets"], () => this.inner.updateAsset(id, asset));
    }
    public deleteAsset(id: string): Promise<IOperationResult<void>> {
        return this.guardAny(["itam", "assets"], () => this.inner.deleteAsset(id));
    }
    public getAssetHistory(assetId: string): Promise<IOperationResult<IAssetHistory[]>> {
        return this.guardAny(["itam"], () => this.inner.getAssetHistory(assetId));
    }
    public createAssetHistory(history: Partial<IAssetHistory>): Promise<IOperationResult<IAssetHistory>> {
        return this.guardAny(["itam", "assets"], () => this.inner.createAssetHistory(history));
    }
    public getConfigurationItem(id: string): Promise<IOperationResult<IConfigurationItem>> {
        return this.guard("cmdb", () => this.inner.getConfigurationItem(id));
    }
    public createConfigurationItem(ci: Partial<IConfigurationItem>): Promise<IOperationResult<IConfigurationItem>> {
        return this.guard("cmdb", () => this.inner.createConfigurationItem(ci));
    }
    public updateConfigurationItem(id: string, ci: Partial<IConfigurationItem>): Promise<IOperationResult<IConfigurationItem>> {
        return this.guard("cmdb", () => this.inner.updateConfigurationItem(id, ci));
    }
    public getConfigurationItems(filter?: ICIFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IConfigurationItem>>> {
        return this.guard("cmdb", () => this.inner.getConfigurationItems(filter, options));
    }
    public searchConfigurationItems(searchText: string, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IConfigurationItem>>> {
        return this.guard("cmdb", () => this.inner.searchConfigurationItems(searchText, options));
    }
    public getConfigurationItemWithRelationships(id: string, maxDepth?: number): Promise<IOperationResult<ICIWithRelationships>> {
        return this.guard("cmdb", () => this.inner.getConfigurationItemWithRelationships(id, maxDepth));
    }
    public getCIRelationships(ciId: string): Promise<IOperationResult<ICIRelationship[]>> {
        return this.guard("cmdb", () => this.inner.getCIRelationships(ciId));
    }
    public getImpactPreview(ciIds: string[]): Promise<IOperationResult<IImpactPreview>> {
        return this.guard("cmdb", () => this.inner.getImpactPreview(ciIds));
    }
    public getTicketsForCI(ciId: string, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        return this.guard("cmdb", () => this.inner.getTicketsForCI(ciId, options));
    }
    public getChangesForCI(ciId: string, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IChangeRequest>>> {
        return this.guard("cmdb", () => this.inner.getChangesForCI(ciId, options));
    }
    public getSlaDefinitions(): Promise<IOperationResult<ISlaDefinition[]>> {
        return this.guard("tickets", () => this.inner.getSlaDefinitions());
    }
    public getSlaDefinitionForPriority(priority: string): Promise<IOperationResult<ISlaDefinition | null>> {
        return this.guard("tickets", () => this.inner.getSlaDefinitionForPriority(priority));
    }
    public getKBArticles(filter?: IKBArticleFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IKBArticle>>> {
        return this.guard("knowledge", () => this.inner.getKBArticles(filter, options));
    }
    public getKBArticle(id: string): Promise<IOperationResult<IKBArticle>> {
        return this.guard("knowledge", () => this.inner.getKBArticle(id));
    }
    public getKBCategories(): Promise<IOperationResult<IKBCategory[]>> {
        return this.guard("knowledge", () => this.inner.getKBCategories());
    }
    public createKBArticle(article: Partial<IKBArticle>): Promise<IOperationResult<IKBArticle>> {
        return this.guard("knowledge", () => this.inner.createKBArticle(article));
    }
    public updateKBArticle(id: string, article: Partial<IKBArticle>): Promise<IOperationResult<IKBArticle>> {
        return this.guard("knowledge", () => this.inner.updateKBArticle(id, article));
    }
    public deleteKBArticle(id: string): Promise<IOperationResult<void>> {
        return this.guard("knowledge", () => this.inner.deleteKBArticle(id));
    }
    public getProblems(filter?: IProblemFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IProblem>>> {
        return this.guard("problems", () => this.inner.getProblems(filter, options));
    }
    public getProblem(id: string): Promise<IOperationResult<IProblem>> {
        return this.guard("problems", () => this.inner.getProblem(id));
    }
    public createProblem(problem: Partial<IProblem>): Promise<IOperationResult<IProblem>> {
        return this.guard("problems", () => this.inner.createProblem(problem));
    }
    public updateProblem(id: string, problem: Partial<IProblem>): Promise<IOperationResult<IProblem>> {
        return this.guard("problems", () => this.inner.updateProblem(id, problem));
    }
    public deleteProblem(id: string): Promise<IOperationResult<void>> {
        return this.guard("problems", () => this.inner.deleteProblem(id));
    }
    public getStockrooms(): Promise<IOperationResult<IStockroom[]>> {
        return this.guardAny(["itam", "assets"], () => this.inner.getStockrooms());
    }
    public getIncidentTemplates(): Promise<IOperationResult<IIncidentTemplate[]>> {
        return this.guard("tickets", () => this.inner.getIncidentTemplates());
    }
    public createIncidentTemplate(template: Omit<IIncidentTemplate, "id" | "createdOn" | "modifiedOn" | "usageCount">): Promise<IOperationResult<IIncidentTemplate>> {
        return this.guard("tickets", () => this.inner.createIncidentTemplate(template));
    }
    public updateIncidentTemplate(template: IIncidentTemplate): Promise<IOperationResult<IIncidentTemplate>> {
        return this.guard("tickets", () => this.inner.updateIncidentTemplate(template));
    }
    public deleteIncidentTemplate(id: string): Promise<IOperationResult<void>> {
        return this.guard("tickets", () => this.inner.deleteIncidentTemplate(id));
    }
    public getPIR(ticketId: string): Promise<IOperationResult<IPostIncidentReview | null>> {
        return this.guard("tickets", () => this.inner.getPIR(ticketId));
    }
    public createPIR(pir: ICreatePIRRequest): Promise<IOperationResult<IPostIncidentReview>> {
        return this.guard("tickets", () => this.inner.createPIR(pir));
    }
    public updatePIR(id: string, pir: IUpdatePIRRequest): Promise<IOperationResult<IPostIncidentReview>> {
        return this.guard("tickets", () => this.inner.updatePIR(id, pir));
    }
    public getMajorIncidentCommunications(ticketId: string): Promise<IOperationResult<IMajorIncidentCommunication[]>> {
        return this.guard("tickets", () => this.inner.getMajorIncidentCommunications(ticketId));
    }
    public addMajorIncidentCommunication(comm: Omit<IMajorIncidentCommunication, "id" | "ticketNumber" | "sentDate" | "sentBy" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IMajorIncidentCommunication>> {
        return this.guard("tickets", () => this.inner.addMajorIncidentCommunication(comm));
    }
    public getRoutingRules(): Promise<IOperationResult<ICategoryRoutingRule[]>> {
        return this.guard("settings", () => this.inner.getRoutingRules());
    }
    public getCIAuditHistory(ciId: string): Promise<IOperationResult<ICIAuditEntry[]>> {
        return this.guard("cmdb", () => this.inner.getCIAuditHistory(ciId));
    }
    public createCIAuditEntry(entry: ICIAuditEntry): Promise<IOperationResult<ICIAuditEntry>> {
        return this.guard("cmdb", () => this.inner.createCIAuditEntry(entry));
    }
}
