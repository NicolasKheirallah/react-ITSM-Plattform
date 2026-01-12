import { SPHttpClient } from "@microsoft/sp-http";
import { IConfigurationItem, ICIFilter, ICIRelationship, ICIWithRelationships, IImpactPreview, IOperationResult, IPagedResult, IQueryOptions, ITicket, IChangeRequest, ICIAuditEntry, } from "../../models";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { CONFIGURATION_ITEMS_LIST_NAME, TICKETS_LIST_NAME, CHANGE_REQUESTS_LIST_NAME, } from "../../provisioning/ListDefinitions";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
const CI_LIST_NAME = CONFIGURATION_ITEMS_LIST_NAME;
export class CMDBProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getConfigurationItems(filter?: ICIFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IConfigurationItem>>> {
        try {
            const desiredFields = [
                "Id",
                "Title",
                "CINumber",
                "CIType",
                "LifecycleStatus",
                "Description",
                "Environment",
                "Location",
            ];
            const fieldMap = await this.ctx.getListFieldMap(CI_LIST_NAME);
            const select = await this.ctx.resolveSelectFields(CI_LIST_NAME, desiredFields);
            let filterQuery = "";
            const clauses: string[] = [];
            if (filter?.type?.length) {
                const typeFilters = filter.type
                    .map((t) => `CIType eq '${t}'`)
                    .join(" or ");
                clauses.push(`(${typeFilters})`);
            }
            if (filter?.lifecycleState?.length) {
                const stateFilters = filter.lifecycleState
                    .map((s) => `LifecycleStatus eq '${s}'`)
                    .join(" or ");
                clauses.push(`(${stateFilters})`);
            }
            if (filter?.environment?.length) {
                const envFilters = filter.environment
                    .map((e) => `Environment eq '${e}'`)
                    .join(" or ");
                clauses.push(`(${envFilters})`);
            }
            if (filter?.searchText) {
                clauses.push(`substringof('${filter.searchText}', Title)`);
            }
            if (clauses.length > 0) {
                filterQuery = `&$filter=${clauses.join(" and ")}`;
            }
            const top = options?.pageSize || 100;
            const orderBy = options?.orderBy || "Title";
            const orderDir = options?.orderDirection || "asc";
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CONFIGURATION_ITEMS_LIST_NAME}')/items?$select=${select}&$top=${top}&$orderby=${orderBy} ${orderDir}${filterQuery}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    console.warn(`[Resilient] ${CONFIGURATION_ITEMS_LIST_NAME} list not found or invalid schema (HTTP ${response.status})`);
                    return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
                }
                throw new Error(response.statusText);
            }
            const json = await response.json();
            const items = json.value.map((i: any) => ({
                id: i.Id?.toString() || "",
                name: i.Title || "",
                ciNumber: this.ctx.getFieldValue<string>(i, "CINumber", fieldMap) || "",
                type: this.ctx.getFieldValue<string>(i, "CIType", fieldMap) || "",
                lifecycleState: this.ctx.getFieldValue<string>(i, "LifecycleStatus", fieldMap) ||
                    "",
                description: this.ctx.getFieldValue<string>(i, "Description", fieldMap) || "",
                environment: this.ctx.getFieldValue<string>(i, "Environment", fieldMap) || "",
                location: this.ctx.getFieldValue<string>(i, "Location", fieldMap) || "",
                createdOn: i.Created || new Date().toISOString(),
                modifiedOn: i.Modified || new Date().toISOString(),
            } as IConfigurationItem));
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: !!json["odata.nextLink"],
                nextLink: json["odata.nextLink"],
            });
        }
        catch (e) {
            console.error(e);
            return this.ctx.failure("SP_ERROR", "Failed to load CIs");
        }
    }
    public async getConfigurationItem(id: string): Promise<IOperationResult<IConfigurationItem>> {
        try {
            const desiredFields = [
                "Id",
                "Title",
                "CINumber",
                "CIType",
                "LifecycleStatus",
                "Description",
                "Environment",
                "Location",
                "Created",
                "Modified",
            ];
            const fieldMap = await this.ctx.getListFieldMap(CONFIGURATION_ITEMS_LIST_NAME);
            const select = await this.ctx.resolveSelectFields(CONFIGURATION_ITEMS_LIST_NAME, desiredFields);
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CONFIGURATION_ITEMS_LIST_NAME}')/items(${id})?$select=${select}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    return this.ctx.failure("NOT_FOUND", "Configuration item not found");
                }
                throw new Error(await response.text());
            }
            const item = await response.json();
            return this.ctx.success({
                id: item.Id?.toString() || "",
                name: item.Title || "",
                ciNumber: this.ctx.getFieldValue<string>(item, "CINumber", fieldMap) ||
                    `CI${item.Id}`,
                type: this.ctx.getFieldValue<string>(item, "CIType", fieldMap) || "",
                lifecycleState: this.ctx.getFieldValue<string>(item, "LifecycleStatus", fieldMap) ||
                    "",
                description: this.ctx.getFieldValue<string>(item, "Description", fieldMap) || "",
                environment: this.ctx.getFieldValue<string>(item, "Environment", fieldMap) || "",
                location: this.ctx.getFieldValue<string>(item, "Location", fieldMap) || "",
                createdOn: item.Created || new Date().toISOString(),
                modifiedOn: item.Modified || new Date().toISOString(),
            } as IConfigurationItem);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async createConfigurationItem(ci: Partial<IConfigurationItem>): Promise<IOperationResult<IConfigurationItem>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CONFIGURATION_ITEMS_LIST_NAME}')/items`;
            const desiredPayload = {
                Title: ci.name,
                CINumber: `CI${Date.now()}`,
                CIType: ci.type,
                LifecycleStatus: ci.lifecycleState,
                Description: ci.description || "",
                Environment: ci.environment || "",
                Location: ci.location || "",
            };
            const payload = await this.ctx.mapPayloadToInternalNames(CI_LIST_NAME, desiredPayload);
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            return this.ctx.success({
                ...ci,
                id: data.Id.toString(),
                ciNumber: desiredPayload.CINumber,
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IConfigurationItem);
        }
        catch (e) {
            console.error(e);
            return this.ctx.failure("SP_ERROR", "Failed to create CI");
        }
    }
    public async updateConfigurationItem(id: string, ci: Partial<IConfigurationItem>): Promise<IOperationResult<IConfigurationItem>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CI_LIST_NAME}')/items(${id})`;
            const desiredPayload: Record<string, unknown> = {};
            if (ci.name)
                desiredPayload.Title = ci.name;
            if (ci.type)
                desiredPayload.CIType = ci.type;
            if (ci.lifecycleState)
                desiredPayload.LifecycleStatus = ci.lifecycleState;
            if (ci.description)
                desiredPayload.Description = ci.description;
            if (ci.environment)
                desiredPayload.Environment = ci.environment;
            if (ci.location)
                desiredPayload.Location = ci.location;
            const payload = await this.ctx.mapPayloadToInternalNames(CI_LIST_NAME, desiredPayload);
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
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
                ...ci,
                id,
                modifiedOn: new Date().toISOString(),
            } as IConfigurationItem);
        }
        catch (e) {
            console.error(e);
            return this.ctx.failure("SP_ERROR", "Failed to update CI");
        }
    }
    public async deleteConfigurationItem(id: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CI_LIST_NAME}')/items(${id})`;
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
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async searchConfigurationItems(text: string): Promise<IOperationResult<IPagedResult<IConfigurationItem>>> {
        return this.getConfigurationItems({ searchText: text });
    }
    public async getConfigurationItemWithRelationships(id: string): Promise<IOperationResult<ICIWithRelationships>> {
        try {
            const ciResult = await this.getConfigurationItem(id);
            if (!ciResult.success || !ciResult.data) {
                return this.ctx.failure(ciResult.error?.code || "NOT_FOUND", ciResult.error?.message || "CI not found");
            }
            const relationshipsResult = await this.getCIRelationships(id);
            const relationships = relationshipsResult.success
                ? relationshipsResult.data || []
                : [];
            return this.ctx.success({
                ...ciResult.data,
                relationships,
                upstreamRelationships: [],
                downstreamRelationships: [],
            } as ICIWithRelationships);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getCIRelationships(id: string): Promise<IOperationResult<ICIRelationship[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('CIRelationships')/items?$filter=SourceCIId eq '${id}' or TargetCIId eq '${id}'`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    return this.ctx.success([]);
                }
                throw new Error(await response.text());
            }
            const data = await response.json();
            const relationships = (data.value || []).map((item: any) => ({
                id: String(item.Id),
                sourceCIId: item.SourceCIId,
                targetCIId: item.TargetCIId,
                relationshipType: item.RelationshipType,
                description: item.Description,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            } as ICIRelationship));
            return this.ctx.success(relationships);
        }
        catch (e) {
            return this.ctx.success([]);
        }
    }
    public async createCIRelationship(sourceCIId: string, targetCIId: string, relationshipType: string, description?: string): Promise<IOperationResult<ICIRelationship>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('CIRelationships')/items`;
            const payload = {
                Title: `${sourceCIId} -> ${targetCIId}`,
                SourceCIId: sourceCIId,
                TargetCIId: targetCIId,
                RelationshipType: relationshipType,
                Description: description,
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            return this.ctx.success({
                id: String(data.Id),
                sourceCIId,
                targetCIId,
                relationshipType,
                description,
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as ICIRelationship);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async deleteCIRelationship(id: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('CIRelationships')/items(${id})`;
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
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getImpactPreview(ids: string[]): Promise<IOperationResult<IImpactPreview>> {
        try {
            const allRelationships: ICIRelationship[] = [];
            const affectedCIIds = new Set<string>(ids);
            for (const id of ids) {
                const relResult = await this.getCIRelationships(id);
                if (relResult.success && relResult.data) {
                    allRelationships.push(...relResult.data);
                    relResult.data.forEach((rel) => {
                        affectedCIIds.add(rel.sourceCIId);
                        affectedCIIds.add(rel.targetCIId);
                    });
                }
            }
            const affectedCIs: IConfigurationItem[] = [];
            const affectedCIIdsArray = Array.from(affectedCIIds);
            for (const ciId of affectedCIIdsArray) {
                const ciResult = await this.getConfigurationItem(ciId);
                if (ciResult.success && ciResult.data) {
                    affectedCIs.push(ciResult.data);
                }
            }
            const directlyAffected = affectedCIs.filter((ci) => ids.indexOf(ci.id) > -1);
            return this.ctx.success({
                primaryCIIds: ids,
                affectedCIs,
                relationships: allRelationships,
                impactLevel: this.calculateImpactLevel(affectedCIs.length),
                summary: `${affectedCIs.length} configuration item(s) may be affected`,
                directlyAffectedCIs: directlyAffected,
                upstreamImpact: [],
                downstreamImpact: [],
                openTicketsOnAffectedCIs: [],
                scheduledChangesOnAffectedCIs: [],
            } as IImpactPreview);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async getTicketsForCI(id: string): Promise<IOperationResult<IPagedResult<ITicket>>> {
        try {
            const filter = `substringof('${id}', RequestVariables) or substringof('${id}', Description)`;
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${TICKETS_LIST_NAME}')/items?$select=Id,Title,Status,Created&$filter=${filter}&$top=20&$orderby=Created desc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok)
                return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
            const data = await response.json();
            const items = (data.value || []).map((t: any) => ({
                id: String(t.Id),
                subject: t.Title,
                status: t.Status,
                createdOn: t.Created,
                description: "",
            })) as ITicket[];
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: false,
            });
        }
        catch {
            return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
        }
    }
    public async getChangesForCI(id: string): Promise<IOperationResult<IPagedResult<IChangeRequest>>> {
        try {
            const filter = `substringof('${id}', AffectedCIIds)`;
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_REQUESTS_LIST_NAME}')/items?$select=Id,Title,Status,Created,ChangeType&$filter=${filter}&$top=20&$orderby=Created desc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok)
                return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
            const data = await response.json();
            const items = (data.value || []).map((c: any) => ({
                id: String(c.Id),
                subject: c.Title,
                status: c.Status,
                type: c.ChangeType,
                createdOn: c.Created,
                description: "",
            })) as IChangeRequest[];
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: false,
            });
        }
        catch {
            return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
        }
    }
    private calculateImpactLevel(affectedCount: number): "low" | "medium" | "high" | "critical" {
        if (affectedCount <= 1)
            return "low";
        if (affectedCount <= 5)
            return "medium";
        if (affectedCount <= 15)
            return "high";
        return "critical";
    }
    public async getCIAuditHistory(ciId: string): Promise<IOperationResult<ICIAuditEntry[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('CIAuditLog')/items?$filter=CIId eq '${ciId}'&$orderby=Created desc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404)
                    return this.ctx.success([]);
                throw new Error(await response.text());
            }
            const data = await response.json();
            const items = (data.value || []).map((i: any) => ({
                id: String(i.Id),
                ciId: i.CIId,
                action: i.Action,
                fieldChanged: i.FieldChanged,
                oldValue: i.OldValue,
                newValue: i.NewValue,
                changeDate: i.Created,
                changedBy: {
                    id: i.AuthorId,
                    displayName: i.Author?.Title || "Unknown",
                    email: i.Author?.Email || "",
                },
                comments: i.Comments,
            })) as ICIAuditEntry[];
            return this.ctx.success(items);
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
    public async createCIAuditEntry(entry: ICIAuditEntry): Promise<IOperationResult<ICIAuditEntry>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('CIAuditLog')/items`;
            const payload = {
                Title: `Audit for ${entry.ciId}`,
                CIId: entry.ciId,
                Action: entry.action,
                FieldChanged: entry.fieldChanged,
                OldValue: entry.oldValue,
                NewValue: entry.newValue,
                Comments: entry.comments,
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(payload),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                },
            });
            if (!response.ok)
                throw new Error(await response.text());
            const data = await response.json();
            return this.ctx.success({
                ...entry,
                id: String(data.Id),
                changeDate: new Date().toISOString(),
            });
        }
        catch (e) {
            return this.ctx.failure("SP_ERROR", (e as Error).message);
        }
    }
}
