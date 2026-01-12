export interface IModuleAccessConfig {
    moduleId: string;
    moduleName: string;
    enabled: boolean;
    accessGroups: IGroupReference[];
    accessUsers: IUserReference[];
}
export interface IGroupReference {
    id: string;
    displayName: string;
}
export interface IUserReference {
    id: string;
    displayName: string;
    email: string;
}
export interface IAutomationRuleConfig {
    ruleId: string;
    ruleName: string;
    enabled: boolean;
    trigger: string;
    description: string;
}
export type KBItemType = "simple" | "sharepoint-page" | "external";
export interface IKBItem {
    id: string;
    type: KBItemType;
    title: string;
    description?: string;
    category?: string;
    iconName?: string;
    imageUrl?: string;
    sortOrder?: number;
    accessGroups?: IGroupReference[];
    content?: string;
    pageUrl?: string;
    externalUrl?: string;
}
export interface IKBAutoSource {
    id: string;
    name: string;
    siteUrl: string;
    categoryManagedProperty?: string;
    additionalFilter?: string;
    accessGroups?: IGroupReference[];
    enabled?: boolean;
}
export interface IKBSettings {
    items: IKBItem[];
    autoSources: IKBAutoSource[];
    showCreateButton?: boolean;
    showManageLink?: boolean;
    defaultCategory?: string;
}
export const DEFAULT_KB_SETTINGS: IKBSettings = {
    items: [],
    autoSources: [],
    showCreateButton: true,
    showManageLink: true,
};
export interface IGeneralSettings {
    defaultAssignmentGroup: string;
    businessHoursStart: string;
    businessHoursEnd: string;
    businessDays: number[];
    enableEmailNotifications: boolean;
    enableTeamsNotifications: boolean;
    slaWarningThreshold: number;
    defaultPortalMode: "agent" | "employee";
    brandName?: string;
    brandLogoUrl?: string;
    brandPrimaryColor?: string;
    brandSecondaryColor?: string;
    bannerEnabled?: boolean;
    bannerMessage?: string;
    bannerType?: "info" | "success" | "warning" | "error";
    bannerLinkUrl?: string;
    bannerLinkText?: string;
    bannerDismissible?: boolean;
    kbConfig?: IKBSettings;
    itamCurrency?: string;
    itamCurrencySymbol?: string;
    itamDepreciationMethod?: "straight-line" | "declining-balance" | "none";
    itamAssetLifecycleYears?: number;
    itamWarrantyAlertDays?: number;
    itamLowStockThreshold?: number;
    itamEnableIntuneSync?: boolean;
    itamEnableLicenseManagement?: boolean;
    incidentPrefix?: string;
    nextIncidentNumber?: number;
    requestPrefix?: string;
    nextRequestNumber?: number;
}
export interface IAppSettings {
    id: string;
    moduleAccess: IModuleAccessConfig[];
    automationRules: IAutomationRuleConfig[];
    generalSettings: IGeneralSettings;
    settingsAdminGroups: IGroupReference[];
    settingsAdminUsers: IUserReference[];
    modifiedOn: string;
    modifiedBy: string;
}
export const APP_MODULES: Array<{
    id: string;
    name: string;
    icon: string;
    description: string;
}> = [
    {
        id: "dashboard",
        name: "Dashboard",
        icon: "ViewDashboard",
        description: "Agent dashboard with metrics and charts",
    },
    {
        id: "tickets",
        name: "Ticket Management",
        icon: "Ticket",
        description: "Incident and service request management",
    },
    {
        id: "changes",
        name: "Change Management",
        icon: "Sync",
        description: "Change request lifecycle management",
    },
    {
        id: "cmdb",
        name: "CMDB",
        icon: "Database",
        description: "Configuration item management",
    },
    {
        id: "knowledge",
        name: "Knowledge Base",
        icon: "Library",
        description: "Knowledge articles and documentation",
    },
    {
        id: "problems",
        name: "Problem Management",
        icon: "Bug",
        description: "Problem investigation and resolution",
    },
    {
        id: "assets",
        name: "Asset Management",
        icon: "Devices3",
        description: "IT asset lifecycle management",
    },
    {
        id: "portal",
        name: "Employee Portal",
        icon: "Contact",
        description: "Self-service portal for employees",
    },
];
export const AUTOMATION_TRIGGERS = [
    {
        id: "ticket_created",
        name: "Ticket Created",
        description: "When a new ticket is created",
    },
    {
        id: "ticket_updated",
        name: "Ticket Updated",
        description: "When a ticket is modified",
    },
    {
        id: "ticket_assigned",
        name: "Ticket Assigned",
        description: "When a ticket is assigned to someone",
    },
    {
        id: "sla_warning",
        name: "SLA Warning",
        description: "When SLA is at risk of breaching",
    },
    {
        id: "sla_breached",
        name: "SLA Breached",
        description: "When SLA has been breached",
    },
    {
        id: "change_submitted",
        name: "Change Submitted",
        description: "When a change is submitted for approval",
    },
    {
        id: "change_approved",
        name: "Change Approved",
        description: "When a change is approved",
    },
    {
        id: "change_rejected",
        name: "Change Rejected",
        description: "When a change is rejected",
    },
];
export const DEFAULT_APP_SETTINGS: IAppSettings = {
    id: "",
    moduleAccess: APP_MODULES.map((m) => ({
        moduleId: m.id,
        moduleName: m.name,
        enabled: true,
        accessGroups: [],
        accessUsers: [],
    })),
    automationRules: [
        {
            ruleId: "auto_assign",
            ruleName: "Auto-assign to default group",
            enabled: true,
            trigger: "ticket_created",
            description: "Automatically assign new tickets to the default assignment group",
        },
        {
            ruleId: "sla_breach_notify",
            ruleName: "SLA Breach Notification",
            enabled: true,
            trigger: "sla_breached",
            description: "Send notification when SLA is breached",
        },
        {
            ruleId: "high_priority_alert",
            ruleName: "High Priority Alert",
            enabled: true,
            trigger: "ticket_created",
            description: "Alert team leads for high/critical priority tickets",
        },
    ],
    generalSettings: {
        defaultAssignmentGroup: "",
        businessHoursStart: "09:00",
        businessHoursEnd: "17:00",
        businessDays: [1, 2, 3, 4, 5],
        enableEmailNotifications: false,
        enableTeamsNotifications: false,
        slaWarningThreshold: 80,
        defaultPortalMode: "employee",
        brandName: "M365 Support Hub",
        brandLogoUrl: "",
        brandPrimaryColor: "#0078d4",
        brandSecondaryColor: "#2b88d8",
        bannerEnabled: false,
        bannerMessage: "",
        bannerType: "info",
        bannerLinkUrl: "",
        bannerLinkText: "",
        bannerDismissible: true,
        itamCurrency: "USD",
        itamCurrencySymbol: "$",
        itamDepreciationMethod: "straight-line",
        itamAssetLifecycleYears: 5,
        itamWarrantyAlertDays: 30,
        itamLowStockThreshold: 5,
        itamEnableIntuneSync: true,
        itamEnableLicenseManagement: true,
        incidentPrefix: "INC-",
        nextIncidentNumber: 10000,
        requestPrefix: "REQ-",
        nextRequestNumber: 10000,
    },
    settingsAdminGroups: [],
    settingsAdminUsers: [],
    modifiedOn: new Date().toISOString(),
    modifiedBy: "",
};
