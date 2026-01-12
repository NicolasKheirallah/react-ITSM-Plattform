import { SPHttpClient, SPHttpClientResponse } from "@microsoft/sp-http";
import { MSGraphClientFactory } from "@microsoft/sp-http";
import { IOperationResult, ICurrentUser, UserRole, IAssignmentGroup, ICategoryRoutingRule, } from "../../models";
import { IDataProviderConfig } from "../IDataProvider";
import { BaseDataProvider } from "../BaseDataProvider";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { SharePointQueryBuilder } from "../../../utils/SharePointQueryBuilder";
import { CATEGORY_ROUTING_RULES_LIST_NAME } from "../../provisioning/ListDefinitions";
export interface ISharePointProviderContext {
    spHttpClient: SPHttpClient;
    siteUrl: string;
    msGraphClientFactory: MSGraphClientFactory;
    getListFieldMap: (listTitle: string) => Promise<Map<string, string>>;
    getListFieldNames: (listTitle: string) => Promise<Set<string>>;
    hasListField: (listTitle: string, fieldInternalName: string) => Promise<boolean>;
    isUserField: (listTitle: string, fieldName: string) => Promise<boolean>;
    mapPayloadToInternalNames: (listTitle: string, payload: Record<string, unknown>) => Promise<Record<string, unknown>>;
    resolveSelectFields: (listTitle: string, desiredFields: string[]) => Promise<string>;
    getFieldValue: <T>(item: any, fieldName: string, fieldMap: Map<string, string>) => T | undefined;
    getCurrentUser: () => Promise<ICurrentUser>;
    success: <T>(data: T) => IOperationResult<T>;
    failure: <T>(code: string, message: string, isRetryable?: boolean, details?: string) => IOperationResult<T>;
    withRetry: <T>(operation: () => Promise<IOperationResult<T>>, maxRetries?: number, baseDelayMs?: number) => Promise<IOperationResult<T>>;
    cleanPayload: (payload: Record<string, unknown>) => Record<string, unknown>;
    sanitizePayload: (listTitle: string, payload: Record<string, unknown>) => Promise<Record<string, unknown>>;
    safeParseConfig: <T>(raw?: string) => T | undefined;
    safeGet: <T>(url: string) => Promise<IOperationResult<T | null>>;
    createListItem: (listName: string, payload: any) => Promise<IOperationResult<any>>;
    updateListItem: (listName: string, id: string, payload: any) => Promise<IOperationResult<void>>;
    deleteListItem: (listName: string, id: string) => Promise<IOperationResult<void>>;
}
export class SharePointBaseProvider extends BaseDataProvider {
    protected spHttpClient: SPHttpClient;
    protected siteUrl: string;
    protected listFieldCache: Map<string, Set<string>> = new Map();
    protected listFieldMapCache: Map<string, Map<string, string>> = new Map();
    protected listFieldTypeCache: Map<string, Map<string, number>> = new Map();
    protected msGraphClientFactory: MSGraphClientFactory;
    private currentUserCache: ICurrentUser | undefined;
    constructor(configOrSpHttpClient: IDataProviderConfig | SPHttpClient, siteUrl?: string, msGraphClientFactory?: MSGraphClientFactory) {
        let config: IDataProviderConfig;
        if (configOrSpHttpClient instanceof SPHttpClient ||
            (configOrSpHttpClient &&
                "get" in configOrSpHttpClient &&
                typeof configOrSpHttpClient.get === "function")) {
            config = {
                siteUrl: siteUrl || "",
                httpClient: configOrSpHttpClient,
            } as any;
        }
        else {
            config = configOrSpHttpClient;
        }
        super(config);
        this.spHttpClient = config.httpClient as SPHttpClient;
        this.siteUrl = config.siteUrl || siteUrl || "";
        this.msGraphClientFactory =
            (config as any).msGraphClientFactory || msGraphClientFactory;
    }
    public async getGraphClient(): Promise<any> {
        return this.msGraphClientFactory.getClient("3");
    }
    public clearUserCache(): void {
        this.currentUserCache = undefined;
    }
    public async initialize(): Promise<void> {
        if (!this.spHttpClient) {
            throw new Error("SPHttpClient is required for SharePoint Provider");
        }
        if (!this.siteUrl) {
            throw new Error("Site URL is required for SharePoint Provider");
        }
        this._isInitialized = true;
    }
    public dispose(): void {
        this._isInitialized = false;
        this.listFieldCache.clear();
        this.listFieldMapCache.clear();
        this.listFieldTypeCache.clear();
        this.currentUserCache = undefined;
    }
    public async getListFieldMap(listTitle: string): Promise<Map<string, string>> {
        const key = listTitle.toLowerCase();
        const cached = this.listFieldMapCache.get(key);
        if (cached) {
            return cached;
        }
        const map = new Map<string, string>();
        map.set("id", "Id");
        map.set("title", "Title");
        const typeMap = new Map<string, number>();
        try {
            const url = `${this.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/fields?$select=InternalName,Title,Hidden,ReadOnlyField,Sealed,FieldTypeKind`;
            const response = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (response.ok) {
                const data = await response.json();
                const results = Array.isArray(data?.value)
                    ? data.value
                    : data?.d?.results;
                if (Array.isArray(results)) {
                    for (const field of results) {
                        const internal = field?.InternalName
                            ? String(field.InternalName)
                            : "";
                        const title = field?.Title ? String(field.Title) : "";
                        const internalLower = internal.toLowerCase();
                        const titleLower = title.toLowerCase();
                        const hidden = Boolean(field?.Hidden);
                        const readOnly = Boolean(field?.ReadOnlyField);
                        const sealed = Boolean(field?.Sealed);
                        const typeKind = typeof field?.FieldTypeKind === "number"
                            ? field.FieldTypeKind
                            : undefined;
                        if (internal && typeof typeKind === "number") {
                            typeMap.set(internalLower, typeKind);
                        }
                        const isSystemField = internalLower.startsWith("_") ||
                            internalLower.startsWith("linktitle") ||
                            internalLower.startsWith("linkfilename");
                        const isSelectable = !hidden && !readOnly && !sealed && !isSystemField;
                        if (internal && isSelectable) {
                            map.set(internalLower, internal);
                        }
                        if (title && isSelectable) {
                            const existing = map.get(titleLower);
                            if (!existing || internalLower === titleLower) {
                                map.set(titleLower, internal || title);
                            }
                            const titleSanitized = this.sanitizeFieldName(title).toLowerCase();
                            if (titleSanitized !== titleLower && !map.has(titleSanitized)) {
                                map.set(titleSanitized, internal || title);
                            }
                        }
                        const internalSanitized = internalLower.replace(/_x0020_/g, "");
                        if (!map.has(internalSanitized)) {
                            map.set(internalSanitized, internal);
                        }
                    }
                }
            }
        }
        catch (e) {
            console.error("Error fetching list fields", e);
        }
        this.listFieldMapCache.set(key, map);
        const fieldNames = new Set<string>(Array.from(map.keys()));
        this.listFieldCache.set(key, fieldNames);
        this.listFieldTypeCache.set(key, typeMap);
        return map;
    }
    public async getListFieldNames(listTitle: string): Promise<Set<string>> {
        const key = listTitle.toLowerCase();
        const cached = this.listFieldCache.get(key);
        if (cached) {
            return cached;
        }
        const map = await this.getListFieldMap(listTitle);
        return new Set<string>(Array.from(map.keys()));
    }
    public async hasListField(listTitle: string, fieldInternalName: string): Promise<boolean> {
        const fields = await this.getListFieldNames(listTitle);
        return fields.has(fieldInternalName.toLowerCase());
    }
    public async isUserField(listTitle: string, fieldName: string): Promise<boolean> {
        const fieldMap = await this.getListFieldMap(listTitle);
        const internal = fieldMap.get(fieldName.toLowerCase()) || fieldName;
        const typeMap = this.listFieldTypeCache.get(listTitle.toLowerCase());
        const typeKind = typeMap?.get(internal.toLowerCase());
        return typeKind === 20;
    }
    public getFieldValue<T>(item: any, fieldName: string, fieldMap: Map<string, string>): T | undefined {
        const internalName = fieldMap.get(fieldName.toLowerCase());
        if (internalName && item[internalName] !== undefined) {
            return item[internalName] as T;
        }
        return item[fieldName] as T;
    }
    public async mapPayloadToInternalNames(listTitle: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
        const map = await this.getListFieldMap(listTitle);
        const mapped: Record<string, unknown> = {};
        Object.entries(payload).forEach(([key, value]) => {
            const lower = key.toLowerCase();
            const internal = map.get(lower);
            if (internal) {
                mapped[internal] = value;
                return;
            }
            if (lower === "title" || lower === "id") {
                mapped[key] = value;
            }
        });
        return mapped;
    }
    public async resolveSelectFields(listTitle: string, desiredFields: string[]): Promise<string> {
        const fieldMap = await this.getListFieldMap(listTitle);
        const resolved: string[] = [];
        for (const field of desiredFields) {
            const lower = field.toLowerCase();
            const actual = fieldMap.get(lower);
            if (actual) {
                resolved.push(actual);
            }
            else {
                resolved.push(field);
            }
        }
        return resolved.join(",");
    }
    public cleanPayload(payload: Record<string, unknown>): Record<string, unknown> {
        const cleaned: Record<string, unknown> = {};
        Object.entries(payload).forEach(([key, value]) => {
            if (value !== undefined) {
                cleaned[key] = value;
            }
        });
        return cleaned;
    }
    public safeParseConfig<T>(raw?: string): T | undefined {
        if (!raw) {
            return undefined;
        }
        try {
            return JSON.parse(raw) as T;
        }
        catch {
            return undefined;
        }
    }
    public async safeGet<T>(url: string): Promise<IOperationResult<T | null>> {
        try {
            const response = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    return this.success(null);
                }
                return this.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            return this.success(data as T);
        }
        catch (e: any) {
            return this.failure("SP_EXCEPTION", e.message);
        }
    }
    public async createListItem(listName: string, payload: any): Promise<IOperationResult<any>> {
        try {
            const url = `${this.siteUrl}/_api/web/lists/getbytitle('${listName}')/items`;
            const response = await this.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                    "OData-Version": "",
                },
                body: JSON.stringify(await this.sanitizePayload(listName, payload)),
            });
            if (!response.ok) {
                return this.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            return this.success(data);
        }
        catch (e: any) {
            return this.failure("SP_EXCEPTION", e.message);
        }
    }
    public async updateListItem(listName: string, id: string, payload: any): Promise<IOperationResult<void>> {
        try {
            const url = `${this.siteUrl}/_api/web/lists/getbytitle('${listName}')/items(${id})`;
            const response = await this.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                    "OData-Version": "",
                    "IF-MATCH": "*",
                    "X-HTTP-Method": "MERGE",
                },
                body: JSON.stringify(await this.sanitizePayload(listName, payload)),
            });
            if (!response.ok) {
                return this.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.success(undefined);
        }
        catch (e: any) {
            return this.failure("SP_EXCEPTION", e.message);
        }
    }
    public async deleteListItem(listName: string, id: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.siteUrl}/_api/web/lists/getbytitle('${listName}')/items(${id})`;
            const response = await this.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                headers: {
                    "X-HTTP-Method": "DELETE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok) {
                return this.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.success(undefined);
        }
        catch (e: any) {
            return this.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getCurrentUser(): Promise<ICurrentUser> {
        if (this.currentUserCache) {
            return this.currentUserCache;
        }
        try {
            const userResponse = await this.spHttpClient.get(`${this.siteUrl}/_api/web/currentuser?$select=Id,Title,Email,IsSiteAdmin`, SPHttpClient.configurations.v1);
            if (!userResponse.ok) {
                throw new Error(`Failed to load current user: ${userResponse.statusText}`);
            }
            const user = await userResponse.json();
            const userId = user.Id;
            let roles: UserRole[] = [UserRole.EndUser];
            let userGroups: {
                id: string;
                title: string;
            }[] = [];
            if (user.IsSiteAdmin) {
                roles = [UserRole.Admin, UserRole.Agent, UserRole.ChangeManager];
            }
            else {
                try {
                    const groupsResponse = await this.spHttpClient.get(`${this.siteUrl}/_api/web/currentuser/groups?$select=Id,Title`, SPHttpClient.configurations.v1);
                    if (groupsResponse.ok) {
                        const groups = await groupsResponse.json();
                        userGroups = (groups.value || []).map((g: any) => ({
                            id: String(g.Id),
                            title: g.Title,
                        }));
                        const titles = userGroups.map((g) => g.title.toLowerCase());
                        if (titles.some((t: string) => t.includes("support hub admins"))) {
                            roles = [UserRole.Admin, UserRole.Agent, UserRole.ChangeManager];
                        }
                        else {
                            if (titles.some((t: string) => t.includes("support hub agents"))) {
                                roles = Array.from(new Set([...roles, UserRole.Agent]));
                            }
                            if (titles.some((t: string) => t.includes("support hub change managers"))) {
                                roles = Array.from(new Set([...roles, UserRole.ChangeManager]));
                            }
                        }
                    }
                }
                catch { }
            }
            const assignmentGroupIds = await this.getUserAssignmentGroups(userId);
            if (assignmentGroupIds.length > 0) {
                roles = Array.from(new Set([...roles, UserRole.Agent]));
            }
            this.currentUserCache = {
                id: String(userId),
                displayName: user.Title,
                email: user.Email,
                roles,
                assignmentGroupIds,
                groups: userGroups,
            };
            return this.currentUserCache;
        }
        catch (error) {
            return {
                id: "unknown",
                displayName: "Unknown User",
                email: "",
                roles: [UserRole.EndUser],
                assignmentGroupIds: [],
            };
        }
    }
    protected async getUserAssignmentGroups(userId: number): Promise<string[]> {
        try {
            const listTitle = "AssignmentGroups";
            const builder = new SharePointQueryBuilder()
                .select("GroupId")
                .filter(`Members/Id eq ${userId} and IsActive eq 1`);
            const endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items?${builder.build()}`;
            const response = await this.spHttpClient.get(endpoint, SPHttpClient.configurations.v1);
            if (response.ok) {
                const data = await response.json();
                const results = (data.value || []) as any[];
                return results.map((r) => r.GroupId).filter(Boolean);
            }
            return [];
        }
        catch {
            return [];
        }
    }
    protected sanitizeFieldName(name: string): string {
        return name.replace(/[^a-zA-Z0-9]/g, "");
    }
    public getContext(): ISharePointProviderContext {
        return {
            spHttpClient: this.spHttpClient,
            siteUrl: this.siteUrl,
            msGraphClientFactory: this.msGraphClientFactory,
            getListFieldMap: this.getListFieldMap.bind(this),
            getListFieldNames: this.getListFieldNames.bind(this),
            hasListField: this.hasListField.bind(this),
            isUserField: this.isUserField.bind(this),
            mapPayloadToInternalNames: this.mapPayloadToInternalNames.bind(this),
            resolveSelectFields: this.resolveSelectFields.bind(this),
            getFieldValue: this.getFieldValue.bind(this),
            getCurrentUser: this.getCurrentUser.bind(this),
            success: this.success.bind(this),
            failure: this.failure.bind(this),
            withRetry: this.withRetry.bind(this),
            cleanPayload: this.cleanPayload.bind(this),
            sanitizePayload: this.sanitizePayload.bind(this),
            safeParseConfig: this.safeParseConfig.bind(this),
            safeGet: this.safeGet.bind(this),
            createListItem: this.createListItem.bind(this),
            updateListItem: this.updateListItem.bind(this),
            deleteListItem: this.deleteListItem.bind(this),
        };
    }
    public async sanitizePayload(listTitle: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
        const fieldMap = await this.getListFieldMap(listTitle);
        const uniqueFieldNames = new Set(Array.from(fieldMap.values()).map((f) => f.toLowerCase()));
        const validFields = new Set<string>();
        fieldMap.forEach((internal) => validFields.add(internal.toLowerCase()));
        const sanitized: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(payload)) {
            const lowerKey = key.toLowerCase();
            if (lowerKey.startsWith("__") || lowerKey === "odata-type") {
                sanitized[key] = value;
                continue;
            }
            if (validFields.has(lowerKey) || fieldMap.has(lowerKey)) {
                sanitized[key] = value;
            }
            else {
                const isIdField = lowerKey.endsWith("id");
                if (isIdField) {
                    const baseFieldName = lowerKey.slice(0, -2);
                    if (validFields.has(baseFieldName) || fieldMap.has(baseFieldName)) {
                        sanitized[key] = value;
                        continue;
                    }
                }
            }
        }
        return sanitized;
    }
    public createContext(): ISharePointProviderContext {
        return this.getContext();
    }
    public async getAssignmentGroups(): Promise<IOperationResult<IAssignmentGroup[]>> {
        try {
            const builder = new SharePointQueryBuilder()
                .filter("IsActive eq 1")
                .orderBy("Title");
            const endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('AssignmentGroups')/items?${builder.build()}`;
            const response = await this.spHttpClient.get(endpoint, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.success([]);
                }
                return this.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const groups = (data.value || []).map((item: any) => ({
                id: item.GroupId || item.Id.toString(),
                name: item.Title,
                description: item.Description,
                email: item.Email,
                managerId: item.ManagerId ? String(item.ManagerId) : undefined,
                isActive: item.IsActive !== false,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            } as IAssignmentGroup));
            return this.success(groups);
        }
        catch (e: any) {
            return this.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getAssignmentGroup(id: string): Promise<IOperationResult<IAssignmentGroup>> {
        try {
            const isNumeric = /^\d+$/.test(id);
            let endpoint = "";
            if (isNumeric) {
                endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('AssignmentGroups')/items(${id})`;
            }
            else {
                const builder = new SharePointQueryBuilder()
                    .filter(`GroupId eq '${sanitizeODataString(id)}'`)
                    .top(1);
                endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('AssignmentGroups')/items?${builder.build()}`;
            }
            const response = await this.spHttpClient.get(endpoint, SPHttpClient.configurations.v1);
            if (!response.ok) {
                return this.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const item = data.value ? data.value[0] : data;
            if (!item) {
                return this.failure("NOT_FOUND", "Assignment group not found");
            }
            return this.success({
                id: item.GroupId || item.Id.toString(),
                name: item.Title,
                description: item.Description,
                email: item.Email,
                managerId: item.ManagerId ? String(item.ManagerId) : undefined,
                isActive: item.IsActive !== false,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            } as IAssignmentGroup);
        }
        catch (e: any) {
            return this.failure("SP_EXCEPTION", e.message);
        }
    }
    public clearCache(): void {
        this.listFieldCache.clear();
        this.listFieldMapCache.clear();
        this.listFieldTypeCache.clear();
    }
    public async getAssignmentGroupMembers(id: string): Promise<IOperationResult<ICurrentUser[]>> {
        try {
            const isNumeric = /^\d+$/.test(id);
            let endpoint = "";
            const builder = new SharePointQueryBuilder();
            builder
                .select("Members/Id", "Members/Title", "Members/EMail")
                .expand("Members");
            if (isNumeric) {
                endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('AssignmentGroups')/items(${id})?${builder.build()}`;
            }
            else {
                builder.filter(`GroupId eq '${sanitizeODataString(id)}'`).top(1);
                endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('AssignmentGroups')/items?${builder.build()}`;
            }
            const response = await this.spHttpClient.get(endpoint, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404)
                    return this.success([]);
                return this.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const item = data.value ? data.value[0] : data;
            if (!item || !item.Members) {
                return this.success([]);
            }
            const members = (item.Members || []).map((m: any) => ({
                id: String(m.Id),
                displayName: m.Title,
                email: m.EMail || m.Email || "",
                roles: [UserRole.EndUser],
                assignmentGroupIds: [],
            })) as ICurrentUser[];
            return this.success(members);
        }
        catch (e: any) {
            return this.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getRoutingRules(): Promise<IOperationResult<ICategoryRoutingRule[]>> {
        try {
            const builder = new SharePointQueryBuilder()
                .select("Id", "Category", "Subcategory", "AssignmentGroupId", "IsActive", "SortOrder")
                .filter("IsActive eq 1")
                .orderBy("SortOrder", "asc");
            const response = await this.spHttpClient.get(`${this.siteUrl}/_api/web/lists/getbytitle('${CATEGORY_ROUTING_RULES_LIST_NAME}')/items?${builder.build()}`, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    return this.success([]);
                }
                return this.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const rules = (data.value || []).map((item: any) => ({
                id: String(item.Id),
                category: item.Category,
                subcategory: item.Subcategory,
                assignmentGroupId: item.AssignmentGroupId,
                isActive: item.IsActive !== false,
                sortOrder: item.SortOrder || 0,
            } as ICategoryRoutingRule));
            return this.success(rules);
        }
        catch (e: any) {
            return this.failure("SP_EXCEPTION", e.message);
        }
    }
}
