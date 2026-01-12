export interface IFieldDefinition {
    internalName: string;
    type: string;
    required?: boolean;
    choices?: string[];
    displayName?: string;
    hidden?: boolean;
    format?: "Dropdown" | "RadioButtons";
    description?: string;
    lookupList?: string;
    lookupField?: string;
    formula?: string;
    indexed?: boolean;
}
export interface IListDefinition {
    title: string;
    description: string;
    template: number;
    fields: IFieldDefinition[];
    viewFields?: string[];
    viewName?: string;
}
export const TICKETS_LIST_NAME = "Tickets";
export const REQUESTS_LIST_NAME = "Requests";
export const INCIDENT_TEMPLATES_LIST_NAME = "IncidentTemplates";
export const PIR_LIST_NAME = "PostIncidentReviews";
export const MIM_COMMS_LIST_NAME = "MajorIncidentCommunications";
export const SERVICE_CATALOG_ITEMS_LIST_NAME = "ServiceCatalogItems";
export const SERVICE_CATALOG_CATEGORIES_LIST_NAME = "ServiceCatalogCategories";
export const SERVICE_CATALOG_CART_LIST_NAME = "ServiceCatalogCart";
export const SERVICE_CATALOG_APPROVAL_PROFILES_LIST_NAME = "ServiceCatalogApprovalProfiles";
export const SERVICE_CATALOG_APPROVAL_REQUESTS_LIST_NAME = "ServiceCatalogApprovalRequests";
export const TICKET_COMMENTS_LIST_NAME = "TicketComments";
export const CHANGE_REQUESTS_LIST_NAME = "ChangeRequests";
export const CHANGE_APPROVALS_LIST_NAME = "ChangeApprovals";
export const STANDARD_CHANGE_TEMPLATES_LIST_NAME = "StandardChangeTemplates";
export const SETTINGS_LIST_NAME = "SupportHubSettings";
export const ASSIGNMENT_GROUPS_LIST_NAME = "AssignmentGroups";
export const SLA_DEFINITIONS_LIST_NAME = "SlaDefinitions";
export const KNOWLEDGE_BASE_LIST_NAME = "KnowledgeBase";
export const KB_CATEGORIES_LIST_NAME = "KBCategories";
export const PROBLEMS_LIST_NAME = "Problems";
export const ASSETS_LIST_NAME = "Assets";
export const ASSET_HISTORY_LIST_NAME = "AssetHistory";
export const STOCKROOMS_LIST_NAME = "Stockrooms";
export const CONFIGURATION_ITEMS_LIST_NAME = "ConfigurationItems";
export const CAB_MEETINGS_LIST_NAME = "CABMeetings";
export const BLACKOUT_WINDOWS_LIST_NAME = "BlackoutWindows";
export const CHANGE_TASK_LIST_NAME = "ChangeTasks";
export const MAINTENANCE_SCHEDULES_LIST_NAME = "MaintenanceSchedules";
export const RISK_ASSESSMENTS_LIST_NAME = "RiskAssessments";
export const RISK_ASSESSMENT_QUESTIONS_LIST_NAME = "RiskAssessmentQuestions";
export const CATEGORY_ROUTING_RULES_LIST_NAME = "CategoryRoutingRules";
export enum ListTemplate {
    GenericList = 100,
    DocumentLibrary = 101,
    Survey = 102,
    Links = 103,
    Announcements = 104,
    Contacts = 105,
    Events = 106,
    Tasks = 107,
    DiscussionBoard = 108,
    PictureLibrary = 109,
    IssueTracking = 1100
}
export const Lists: IListDefinition[] = [
    {
        title: REQUESTS_LIST_NAME,
        description: "Service catalog requests",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "Status", displayName: "Status", type: "Text" },
            { internalName: "Priority", displayName: "Priority", type: "Text" },
            { internalName: "Category", displayName: "Category", type: "Text" },
            { internalName: "Subcategory", displayName: "Subcategory", type: "Text" },
            { internalName: "TicketType", displayName: "Ticket Type", type: "Text" },
            {
                internalName: "TicketNumber",
                displayName: "Ticket Number",
                type: "Text",
            },
            {
                internalName: "AssignmentGroupId",
                displayName: "Assignment Group ID",
                type: "Text",
            },
            { internalName: "Requester", displayName: "Requester", type: "User" },
            { internalName: "AssignedTo", displayName: "Assigned To", type: "User" },
            {
                internalName: "SlaResponseDue",
                displayName: "SLA Response Due",
                type: "DateTime",
            },
            {
                internalName: "SlaResolutionDue",
                displayName: "SLA Resolution Due",
                type: "DateTime",
            },
            { internalName: "Tags", displayName: "Tags", type: "Text" },
            {
                internalName: "ParentTicketId",
                displayName: "Parent Ticket ID",
                type: "Text",
            },
            {
                internalName: "ChildTicketIds",
                displayName: "Child Ticket IDs",
                type: "Note",
            },
            {
                internalName: "ActivityHistoryJson",
                displayName: "Activity History JSON",
                type: "Note",
            },
            {
                internalName: "LastActivityOn",
                displayName: "Last Activity On",
                type: "DateTime",
            },
            {
                internalName: "ServiceCatalogItemId",
                displayName: "Service Catalog Item ID",
                type: "Text",
            },
            { internalName: "Variables", displayName: "Variables", type: "Note" },
        ],
        viewFields: [
            "ID",
            "Title",
            "Created",
            "Modified",
            "Description",
            "Status",
            "Priority",
            "Category",
            "TicketType",
            "TicketNumber",
            "Requester",
            "AssignedTo",
            "SlaResponseDue",
            "SlaResolutionDue",
            "ServiceCatalogItemId",
        ],
    },
    {
        title: TICKETS_LIST_NAME,
        description: "Support tickets (incidents and requests)",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "Status", displayName: "Status", type: "Text" },
            { internalName: "Priority", displayName: "Priority", type: "Text" },
            { internalName: "Category", displayName: "Category", type: "Text" },
            { internalName: "Subcategory", displayName: "Subcategory", type: "Text" },
            { internalName: "TicketType", displayName: "Ticket Type", type: "Text" },
            {
                internalName: "TicketNumber",
                displayName: "Ticket Number",
                type: "Text",
            },
            {
                internalName: "AssignmentGroupId",
                displayName: "Assignment Group ID",
                type: "Text",
            },
            { internalName: "Requester", displayName: "Requester", type: "User" },
            { internalName: "AssignedTo", displayName: "Assigned To", type: "User" },
            {
                internalName: "SlaResponseDue",
                displayName: "SLA Response Due",
                type: "DateTime",
            },
            {
                internalName: "SlaResolutionDue",
                displayName: "SLA Resolution Due",
                type: "DateTime",
            },
            {
                internalName: "SlaResponseMet",
                displayName: "SLA Response Met",
                type: "Boolean",
            },
            {
                internalName: "SlaResolutionMet",
                displayName: "SLA Resolution Met",
                type: "Boolean",
            },
            {
                internalName: "FirstResponseOn",
                displayName: "First Response On",
                type: "DateTime",
            },
            {
                internalName: "ResolvedOn",
                displayName: "Resolved On",
                type: "DateTime",
            },
            {
                internalName: "ActivityHistoryJson",
                displayName: "Activity History JSON",
                type: "Note",
            },
            {
                internalName: "LastActivityOn",
                displayName: "Last Activity On",
                type: "DateTime",
            },
        ],
        viewFields: [
            "TicketNumber",
            "LinkTitle",
            "Status",
            "Priority",
            "Category",
            "AssignedTo",
            "Requester",
            "Created",
        ],
    },
    {
        title: TICKET_COMMENTS_LIST_NAME,
        description: "Ticket comments and work notes",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "TicketId",
                displayName: "Ticket ID",
                type: "Text",
                required: true,
            },
            {
                internalName: "Content",
                displayName: "Content",
                type: "Note",
                required: true,
            },
            {
                internalName: "IsWorkNote",
                displayName: "Is Work Note",
                type: "Boolean",
            },
        ],
    },
    {
        title: SETTINGS_LIST_NAME,
        description: "Application settings storage",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "ModuleAccess",
                displayName: "Module Access",
                type: "Note",
            },
            {
                internalName: "AutomationRules",
                displayName: "Automation Rules",
                type: "Note",
            },
            {
                internalName: "GeneralSettings",
                displayName: "General Settings",
                type: "Note",
            },
            {
                internalName: "SettingsAdminGroups",
                displayName: "Settings Admin Groups",
                type: "Note",
            },
            {
                internalName: "SettingsAdminUsers",
                displayName: "Settings Admin Users",
                type: "Note",
            },
        ],
    },
    {
        title: ASSIGNMENT_GROUPS_LIST_NAME,
        description: "Assignment groups for ticket routing",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "GroupId",
                displayName: "Group ID",
                type: "Text",
                required: true,
            },
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "Email", displayName: "Email", type: "Text" },
            { internalName: "ManagerId", displayName: "Manager ID", type: "Text" },
            { internalName: "Members", displayName: "Members", type: "UserMulti" },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
        ],
    },
    {
        title: SLA_DEFINITIONS_LIST_NAME,
        description: "SLA definitions by priority",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "Priority",
                displayName: "Priority",
                type: "Text",
                required: true,
            },
            {
                internalName: "ResponseTimeMinutes",
                displayName: "Response Time (Minutes)",
                type: "Number",
            },
            {
                internalName: "ResolutionTimeMinutes",
                displayName: "Resolution Time (Minutes)",
                type: "Number",
            },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
        ],
    },
    {
        title: CONFIGURATION_ITEMS_LIST_NAME,
        description: "Configuration items for CMDB",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "CINumber", displayName: "CI Number", type: "Text" },
            { internalName: "CIType", displayName: "CI Type", type: "Text" },
            {
                internalName: "LifecycleStatus",
                displayName: "Lifecycle Status",
                type: "Text",
            },
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "Environment", displayName: "Environment", type: "Text" },
            { internalName: "Location", displayName: "Location", type: "Text" },
        ],
    },
    {
        title: INCIDENT_TEMPLATES_LIST_NAME,
        description: "Templates for quick incident creation",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "TemplateName",
                displayName: "Template Name",
                type: "Text",
                required: true,
            },
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "IconName", displayName: "Icon Name", type: "Text" },
            { internalName: "Color", displayName: "Color", type: "Text" },
            { internalName: "Category", displayName: "Category", type: "Text" },
            { internalName: "Subcategory", displayName: "Subcategory", type: "Text" },
            { internalName: "Priority", displayName: "Priority", type: "Text" },
            {
                internalName: "SubjectFormat",
                displayName: "Subject Format",
                type: "Text",
            },
            {
                internalName: "DescriptionFormat",
                displayName: "Description Format",
                type: "Note",
            },
            {
                internalName: "DefaultAssignmentGroup",
                displayName: "Default Assignment Group",
                type: "Text",
            },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
            {
                internalName: "UsageCount",
                displayName: "Usage Count",
                type: "Number",
            },
        ],
    },
    {
        title: PIR_LIST_NAME,
        description: "Post-Incident Reviews for Major Incidents",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "TicketId",
                displayName: "Ticket ID",
                type: "Text",
                required: true,
            },
            { internalName: "PIRStatus", displayName: "PIR Status", type: "Text" },
            { internalName: "RootCause", displayName: "Root Cause", type: "Note" },
            {
                internalName: "ImpactAnalysis",
                displayName: "Impact Analysis",
                type: "Note",
            },
            {
                internalName: "TimelineJson",
                displayName: "Timeline JSON",
                type: "Note",
            },
            {
                internalName: "LessonsLearnedJson",
                displayName: "Lessons Learned JSON",
                type: "Note",
            },
            {
                internalName: "ActionItemsJson",
                displayName: "Action Items JSON",
                type: "Note",
            },
            {
                internalName: "LeadInvestigatorId",
                displayName: "Lead Investigator ID",
                type: "Text",
            },
            {
                internalName: "ScheduledDate",
                displayName: "Scheduled Date",
                type: "DateTime",
            },
            {
                internalName: "CompletedDate",
                displayName: "Completed Date",
                type: "DateTime",
            },
        ],
    },
    {
        title: MIM_COMMS_LIST_NAME,
        description: "Communication log for Major Incidents",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "TicketId",
                displayName: "Ticket ID",
                type: "Text",
                required: true,
            },
            {
                internalName: "MessageType",
                displayName: "Message Type",
                type: "Text",
            },
            { internalName: "Subject", displayName: "Subject", type: "Text" },
            {
                internalName: "MessageContent",
                displayName: "Message Content",
                type: "Note",
                required: true,
            },
            { internalName: "SentTo", displayName: "Sent To", type: "Text" },
            { internalName: "SentMethod", displayName: "Sent Method", type: "Text" },
            { internalName: "SentDate", displayName: "Sent Date", type: "DateTime" },
            { internalName: "SentBy", displayName: "Sent By", type: "Text" },
        ],
    },
    {
        title: SERVICE_CATALOG_CATEGORIES_LIST_NAME,
        description: "Categories for Service Catalog items",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "IconName", displayName: "Icon Name", type: "Text" },
            { internalName: "Color", displayName: "Color", type: "Text" },
            { internalName: "SortOrder", displayName: "Sort Order", type: "Number" },
            {
                internalName: "ParentCategoryId",
                displayName: "Parent Category ID",
                type: "Text",
            },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
            { internalName: "ConfigJson", displayName: "Config JSON", type: "Note" },
        ],
    },
    {
        title: SERVICE_CATALOG_ITEMS_LIST_NAME,
        description: "Items available in the Service Catalog",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "ItemName",
                displayName: "Name",
                type: "Text",
                required: true,
            },
            { internalName: "Description", displayName: "Description", type: "Note" },
            {
                internalName: "ShortDescription",
                displayName: "Short Description",
                type: "Text",
            },
            { internalName: "Category", displayName: "Category", type: "Text" },
            { internalName: "Subcategory", displayName: "Subcategory", type: "Text" },
            { internalName: "IconName", displayName: "Icon Name", type: "Text" },
            { internalName: "Color", displayName: "Color", type: "Text" },
            {
                internalName: "DefaultPriority",
                displayName: "Default Priority",
                type: "Text",
            },
            {
                internalName: "DefaultAssignmentGroup",
                displayName: "Default Assignment Group",
                type: "Text",
            },
            {
                internalName: "EstimatedDeliveryDays",
                displayName: "Estimated Delivery Days",
                type: "Number",
            },
            {
                internalName: "IsActive",
                displayName: "Is Active",
                type: "Boolean",
                indexed: true,
            },
            {
                internalName: "Status",
                displayName: "Status",
                type: "Text",
                indexed: true,
            },
            { internalName: "Version", displayName: "Version", type: "Number" },
            { internalName: "Featured", displayName: "Featured", type: "Boolean" },
            { internalName: "Details", displayName: "Details", type: "Note" },
            { internalName: "Tags", displayName: "Tags", type: "Note" },
            {
                internalName: "RequiresApproval",
                displayName: "Requires Approval",
                type: "Boolean",
            },
            {
                internalName: "ApprovalGroupId",
                displayName: "Approval Group ID",
                type: "Text",
            },
            {
                internalName: "ApprovalProfileId",
                displayName: "Approval Profile ID",
                type: "Text",
            },
            {
                internalName: "ApprovalFlowUrl",
                displayName: "Approval Flow URL",
                type: "Text",
            },
            {
                internalName: "ApprovalFlowMode",
                displayName: "Approval Flow Mode",
                type: "Text",
            },
            {
                internalName: "ApprovalFlowUrls",
                displayName: "Approval Flow URLs",
                type: "Note",
            },
            {
                internalName: "AllowAttachments",
                displayName: "Allow Attachments",
                type: "Boolean",
            },
            {
                internalName: "AllowMultiple",
                displayName: "Allow Multiple",
                type: "Boolean",
            },
            { internalName: "SlaLabel", displayName: "SLA Label", type: "Text" },
            {
                internalName: "IsTemplate",
                displayName: "Is Template",
                type: "Boolean",
            },
            {
                internalName: "TemplateCategory",
                displayName: "Template Category",
                type: "Text",
            },
            { internalName: "Price", displayName: "Price", type: "Number" },
            { internalName: "Cost", displayName: "Cost", type: "Number" },
            { internalName: "Currency", displayName: "Currency", type: "Text" },
            { internalName: "IsBundle", displayName: "Is Bundle", type: "Boolean" },
            {
                internalName: "BundledItems",
                displayName: "Bundled Items",
                type: "Note",
            },
            {
                internalName: "RequestCount",
                displayName: "Request Count",
                type: "Number",
            },
            { internalName: "FormSchema", displayName: "Form Schema", type: "Note" },
            {
                internalName: "AccessGroupId",
                displayName: "Access Group ID",
                type: "Text",
            },
            {
                internalName: "DeliveryTime",
                displayName: "Delivery Time",
                type: "Text",
            },
            { internalName: "ConfigJson", displayName: "Config JSON", type: "Note" },
        ],
    },
    {
        title: SERVICE_CATALOG_CART_LIST_NAME,
        description: "Per-user service catalog cart items",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "UserId",
                displayName: "User ID",
                type: "Text",
                required: true,
                indexed: true,
            },
            {
                internalName: "CatalogItemId",
                displayName: "Catalog Item ID",
                type: "Text",
                required: true,
            },
            {
                internalName: "CatalogItemName",
                displayName: "Catalog Item Name",
                type: "Text",
            },
            {
                internalName: "FormDataJson",
                displayName: "Form Data JSON",
                type: "Note",
            },
            { internalName: "IsReady", displayName: "Is Ready", type: "Boolean" },
            {
                internalName: "AttachmentNames",
                displayName: "Attachment Names",
                type: "Note",
            },
        ],
    },
    {
        title: SERVICE_CATALOG_APPROVAL_PROFILES_LIST_NAME,
        description: "Reusable approval profiles for service catalog items",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
            {
                internalName: "ApprovalGroupId",
                displayName: "Approval Group ID",
                type: "Text",
            },
            {
                internalName: "ApprovalFlowMode",
                displayName: "Approval Flow Mode",
                type: "Text",
            },
            {
                internalName: "ApprovalFlowUrls",
                displayName: "Approval Flow URLs",
                type: "Note",
            },
        ],
    },
    {
        title: SERVICE_CATALOG_APPROVAL_REQUESTS_LIST_NAME,
        description: "Approval request tracking for service catalog submissions",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "TicketId",
                displayName: "Ticket ID",
                type: "Text",
                required: true,
            },
            {
                internalName: "CatalogItemId",
                displayName: "Catalog Item ID",
                type: "Text",
                required: true,
            },
            {
                internalName: "CatalogItemName",
                displayName: "Catalog Item Name",
                type: "Text",
            },
            { internalName: "FlowUrl", displayName: "Flow URL", type: "Text" },
            { internalName: "FlowMode", displayName: "Flow Mode", type: "Text" },
            { internalName: "Status", displayName: "Status", type: "Text" },
            {
                internalName: "ResponseCode",
                displayName: "Response Code",
                type: "Number",
            },
            {
                internalName: "ErrorMessage",
                displayName: "Error Message",
                type: "Note",
            },
            {
                internalName: "RequestedBy",
                displayName: "Requested By",
                type: "Text",
            },
            {
                internalName: "RequestedOn",
                displayName: "Requested On",
                type: "DateTime",
            },
            {
                internalName: "CorrelationId",
                displayName: "Correlation ID",
                type: "Text",
            },
        ],
    },
    {
        title: KNOWLEDGE_BASE_LIST_NAME,
        description: "Knowledge base articles",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Summary", displayName: "Summary", type: "Note" },
            { internalName: "Content", displayName: "Content", type: "Note" },
            { internalName: "Category", displayName: "Category", type: "Text" },
            { internalName: "ViewCount", displayName: "View Count", type: "Number" },
        ],
    },
    {
        title: KB_CATEGORIES_LIST_NAME,
        description: "Knowledge base categories",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
        ],
    },
    {
        title: PROBLEMS_LIST_NAME,
        description: "Problem management records",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "Status", displayName: "Status", type: "Text" },
            { internalName: "Priority", displayName: "Priority", type: "Text" },
            { internalName: "RootCause", displayName: "Root Cause", type: "Note" },
            { internalName: "Workaround", displayName: "Workaround", type: "Note" },
            {
                internalName: "KnownError",
                displayName: "Known Error",
                type: "Boolean",
            },
        ],
    },
    {
        title: CHANGE_REQUESTS_LIST_NAME,
        description: "Change management records",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "Status", displayName: "Status", type: "Text" },
            { internalName: "ChangeType", displayName: "Change Type", type: "Text" },
            { internalName: "RiskLevel", displayName: "Risk Level", type: "Text" },
            {
                internalName: "AssignmentGroupId",
                displayName: "Assignment Group ID",
                type: "Text",
            },
            { internalName: "AssignedTo", displayName: "Assigned To", type: "User" },
            {
                internalName: "AffectedServiceId",
                displayName: "Affected Service ID",
                type: "Text",
            },
            {
                internalName: "AffectedServiceName",
                displayName: "Affected Service Name",
                type: "Text",
            },
            {
                internalName: "AffectedCIIds",
                displayName: "Affected CI IDs",
                type: "Note",
            },
            {
                internalName: "PlannedStartDate",
                displayName: "Planned Start Date",
                type: "DateTime",
            },
            {
                internalName: "PlannedEndDate",
                displayName: "Planned End Date",
                type: "DateTime",
            },
            {
                internalName: "ActualStartDate",
                displayName: "Actual Start Date",
                type: "DateTime",
            },
            {
                internalName: "ActualEndDate",
                displayName: "Actual End Date",
                type: "DateTime",
            },
            {
                internalName: "ImplementationPlan",
                displayName: "Implementation Plan",
                type: "Note",
            },
            {
                internalName: "BackoutPlan",
                displayName: "Backout Plan",
                type: "Note",
            },
            {
                internalName: "StandardChangeTemplateId",
                displayName: "Standard Change Template ID",
                type: "Text",
            },
            {
                internalName: "PostImplementationReview",
                displayName: "Post Implementation Review",
                type: "Note",
            },
            {
                internalName: "PostImplementationReviewDue",
                displayName: "Post Implementation Review Due",
                type: "DateTime",
            },
            {
                internalName: "CabMeetingId",
                displayName: "CAB Meeting ID",
                type: "Text",
            },
            {
                internalName: "RiskAssessmentId",
                displayName: "Risk Assessment ID",
                type: "Text",
            },
            {
                internalName: "ChangeNumber",
                displayName: "Change Number",
                type: "Text",
            },
        ],
    },
    {
        title: CHANGE_APPROVALS_LIST_NAME,
        description: "Change approval history",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "ChangeRequestId",
                displayName: "Change Request ID",
                type: "Text",
                required: true,
            },
            { internalName: "ApproverId", displayName: "Approver ID", type: "Text" },
            {
                internalName: "ApproverName",
                displayName: "Approver Name",
                type: "Text",
            },
            {
                internalName: "ApproverEmail",
                displayName: "Approver Email",
                type: "Text",
            },
            { internalName: "Status", displayName: "Status", type: "Text" },
            { internalName: "Comments", displayName: "Comments", type: "Note" },
            {
                internalName: "RespondedOn",
                displayName: "Responded On",
                type: "DateTime",
            },
            {
                internalName: "ApprovalType",
                displayName: "Approval Type",
                type: "Text",
            },
        ],
    },
    {
        title: STOCKROOMS_LIST_NAME,
        description: "Physical locations for asset storage",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Location", displayName: "Location", type: "Text" },
            { internalName: "Manager", displayName: "Manager", type: "User" },
            { internalName: "Description", displayName: "Description", type: "Note" },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
        ],
    },
    {
        title: ASSETS_LIST_NAME,
        description: "IT asset inventory",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "AssetTag", displayName: "Asset Tag", type: "Text" },
            {
                internalName: "SerialNumber",
                displayName: "Serial Number",
                type: "Text",
            },
            { internalName: "Model", displayName: "Model", type: "Text" },
            {
                internalName: "Manufacturer",
                displayName: "Manufacturer",
                type: "Text",
            },
            {
                internalName: "AssetType",
                displayName: "Asset Type",
                type: "Choice",
                choices: [
                    "Laptop",
                    "Desktop",
                    "Mobile",
                    "Tablet",
                    "Accessory",
                    "Printer",
                    "Server",
                    "Network",
                    "Other",
                ],
            },
            {
                internalName: "Status",
                displayName: "Status",
                type: "Choice",
                choices: [
                    "On Order",
                    "Pending Receipt",
                    "In Stock",
                    "Reserved",
                    "Assigned",
                    "Loaner",
                    "In Transit",
                    "In Repair",
                    "RMA",
                    "End of Life",
                    "Retired",
                    "Lost",
                    "Disposed",
                ],
            },
            { internalName: "Cost", displayName: "Cost", type: "Number" },
            {
                internalName: "PurchaseDate",
                displayName: "Purchase Date",
                type: "DateTime",
            },
            {
                internalName: "WarrantyExpiration",
                displayName: "Warranty Expiration",
                type: "DateTime",
            },
            {
                internalName: "WarrantySupportLink",
                displayName: "Warranty Support Link",
                type: "URL",
            },
            { internalName: "AssignedTo", displayName: "Assigned To", type: "User" },
            { internalName: "Location", displayName: "Location", type: "Text" },
            { internalName: "Stockroom", displayName: "Stockroom", type: "Text" },
            {
                internalName: "StockroomId",
                displayName: "Stockroom Lookup",
                type: "Lookup",
                lookupList: STOCKROOMS_LIST_NAME,
                lookupField: "Title",
            },
            {
                internalName: "SupportTeam",
                displayName: "Support Team",
                type: "Text",
            },
            { internalName: "Vendor", displayName: "Vendor", type: "Text" },
            { internalName: "DeviceID", displayName: "Device ID", type: "Text" },
            {
                internalName: "EntraDeviceId",
                displayName: "Entra Device ID",
                type: "Text",
            },
            {
                internalName: "HardwareHash",
                displayName: "Hardware Hash",
                type: "Note",
            },
            { internalName: "MACAddress", displayName: "MAC Address", type: "Text" },
            { internalName: "IPAddress", displayName: "IP Address", type: "Text" },
            { internalName: "OSVersion", displayName: "OS Version", type: "Text" },
            {
                internalName: "LastCheckIn",
                displayName: "Last Check-In",
                type: "DateTime",
            },
            { internalName: "Notes", displayName: "Notes", type: "Note" },
            { internalName: "Image", displayName: "Image", type: "URL" },
        ],
    },
    {
        title: ASSET_HISTORY_LIST_NAME,
        description: "Audit history for IT assets",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "AssetId",
                displayName: "Asset ID",
                type: "Text",
                required: true,
            },
            { internalName: "Action", displayName: "Action", type: "Text" },
            {
                internalName: "FieldChanged",
                displayName: "Field Changed",
                type: "Text",
            },
            { internalName: "OldValue", displayName: "Old Value", type: "Note" },
            { internalName: "NewValue", displayName: "New Value", type: "Note" },
            { internalName: "ChangedBy", displayName: "Changed By", type: "User" },
            {
                internalName: "ChangeDate",
                displayName: "Change Date",
                type: "DateTime",
            },
        ],
    },
    {
        title: CAB_MEETINGS_LIST_NAME,
        description: "Change Advisory Board Meetings",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "MeetingDate",
                displayName: "Meeting Date",
                type: "DateTime",
                required: true,
            },
            {
                internalName: "StartTime",
                displayName: "Start Time",
                type: "DateTime",
            },
            { internalName: "EndTime", displayName: "End Time", type: "DateTime" },
            { internalName: "Location", displayName: "Location", type: "Text" },
            { internalName: "MeetingLink", displayName: "Meeting Link", type: "URL" },
            { internalName: "Facilitator", displayName: "Facilitator", type: "User" },
            {
                internalName: "AttendeesJson",
                displayName: "Attendees JSON",
                type: "Note",
            },
            { internalName: "Status", displayName: "Status", type: "Text" },
        ],
    },
    {
        title: BLACKOUT_WINDOWS_LIST_NAME,
        description: "Periods where changes are restricted",
        template: ListTemplate.GenericList,
        fields: [
            { internalName: "Description", displayName: "Description", type: "Note" },
            {
                internalName: "StartDate",
                displayName: "Start Date",
                type: "DateTime",
                required: true,
            },
            {
                internalName: "EndDate",
                displayName: "End Date",
                type: "DateTime",
                required: true,
            },
            {
                internalName: "IsHardBlock",
                displayName: "Is Hard Block",
                type: "Boolean",
            },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
            { internalName: "Notes", displayName: "Notes", type: "Note" },
            {
                internalName: "AppliesToServiceIds",
                displayName: "Applies To Services (JSON)",
                type: "Note",
            },
        ],
    },
    {
        title: CATEGORY_ROUTING_RULES_LIST_NAME,
        description: "Rules for routing tickets based on category/subcategory",
        template: ListTemplate.GenericList,
        fields: [
            {
                internalName: "Category",
                displayName: "Category",
                type: "Text",
                required: true,
            },
            { internalName: "Subcategory", displayName: "Subcategory", type: "Text" },
            {
                internalName: "AssignmentGroupId",
                displayName: "Assignment Group ID",
                type: "Text",
                required: true,
            },
            { internalName: "IsActive", displayName: "Is Active", type: "Boolean" },
            { internalName: "SortOrder", displayName: "Sort Order", type: "Number" },
        ],
    },
];
export const TicketExtraFields: IFieldDefinition[] = [
    {
        internalName: "ParentTicketId",
        displayName: "Parent Ticket ID",
        type: "Text",
        description: "ID of the parent ticket for hierarchical relationships",
    },
    {
        internalName: "ChildTicketIds",
        displayName: "Child Ticket IDs",
        type: "Note",
        description: "JSON array of child ticket IDs",
    },
    {
        internalName: "OneNoteUrl",
        displayName: "OneNote URL",
        type: "URL",
        description: "Link to associated OneNote page",
    },
    {
        internalName: "IsMajorIncident",
        displayName: "Is Major Incident",
        type: "Boolean",
        description: "Flag indicating if this is a major incident",
    },
    {
        internalName: "MajorIncidentStatus",
        displayName: "Major Incident Status",
        type: "Text",
        description: "Status of the major incident (Declared, Active, Resolved)",
    },
    {
        internalName: "MIMDeclaredDate",
        displayName: "MIM Declared Date",
        type: "DateTime",
        description: "When the major incident was declared",
    },
    {
        internalName: "MIMResolvedDate",
        displayName: "MIM Resolved Date",
        type: "DateTime",
        description: "When the major incident was resolved",
    },
    {
        internalName: "IncidentCommanderId",
        displayName: "Incident Commander ID",
        type: "Text",
        description: "User ID of the incident commander",
    },
    {
        internalName: "CommunicationLeadId",
        displayName: "Communication Lead ID",
        type: "Text",
        description: "User ID of the communication lead",
    },
    {
        internalName: "ImpactedServices",
        displayName: "Impacted Services",
        type: "Note",
        description: "JSON array of impacted service names",
    },
    {
        internalName: "AffectedUserCount",
        displayName: "Affected User Count",
        type: "Number",
        description: "Estimated number of affected users",
    },
    {
        internalName: "PIRRequired",
        displayName: "PIR Required",
        type: "Boolean",
        description: "Whether a PIR is required for this incident",
    },
    {
        internalName: "PIRStatus",
        displayName: "PIR Status",
        type: "Text",
        description: "Status of the PIR (Pending, InProgress, Complete)",
    },
    {
        internalName: "PIRDueDate",
        displayName: "PIR Due Date",
        type: "DateTime",
        description: "Due date for PIR completion",
    },
    {
        internalName: "ServiceCatalogItemId",
        displayName: "Service Catalog Item ID",
        type: "Text",
        description: "ID of the service catalog item this ticket was created from",
    },
    {
        internalName: "RequestVariables",
        displayName: "Request Variables",
        type: "Note",
        description: "JSON string of form field values from catalog request",
    },
    {
        internalName: "TemplateId",
        displayName: "Template ID",
        type: "Text",
        description: "ID of the incident template used",
    },
];
