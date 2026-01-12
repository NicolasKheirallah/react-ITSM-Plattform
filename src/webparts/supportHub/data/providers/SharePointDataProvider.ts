import { SPHttpClient } from "@microsoft/sp-http";
import { MSGraphClientFactory } from "@microsoft/sp-http";
import { ITicket, ITicketComment, ITicketAttachment, ITicketFilter, ICreateTicketRequest, IUpdateTicketRequest, ITicketActivityEntry, IAssignmentGroup, IServiceCatalogItem, IChangeRequest, IChangeApproval, IStandardChangeTemplate, IChangeFilter, ICreateChangeRequest, IUpdateChangeRequest, IConfigurationItem, ICIRelationship, ICIFilter, ICIWithRelationships, IImpactPreview, ISlaDefinition, ICurrentUser, IPagedResult, IQueryOptions, IOperationResult, IChangeConflict, IKBArticle, IKBArticleFilter, IKBCategory, IProblem, IProblemFilter, IAsset, IAssetFilter, IAssetHistory, IIncidentTemplate, IPostIncidentReview, IMajorIncidentCommunication, ICreatePIRRequest, IUpdatePIRRequest, IServiceCatalogCategory, IServiceCatalogItemInput, IServiceCatalogCategoryInput, IServiceCatalogCartItem, IServiceCatalogCartItemInput, IServiceCatalogApprovalProfile, IServiceCatalogApprovalProfileInput, IServiceCatalogApprovalRequest, IServiceCatalogApprovalRequestInput, IKBAttachment, IChangeTask, ICABMeeting, IBlackoutWindow, IRiskAssessment, IRiskAssessmentQuestion, IStockroom, IMaintenanceSchedule, IChangeAffectedItem, ICategoryRoutingRule, ICIAuditEntry, } from "../models";
import { IDataProvider, IDataProviderConfig } from "./IDataProvider";
import { BaseDataProvider } from "./BaseDataProvider";
import { SharePointBaseProvider, ISharePointProviderContext, } from "./sharepoint/SharePointBaseProvider";
import { TicketDataProvider } from "./sharepoint/TicketDataProvider";
import { IncidentManagementProvider } from "./sharepoint/IncidentManagementProvider";
import { ChangeManagementProvider } from "./sharepoint/ChangeManagementProvider";
import { ChangeTaskProvider } from "./sharepoint/ChangeTaskProvider";
import { CABManagementProvider } from "./sharepoint/CABManagementProvider";
import { ServiceCatalogProvider } from "./sharepoint/ServiceCatalogProvider";
import { AssetManagementProvider } from "./sharepoint/AssetManagementProvider";
import { CMDBProvider } from "./sharepoint/CMDBProvider";
import { KnowledgeBaseProvider } from "./sharepoint/KnowledgeBaseProvider";
import { ProblemManagementProvider } from "./sharepoint/ProblemManagementProvider";
import { SLAProvider } from "./sharepoint/SLAProvider";
import { MaintenanceProvider } from "./sharepoint/MaintenanceProvider";
export class SharePointDataProvider extends BaseDataProvider implements IDataProvider {
    private spHttpClient: SPHttpClient;
    private siteUrl: string;
    private msGraphClientFactory: MSGraphClientFactory;
    private baseProvider: SharePointBaseProvider;
    private ctx!: ISharePointProviderContext;
    private ticketProvider!: TicketDataProvider;
    private incidentProvider!: IncidentManagementProvider;
    private changeProvider!: ChangeManagementProvider;
    private changeTaskProvider!: ChangeTaskProvider;
    private cabProvider!: CABManagementProvider;
    private serviceCatalogProvider!: ServiceCatalogProvider;
    private assetProvider!: AssetManagementProvider;
    private cmdbProvider!: CMDBProvider;
    private kbProvider!: KnowledgeBaseProvider;
    private problemProvider!: ProblemManagementProvider;
    private slaProvider!: SLAProvider;
    private maintenanceProvider!: MaintenanceProvider;
    constructor(config: IDataProviderConfig) {
        super(config);
        this.spHttpClient = config.httpClient as SPHttpClient;
        this.siteUrl = config.siteUrl || "";
        this.msGraphClientFactory =
            config.msGraphClientFactory as MSGraphClientFactory;
        this.baseProvider = new SharePointBaseProvider(this.spHttpClient, this.siteUrl, this.msGraphClientFactory);
    }
    public async getGraphClient(): Promise<any> {
        return this.msGraphClientFactory.getClient("3");
    }
    public async initialize(): Promise<void> {
        if (!this.spHttpClient) {
            throw new Error("SPHttpClient is required for SharePoint Provider");
        }
        if (!this.siteUrl) {
            throw new Error("Site URL is required for SharePoint Provider");
        }
        this.ctx = this.baseProvider.getContext();
        this.ticketProvider = new TicketDataProvider(this.ctx);
        this.incidentProvider = new IncidentManagementProvider(this.ctx);
        this.changeProvider = new ChangeManagementProvider(this.ctx);
        this.changeTaskProvider = new ChangeTaskProvider(this.ctx);
        this.cabProvider = new CABManagementProvider(this.ctx);
        this.serviceCatalogProvider = new ServiceCatalogProvider(this.ctx);
        this.assetProvider = new AssetManagementProvider(this.ctx);
        this.cmdbProvider = new CMDBProvider(this.ctx);
        this.kbProvider = new KnowledgeBaseProvider(this.ctx);
        this.problemProvider = new ProblemManagementProvider(this.ctx);
        this.slaProvider = new SLAProvider(this.ctx);
        this.maintenanceProvider = new MaintenanceProvider(this.ctx);
        this._isInitialized = true;
    }
    public dispose(): void {
        this._isInitialized = false;
    }
    public async getCurrentUser(): Promise<ICurrentUser> {
        return this.baseProvider.getCurrentUser();
    }
    public async getAssignmentGroups(): Promise<IOperationResult<IAssignmentGroup[]>> {
        return this.baseProvider.getAssignmentGroups();
    }
    public async getAssignmentGroup(id: string): Promise<IOperationResult<IAssignmentGroup>> {
        return this.baseProvider.getAssignmentGroup(id);
    }
    public async getAssignmentGroupMembers(id: string): Promise<IOperationResult<ICurrentUser[]>> {
        return this.baseProvider.getAssignmentGroupMembers(id);
    }
    public async getRoutingRules(): Promise<IOperationResult<ICategoryRoutingRule[]>> {
        return this.baseProvider.getRoutingRules();
    }
    public async getTicket(id: string): Promise<IOperationResult<ITicket>> {
        return this.ticketProvider.getTicket(id);
    }
    public async getTickets(filter?: ITicketFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        return this.ticketProvider.getTickets(filter, options);
    }
    public async searchTickets(searchText: string): Promise<IOperationResult<ITicket[]>> {
        return this.ticketProvider.searchTickets(searchText);
    }
    public async getMyTickets(options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        return this.ticketProvider.getMyTickets(options);
    }
    public async getTeamQueue(groupIds: string[], filter?: ITicketFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicket>>> {
        return this.ticketProvider.getTeamQueue(groupIds, filter, options);
    }
    public async createTicket(request: ICreateTicketRequest): Promise<IOperationResult<ITicket>> {
        return this.ticketProvider.createTicket(request);
    }
    public async updateTicket(id: string, request: IUpdateTicketRequest): Promise<IOperationResult<ITicket>> {
        return this.ticketProvider.updateTicket(id, request);
    }
    public async deleteTicket(id: string): Promise<IOperationResult<void>> {
        return this.ticketProvider.deleteTicket(id);
    }
    public async getTicketComments(ticketId: string, includeWorkNotes?: boolean, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<ITicketComment>>> {
        return this.ticketProvider.getTicketComments(ticketId, includeWorkNotes, options);
    }
    public async addTicketComment(ticketId: string, content: string, isWorkNote: boolean): Promise<IOperationResult<ITicketComment>> {
        return this.ticketProvider.addTicketComment(ticketId, content, isWorkNote);
    }
    public async getTicketAttachments(ticketId: string): Promise<IOperationResult<ITicketAttachment[]>> {
        return this.ticketProvider.getTicketAttachments(ticketId);
    }
    public async uploadTicketAttachment(ticketId: string, file: File): Promise<IOperationResult<ITicketAttachment>> {
        return this.ticketProvider.uploadTicketAttachment(ticketId, file);
    }
    public async deleteTicketAttachment(ticketId: string, attachmentId: string): Promise<IOperationResult<void>> {
        return this.ticketProvider.deleteTicketAttachment(ticketId, attachmentId);
    }
    public async getTicketHistory(ticketId: string): Promise<IOperationResult<ITicketActivityEntry[]>> {
        return this.ticketProvider.getTicketHistory(ticketId);
    }
    public async getIncidentTemplates(): Promise<IOperationResult<IIncidentTemplate[]>> {
        return this.incidentProvider.getIncidentTemplates();
    }
    public async createIncidentTemplate(template: Omit<IIncidentTemplate, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IIncidentTemplate>> {
        return this.incidentProvider.createIncidentTemplate(template);
    }
    public async updateIncidentTemplate(template: IIncidentTemplate): Promise<IOperationResult<IIncidentTemplate>> {
        return this.incidentProvider.updateIncidentTemplate(template);
    }
    public async deleteIncidentTemplate(id: string): Promise<IOperationResult<void>> {
        return this.incidentProvider.deleteIncidentTemplate(id);
    }
    public async getPIR(ticketId: string): Promise<IOperationResult<IPostIncidentReview | null>> {
        return this.incidentProvider.getPIR(ticketId);
    }
    public async createPIR(request: ICreatePIRRequest): Promise<IOperationResult<IPostIncidentReview>> {
        return this.incidentProvider.createPIR(request);
    }
    public async updatePIR(id: string, request: IUpdatePIRRequest): Promise<IOperationResult<IPostIncidentReview>> {
        return this.incidentProvider.updatePIR(id, request);
    }
    public async getMajorIncidentCommunications(ticketId: string): Promise<IOperationResult<IMajorIncidentCommunication[]>> {
        return this.incidentProvider.getMajorIncidentCommunications(ticketId);
    }
    public async addMajorIncidentCommunication(comm: Omit<IMajorIncidentCommunication, "id" | "sentOn">): Promise<IOperationResult<IMajorIncidentCommunication>> {
        return this.incidentProvider.addMajorIncidentCommunication(comm);
    }
    public async getChangeRequest(id: string): Promise<IOperationResult<IChangeRequest>> {
        return this.changeProvider.getChangeRequest(id);
    }
    public async getChangeRequests(filter?: IChangeFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IChangeRequest>>> {
        return this.changeProvider.getChangeRequests(filter, options);
    }
    public async getChangeCalendar(startDate: Date, endDate: Date): Promise<IOperationResult<IChangeRequest[]>> {
        return this.changeProvider.getChangeCalendar(startDate, endDate);
    }
    public async createChangeRequest(req: ICreateChangeRequest): Promise<IOperationResult<IChangeRequest>> {
        return this.changeProvider.createChangeRequest(req);
    }
    public async updateChangeRequest(id: string, req: IUpdateChangeRequest): Promise<IOperationResult<IChangeRequest>> {
        return this.changeProvider.updateChangeRequest(id, req);
    }
    public async submitForApproval(id: string): Promise<IOperationResult<IChangeRequest>> {
        return this.changeProvider.submitForApproval(id);
    }
    public async recordApproval(id: string, approved: boolean, comments?: string): Promise<IOperationResult<IChangeApproval>> {
        return this.changeProvider.recordApproval(id, approved, comments);
    }
    public async getStandardChangeTemplates(): Promise<IOperationResult<IStandardChangeTemplate[]>> {
        return this.changeProvider.getStandardChangeTemplates();
    }
    public async createChangeFromTemplate(templateId: string): Promise<IOperationResult<IChangeRequest>> {
        return this.changeProvider.createChangeFromTemplate(templateId);
    }
    public async getChangeApprovals(changeId: string): Promise<IChangeApproval[]> {
        return this.changeProvider.getChangeApprovals(changeId);
    }
    public async getChangeTasks(changeId: string): Promise<IOperationResult<IChangeTask[]>> {
        return this.changeTaskProvider.getChangeTasks(changeId);
    }
    public async createChangeTask(task: Omit<IChangeTask, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IChangeTask>> {
        return this.changeTaskProvider.createChangeTask(task);
    }
    public async updateChangeTask(id: string, task: Partial<IChangeTask>): Promise<IOperationResult<IChangeTask>> {
        return this.changeTaskProvider.updateChangeTask(id, task);
    }
    public async deleteChangeTask(id: string): Promise<IOperationResult<void>> {
        return this.changeTaskProvider.deleteChangeTask(id);
    }
    public async getCABMeetings(startDate: Date, endDate: Date): Promise<IOperationResult<ICABMeeting[]>> {
        return this.cabProvider.getCABMeetings(startDate, endDate);
    }
    public async getCABMeeting(id: string): Promise<IOperationResult<ICABMeeting>> {
        return this.cabProvider.getCABMeeting(id);
    }
    public async createCABMeeting(meeting: Omit<ICABMeeting, "id" | "createdOn" | "modifiedOn" | "agendaItems">): Promise<IOperationResult<ICABMeeting>> {
        return this.cabProvider.createCABMeeting(meeting);
    }
    public async updateCABMeeting(id: string, meeting: Partial<ICABMeeting>): Promise<IOperationResult<ICABMeeting>> {
        return this.cabProvider.updateCABMeeting(id, meeting);
    }
    public async addChangeToCABMeeting(meetingId: string, changeId: string): Promise<IOperationResult<void>> {
        return this.cabProvider.addChangeToCABMeeting(meetingId, changeId);
    }
    public async removeChangeFromCABMeeting(meetingId: string, changeId: string): Promise<IOperationResult<void>> {
        return this.cabProvider.removeChangeFromCABMeeting(meetingId, changeId);
    }
    public async getBlackoutWindows(activeOnly?: boolean): Promise<IOperationResult<IBlackoutWindow[]>> {
        return this.cabProvider.getBlackoutWindows(activeOnly);
    }
    public async checkBlackoutConflict(startDate: Date, endDate: Date, serviceIds?: string[]): Promise<IOperationResult<IBlackoutWindow[]>> {
        return this.cabProvider.checkBlackoutConflict(startDate, endDate, serviceIds);
    }
    public async createBlackoutWindow(window: Omit<IBlackoutWindow, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IBlackoutWindow>> {
        return this.cabProvider.createBlackoutWindow(window);
    }
    public async updateBlackoutWindow(id: string, window: Partial<IBlackoutWindow>): Promise<IOperationResult<IBlackoutWindow>> {
        return this.cabProvider.updateBlackoutWindow(id, window);
    }
    public async deleteBlackoutWindow(id: string): Promise<IOperationResult<void>> {
        return this.cabProvider.deleteBlackoutWindow(id);
    }
    public async getChangeAffectedItems(changeId: string): Promise<IOperationResult<IChangeAffectedItem[]>> {
        return this.cabProvider.getChangeAffectedItems(changeId);
    }
    public async addChangeAffectedItem(changeId: string, ciId: string): Promise<IOperationResult<IChangeAffectedItem>> {
        return this.cabProvider.addChangeAffectedItem(changeId, ciId);
    }
    public async removeChangeAffectedItem(id: string): Promise<IOperationResult<void>> {
        return this.cabProvider.removeChangeAffectedItem(id);
    }
    public async detectChangeConflicts(changeId: string, plannedStartDate: Date, plannedEndDate: Date, affectedCIIds: string[]): Promise<IOperationResult<IChangeConflict[]>> {
        return this.cabProvider.detectChangeConflicts(changeId, plannedStartDate, plannedEndDate, affectedCIIds);
    }
    public async getServiceCatalogItems(): Promise<IOperationResult<IServiceCatalogItem[]>> {
        return this.serviceCatalogProvider.getServiceCatalogItems();
    }
    public async getServiceCatalogItem(id: string): Promise<IOperationResult<IServiceCatalogItem>> {
        return this.serviceCatalogProvider.getServiceCatalogItem(id);
    }
    public async createServiceCatalogItem(item: IServiceCatalogItemInput): Promise<IOperationResult<IServiceCatalogItem>> {
        return this.serviceCatalogProvider.createServiceCatalogItem(item);
    }
    public async updateServiceCatalogItem(item: IServiceCatalogItem): Promise<IOperationResult<IServiceCatalogItem>> {
        return this.serviceCatalogProvider.updateServiceCatalogItem(item);
    }
    public async deleteServiceCatalogItem(id: string): Promise<IOperationResult<void>> {
        return this.serviceCatalogProvider.deleteServiceCatalogItem(id);
    }
    public async createServiceCatalogCategory(category: IServiceCatalogCategoryInput): Promise<IOperationResult<IServiceCatalogCategory>> {
        return this.serviceCatalogProvider.createServiceCatalogCategory(category);
    }
    public async updateServiceCatalogCategory(category: IServiceCatalogCategory): Promise<IOperationResult<IServiceCatalogCategory>> {
        return this.serviceCatalogProvider.updateServiceCatalogCategory(category);
    }
    public async deleteServiceCatalogCategory(id: string): Promise<IOperationResult<void>> {
        return this.serviceCatalogProvider.deleteServiceCatalogCategory(id);
    }
    public async getServiceCatalogApprovalProfiles(): Promise<IOperationResult<IServiceCatalogApprovalProfile[]>> {
        return this.serviceCatalogProvider.getServiceCatalogApprovalProfiles();
    }
    public async createServiceCatalogApprovalProfile(profile: IServiceCatalogApprovalProfileInput): Promise<IOperationResult<IServiceCatalogApprovalProfile>> {
        return this.serviceCatalogProvider.createServiceCatalogApprovalProfile(profile);
    }
    public async updateServiceCatalogApprovalProfile(profile: IServiceCatalogApprovalProfile): Promise<IOperationResult<IServiceCatalogApprovalProfile>> {
        return this.serviceCatalogProvider.updateServiceCatalogApprovalProfile(profile);
    }
    public async deleteServiceCatalogApprovalProfile(id: string): Promise<IOperationResult<void>> {
        return this.serviceCatalogProvider.deleteServiceCatalogApprovalProfile(id);
    }
    public async getServiceCatalogApprovalRequests(ticketId: string): Promise<IOperationResult<IServiceCatalogApprovalRequest[]>> {
        return this.serviceCatalogProvider.getServiceCatalogApprovalRequests(ticketId);
    }
    public async createServiceCatalogApprovalRequest(request: IServiceCatalogApprovalRequestInput): Promise<IOperationResult<IServiceCatalogApprovalRequest>> {
        return this.serviceCatalogProvider.createServiceCatalogApprovalRequest(request);
    }
    public async updateServiceCatalogApprovalRequest(request: IServiceCatalogApprovalRequest): Promise<IOperationResult<IServiceCatalogApprovalRequest>> {
        return this.serviceCatalogProvider.updateServiceCatalogApprovalRequest(request);
    }
    public async getAssets(filter?: IAssetFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IAsset>>> {
        return this.assetProvider.getAssets(filter, options);
    }
    public async getAsset(id: string): Promise<IOperationResult<IAsset>> {
        return this.assetProvider.getAsset(id);
    }
    public async createAsset(asset: Partial<IAsset>): Promise<IOperationResult<IAsset>> {
        return this.assetProvider.createAsset(asset);
    }
    public async updateAsset(id: string, asset: Partial<IAsset>): Promise<IOperationResult<IAsset>> {
        return this.assetProvider.updateAsset(id, asset);
    }
    public async deleteAsset(id: string): Promise<IOperationResult<void>> {
        return this.assetProvider.deleteAsset(id);
    }
    public async getAssetHistory(assetId: string): Promise<IOperationResult<IAssetHistory[]>> {
        return this.assetProvider.getAssetHistory(assetId);
    }
    public async createAssetHistory(history: Partial<IAssetHistory>): Promise<IOperationResult<IAssetHistory>> {
        return this.assetProvider.createAssetHistory(history);
    }
    public async getStockrooms(): Promise<IOperationResult<IStockroom[]>> {
        return this.assetProvider.getStockrooms();
    }
    public async getConfigurationItems(filter?: ICIFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IConfigurationItem>>> {
        return this.cmdbProvider.getConfigurationItems(filter, options);
    }
    public async getConfigurationItem(id: string): Promise<IOperationResult<IConfigurationItem>> {
        return this.cmdbProvider.getConfigurationItem(id);
    }
    public async createConfigurationItem(ci: Partial<IConfigurationItem>): Promise<IOperationResult<IConfigurationItem>> {
        return this.cmdbProvider.createConfigurationItem(ci);
    }
    public async updateConfigurationItem(id: string, ci: Partial<IConfigurationItem>): Promise<IOperationResult<IConfigurationItem>> {
        return this.cmdbProvider.updateConfigurationItem(id, ci);
    }
    public async searchConfigurationItems(text: string): Promise<IOperationResult<IPagedResult<IConfigurationItem>>> {
        return this.cmdbProvider.searchConfigurationItems(text);
    }
    public async getConfigurationItemWithRelationships(id: string): Promise<IOperationResult<ICIWithRelationships>> {
        return this.cmdbProvider.getConfigurationItemWithRelationships(id);
    }
    public async getCIRelationships(id: string): Promise<IOperationResult<ICIRelationship[]>> {
        return this.cmdbProvider.getCIRelationships(id);
    }
    public async getImpactPreview(ids: string[]): Promise<IOperationResult<IImpactPreview>> {
        return this.cmdbProvider.getImpactPreview(ids);
    }
    public async getTicketsForCI(id: string): Promise<IOperationResult<IPagedResult<ITicket>>> {
        return this.cmdbProvider.getTicketsForCI(id);
    }
    public async getChangesForCI(id: string): Promise<IOperationResult<IPagedResult<IChangeRequest>>> {
        return this.cmdbProvider.getChangesForCI(id);
    }
    public async getKBArticles(filter?: IKBArticleFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IKBArticle>>> {
        return this.kbProvider.getKBArticles(filter, options);
    }
    public async getKBArticle(id: string): Promise<IOperationResult<IKBArticle>> {
        return this.kbProvider.getKBArticle(id);
    }
    public async getKBCategories(): Promise<IOperationResult<IKBCategory[]>> {
        return this.kbProvider.getKBCategories();
    }
    public async getServiceCatalogCategories(): Promise<IOperationResult<IServiceCatalogCategory[]>> {
        return this.serviceCatalogProvider.getServiceCatalogCategories();
    }
    public async createKBArticle(article: Partial<IKBArticle>): Promise<IOperationResult<IKBArticle>> {
        return this.kbProvider.createKBArticle(article);
    }
    public async updateKBArticle(id: string, article: Partial<IKBArticle>): Promise<IOperationResult<IKBArticle>> {
        return this.kbProvider.updateKBArticle(id, article);
    }
    public async deleteKBArticle(id: string): Promise<IOperationResult<void>> {
        return this.kbProvider.deleteKBArticle(id);
    }
    public async getProblems(filter?: IProblemFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IProblem>>> {
        return this.problemProvider.getProblems(filter, options);
    }
    public async getProblem(id: string): Promise<IOperationResult<IProblem>> {
        return this.problemProvider.getProblem(id);
    }
    public async createProblem(problem: Partial<IProblem>): Promise<IOperationResult<IProblem>> {
        return this.problemProvider.createProblem(problem);
    }
    public async updateProblem(id: string, problem: Partial<IProblem>): Promise<IOperationResult<IProblem>> {
        return this.problemProvider.updateProblem(id, problem);
    }
    public async deleteProblem(id: string): Promise<IOperationResult<void>> {
        return this.problemProvider.deleteProblem(id);
    }
    public async getSlaDefinitions(): Promise<IOperationResult<ISlaDefinition[]>> {
        return this.slaProvider.getSlaDefinitions();
    }
    public async getSlaDefinitionForPriority(priority: string): Promise<IOperationResult<ISlaDefinition | null>> {
        return this.slaProvider.getSlaDefinitionForPriority(priority);
    }
    public async getMaintenanceSchedules(ciId?: string): Promise<IOperationResult<IMaintenanceSchedule[]>> {
        return this.maintenanceProvider.getMaintenanceSchedules(ciId);
    }
    public async createMaintenanceSchedule(schedule: Omit<IMaintenanceSchedule, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IMaintenanceSchedule>> {
        return this.maintenanceProvider.createMaintenanceSchedule(schedule);
    }
    public async updateMaintenanceSchedule(id: string, schedule: Partial<IMaintenanceSchedule>): Promise<IOperationResult<IMaintenanceSchedule>> {
        return this.maintenanceProvider.updateMaintenanceSchedule(id, schedule);
    }
    public async deleteMaintenanceSchedule(id: string): Promise<IOperationResult<void>> {
        return this.maintenanceProvider.deleteMaintenanceSchedule(id);
    }
    public async getRiskAssessment(changeId: string): Promise<IOperationResult<IRiskAssessment | null>> {
        return this.maintenanceProvider.getRiskAssessment(changeId);
    }
    public async saveRiskAssessment(assessment: Omit<IRiskAssessment, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IRiskAssessment>> {
        return this.maintenanceProvider.saveRiskAssessment(assessment);
    }
    public async getRiskAssessmentQuestions(): Promise<IOperationResult<IRiskAssessmentQuestion[]>> {
        return this.maintenanceProvider.getRiskAssessmentQuestions();
    }
    public async getCIAuditHistory(ciId: string): Promise<IOperationResult<ICIAuditEntry[]>> {
        return this.cmdbProvider.getCIAuditHistory(ciId);
    }
    public async createCIAuditEntry(entry: ICIAuditEntry): Promise<IOperationResult<ICIAuditEntry>> {
        return this.cmdbProvider.createCIAuditEntry(entry);
    }
}
