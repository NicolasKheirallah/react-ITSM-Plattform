import { WebPartContext } from "@microsoft/sp-webpart-base";
import { SPHttpClient, SPHttpClientResponse } from "@microsoft/sp-http";
import { IAppSettings, IModuleAccessConfig, IGroupReference, DEFAULT_APP_SETTINGS, APP_MODULES, ICurrentUser, } from "../data/models";
import { Logger } from "../utils/Logger";
import { IDataProvider } from "../data/providers";
import { AccessControlledDataProvider } from "../data/providers/AccessControlledDataProvider";
import * as strings from "SupportHubWebPartStrings";
const SETTINGS_LIST_TITLE = "SupportHubSettings";
const SETTINGS_ITEM_TITLE = "AppSettings";
export interface ISettingsService {
    getSettings(): Promise<IAppSettings>;
    saveSettings(settings: IAppSettings): Promise<void>;
    canAccessModule(moduleId: string, userEmail?: string, userGroups?: string[], isSiteAdmin?: boolean): boolean;
    canAccessSettings(userEmail?: string, userGroups?: string[], isSiteAdmin?: boolean): boolean;
    setUserContext(userEmail: string, userGroups: string[], isSiteAdmin: boolean): void;
}
export class SettingsService implements ISettingsService {
    private static instance: SettingsService | null = null;
    private context: WebPartContext | null = null;
    private currentWebUrl: string | null = null;
    private cacheByWebUrl: Map<string, {
        settings: IAppSettings;
        timestamp: number;
        lastLoadFailed: boolean;
    }> = new Map();
    private readonly CACHE_DURATION_MS = 5 * 60 * 1000;
    private currentUserEmail: string | null = null;
    private currentUserGroups: string[] = [];
    private isSiteAdmin: boolean = false;
    private listItemEntityType: string | null = null;
    private constructor() { }
    public static getInstance(): SettingsService {
        if (!SettingsService.instance) {
            SettingsService.instance = new SettingsService();
        }
        return SettingsService.instance;
    }
    public initialize(context: WebPartContext): void {
        this.context = context;
        this.currentWebUrl = context.pageContext.web.absoluteUrl;
    }
    public setUserContext(userEmail: string, userGroups: string[], isSiteAdmin: boolean): void {
        this.currentUserEmail = userEmail;
        this.currentUserGroups = userGroups;
        this.isSiteAdmin = isSiteAdmin;
    }
    public async getSettings(): Promise<IAppSettings> {
        const cacheEntry = this.getCacheEntry();
        if (cacheEntry &&
            Date.now() - cacheEntry.timestamp < this.CACHE_DURATION_MS) {
            return cacheEntry.settings;
        }
        if (!this.context) {
            Logger.warn(strings.SettingsServiceNotInitialized);
            this.setCacheEntry({
                settings: { ...DEFAULT_APP_SETTINGS },
                lastLoadFailed: true,
            });
            return { ...DEFAULT_APP_SETTINGS };
        }
        try {
            const settings = await this.loadSettingsFromSharePoint();
            this.setCacheEntry({ settings, lastLoadFailed: false });
            return settings;
        }
        catch (error) {
            Logger.warn(strings.SettingsLoadFailed, error);
            this.setCacheEntry({
                settings: { ...DEFAULT_APP_SETTINGS },
                lastLoadFailed: true,
            });
            return { ...DEFAULT_APP_SETTINGS };
        }
    }
    public async saveSettings(settings: IAppSettings): Promise<void> {
        if (!this.context) {
            throw new Error(strings.SettingsServiceNotInitialized);
        }
        try {
            if (!this.canAccessSettings()) {
                throw new Error(strings.SettingsAccessDenied);
            }
            await this.saveSettingsToSharePoint(settings);
            this.setCacheEntry({ settings, lastLoadFailed: false });
            Logger.info(strings.SettingsSavedSuccess);
        }
        catch (error) {
            Logger.error(strings.SettingsSaveFailed, error);
            throw error;
        }
    }
    public static resetInstance(): void {
        SettingsService.instance = null;
    }
    public canAccessModule(moduleId: string, userEmail?: string, userGroups?: string[], isSiteAdmin?: boolean): boolean {
        const effectiveEmail = userEmail ?? this.currentUserEmail ?? "";
        const effectiveGroups = userGroups ?? this.currentUserGroups;
        const effectiveIsSiteAdmin = isSiteAdmin ?? this.isSiteAdmin;
        if (effectiveIsSiteAdmin) {
            return true;
        }
        const cacheEntry = this.getCacheEntry();
        if (!cacheEntry || cacheEntry.lastLoadFailed) {
            return false;
        }
        const moduleConfig = cacheEntry.settings.moduleAccess.find((m) => m.moduleId === moduleId);
        if (!moduleConfig) {
            return true;
        }
        if (!moduleConfig.enabled) {
            return false;
        }
        if (moduleConfig.accessGroups.length === 0 &&
            moduleConfig.accessUsers.length === 0) {
            return true;
        }
        const userInAccessList = moduleConfig.accessUsers.some((u) => u.email.toLowerCase() === effectiveEmail.toLowerCase());
        if (userInAccessList) {
            return true;
        }
        const userInAccessGroup = moduleConfig.accessGroups.some((g) => effectiveGroups.includes(g.id));
        if (userInAccessGroup) {
            return true;
        }
        return false;
    }
    public canAccessSettings(userEmail?: string, userGroups?: string[], isSiteAdmin?: boolean): boolean {
        const effectiveEmail = userEmail ?? this.currentUserEmail ?? "";
        const effectiveGroups = userGroups ?? this.currentUserGroups;
        const effectiveIsSiteAdmin = isSiteAdmin ?? this.isSiteAdmin;
        if (effectiveIsSiteAdmin) {
            return true;
        }
        const cacheEntry = this.getCacheEntry();
        if (!cacheEntry || cacheEntry.lastLoadFailed) {
            return false;
        }
        if (cacheEntry.settings.settingsAdminGroups.length === 0 &&
            cacheEntry.settings.settingsAdminUsers.length === 0) {
            return true;
        }
        const userInAdminList = cacheEntry.settings.settingsAdminUsers.some((u) => u.email.toLowerCase() === effectiveEmail.toLowerCase());
        if (userInAdminList) {
            return true;
        }
        const userInAdminGroup = cacheEntry.settings.settingsAdminGroups.some((g) => effectiveGroups.includes(g.id));
        if (userInAdminGroup) {
            return true;
        }
        return false;
    }
    public clearCache(): void {
        if (this.currentWebUrl) {
            this.cacheByWebUrl.delete(this.currentWebUrl);
        }
        else {
            this.cacheByWebUrl.clear();
        }
    }
    private getCacheEntry(): {
        settings: IAppSettings;
        timestamp: number;
        lastLoadFailed: boolean;
    } | null {
        if (!this.currentWebUrl) {
            return null;
        }
        return this.cacheByWebUrl.get(this.currentWebUrl) || null;
    }
    private setCacheEntry(entry: {
        settings: IAppSettings;
        lastLoadFailed: boolean;
    }): void {
        if (!this.currentWebUrl) {
            return;
        }
        this.cacheByWebUrl.set(this.currentWebUrl, {
            settings: entry.settings,
            timestamp: Date.now(),
            lastLoadFailed: entry.lastLoadFailed,
        });
    }
    public createAccessControlledProvider(provider: IDataProvider, user: ICurrentUser, userGroups: string[], isSiteAdmin: boolean): IDataProvider {
        return new AccessControlledDataProvider(provider, (moduleId) => this.canAccessModule(moduleId, user.email, userGroups, isSiteAdmin), () => this.canAccessSettings(user.email, userGroups, isSiteAdmin), user);
    }
    public getModuleConfig(moduleId: string): IModuleAccessConfig | undefined {
        const cacheEntry = this.getCacheEntry();
        return cacheEntry?.settings.moduleAccess.find((m) => m.moduleId === moduleId);
    }
    public async updateModuleAccess(moduleId: string, config: Partial<IModuleAccessConfig>): Promise<void> {
        const settings = await this.getSettings();
        const moduleIndex = settings.moduleAccess.findIndex((m) => m.moduleId === moduleId);
        if (moduleIndex >= 0) {
            settings.moduleAccess[moduleIndex] = {
                ...settings.moduleAccess[moduleIndex],
                ...config,
            };
            await this.saveSettings(settings);
        }
    }
    private async loadSettingsFromSharePoint(): Promise<IAppSettings> {
        if (!this.context) {
            throw new Error(strings.SettingsContextMissing);
        }
        const selectFields = [
            "Id",
            "Title",
            "ModuleAccess",
            "AutomationRules",
            "GeneralSettings",
            "SettingsAdminGroups",
            "SettingsAdminUsers",
            "Modified",
            "Editor/Title",
        ].join(",");
        const endpoint = `${this.context.pageContext.web.absoluteUrl}/_api/web/lists/getbytitle('${SETTINGS_LIST_TITLE}')/items?$select=${selectFields}&$expand=Editor&$filter=Title eq '${SETTINGS_ITEM_TITLE}'&$top=1`;
        let response: SPHttpClientResponse = await this.context.spHttpClient.get(endpoint, SPHttpClient.configurations.v1);
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error(strings.SettingsListNotFound);
            }
            if (response.status === 400 || response.status === 500) {
                const fallbackEndpoint = `${this.context.pageContext.web.absoluteUrl}/_api/web/lists/getbytitle('${SETTINGS_LIST_TITLE}')/items?$filter=Title eq '${SETTINGS_ITEM_TITLE}'&$top=1`;
                response = await this.context.spHttpClient.get(fallbackEndpoint, SPHttpClient.configurations.v1);
                if (!response.ok) {
                    throw new Error(strings.SettingsSyncError.replace("{0}", String(response.status)).replace("{1}", response.statusText));
                }
            }
            else {
                throw new Error(strings.SettingsSyncError.replace("{0}", String(response.status)).replace("{1}", response.statusText));
            }
        }
        const data = await response.json();
        if (!data.value || data.value.length === 0) {
            throw new Error(strings.SettingsItemNotFound);
        }
        const item = data.value[0];
        return this.parseSettingsFromListItem(item);
    }
    private async saveSettingsToSharePoint(settings: IAppSettings): Promise<void> {
        if (!this.context) {
            throw new Error(strings.SettingsContextMissing);
        }
        const itemData = this.serializeSettingsToListItem(settings);
        try {
            let existingSettingsId: string | null = null;
            try {
                const existingSettings = await this.loadSettingsFromSharePoint();
                existingSettingsId = existingSettings.id || null;
            }
            catch (error) {
                const message = error instanceof Error ? error.message : "";
                if (message !== strings.SettingsItemNotFound) {
                    throw error;
                }
            }
            const headers = {
                Accept: "application/json;odata=nometadata",
                "Content-Type": "application/json;odata=nometadata",
                "OData-Version": "",
            };
            if (existingSettingsId) {
                const endpoint = `${this.context.pageContext.web.absoluteUrl}/_api/web/lists/getbytitle('${SETTINGS_LIST_TITLE}')/items(${existingSettingsId})`;
                const response = await this.context.spHttpClient.post(endpoint, SPHttpClient.configurations.v1, {
                    headers: {
                        ...headers,
                        "If-Match": "*",
                        "X-HTTP-Method": "MERGE",
                    },
                    body: JSON.stringify(itemData),
                });
                if (!response.ok) {
                    const errText = await response.text();
                    console.error("Settings update failed details:", errText);
                    throw new Error(strings.SettingsSyncError.replace("{0}", String(response.status)).replace("{1}", errText));
                }
            }
            else {
                const endpoint = `${this.context.pageContext.web.absoluteUrl}/_api/web/lists/getbytitle('${SETTINGS_LIST_TITLE}')/items`;
                const response = await this.context.spHttpClient.post(endpoint, SPHttpClient.configurations.v1, {
                    headers: headers,
                    body: JSON.stringify({ ...itemData, Title: SETTINGS_ITEM_TITLE }),
                });
                if (!response.ok) {
                    const errText = await response.text();
                    console.error("Settings creation failed details:", errText);
                    throw new Error(strings.SettingsCreateError.replace("{0}", String(response.status)).replace("{1}", errText));
                }
            }
        }
        catch (error) {
            Logger.error(strings.SettingsSaveFailed, error);
            throw error;
        }
    }
    private parseSettingsFromListItem(item: Record<string, unknown>): IAppSettings {
        const moduleAccess = item.ModuleAccess
            ? JSON.parse(item.ModuleAccess as string)
            : DEFAULT_APP_SETTINGS.moduleAccess;
        const automationRules = item.AutomationRules
            ? JSON.parse(item.AutomationRules as string)
            : DEFAULT_APP_SETTINGS.automationRules;
        const generalSettings = item.GeneralSettings
            ? JSON.parse(item.GeneralSettings as string)
            : DEFAULT_APP_SETTINGS.generalSettings;
        const settingsAdminGroups = item.SettingsAdminGroups
            ? JSON.parse(item.SettingsAdminGroups as string)
            : [];
        const settingsAdminUsers = item.SettingsAdminUsers
            ? JSON.parse(item.SettingsAdminUsers as string)
            : [];
        return {
            id: String(item.Id || item.ID || ""),
            moduleAccess: this.ensureAllModules(moduleAccess),
            automationRules,
            generalSettings: {
                ...DEFAULT_APP_SETTINGS.generalSettings,
                ...generalSettings,
            },
            settingsAdminGroups,
            settingsAdminUsers,
            modifiedOn: (item.Modified as string) || new Date().toISOString(),
            modifiedBy: (item.Editor as {
                Title?: string;
            })?.Title || "",
        };
    }
    private serializeSettingsToListItem(settings: IAppSettings): Record<string, string> {
        return {
            ModuleAccess: JSON.stringify(settings.moduleAccess),
            AutomationRules: JSON.stringify(settings.automationRules),
            GeneralSettings: JSON.stringify(settings.generalSettings),
            SettingsAdminGroups: JSON.stringify(settings.settingsAdminGroups),
            SettingsAdminUsers: JSON.stringify(settings.settingsAdminUsers),
        };
    }
    private ensureAllModules(moduleAccess: IModuleAccessConfig[]): IModuleAccessConfig[] {
        const existingIds = new Set(moduleAccess.map((m) => m.moduleId));
        const missingModules = APP_MODULES.filter((m) => !existingIds.has(m.id)).map((m) => ({
            moduleId: m.id,
            moduleName: m.name,
            enabled: true,
            accessGroups: [] as IGroupReference[],
            accessUsers: [],
        }));
        return [...moduleAccess, ...missingModules];
    }
}
