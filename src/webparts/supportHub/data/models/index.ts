export interface IBaseEntity {
    id: string;
    createdOn: string;
    modifiedOn: string;
    createdBy?: IUserReference;
    modifiedBy?: IUserReference;
}
export interface IUserReference {
    id: string;
    displayName: string;
    email: string;
    avatarUrl?: string;
}
export interface IPagedResult<T> {
    items: T[];
    totalCount: number;
    hasMore: boolean;
    nextPageToken?: string;
}
export interface IQueryOptions {
    pageSize?: number;
    pageToken?: string;
    orderBy?: string;
    orderDirection?: "asc" | "desc";
}
export enum TicketType {
    Incident = "incident",
    Request = "request"
}
export enum TicketStatus {
    New = "new",
    InProgress = "in_progress",
    OnHold = "on_hold",
    WaitingForCustomer = "waiting_for_customer",
    Resolved = "resolved",
    Closed = "closed",
    Cancelled = "cancelled"
}
export enum TicketPriority {
    Critical = "critical",
    High = "high",
    Medium = "medium",
    Low = "low"
}
export enum MajorIncidentStatus {
    Declared = "declared",
    Investigating = "investigating",
    Identified = "identified",
    Monitoring = "monitoring",
    Resolved = "resolved",
    PIRPending = "pir_pending",
    Closed = "closed"
}
export enum PIRStatus {
    NotStarted = "not_started",
    InProgress = "in_progress",
    PendingReview = "pending_review",
    Approved = "approved",
    Published = "published"
}
export interface ITicketActivityEntry {
    id: string;
    type: "system" | "status" | "assignment" | "comment" | "approval";
    title: string;
    timestamp: string;
    content?: string;
    isWorkNote?: boolean;
    author?: IUserReference;
    meta?: Record<string, unknown>;
}
export interface ITicket extends IBaseEntity {
    ticketNumber: string;
    type: TicketType;
    subject: string;
    description: string;
    status: TicketStatus;
    priority: TicketPriority;
    category: string;
    subcategory?: string;
    assignmentGroupId?: string;
    assignmentGroupName?: string;
    assignedToId?: string;
    assignedTo?: IUserReference;
    requesterId: string;
    requester: IUserReference;
    slaResponseDue?: string;
    slaResolutionDue?: string;
    slaResponseMet?: boolean;
    slaResolutionMet?: boolean;
    firstResponseOn?: string;
    resolvedOn?: string;
    linkedCIIds?: string[];
    serviceCatalogItemId?: string;
    requestVariables?: Record<string, unknown>;
    onHoldStart?: string;
    totalOnHoldTime?: number;
    parentTicketId?: string;
    parentTicketNumber?: string;
    childTicketIds?: string[];
    isChildTicket?: boolean;
    isMajorIncident?: boolean;
    majorIncidentStatus?: MajorIncidentStatus;
    impactedServices?: string[];
    affectedUserCount?: number;
    incidentCommanderId?: string;
    incidentCommander?: IUserReference;
    communicationLeadId?: string;
    communicationLead?: IUserReference;
    mimDeclaredOn?: string;
    mimResolvedOn?: string;
    pirRequired?: boolean;
    pirStatus?: PIRStatus;
    pirDueDate?: string;
    pirId?: string;
    previousStatus?: TicketStatus;
    stateChangedOn?: string;
    stateChangedBy?: string;
    reopenCount?: number;
    lastReopenedOn?: string;
    originalResolvedOn?: string;
    reopenReason?: string;
    templateId?: string;
    templateName?: string;
    lastActivityOn?: string;
    autoCloseWarningNotified?: boolean;
    activityHistory?: ITicketActivityEntry[];
    slaStatus?: SlaStatus;
    commentCount?: number;
    attachmentCount?: number;
    childTicketCount?: number;
}
export interface ITicketComment extends IBaseEntity {
    ticketId: string;
    content: string;
    isWorkNote: boolean;
    author: IUserReference;
}
export interface ITicketAttachment extends IBaseEntity {
    ticketId: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    url: string;
    uploadedBy: IUserReference;
}
export interface ITicketFilter {
    status?: TicketStatus[];
    priority?: TicketPriority[];
    type?: TicketType[];
    category?: string;
    assignmentGroupId?: string;
    assignedToId?: string;
    requesterId?: string;
    slaStatus?: SlaStatus[];
    searchText?: string;
    createdAfter?: string;
    createdBefore?: string;
    ids?: string[];
    isMajorIncident?: boolean;
    parentTicketId?: string;
    pirRequired?: boolean;
    pirStatus?: PIRStatus;
    linkedCIId?: string;
}
export interface ICreateTicketRequest {
    type: TicketType;
    subject: string;
    description: string;
    priority: TicketPriority;
    category: string;
    subcategory?: string;
    assignmentGroupId?: string;
    status?: TicketStatus;
    linkedCIIds?: string[];
    serviceCatalogItemId?: string;
    templateId?: string;
    parentTicketId?: string;
    requesterId?: string;
    requestVariables?: Record<string, any>;
}
export interface IUpdateTicketRequest {
    subject?: string;
    description?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    category?: string;
    subcategory?: string;
    assignmentGroupId?: string;
    assignedToId?: string;
    linkedCIIds?: string[];
    requestVariables?: Record<string, unknown>;
    activityEntry?: ITicketActivityEntry;
    isMajorIncident?: boolean;
    majorIncidentStatus?: MajorIncidentStatus;
    incidentCommanderId?: string;
    communicationLeadId?: string;
    impactedServices?: string[];
    affectedUserCount?: number;
    pirRequired?: boolean;
    pirStatus?: PIRStatus;
    pirDueDate?: string;
    parentTicketId?: string;
    reopenReason?: string;
}
export interface IIncidentTemplate extends IBaseEntity {
    name: string;
    description: string;
    category: string;
    subcategory?: string;
    priority: TicketPriority;
    defaultAssignmentGroupId?: string;
    defaultAssignmentGroupName?: string;
    subjectTemplate: string;
    descriptionTemplate: string;
    tags?: string[];
    iconName: string;
    color?: string;
    isActive: boolean;
    sortOrder: number;
    usageCount: number;
}
export interface ICreateTemplateRequest {
    name: string;
    description: string;
    category: string;
    subcategory?: string;
    priority: TicketPriority;
    defaultAssignmentGroupId?: string;
    subjectTemplate: string;
    descriptionTemplate: string;
    tags?: string[];
    iconName?: string;
    color?: string;
}
export interface IPIRActionItem {
    id: string;
    description: string;
    assigneeId?: string;
    assigneeName?: string;
    dueDate?: string;
    status: "pending" | "in_progress" | "completed";
    completedOn?: string;
}
export interface IPIRTimelineEvent {
    timestamp: string;
    description: string;
    eventType: "detection" | "escalation" | "investigation" | "mitigation" | "resolution" | "communication" | "other";
}
export interface IPostIncidentReview extends IBaseEntity {
    title: string;
    ticketId: string;
    ticketNumber: string;
    status: PIRStatus;
    dueDate: string;
    leadInvestigatorId?: string;
    leadInvestigator?: IUserReference;
    timelineOfEvents: IPIRTimelineEvent[];
    rootCause: string;
    impactSummary: string;
    affectedUserCount?: number;
    downtime?: number;
    whatWorkedWell: string;
    areasForImprovement: string;
    lessonsLearned: string;
    preventionMeasures: string;
    actionItems: IPIRActionItem[];
    reviewedById?: string;
    reviewedBy?: IUserReference;
    reviewedOn?: string;
    publishedOn?: string;
}
export interface ICreatePIRRequest {
    ticketId: string;
    dueDate: string;
    leadInvestigatorId?: string;
}
export interface IUpdatePIRRequest {
    status?: PIRStatus;
    dueDate?: string;
    leadInvestigatorId?: string;
    timelineOfEvents?: IPIRTimelineEvent[];
    rootCause?: string;
    impactSummary?: string;
    whatWorkedWell?: string;
    areasForImprovement?: string;
    lessonsLearned?: string;
    preventionMeasures?: string;
    actionItems?: IPIRActionItem[];
}
export type CommunicationType = "status_update" | "stakeholder" | "all_hands" | "resolution";
export type CommunicationChannel = "email" | "teams" | "both";
export type CommunicationStatus = "draft" | "scheduled" | "sent" | "failed";
export interface IMajorIncidentCommunication extends IBaseEntity {
    ticketId: string;
    ticketNumber: string;
    communicationType: CommunicationType;
    subject: string;
    body: string;
    channel: CommunicationChannel;
    status: CommunicationStatus;
    recipientGroups?: string[];
    recipientUsers?: string[];
    recipientCount?: number;
    scheduledFor?: string;
    sentOn?: string;
    sentById?: string;
    sentBy?: IUserReference;
    errorMessage?: string;
}
export interface ISendCommunicationRequest {
    ticketId: string;
    communicationType: CommunicationType;
    subject: string;
    body: string;
    channel: CommunicationChannel;
    recipientGroups?: string[];
    recipientUsers?: string[];
    scheduledFor?: string;
}
export const VALID_STATE_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
    [TicketStatus.New]: [TicketStatus.InProgress, TicketStatus.Cancelled],
    [TicketStatus.InProgress]: [
        TicketStatus.OnHold,
        TicketStatus.WaitingForCustomer,
        TicketStatus.Resolved,
        TicketStatus.Cancelled,
    ],
    [TicketStatus.OnHold]: [TicketStatus.InProgress, TicketStatus.Cancelled],
    [TicketStatus.WaitingForCustomer]: [
        TicketStatus.InProgress,
        TicketStatus.Resolved,
        TicketStatus.Cancelled,
    ],
    [TicketStatus.Resolved]: [TicketStatus.Closed, TicketStatus.InProgress],
    [TicketStatus.Closed]: [],
    [TicketStatus.Cancelled]: [],
};
export interface ICategoryRoutingRule {
    id: string;
    category: string;
    subcategory?: string;
    assignmentGroupId: string;
    assignmentGroupName?: string;
    sortOrder?: number;
    isActive: boolean;
}
export interface IReopenPolicy {
    maxReopens: number;
    reopenWindowDays: number;
    notifyOnMaxReopens: boolean;
    createProblemOnMaxReopens: boolean;
    requireReopenReason: boolean;
}
export const DEFAULT_REOPEN_POLICY: IReopenPolicy = {
    maxReopens: 3,
    reopenWindowDays: 7,
    notifyOnMaxReopens: true,
    createProblemOnMaxReopens: true,
    requireReopenReason: true,
};
export interface IAssignmentGroup extends IBaseEntity {
    name: string;
    description?: string;
    email?: string;
    managerId?: string;
    manager?: IUserReference;
    memberIds?: string[];
    isActive: boolean;
}
export interface IServiceCatalogItemConfig {
    description?: string;
    shortDescription?: string;
    descriptions?: Record<string, string>;
    category?: string;
    subcategory?: string;
    iconName?: string;
    color?: string;
    defaultPriority?: TicketPriority;
    defaultAssignmentGroupId?: string;
    estimatedDeliveryDays?: number;
    isActive?: boolean;
    status?: "draft" | "published" | "archived";
    version?: number;
    featured?: boolean;
    tags?: string[];
    requiresApproval?: boolean;
    approvalGroupId?: string;
    approvalProfileId?: string;
    approvalFlowUrl?: string;
    approvalFlowMode?: "single" | "multi";
    approvalFlowUrls?: string[];
    allowAttachments?: boolean;
    allowMultiple?: boolean;
    slaLabel?: string;
    isTemplate?: boolean;
    templateCategory?: string;
    price?: number;
    cost?: number;
    currency?: string;
    isBundle?: boolean;
    bundledItems?: string[];
    requestCount?: number;
    formSchema?: Record<string, unknown> | string;
    deliveryTime?: string;
    accessGroupId?: string;
}
export interface IServiceCatalogCategoryConfig {
    description?: string;
    descriptions?: Record<string, string>;
    iconName?: string;
    color?: string;
    sortOrder?: number;
    parentCategoryId?: string;
    isActive?: boolean;
}
export interface IServiceCatalogItem extends IBaseEntity {
    name: string;
    description: string;
    shortDescription?: string;
    descriptions?: Record<string, string>;
    category: string;
    subcategory?: string;
    iconName?: string;
    color?: string;
    defaultPriority: TicketPriority;
    defaultAssignmentGroupId?: string;
    estimatedDeliveryDays?: number;
    isActive: boolean;
    status?: "draft" | "published" | "archived";
    version?: number;
    featured?: boolean;
    tags?: string[];
    requiresApproval?: boolean;
    approvalGroupId?: string;
    approvalProfileId?: string;
    approvalFlowUrl?: string;
    approvalFlowMode?: "single" | "multi";
    approvalFlowUrls?: string[];
    allowAttachments?: boolean;
    allowMultiple?: boolean;
    slaLabel?: string;
    isTemplate?: boolean;
    templateCategory?: string;
    formFields?: IFormFieldDefinition[];
    price?: number;
    cost?: number;
    currency?: string;
    isBundle?: boolean;
    bundledItems?: string[];
    requestCount?: number;
    formSchema?: string;
    deliveryTime?: string;
    configJson?: string;
    config?: IServiceCatalogItemConfig;
    accessGroupId?: string;
}
export interface IServiceCatalogCategory extends IBaseEntity {
    name: string;
    description: string;
    descriptions?: Record<string, string>;
    iconName?: string;
    color?: string;
    sortOrder: number;
    parentCategoryId?: string;
    isActive: boolean;
    configJson?: string;
    config?: IServiceCatalogCategoryConfig;
}
export interface IServiceCatalogCartItem extends IBaseEntity {
    userId: string;
    catalogItemId: string;
    catalogItemName: string;
    formData?: Record<string, unknown>;
    isReady?: boolean;
    attachmentNames?: string[];
}
export interface IServiceCatalogApprovalProfile extends IBaseEntity {
    name: string;
    description?: string;
    isActive: boolean;
    approvalGroupId?: string;
    approvalFlowMode?: "single" | "multi";
    approvalFlowUrls?: string[];
}
export interface IServiceCatalogApprovalRequest extends IBaseEntity {
    ticketId: string;
    catalogItemId: string;
    catalogItemName?: string;
    flowUrl: string;
    flowMode?: "single" | "multi";
    status: "pending" | "sent" | "failed";
    responseCode?: number;
    errorMessage?: string;
    requestedBy?: string;
    requestedOn?: string;
    correlationId?: string;
}
export type IServiceCatalogCartItemInput = Omit<IServiceCatalogCartItem, "id" | "createdOn" | "modifiedOn" | "createdBy" | "modifiedBy">;
export type IServiceCatalogApprovalProfileInput = Omit<IServiceCatalogApprovalProfile, "id" | "createdOn" | "modifiedOn" | "createdBy" | "modifiedBy">;
export type IServiceCatalogApprovalRequestInput = Omit<IServiceCatalogApprovalRequest, "id" | "createdOn" | "modifiedOn" | "createdBy" | "modifiedBy">;
export type IServiceCatalogItemInput = Omit<IServiceCatalogItem, "id" | "createdOn" | "modifiedOn" | "createdBy" | "modifiedBy">;
export type IServiceCatalogCategoryInput = Omit<IServiceCatalogCategory, "id" | "createdOn" | "modifiedOn" | "createdBy" | "modifiedBy">;
export interface IFormFieldDefinition {
    name: string;
    label: string;
    type: "text" | "textarea" | "dropdown" | "checkbox" | "date" | "user" | "number";
    required: boolean;
    options?: string[];
    defaultValue?: string;
    helpText?: string;
    placeholder?: string;
    showWhenField?: string;
    showWhenValue?: string;
}
export enum ChangeType {
    Standard = "standard",
    Normal = "normal",
    Emergency = "emergency"
}
export enum ChangeStatus {
    New = "new",
    Assess = "assess",
    Authorize = "authorize",
    Scheduled = "scheduled",
    Implement = "implement",
    Review = "review",
    Closed = "closed",
    Cancelled = "cancelled"
}
export enum RiskLevel {
    Low = "low",
    Medium = "medium",
    High = "high"
}
export interface IRiskAssessmentQuestion {
    id: string;
    text: string;
    category: "impact" | "complexity" | "probability";
    weight: number;
    options: {
        text: string;
        value: number;
    }[];
}
export interface IChangeRequest extends IBaseEntity {
    changeNumber: string;
    type: ChangeType;
    subject: string;
    description: string;
    status: ChangeStatus;
    riskLevel: RiskLevel;
    requesterId: string;
    requester: IUserReference;
    assignmentGroupId?: string;
    assignmentGroupName?: string;
    assignedToId?: string;
    assignedTo?: IUserReference;
    affectedServiceId?: string;
    affectedServiceName?: string;
    affectedCIIds?: string[];
    plannedStartDate?: string;
    plannedEndDate?: string;
    actualStartDate?: string;
    actualEndDate?: string;
    implementationPlan: string;
    backoutPlan: string;
    testPlan: string;
    outageRequired: boolean;
    outageStartTime?: string;
    outageEndTime?: string;
    approvals?: IChangeApproval[];
    standardChangeTemplateId?: string;
    postImplementationReview?: string;
    postImplementationReviewDue?: string;
    cabMeetingId?: string;
    riskAssessmentId?: string;
    cabApprovalRequired?: boolean;
    blackoutWindowOverlap?: boolean;
}
export interface IChangeApproval extends IBaseEntity {
    changeRequestId: string;
    approverId: string;
    approver: IUserReference;
    status: "pending" | "approved" | "rejected";
    comments?: string;
    respondedOn?: string;
    approvalType: "cab" | "emergency" | "manager";
}
export interface IStandardChangeTemplate extends IBaseEntity {
    name: string;
    description: string;
    category: string;
    implementationPlan: string;
    backoutPlan: string;
    testPlan?: string;
    riskLevel: RiskLevel;
    defaultAssignmentGroupId?: string;
    affectedCIIds?: string[];
    isActive: boolean;
}
export interface IChangeFilter {
    status?: ChangeStatus[];
    type?: ChangeType[];
    riskLevel?: RiskLevel[];
    assignmentGroupId?: string;
    assignedToId?: string;
    requesterId?: string;
    affectedCIId?: string;
    plannedStartAfter?: string;
    plannedStartBefore?: string;
    searchText?: string;
}
export interface ICreateChangeRequest {
    type: ChangeType;
    status?: ChangeStatus;
    subject: string;
    description: string;
    riskLevel: RiskLevel;
    affectedServiceId?: string;
    affectedCIIds?: string[];
    plannedStartDate?: string;
    plannedEndDate?: string;
    implementationPlan: string;
    backoutPlan: string;
    testPlan: string;
    outageRequired?: boolean;
    outageStartTime?: string;
    outageEndTime?: string;
    assignmentGroupId?: string;
    assignedToId?: string;
    standardChangeTemplateId?: string;
}
export interface IUpdateChangeRequest {
    subject?: string;
    description?: string;
    status?: ChangeStatus;
    riskLevel?: RiskLevel;
    affectedServiceId?: string;
    affectedCIIds?: string[];
    plannedStartDate?: string;
    plannedEndDate?: string;
    implementationPlan?: string;
    backoutPlan?: string;
    testPlan?: string;
    outageRequired?: boolean;
    outageStartTime?: string;
    outageEndTime?: string;
    assignmentGroupId?: string;
    assignedToId?: string;
    postImplementationReview?: string;
    cabMeetingId?: string;
    riskAssessmentId?: string;
}
export interface IChangeAffectedItem extends IBaseEntity {
    changeRequestId: string;
    ciId: string;
    ciName?: string;
}
export interface IChangeTask extends IBaseEntity {
    changeRequestId: string;
    changeRequestNumber: string;
    title: string;
    description: string;
    status: ChangeStatus;
    assignedToId?: string;
    assignedTo?: IUserReference;
    dueDate?: string;
    completedOn?: string;
    sortOrder: number;
}
export interface ICABMeeting extends IBaseEntity {
    title: string;
    meetingDate: string;
    startTime: string;
    endTime: string;
    location?: string;
    meetingLink?: string;
    facilitatorId?: string;
    facilitator?: IUserReference;
    agendaItems: IChangeRequest[];
    attendees?: ICABMeetingAttendee[];
    status: "scheduled" | "cancelled" | "completed";
}
export interface ICABMeetingAttendee {
    userId: string;
    displayName: string;
    role: "mandatory" | "optional";
    attendanceStatus: "pending" | "accepted" | "declined";
    attended?: boolean;
}
export interface IBlackoutWindow extends IBaseEntity {
    name: string;
    description?: string;
    startDate: string;
    endDate: string;
    isHardBlock: boolean;
    appliesToServiceIds?: string[];
    notes?: string;
    isActive: boolean;
}
export interface IMaintenanceSchedule extends IBaseEntity {
    name: string;
    ciId: string;
    scheduleRecurrence: string;
    nextRun: string;
    durationMinutes: number;
    isActive: boolean;
}
export interface IRiskAssessmentQuestion {
    id: string;
    text: string;
    weight: number;
    options: {
        text: string;
        value: number;
    }[];
    category: "impact" | "probability" | "complexity";
}
export interface IRiskAssessment extends IBaseEntity {
    changeRequestId: string;
    totalScore: number;
    riskLevel: RiskLevel;
    responses: {
        questionId: string;
        questionText: string;
        selectedOptionText: string;
        score: number;
    }[];
}
export enum CIType {
    Device = "device",
    Application = "application",
    Service = "service",
    Server = "server"
}
export enum CILifecycleState {
    Planning = "planning",
    Development = "development",
    Production = "production",
    Retiring = "retiring",
    Retired = "retired"
}
export enum RelationshipType {
    DependsOn = "depends_on",
    HostedOn = "hosted_on",
    ConnectsTo = "connects_to"
}
export interface IConfigurationItem extends IBaseEntity {
    ciNumber: string;
    name: string;
    description?: string;
    type: CIType;
    lifecycleState: CILifecycleState;
    ownerId?: string;
    owner?: IUserReference;
    supportGroupId?: string;
    supportGroupName?: string;
    tags?: string[];
    environment?: string;
    location?: string;
    attributes?: Record<string, string>;
    relatedTicketCount?: number;
    relatedChangeCount?: number;
}
export interface ICIRelationship extends IBaseEntity {
    sourceCIId: string;
    targetCIId: string;
    relationshipType: RelationshipType;
    description?: string;
}
export interface ICIFilter {
    type?: CIType[];
    lifecycleState?: CILifecycleState[];
    supportGroupId?: string;
    ownerId?: string;
    tags?: string[];
    environment?: string[];
    searchText?: string;
}
export interface ICIWithRelationships extends IConfigurationItem {
    upstreamRelationships: ICIRelationshipExpanded[];
    downstreamRelationships: ICIRelationshipExpanded[];
}
export interface ICIRelationshipExpanded {
    relationship: ICIRelationship;
    ci: IConfigurationItem;
}
export interface IImpactPreview {
    directlyAffectedCIs: IConfigurationItem[];
    upstreamImpact: IConfigurationItem[];
    downstreamImpact: IConfigurationItem[];
    openTicketsOnAffectedCIs: ITicket[];
    scheduledChangesOnAffectedCIs: IChangeRequest[];
}
export enum SlaStatus {
    OnTrack = "on_track",
    AtRisk = "at_risk",
    Breached = "breached"
}
export interface ISlaDefinition extends IBaseEntity {
    name: string;
    description?: string;
    priority: TicketPriority;
    responseTimeMinutes: number;
    resolutionTimeMinutes: number;
    isActive: boolean;
}
export interface ISlaCalculationResult {
    responseStatus: SlaStatus;
    resolutionStatus: SlaStatus;
    responseTimeRemaining?: number;
    resolutionTimeRemaining?: number;
    responseDue?: Date;
    resolutionDue?: Date;
    isResponseMet: boolean;
    isResolutionMet: boolean;
}
export interface IBusinessHoursConfig {
    startTime: string;
    endTime: string;
    businessDays: number[];
    timezone?: string;
    holidays?: string[];
}
export interface ISupportHubConfig {
    siteUrl?: string;
    defaultAssignmentGroup?: string;
    businessHours: IBusinessHoursConfig;
    enableChangeModule: boolean;
    enableCmdbModule: boolean;
    enableSlaBadges: boolean;
}
export enum UserRole {
    EndUser = "end_user",
    Agent = "agent",
    ChangeManager = "change_manager",
    Admin = "admin"
}
export interface ICurrentUser {
    id: string;
    displayName: string;
    email: string;
    avatarUrl?: string;
    roles: UserRole[];
    assignmentGroupIds?: string[];
    groups?: {
        id: string;
        title: string;
    }[];
}
export interface IOperationResult<T> {
    success: boolean;
    data?: T;
    error?: IOperationError;
}
export interface IOperationError {
    code: string;
    message: string;
    details?: string;
    isRetryable: boolean;
}
export interface ITelemetryEvent {
    name: string;
    properties?: Record<string, string>;
    measurements?: Record<string, number>;
}
export interface ITelemetryException {
    error: Error;
    properties?: Record<string, string>;
    severityLevel?: "verbose" | "information" | "warning" | "error" | "critical";
}
export interface IChangeCalendarEntry {
    id: string;
    changeNumber: string;
    subject: string;
    type: ChangeType;
    status: ChangeStatus;
    riskLevel: RiskLevel;
    startDate: Date;
    endDate: Date;
    hasConflict?: boolean;
    conflictingChangeIds?: string[];
}
export interface IChangeConflict {
    changeId1: string;
    changeId2: string;
    conflictType: "same_ci" | "overlapping_window";
    affectedCIIds?: string[];
    message: string;
}
export enum KBArticleStatus {
    Draft = "draft",
    Published = "published",
    Retired = "retired"
}
export interface IKBCategory extends IBaseEntity {
    name: string;
    description?: string;
    iconName?: string;
    parentCategoryId?: string;
    sortOrder?: number;
    articleCount?: number;
    isActive: boolean;
}
export interface IKBArticle extends IBaseEntity {
    articleNumber: string;
    title: string;
    summary: string;
    content: string;
    category: string;
    categoryId?: string;
    tags?: string[];
    status: KBArticleStatus;
    publishedOn?: string;
    author: IUserReference;
    viewCount: number;
    helpfulCount: number;
    notHelpfulCount: number;
    linkedTicketIds?: string[];
    attachments?: IKBAttachment[];
    relatedArticleIds?: string[];
}
export interface IKBAttachment {
    id: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    url: string;
}
export interface IKBArticleFilter {
    status?: KBArticleStatus[];
    categoryId?: string;
    searchText?: string;
    tags?: string[];
    authorId?: string;
    publishedAfter?: string;
    publishedBefore?: string;
}
export interface IServiceCatalogItemEnhanced extends IServiceCatalogItem {
    shortDescription?: string;
    imageUrl?: string;
    categoryId?: string;
    categoryName?: string;
    popularity?: number;
}
export enum RequestStatus {
    Submitted = "submitted",
    Pending_Approval = "pending_approval",
    Approved = "approved",
    Rejected = "rejected",
    In_Fulfilment = "in_fulfilment",
    Completed = "completed",
    Cancelled = "cancelled"
}
export interface IServiceRequest extends IBaseEntity {
    requestNumber: string;
    catalogItemId: string;
    catalogItemName: string;
    subject: string;
    description?: string;
    status: RequestStatus;
    priority: TicketPriority;
    requesterId: string;
    requester: IUserReference;
    requestedFor?: IUserReference;
    formData?: Record<string, unknown>;
    estimatedDeliveryDate?: string;
    actualDeliveryDate?: string;
    approvals?: IRequestApproval[];
    fulfilmentTicketId?: string;
    timeline?: IRequestTimelineEntry[];
}
export interface IRequestApproval {
    id: string;
    approverId: string;
    approver: IUserReference;
    status: "pending" | "approved" | "rejected";
    comments?: string;
    decidedOn?: string;
}
export interface IRequestTimelineEntry {
    id: string;
    timestamp: string;
    action: string;
    description: string;
    actor?: IUserReference;
}
export enum PortalMode {
    Agent = "agent",
    Employee = "employee",
    Admin = "admin"
}
export interface IPortalConfig {
    mode: PortalMode;
    welcomeMessage?: string;
    announcementBanner?: string;
    featuredCategories?: string[];
    showKnowledgeBase: boolean;
    showServiceCatalog: boolean;
    allowRequestForOthers: boolean;
}
export enum ProblemStatus {
    New = "New",
    RCAInProgress = "RCA In Progress",
    RCACompleted = "RCA Completed",
    FixInProgress = "Fix In Progress",
    Resolved = "Resolved",
    Closed = "Closed"
}
export interface IProblem extends IBaseEntity {
    problemNumber: string;
    title: string;
    description: string;
    status: ProblemStatus;
    priority: TicketPriority;
    rootCause: string;
    workaround: string;
    assignmentGroupId?: string;
    assignmentGroupName?: string;
    assignedToId?: string;
    affectedCIIds?: string[];
    assignedTo?: IUserReference;
    incidentIds: string[];
    knownError: boolean;
    affectedServiceId?: string;
}
export interface IProblemFilter {
    status?: ProblemStatus[];
    priority?: TicketPriority[];
    assignmentGroupId?: string;
    assignedToId?: string;
    searchText?: string;
    isKnownError?: boolean;
    affectedCIId?: string;
}
export enum AssetStatus {
    OnOrder = "On Order",
    PendingReceipt = "Pending Receipt",
    InStock = "In Stock",
    Reserved = "Reserved",
    Assigned = "Assigned",
    Loaner = "Loaner",
    InTransit = "In Transit",
    InRepair = "In Repair",
    RMA = "RMA",
    EndOfLife = "End of Life",
    Retired = "Retired",
    Lost = "Lost",
    Disposed = "Disposed"
}
export enum AssetType {
    Laptop = "Laptop",
    Desktop = "Desktop",
    Mobile = "Mobile",
    Tablet = "Tablet",
    Accessory = "Accessory",
    Printer = "Printer",
    Server = "Server",
    Network = "Network",
    Other = "Other"
}
export interface IAsset extends IBaseEntity {
    assetTag: string;
    serialNumber: string;
    model: string;
    manufacturer: string;
    assetType: AssetType;
    status: AssetStatus;
    cost?: number;
    purchaseDate?: string;
    warrantyExpiration?: string;
    warrantySupportLink?: string;
    vendor?: string;
    assignedToUser?: IUserReference;
    location?: string;
    stockroom?: string;
    stockroomId?: number;
    stockroomRef?: IStockroom;
    supportTeam?: string;
    deviceId?: string;
    entraDeviceId?: string;
    hardwareHash?: string;
    macAddress?: string;
    ipAddress?: string;
    osVersion?: string;
    lastCheckIn?: string;
    created?: string;
    modified?: string;
    notes?: string;
    image?: string;
}
export interface IStockroom extends IBaseEntity {
    title: string;
    location?: string;
    manager?: IUserReference;
    description?: string;
}
export interface IAssetHistory {
    id?: number;
    assetId: string;
    action: "Created" | "Updated" | "Deleted" | "Assigned" | "Retired" | "Transferred" | "Synced" | string;
    fieldChanged?: string;
    oldValue?: string;
    newValue?: string;
    changedBy: IUserReference;
    changeDate: string;
    source: "Manual" | "IntuneSync" | "Automation" | "API" | "Import" | "System";
    correlationId?: string;
    previousSnapshot?: string;
}
export interface IAssetFilter {
    status?: AssetStatus[];
    assignedToUserId?: string;
    searchText?: string;
    assetType?: AssetType[];
    location?: string;
    warrantyExpired?: boolean;
}
export interface IServicePlan {
    servicePlanId: string;
    servicePlanName: string;
    provisioningStatus: "Success" | "Disabled" | "PendingInput" | "Error";
    appliesTo: string;
}
export interface IM365License {
    id: string;
    skuId: string;
    skuPartNumber: string;
    displayName: string;
    totalLicenses: number;
    consumedLicenses: number;
    availableLicenses: number;
    warningThreshold: number;
    status: "Enabled" | "Warning" | "Suspended" | "Deleted";
    servicePlans: IServicePlan[];
    capabilityStatus: string;
    appliesTo: string;
}
export interface ILicenseAssignment {
    id: string;
    userId: string;
    userDisplayName: string;
    userEmail: string;
    skuId: string;
    skuPartNumber: string;
    displayName: string;
    assignedOn?: string;
    disabledPlans: string[];
    servicePlans: IServicePlan[];
}
export interface ILicenseAssignmentRequest {
    userId: string;
    skuId: string;
    disabledPlans?: string[];
}
export interface IIntuneDeviceExtended {
    id: string;
    deviceName: string;
    azureADDeviceId: string;
    azureADRegistered: boolean;
    userPrincipalName: string;
    userDisplayName: string;
    emailAddress: string;
    userId?: string;
    manufacturer: string;
    model: string;
    serialNumber: string;
    operatingSystem: string;
    osVersion: string;
    skuFamily?: string;
    enrolledDateTime: string;
    lastSyncDateTime: string;
    managedDeviceOwnerType: "company" | "personal" | "unknown";
    deviceRegistrationState: string;
    deviceEnrollmentType: string;
    managementAgent: string;
    complianceState: "compliant" | "noncompliant" | "conflict" | "error" | "inGracePeriod" | "unknown";
    complianceGracePeriodExpirationDateTime?: string;
    isEncrypted: boolean;
    isSupervised: boolean;
    jailBroken: string;
    autopilotEnrolled: boolean;
    deviceCategoryDisplayName?: string;
    enrollmentProfileName?: string;
    wiFiMacAddress?: string;
    ethernetMacAddress?: string;
    imei?: string;
    meid?: string;
    phoneNumber?: string;
    subscriberCarrier?: string;
    totalStorageSpaceInBytes: number;
    freeStorageSpaceInBytes: number;
    hardwareInformation?: IIntuneHardwareInfo;
    remoteLockSupported: boolean;
    deviceActionResults?: IDeviceActionResult[];
    managementState: string;
    activationLockBypassCode?: string;
    storageUsedPercent?: number;
    storageUsedGB?: number;
    storageTotalGB?: number;
    lastSyncAgo?: string;
    healthScore?: number;
}
export interface ICIAuditEntry {
    id?: string;
    ciId: string;
    action: "Created" | "Updated" | "Deleted" | "Relationship Added" | "Relationship Removed";
    fieldChanged?: string;
    oldValue?: string;
    newValue?: string;
    changedBy: IUserReference;
    changeDate: string;
    comments?: string;
}
export interface IIntuneHardwareInfo {
    serialNumber?: string;
    totalStorageSpace?: number;
    freeStorageSpace?: number;
    imei?: string;
    meid?: string;
    manufacturer?: string;
    model?: string;
    phoneNumber?: string;
    subscriberCarrierNetwork?: string;
    cellularTechnology?: string;
    wifiMac?: string;
    operatingSystemLanguage?: string;
    isSharedDevice?: boolean;
    tpmSpecificationVersion?: string;
    tpmManufacturer?: string;
    tpmVersion?: string;
    batteryHealthPercentage?: number;
    batteryChargeCycles?: number;
    batterySerialNumber?: string;
    residentUsersCount?: number;
    sharedDeviceCachedUsers?: any[];
    deviceFullQualifiedDomainName?: string;
    deviceGuardVirtualizationBasedSecurityHardwareRequirementState?: string;
    deviceGuardVirtualizationBasedSecurityState?: string;
    deviceGuardLocalSystemAuthorityCredentialGuardState?: string;
    esimIdentifier?: string;
    systemManagementBIOSVersion?: string;
    osBuildNumber?: string;
    ipAddressV4?: string;
}
export interface IDeviceActionResult {
    actionName: string;
    actionState: "pending" | "done" | "failed" | "notSupported";
    startDateTime: string;
    lastUpdatedDateTime: string;
}
export interface IEndpointAnalyticsSummary {
    id: string;
    startupPerformanceScore: number;
    appReliabilityScore: number;
    workFromAnywhereScore: number;
    endpointAnalyticsScore: number;
    modelScores?: IModelScore[];
}
export interface IModelScore {
    model: string;
    manufacturer: string;
    deviceCount: number;
    endpointAnalyticsScore: number;
}
export interface IDevicePerformance {
    deviceId: string;
    deviceName: string;
    model: string;
    manufacturer: string;
    startupScore: number;
    startupDuration: number;
    coreBootDuration: number;
    coreSigninDuration: number;
    loginDuration: number;
    recommendedSoftware: boolean;
    blueScreenCount: number;
    restartCount: number;
    healthStatus: "Healthy" | "Needs Attention" | "Unhealthy";
}
export * from "./ISettings";
export const SupportedCurrencies = [
    "SEK",
    "USD",
    "EUR",
    "GBP",
    "NOK",
    "DKK",
    "JPY",
    "AUD",
    "CAD",
    "CHF",
    "CNY",
    "INR",
] as const;
export type SupportedCurrency = (typeof SupportedCurrencies)[number];
export interface ISlaProgress {
    progress: number;
    dueDate: string;
    isBreached: boolean;
}
