import { SPHttpClient } from "@microsoft/sp-http";
import { IServiceCatalogItem, IServiceCatalogItemInput, IServiceCatalogCategory, IServiceCatalogCategoryInput, IServiceCatalogCartItem, IServiceCatalogCartItemInput, IServiceCatalogApprovalProfile, IServiceCatalogApprovalProfileInput, IServiceCatalogApprovalRequest, IServiceCatalogApprovalRequestInput, IServiceCatalogItemConfig, IOperationResult, IKBAttachment, } from "../../models";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { SERVICE_CATALOG_ITEMS_LIST_NAME, SERVICE_CATALOG_CATEGORIES_LIST_NAME, SERVICE_CATALOG_CART_LIST_NAME, SERVICE_CATALOG_APPROVAL_PROFILES_LIST_NAME, } from "../../provisioning/ListDefinitions";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
import { SharePointQueryBuilder } from "../../../utils/SharePointQueryBuilder";
export class ServiceCatalogProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getServiceCatalogItems(): Promise<IOperationResult<IServiceCatalogItem[]>> {
        return this.ctx.withRetry(async () => {
            try {
                const fieldMap = await this.ctx.getListFieldMap(SERVICE_CATALOG_ITEMS_LIST_NAME);
                const desiredFields = [
                    "Id",
                    "Title",
                    "ItemName",
                    "Description",
                    "ShortDescription",
                    "Category",
                    "Subcategory",
                    "IconName",
                    "Color",
                    "DefaultPriority",
                    "DefaultAssignmentGroup",
                    "EstimatedDeliveryDays",
                    "IsActive",
                    "Status",
                    "Version",
                    "Featured",
                    "Tags",
                    "RequiresApproval",
                    "ApprovalGroupId",
                    "ApprovalProfileId",
                    "AllowAttachments",
                    "ApprovalFlowUrl",
                    "ApprovalFlowMode",
                    "ApprovalFlowUrls",
                    "AllowMultiple",
                    "SlaLabel",
                    "IsTemplate",
                    "TemplateCategory",
                    "Price",
                    "Cost",
                    "Currency",
                    "IsBundle",
                    "BundledItems",
                    "RequestCount",
                    "FormSchema",
                    "DeliveryTime",
                    "ConfigJson",
                    "AccessGroupId",
                ];
                const builder = new SharePointQueryBuilder();
                const getField = (name: string) => fieldMap.get(name.toLowerCase());
                desiredFields.forEach((f) => {
                    const actual = getField(f);
                    if (actual)
                        builder.select(actual);
                });
                builder.orderBy("Title");
                const primaryUrl = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${SERVICE_CATALOG_ITEMS_LIST_NAME}')/items?${builder.build()}`;
                const result = await this.ctx.safeGet<any>(primaryUrl);
                if (!result.success) {
                    const fallbackUrl = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${SERVICE_CATALOG_ITEMS_LIST_NAME}')/items?$orderby=Id asc`;
                    const fallbackResult = await this.ctx.safeGet<any>(fallbackUrl);
                    if (!fallbackResult.success) {
                        return this.ctx.failure("FETCH_ERROR", result.error?.message || "Failed to load catalog items");
                    }
                    const data = fallbackResult.data;
                    if (!data)
                        return this.ctx.success([]);
                    const items: IServiceCatalogItem[] = data.value.map((item: any) => this.mapServiceCatalogItem(item, fieldMap));
                    items.sort((a, b) => (a.name || "").localeCompare(b.name || "", undefined, {
                        sensitivity: "base",
                    }));
                    return this.ctx.success(items);
                }
                if (!result.data) {
                    console.warn(`[Resilient] ServiceCatalogItems list not found.`);
                    return this.ctx.success([]);
                }
                const data = result.data;
                let items: IServiceCatalogItem[] = data.value.map((item: any) => this.mapServiceCatalogItem(item, fieldMap));
                const currentUser = await this.ctx.getCurrentUser();
                if (items.length > 0) {
                    items = items.filter((item) => {
                        if (!item.accessGroupId)
                            return true;
                        return (!item.accessGroupId ||
                            (currentUser.groups || []).some((g) => g.id === item.accessGroupId || g.title === item.accessGroupId));
                    });
                }
                items.sort((a, b) => (a.name || "").localeCompare(b.name || "", undefined, {
                    sensitivity: "base",
                }));
                return this.ctx.success(items);
            }
            catch (error) {
                return this.ctx.failure("FETCH_ERROR", error instanceof Error ? error.message : "Unknown error", false, error instanceof Error ? error.stack : undefined);
            }
        });
    }
    public async getServiceCatalogCategories(): Promise<IOperationResult<IServiceCatalogCategory[]>> {
        return this.ctx.withRetry(async () => {
            try {
                const fieldMap = await this.ctx.getListFieldMap(SERVICE_CATALOG_CATEGORIES_LIST_NAME);
                const select = [
                    "Id",
                    "Title",
                    "Description",
                    "IconName",
                    "Color",
                    "SortOrder",
                    "ParentCategoryId",
                    "IsActive",
                    "ConfigJson",
                ];
                const selectSet = new Set<string>();
                select.forEach((field) => {
                    const key = field.toLowerCase();
                    if (key === "id" || key === "title") {
                        selectSet.add(fieldMap.get(key) || field);
                        return;
                    }
                    const internal = fieldMap.get(key);
                    if (internal)
                        selectSet.add(internal);
                });
                const safeSelect = Array.from(selectSet);
                const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${SERVICE_CATALOG_CATEGORIES_LIST_NAME}')/items?$select=${safeSelect.join(",")}&$orderby=SortOrder asc,Title asc`;
                const result = await this.ctx.safeGet<any>(url);
                if (!result.success)
                    return this.ctx.failure(result.error!.code, result.error!.message);
                if (!result.data) {
                    return this.ctx.success([]);
                }
                const data = result.data;
                const resolve = (field: string): string => fieldMap.get(field.toLowerCase()) || field;
                const items: IServiceCatalogCategory[] = data.value.map((item: any) => {
                    const config = this.ctx.safeParseConfig<any>(item[resolve("ConfigJson")]);
                    return {
                        id: String(item[resolve("Id")] ?? item.Id),
                        name: item[resolve("Title")],
                        description: config?.description || item[resolve("Description")] || "",
                        descriptions: config?.descriptions,
                        iconName: config?.iconName || item[resolve("IconName")],
                        color: config?.color || item[resolve("Color")],
                        sortOrder: config?.sortOrder ?? item[resolve("SortOrder")] ?? 0,
                        parentCategoryId: config?.parentCategoryId || item[resolve("ParentCategoryId")],
                        isActive: config?.isActive ?? item[resolve("IsActive")] !== false,
                        configJson: item[resolve("ConfigJson")],
                        createdOn: item.Created,
                        modifiedOn: item.Modified,
                    } as IServiceCatalogCategory;
                });
                return this.ctx.success(items);
            }
            catch (error) {
                return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
            }
        });
    }
    public async getServiceCatalogItem(id: string): Promise<IOperationResult<IServiceCatalogItem>> {
        return this.ctx.withRetry(async () => {
            try {
                const fieldMap = await this.ctx.getListFieldMap(SERVICE_CATALOG_ITEMS_LIST_NAME);
                const selectFields = [
                    "Id",
                    "Title",
                    "ItemName",
                    "Description",
                    "ShortDescription",
                    "Category",
                    "Subcategory",
                    "IconName",
                    "Color",
                    "DefaultPriority",
                    "DefaultAssignmentGroup",
                    "EstimatedDeliveryDays",
                    "IsActive",
                    "Status",
                    "Version",
                    "Featured",
                    "Tags",
                    "RequiresApproval",
                    "ApprovalGroupId",
                    "ApprovalProfileId",
                    "AllowAttachments",
                    "ApprovalFlowUrl",
                    "ApprovalFlowMode",
                    "ApprovalFlowUrls",
                    "AllowMultiple",
                    "SlaLabel",
                    "IsTemplate",
                    "TemplateCategory",
                    "Price",
                    "Cost",
                    "Currency",
                    "IsBundle",
                    "BundledItems",
                    "RequestCount",
                    "FormSchema",
                    "DeliveryTime",
                    "ConfigJson",
                    "AccessGroupId",
                ];
                const builder = new SharePointQueryBuilder();
                const getField = (name: string) => fieldMap.get(name.toLowerCase());
                selectFields.forEach((f) => {
                    const actual = getField(f);
                    if (actual)
                        builder.select(actual);
                });
                let url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${SERVICE_CATALOG_ITEMS_LIST_NAME}')/items(${id})?${builder.build()}`;
                let result = await this.ctx.safeGet<any>(url);
                if (!result.success) {
                    if (result.error!.code !== "NOT_FOUND") {
                        url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${SERVICE_CATALOG_ITEMS_LIST_NAME}')/items(${id})`;
                        result = await this.ctx.safeGet<any>(url);
                    }
                }
                if (!result.success)
                    return this.ctx.failure(result.error!.code, result.error!.message);
                if (!result.data)
                    return this.ctx.failure("NOT_FOUND", "Service Catalog Item not found");
                const catalogItem = this.mapServiceCatalogItem(result.data, fieldMap);
                const currentUser = await this.ctx.getCurrentUser();
                if (catalogItem.accessGroupId) {
                    const hasAccess = (currentUser.groups || []).some((g) => g.id === catalogItem.accessGroupId ||
                        g.title === catalogItem.accessGroupId);
                    if (!hasAccess) {
                        return this.ctx.failure("NOT_FOUND", "Service Catalog Item not found or access denied");
                    }
                }
                return this.ctx.success(catalogItem);
            }
            catch (error) {
                return this.ctx.failure("FETCH_ERROR", error instanceof Error ? error.message : "Unknown error", false, error instanceof Error ? error.stack : undefined);
            }
        });
    }
    public async createServiceCatalogItem(item: IServiceCatalogItemInput): Promise<IOperationResult<IServiceCatalogItem>> {
        try {
            const { payload, configJson, formSchema } = this.buildServiceCatalogItemPayload(item);
            const mappedPayload = await this.ctx.mapPayloadToInternalNames(SERVICE_CATALOG_ITEMS_LIST_NAME, payload);
            const createResult = await this.ctx.createListItem(SERVICE_CATALOG_ITEMS_LIST_NAME, mappedPayload);
            if (!createResult.success) {
                throw new Error(createResult.error ? createResult.error.message : "Unknown error");
            }
            const data = createResult.data;
            return this.ctx.success({
                ...item,
                id: data.Id.toString(),
                formSchema,
                configJson,
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IServiceCatalogItem);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async updateServiceCatalogItem(item: IServiceCatalogItem): Promise<IOperationResult<IServiceCatalogItem>> {
        try {
            const { payload, configJson, formSchema } = this.buildServiceCatalogItemPayload(item);
            const mappedPayload = await this.ctx.mapPayloadToInternalNames(SERVICE_CATALOG_ITEMS_LIST_NAME, payload);
            const updateResult = await this.ctx.updateListItem(SERVICE_CATALOG_ITEMS_LIST_NAME, item.id, mappedPayload);
            if (!updateResult.success) {
                throw new Error(updateResult.error ? updateResult.error.message : "Unknown error");
            }
            return this.ctx.success({
                ...item,
                formSchema,
                configJson,
                modifiedOn: new Date().toISOString(),
            });
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async deleteServiceCatalogItem(id: string): Promise<IOperationResult<void>> {
        try {
            const result = await this.ctx.deleteListItem(SERVICE_CATALOG_ITEMS_LIST_NAME, id);
            if (!result.success)
                throw new Error(result.error?.message);
            return this.ctx.success(undefined);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async createServiceCatalogCategory(category: IServiceCatalogCategoryInput): Promise<IOperationResult<IServiceCatalogCategory>> {
        try {
            const { payload, configJson } = this.buildServiceCatalogCategoryPayload(category);
            const mappedPayload = await this.ctx.mapPayloadToInternalNames(SERVICE_CATALOG_CATEGORIES_LIST_NAME, payload);
            const createResult = await this.ctx.createListItem(SERVICE_CATALOG_CATEGORIES_LIST_NAME, mappedPayload);
            if (!createResult.success) {
                throw new Error(createResult.error ? createResult.error.message : "Unknown error");
            }
            const data = createResult.data;
            return this.ctx.success({
                ...category,
                id: data.Id.toString(),
                configJson,
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IServiceCatalogCategory);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async updateServiceCatalogCategory(category: IServiceCatalogCategory): Promise<IOperationResult<IServiceCatalogCategory>> {
        try {
            const { payload, configJson } = this.buildServiceCatalogCategoryPayload(category);
            const mappedPayload = await this.ctx.mapPayloadToInternalNames(SERVICE_CATALOG_CATEGORIES_LIST_NAME, payload);
            const updateResult = await this.ctx.updateListItem(SERVICE_CATALOG_CATEGORIES_LIST_NAME, category.id, mappedPayload);
            if (!updateResult.success) {
                throw new Error(updateResult.error ? updateResult.error.message : "Unknown error");
            }
            return this.ctx.success({
                ...category,
                configJson,
                modifiedOn: new Date().toISOString(),
            });
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async deleteServiceCatalogCategory(id: string): Promise<IOperationResult<void>> {
        try {
            const result = await this.ctx.deleteListItem(SERVICE_CATALOG_CATEGORIES_LIST_NAME, id);
            if (!result.success)
                throw new Error(result.error?.message);
            return this.ctx.success(undefined);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async getServiceCatalogApprovalProfiles(): Promise<IOperationResult<IServiceCatalogApprovalProfile[]>> {
        try {
            const select = [
                "Id",
                "Title",
                "Description",
                "IsActive",
                "ApprovalGroupId",
                "ApprovalFlowMode",
                "ApprovalFlowUrls",
                "Created",
                "Modified",
            ];
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ServiceCatalogApprovalProfiles')/items?$select=${select.join(",")}&$orderby=Title asc`;
            const result = await this.ctx.safeGet<any>(url);
            if (!result.success)
                return this.ctx.failure(result.error!.code, result.error!.message);
            if (!result.data) {
                console.warn(`[Resilient] ServiceCatalogApprovalProfiles list not found.`);
                return this.ctx.success([]);
            }
            const data = result.data;
            const items: IServiceCatalogApprovalProfile[] = (data.value || []).map((item: any) => ({
                id: item.Id.toString(),
                name: item.Title,
                description: item.Description,
                isActive: item.IsActive !== false,
                approvalGroupId: item.ApprovalGroupId,
                approvalFlowMode: item.ApprovalFlowMode || "single",
                approvalFlowUrls: this.ctx.safeParseConfig<string[]>(item.ApprovalFlowUrls) ||
                    (item.ApprovalFlowUrls
                        ? String(item.ApprovalFlowUrls)
                            .split("\n")
                            .map((line: string) => line.trim())
                            .filter(Boolean)
                        : []),
                createdOn: item.Created,
                modifiedOn: item.Modified || item.Created,
            }));
            return this.ctx.success(items);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async createServiceCatalogApprovalProfile(profile: IServiceCatalogApprovalProfileInput): Promise<IOperationResult<IServiceCatalogApprovalProfile>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ServiceCatalogApprovalProfiles')/items`;
            const payload = {
                Title: profile.name,
                Description: profile.description,
                IsActive: profile.isActive ?? true,
                ApprovalGroupId: profile.approvalGroupId,
                ApprovalFlowMode: profile.approvalFlowMode,
                ApprovalFlowUrls: profile.approvalFlowUrls
                    ? JSON.stringify(profile.approvalFlowUrls)
                    : undefined,
            };
            const sanitizedPayload = await this.ctx.sanitizePayload("ServiceCatalogApprovalProfiles", payload);
            const createResult = await this.ctx.createListItem(SERVICE_CATALOG_APPROVAL_PROFILES_LIST_NAME, payload);
            if (!createResult.success) {
                throw new Error(createResult.error ? createResult.error.message : "Unknown error");
            }
            const data = createResult.data;
            return this.ctx.success({
                ...profile,
                id: data.Id.toString(),
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IServiceCatalogApprovalProfile);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async updateServiceCatalogApprovalProfile(profile: IServiceCatalogApprovalProfile): Promise<IOperationResult<IServiceCatalogApprovalProfile>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ServiceCatalogApprovalProfiles')/items(${profile.id})`;
            const payload = {
                Title: profile.name,
                Description: profile.description,
                IsActive: profile.isActive ?? true,
                ApprovalGroupId: profile.approvalGroupId,
                ApprovalFlowMode: profile.approvalFlowMode,
                ApprovalFlowUrls: profile.approvalFlowUrls
                    ? JSON.stringify(profile.approvalFlowUrls)
                    : undefined,
            };
            const sanitizedPayload = await this.ctx.sanitizePayload("ServiceCatalogApprovalProfiles", payload);
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(this.ctx.cleanPayload(sanitizedPayload)),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                    "X-HTTP-Method": "MERGE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            return this.ctx.success({
                ...profile,
                modifiedOn: new Date().toISOString(),
            });
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async deleteServiceCatalogApprovalProfile(id: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ServiceCatalogApprovalProfiles')/items(${id})`;
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                headers: { "X-HTTP-Method": "DELETE", "IF-MATCH": "*" },
            });
            if (!response.ok)
                throw new Error(await response.text());
            return this.ctx.success(undefined);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async getServiceCatalogApprovalRequests(ticketId: string): Promise<IOperationResult<IServiceCatalogApprovalRequest[]>> {
        try {
            const select = [
                "Id",
                "Title",
                "TicketId",
                "CatalogItemId",
                "CatalogItemName",
                "FlowUrl",
                "FlowMode",
                "Status",
                "ResponseCode",
                "ErrorMessage",
                "RequestedBy",
                "RequestedOn",
                "CorrelationId",
                "Created",
                "Modified",
            ];
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ServiceCatalogApprovalRequests')/items?$select=${select.join(",")}&$filter=TicketId eq '${sanitizeODataString(ticketId)}'&$orderby=Created desc`;
            const result = await this.ctx.safeGet<any>(url);
            if (!result.success)
                return this.ctx.failure(result.error!.code, result.error!.message);
            if (!result.data) {
                return this.ctx.success([]);
            }
            const data = result.data;
            const items: IServiceCatalogApprovalRequest[] = (data.value || []).map((item: any) => ({
                id: item.Id.toString(),
                ticketId: item.TicketId,
                catalogItemId: item.CatalogItemId,
                catalogItemName: item.CatalogItemName || item.Title,
                flowUrl: item.FlowUrl,
                flowMode: item.FlowMode || "single",
                status: item.Status || "pending",
                responseCode: item.ResponseCode,
                errorMessage: item.ErrorMessage,
                requestedBy: item.RequestedBy,
                requestedOn: item.RequestedOn,
                correlationId: item.CorrelationId,
                createdOn: item.Created,
                modifiedOn: item.Modified || item.Created,
            }));
            return this.ctx.success(items);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async createServiceCatalogApprovalRequest(request: IServiceCatalogApprovalRequestInput): Promise<IOperationResult<IServiceCatalogApprovalRequest>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ServiceCatalogApprovalRequests')/items`;
            const payload = {
                Title: request.catalogItemName || `Approval request ${request.ticketId}`,
                TicketId: request.ticketId,
                CatalogItemId: request.catalogItemId,
                CatalogItemName: request.catalogItemName,
                FlowUrl: request.flowUrl,
                FlowMode: request.flowMode,
                Status: request.status || "pending",
                ResponseCode: request.responseCode,
                ErrorMessage: request.errorMessage,
                RequestedBy: request.requestedBy,
                RequestedOn: request.requestedOn || new Date().toISOString(),
                CorrelationId: request.correlationId,
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(this.ctx.cleanPayload(payload)),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            return this.ctx.success({
                ...request,
                id: data.Id.toString(),
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IServiceCatalogApprovalRequest);
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    public async updateServiceCatalogApprovalRequest(request: IServiceCatalogApprovalRequest): Promise<IOperationResult<IServiceCatalogApprovalRequest>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ServiceCatalogApprovalRequests')/items(${request.id})`;
            const payload = {
                TicketId: request.ticketId,
                CatalogItemId: request.catalogItemId,
                CatalogItemName: request.catalogItemName,
                FlowUrl: request.flowUrl,
                FlowMode: request.flowMode,
                Status: request.status,
                ResponseCode: request.responseCode,
                ErrorMessage: request.errorMessage,
                RequestedBy: request.requestedBy,
                RequestedOn: request.requestedOn,
                CorrelationId: request.correlationId,
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(this.ctx.cleanPayload(payload)),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                    "X-HTTP-Method": "MERGE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            return this.ctx.success({
                ...request,
                modifiedOn: new Date().toISOString(),
            });
        }
        catch (error) {
            return this.ctx.failure("SP_ERROR", error instanceof Error ? error.message : "Unknown error");
        }
    }
    private buildServiceCatalogItemPayload(item: IServiceCatalogItemInput | IServiceCatalogItem): {
        payload: Record<string, unknown>;
        configJson: string;
        formSchema: string | undefined;
    } {
        const config: IServiceCatalogItemConfig = {
            description: item.description,
            shortDescription: item.shortDescription,
            descriptions: item.descriptions,
            category: item.category,
            subcategory: item.subcategory,
            iconName: item.iconName,
            color: item.color,
            defaultPriority: item.defaultPriority,
            defaultAssignmentGroupId: item.defaultAssignmentGroupId,
            estimatedDeliveryDays: item.estimatedDeliveryDays,
            isActive: item.isActive,
            status: item.status,
            version: item.version,
            featured: item.featured,
            tags: item.tags,
            requiresApproval: item.requiresApproval,
            approvalGroupId: item.approvalGroupId,
            approvalProfileId: item.approvalProfileId,
            approvalFlowUrl: item.approvalFlowUrl,
            approvalFlowMode: item.approvalFlowMode,
            approvalFlowUrls: item.approvalFlowUrls,
            allowAttachments: item.allowAttachments,
            allowMultiple: item.allowMultiple,
            slaLabel: item.slaLabel,
            isTemplate: item.isTemplate,
            templateCategory: item.templateCategory,
            price: item.price,
            cost: item.cost,
            currency: item.currency,
            isBundle: item.isBundle,
            bundledItems: item.bundledItems,
            requestCount: item.requestCount,
            formSchema: item.formSchema,
            deliveryTime: item.deliveryTime,
            accessGroupId: item.accessGroupId,
        };
        const configJson = JSON.stringify(config);
        const formSchema = typeof item.formSchema === "string"
            ? item.formSchema
            : item.formSchema
                ? JSON.stringify(item.formSchema)
                : undefined;
        const payload: Record<string, unknown> = {
            Title: item.name,
            ConfigJson: configJson,
            AccessGroupId: item.accessGroupId,
        };
        return { payload, configJson, formSchema };
    }
    private buildServiceCatalogCategoryPayload(category: IServiceCatalogCategoryInput | IServiceCatalogCategory): {
        payload: Record<string, unknown>;
        configJson: string;
    } {
        const config = {
            description: category.description,
            iconName: category.iconName,
            color: category.color,
            sortOrder: category.sortOrder,
            isActive: category.isActive,
            parentCategoryId: category.parentCategoryId,
        };
        const configJson = JSON.stringify(config);
        const payload: Record<string, unknown> = {
            Title: category.name,
            ConfigJson: configJson,
        };
        return { payload, configJson };
    }
    private mapServiceCatalogItem(item: any, fieldMap: Map<string, string>): IServiceCatalogItem {
        const resolve = (field: string): string => fieldMap.get(field.toLowerCase()) || field;
        const config = this.ctx.safeParseConfig<IServiceCatalogItemConfig>(item[resolve("ConfigJson")]);
        const bundledItems = config?.bundledItems ||
            this.ctx.safeParseConfig<string[]>(item[resolve("BundledItems")]) ||
            [];
        const formSchemaValue = config?.formSchema !== undefined
            ? config.formSchema
            : item[resolve("FormSchema")];
        const formSchema = typeof formSchemaValue === "string"
            ? formSchemaValue
            : formSchemaValue
                ? JSON.stringify(formSchemaValue)
                : undefined;
        return {
            id: String(item[resolve("Id")] ?? item.Id),
            name: item[resolve("ItemName")] ||
                item[resolve("Name")] ||
                item[resolve("Title")],
            description: config?.description || item[resolve("Description")] || "",
            shortDescription: config?.shortDescription || item[resolve("ShortDescription")],
            descriptions: config?.descriptions,
            category: config?.category || item[resolve("Category")],
            subcategory: config?.subcategory || item[resolve("Subcategory")],
            iconName: config?.iconName || item[resolve("IconName")],
            color: config?.color || item[resolve("Color")],
            defaultPriority: config?.defaultPriority || item[resolve("DefaultPriority")],
            defaultAssignmentGroupId: config?.defaultAssignmentGroupId ||
                item[resolve("DefaultAssignmentGroup")],
            estimatedDeliveryDays: config?.estimatedDeliveryDays || item[resolve("EstimatedDeliveryDays")],
            isActive: config?.isActive ?? item[resolve("IsActive")] !== false,
            status: config?.status || item[resolve("Status")],
            version: config?.version ?? item[resolve("Version")],
            featured: config?.featured ?? item[resolve("Featured")],
            tags: config?.tags ||
                this.ctx.safeParseConfig<string[]>(item[resolve("Tags")]) ||
                (item[resolve("Tags")]
                    ? String(item[resolve("Tags")])
                        .split(",")
                        .map((t: string) => t.trim())
                        .filter(Boolean)
                    : undefined),
            requiresApproval: config?.requiresApproval ?? item[resolve("RequiresApproval")],
            approvalGroupId: config?.approvalGroupId || item[resolve("ApprovalGroupId")],
            approvalProfileId: config?.approvalProfileId || item[resolve("ApprovalProfileId")],
            approvalFlowUrl: config?.approvalFlowUrl || item[resolve("ApprovalFlowUrl")],
            approvalFlowMode: config?.approvalFlowMode || item[resolve("ApprovalFlowMode")],
            approvalFlowUrls: config?.approvalFlowUrls ||
                this.ctx.safeParseConfig<string[]>(item[resolve("ApprovalFlowUrls")]) ||
                undefined,
            allowAttachments: config?.allowAttachments ?? item[resolve("AllowAttachments")] ?? true,
            allowMultiple: config?.allowMultiple ?? item[resolve("AllowMultiple")] ?? false,
            slaLabel: config?.slaLabel || item[resolve("SlaLabel")],
            isTemplate: config?.isTemplate ?? item[resolve("IsTemplate")] ?? false,
            templateCategory: config?.templateCategory || item[resolve("TemplateCategory")],
            price: config?.price ?? item[resolve("Price")] ?? 0,
            cost: config?.cost ?? item[resolve("Cost")],
            currency: config?.currency || item[resolve("Currency")] || "USD",
            isBundle: config?.isBundle ?? item[resolve("IsBundle")],
            bundledItems,
            requestCount: config?.requestCount ?? item[resolve("RequestCount")] ?? 0,
            formSchema: formSchema || item[resolve("FormSchema")],
            deliveryTime: config?.deliveryTime || item[resolve("DeliveryTime")],
            accessGroupId: config?.accessGroupId || item[resolve("AccessGroupId")],
            configJson: item[resolve("ConfigJson")],
            config,
            createdOn: new Date().toISOString(),
            modifiedOn: new Date().toISOString(),
        } as IServiceCatalogItem;
    }
}
