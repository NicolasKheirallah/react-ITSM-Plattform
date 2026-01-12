import * as React from "react";
import { WebPartContext } from "@microsoft/sp-webpart-base";
import { ICurrentUser, ISupportHubConfig, IAssignmentGroup, ISlaDefinition, IServiceCatalogItem, UserRole, IAppSettings, } from "../data/models";
import { IDataProvider, DataProviderFactory } from "../data/providers";
import { SettingsService } from "../services/SettingsService";
import { IncidentTemplateService } from "../services/IncidentTemplateService";
import { RoutingService } from "../services/RoutingService";
import { AutomationService } from "../services/AutomationService";
import { Logger } from "../utils/Logger";
import * as strings from "SupportHubWebPartStrings";
export interface IAppState {
    config: ISupportHubConfig;
    webPartContext: WebPartContext | null;
    dataProvider: IDataProvider | null;
    isInitialized: boolean;
    isInitializing: boolean;
    initError: string | null;
    currentUser: ICurrentUser | null;
    userGroups: string[];
    isSiteAdmin: boolean;
    settings: IAppSettings | null;
    assignmentGroups: IAssignmentGroup[];
    slaDefinitions: ISlaDefinition[];
    serviceCatalogItems: IServiceCatalogItem[];
    activeTab: string;
    selectedTicketId: string | null;
    selectedChangeId: string | null;
    selectedCIId: string | null;
    isPanelOpen: boolean;
    panelMode: "view" | "create" | "edit";
    ticketFilters: IPersistedFilters;
    changeFilters: IPersistedFilters;
    ciFilters: IPersistedFilters;
}
export interface IPersistedFilters {
    searchText?: string;
    status?: string[];
    priority?: string[];
    assignmentGroupId?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
}
export type AppAction = {
    type: "INITIALIZE_START";
} | {
    type: "INITIALIZE_SUCCESS";
    provider: IDataProvider;
    user: ICurrentUser;
    userGroups: string[];
    isSiteAdmin: boolean;
    settings: IAppSettings | null;
    groups: IAssignmentGroup[];
    slaDefinitions: ISlaDefinition[];
    catalogItems: IServiceCatalogItem[];
} | {
    type: "INITIALIZE_ERROR";
    error: string;
} | {
    type: "SET_CONFIG";
    config: Partial<ISupportHubConfig>;
} | {
    type: "SET_ACTIVE_TAB";
    tab: string;
} | {
    type: "SELECT_TICKET";
    ticketId: string | null;
} | {
    type: "SELECT_CHANGE";
    changeId: string | null;
} | {
    type: "SELECT_CI";
    ciId: string | null;
} | {
    type: "OPEN_PANEL";
    mode: "view" | "create" | "edit";
} | {
    type: "CLOSE_PANEL";
} | {
    type: "SET_TICKET_FILTERS";
    filters: IPersistedFilters;
} | {
    type: "SET_CHANGE_FILTERS";
    filters: IPersistedFilters;
} | {
    type: "SET_CI_FILTERS";
    filters: IPersistedFilters;
} | {
    type: "REFRESH_REFERENCE_DATA";
    groups: IAssignmentGroup[];
    slaDefinitions: ISlaDefinition[];
    catalogItems: IServiceCatalogItem[];
};
function appReducer(state: IAppState, action: AppAction): IAppState {
    switch (action.type) {
        case "INITIALIZE_START":
            return {
                ...state,
                isInitializing: true,
                initError: null,
            };
        case "INITIALIZE_SUCCESS":
            return {
                ...state,
                isInitialized: true,
                isInitializing: false,
                dataProvider: action.provider,
                currentUser: action.user,
                userGroups: action.userGroups,
                isSiteAdmin: action.isSiteAdmin,
                settings: action.settings,
                assignmentGroups: action.groups,
                slaDefinitions: action.slaDefinitions,
                serviceCatalogItems: action.catalogItems,
            };
        case "INITIALIZE_ERROR":
            return {
                ...state,
                isInitializing: false,
                initError: action.error,
            };
        case "SET_CONFIG":
            return {
                ...state,
                config: { ...state.config, ...action.config },
            };
        case "SET_ACTIVE_TAB":
            return {
                ...state,
                activeTab: action.tab,
                selectedTicketId: null,
                selectedChangeId: null,
                selectedCIId: null,
                isPanelOpen: false,
            };
        case "SELECT_TICKET":
            return {
                ...state,
                selectedTicketId: action.ticketId,
                isPanelOpen: action.ticketId !== null,
                panelMode: action.ticketId ? "view" : state.panelMode,
            };
        case "SELECT_CHANGE":
            return {
                ...state,
                selectedChangeId: action.changeId,
                isPanelOpen: action.changeId !== null,
                panelMode: action.changeId ? "view" : state.panelMode,
            };
        case "SELECT_CI":
            return {
                ...state,
                selectedCIId: action.ciId,
                isPanelOpen: action.ciId !== null,
                panelMode: action.ciId ? "view" : state.panelMode,
            };
        case "OPEN_PANEL":
            return {
                ...state,
                isPanelOpen: true,
                panelMode: action.mode,
            };
        case "CLOSE_PANEL":
            return {
                ...state,
                isPanelOpen: false,
                selectedTicketId: null,
                selectedChangeId: null,
                selectedCIId: null,
            };
        case "SET_TICKET_FILTERS":
            persistFilters("ticketFilters", action.filters);
            return {
                ...state,
                ticketFilters: action.filters,
            };
        case "SET_CHANGE_FILTERS":
            persistFilters("changeFilters", action.filters);
            return {
                ...state,
                changeFilters: action.filters,
            };
        case "SET_CI_FILTERS":
            persistFilters("ciFilters", action.filters);
            return {
                ...state,
                ciFilters: action.filters,
            };
        case "REFRESH_REFERENCE_DATA":
            return {
                ...state,
                assignmentGroups: action.groups,
                slaDefinitions: action.slaDefinitions,
                serviceCatalogItems: action.catalogItems,
            };
        default:
            return state;
    }
}
const STORAGE_KEY_PREFIX = "m365-support-hub-";
function persistFilters(key: string, filters: IPersistedFilters): void {
    try {
        localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(filters));
    }
    catch (error) {
        Logger.error("Failed to persist filters", error);
    }
}
function loadFilters(key: string): IPersistedFilters {
    try {
        const stored = localStorage.getItem(STORAGE_KEY_PREFIX + key);
        if (stored) {
            return JSON.parse(stored);
        }
    }
    catch (error) {
        Logger.error("Failed to load filters", error);
    }
    return {};
}
async function loadUserGroupIds(context: WebPartContext): Promise<string[]> {
    if (!context.msGraphClientFactory) {
        return [];
    }
    try {
        const client = await context.msGraphClientFactory.getClient("3");
        const groupIds: string[] = [];
        let nextUrl: string | undefined = "/me/transitiveMemberOf/microsoft.graph.group?$select=id";
        while (nextUrl) {
            const response = await client.api(nextUrl).get();
            const values = response?.value || [];
            for (const entry of values) {
                if (entry?.id) {
                    groupIds.push(entry.id);
                }
            }
            nextUrl = response["@odata.nextLink"];
            if (nextUrl && nextUrl.startsWith("https://graph.microsoft.com/v1.0")) {
                nextUrl = nextUrl.replace("https://graph.microsoft.com/v1.0", "");
            }
        }
        return groupIds;
    }
    catch (error) {
        Logger.warn("Failed to load AAD group memberships", error);
        return [];
    }
}
const defaultConfig: ISupportHubConfig = {
    siteUrl: "",
    defaultAssignmentGroup: "",
    businessHours: {
        startTime: "09:00",
        endTime: "17:00",
        businessDays: [1, 2, 3, 4, 5],
    },
    enableChangeModule: true,
    enableCmdbModule: true,
    enableSlaBadges: true,
};
function createInitialState(): IAppState {
    return {
        config: defaultConfig,
        webPartContext: null,
        dataProvider: null,
        isInitialized: false,
        isInitializing: false,
        initError: null,
        currentUser: null,
        userGroups: [],
        isSiteAdmin: false,
        settings: null,
        assignmentGroups: [],
        slaDefinitions: [],
        serviceCatalogItems: [],
        activeTab: "myTickets",
        selectedTicketId: null,
        selectedChangeId: null,
        selectedCIId: null,
        isPanelOpen: false,
        panelMode: "view",
        ticketFilters: loadFilters("ticketFilters"),
        changeFilters: loadFilters("changeFilters"),
        ciFilters: loadFilters("ciFilters"),
    };
}
export interface IAppContext {
    state: IAppState;
    dispatch: React.Dispatch<AppAction>;
    hasRole: (role: UserRole) => boolean;
    canViewTeamQueue: () => boolean;
    canManageChanges: () => boolean;
    canViewCMDB: () => boolean;
    canAccessModule: (moduleId: string) => boolean;
    canAccessSettings: () => boolean;
}
const AppContext = React.createContext<IAppContext | undefined>(undefined);
export interface IAppProviderProps {
    webPartContext: WebPartContext;
    config: ISupportHubConfig;
    children: React.ReactNode;
}
export const AppProvider: React.FC<IAppProviderProps> = (props) => {
    const { webPartContext, config, children } = props;
    const [state, dispatch] = React.useReducer(appReducer, {
        ...createInitialState(),
        config,
        webPartContext,
    });
    const providerRef = React.useRef<IDataProvider | null>(null);
    React.useEffect(() => {
        dispatch({ type: "SET_CONFIG", config });
    }, [
        config.siteUrl,
        config.defaultAssignmentGroup,
        config.businessHours,
        config.enableChangeModule,
        config.enableCmdbModule,
        config.enableSlaBadges,
    ]);
    React.useEffect(() => {
        let isCancelled = false;
        const initializeProvider = async (): Promise<void> => {
            dispatch({ type: "INITIALIZE_START" });
            try {
                const provider = DataProviderFactory.createProvider({
                    type: "sharepoint",
                    siteUrl: config.siteUrl || webPartContext.pageContext.web.absoluteUrl,
                    httpClient: webPartContext.spHttpClient,
                    msGraphClientFactory: webPartContext.msGraphClientFactory,
                    currentUserEmail: webPartContext.pageContext.user.email,
                });
                providerRef.current = provider;
                await provider.initialize();
                const settingsService = SettingsService.getInstance();
                settingsService.initialize(webPartContext);
                if (isCancelled) {
                    provider.dispose();
                    return;
                }
                const [userResult, groupsResult, slaResult, catalogResult, settings, userGroups,] = await Promise.all([
                    provider.getCurrentUser(),
                    provider.getAssignmentGroups(),
                    provider.getSlaDefinitions(),
                    provider.getServiceCatalogItems(),
                    settingsService.getSettings(),
                    loadUserGroupIds(webPartContext),
                ]);
                if (isCancelled) {
                    provider.dispose();
                    return;
                }
                if (!groupsResult.success ||
                    !slaResult.success ||
                    !catalogResult.success) {
                    throw new Error(strings.InitLoadReferenceDataError);
                }
                const isSiteAdmin = Boolean(webPartContext.pageContext.legacyPageContext?.isSiteAdmin);
                const baseUserEmail = userResult.email || webPartContext.pageContext.user.email || "";
                const normalizedGroups = userGroups || [];
                const normalizedRoles = isSiteAdmin
                    ? Array.from(new Set([...(userResult.roles || []), UserRole.Admin]))
                    : userResult.roles;
                const assignmentGroupIds = (userResult.assignmentGroupIds && userResult.assignmentGroupIds.length
                    ? userResult.assignmentGroupIds
                    : (groupsResult.data || [])
                        .filter((g) => normalizedGroups.includes(g.id))
                        .map((g) => g.id)) || [];
                const normalizedUser: ICurrentUser = {
                    ...userResult,
                    email: baseUserEmail,
                    roles: normalizedRoles,
                    assignmentGroupIds,
                };
                settingsService.setUserContext(baseUserEmail, normalizedGroups, isSiteAdmin);
                const restrictedProvider = settingsService.createAccessControlledProvider(provider, normalizedUser, normalizedGroups, isSiteAdmin);
                providerRef.current = restrictedProvider;
                IncidentTemplateService.getInstance().initialize(restrictedProvider);
                RoutingService.getInstance().initialize(restrictedProvider);
                AutomationService.getInstance().initialize(restrictedProvider);
                dispatch({
                    type: "INITIALIZE_SUCCESS",
                    provider: restrictedProvider,
                    user: normalizedUser,
                    userGroups: normalizedGroups,
                    isSiteAdmin,
                    settings,
                    groups: groupsResult.data || [],
                    slaDefinitions: slaResult.data || [],
                    catalogItems: catalogResult.data || [],
                });
            }
            catch (error) {
                if (!isCancelled) {
                    Logger.error("Failed to initialize M365 Support Hub", error);
                    dispatch({
                        type: "INITIALIZE_ERROR",
                        error: error instanceof Error ? error.message : strings.InitFailedError,
                    });
                }
            }
        };
        initializeProvider().catch((error) => {
            if (!isCancelled) {
                Logger.error("Provider initialization failed", error);
            }
        });
        return () => {
            isCancelled = true;
            if (providerRef.current) {
                providerRef.current.dispose();
                providerRef.current = null;
            }
        };
    }, [config.siteUrl, webPartContext]);
    const hasRole = React.useCallback((role: UserRole): boolean => {
        return state.currentUser?.roles?.includes(role) ?? false;
    }, [state.currentUser]);
    const canAccessModule = React.useCallback((moduleId: string): boolean => {
        return SettingsService.getInstance().canAccessModule(moduleId, state.currentUser?.email || "", state.userGroups || [], state.isSiteAdmin);
    }, [state.currentUser?.email, state.userGroups, state.isSiteAdmin]);
    const canAccessSettings = React.useCallback((): boolean => {
        return SettingsService.getInstance().canAccessSettings(state.currentUser?.email || "", state.userGroups || [], state.isSiteAdmin);
    }, [state.currentUser?.email, state.userGroups, state.isSiteAdmin]);
    const canViewTeamQueue = React.useCallback((): boolean => {
        return (canAccessModule("tickets") &&
            (hasRole(UserRole.Agent) || hasRole(UserRole.Admin)));
    }, [canAccessModule, hasRole]);
    const canManageChanges = React.useCallback((): boolean => {
        return (canAccessModule("changes") &&
            (hasRole(UserRole.ChangeManager) || hasRole(UserRole.Admin)));
    }, [canAccessModule, hasRole]);
    const canViewCMDB = React.useCallback((): boolean => {
        return (config.enableCmdbModule &&
            canAccessModule("cmdb") &&
            (hasRole(UserRole.Agent) ||
                hasRole(UserRole.ChangeManager) ||
                hasRole(UserRole.Admin)));
    }, [config.enableCmdbModule, canAccessModule, hasRole]);
    const contextValue: IAppContext = {
        state,
        dispatch,
        hasRole,
        canViewTeamQueue,
        canManageChanges,
        canViewCMDB,
        canAccessModule,
        canAccessSettings,
    };
    return (<AppContext.Provider value={contextValue}>{children}</AppContext.Provider>);
};
export function useAppContext(): IAppContext {
    const context = React.useContext(AppContext);
    if (!context) {
        throw new Error("useAppContext must be used within an AppProvider");
    }
    return context;
}
export function useDataProvider(): IDataProvider | null {
    const { state } = useAppContext();
    return state.dataProvider;
}
export function useCurrentUser(): ICurrentUser | null {
    const { state } = useAppContext();
    return state.currentUser;
}
export function useConfig(): ISupportHubConfig {
    const { state } = useAppContext();
    return state.config;
}
export function useAssignmentGroups(): IAssignmentGroup[] {
    const { state } = useAppContext();
    return state.assignmentGroups;
}
export function useSlaDefinitions(): ISlaDefinition[] {
    const { state } = useAppContext();
    return state.slaDefinitions;
}
export function useServiceCatalogItems(): IServiceCatalogItem[] {
    const { state } = useAppContext();
    return state.serviceCatalogItems;
}
export function useSettings(): IAppSettings | null {
    const { state } = useAppContext();
    return state.settings;
}
export function useWebPartContext(): WebPartContext | null {
    const { state } = useAppContext();
    return state.webPartContext;
}
