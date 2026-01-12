import { SPHttpClient } from "@microsoft/sp-http";
import { ISlaDefinition, IOperationResult } from "../../models";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
export class SLAProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getSlaDefinitions(): Promise<IOperationResult<ISlaDefinition[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('SlaDefinitions')/items?$select=Id,Title,Priority,ResponseTimeMinutes,ResolutionTimeMinutes,IsActive,EscalationContactId,BusinessHoursOnly,Created,Modified&$filter=IsActive eq 1&$orderby=Priority asc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    console.warn(`[Resilient] SlaDefinitions list not found (HTTP ${response.status})`);
                    return this.ctx.success([]);
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const definitions = (data.value || []).map((item: any) => ({
                id: String(item.Id),
                name: item.Title,
                priority: item.Priority,
                responseTimeMinutes: item.ResponseTimeMinutes || 60,
                resolutionTimeMinutes: item.ResolutionTimeMinutes || 480,
                isActive: item.IsActive !== false,
                escalationContactId: item.EscalationContactId,
                businessHoursOnly: item.BusinessHoursOnly !== false,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            })) as ISlaDefinition[];
            return this.ctx.success(definitions);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getSlaDefinitionForPriority(priority: string): Promise<IOperationResult<ISlaDefinition | null>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('SlaDefinitions')/items?$select=Id,Title,Priority,ResponseTimeMinutes,ResolutionTimeMinutes,IsActive,EscalationContactId,BusinessHoursOnly,Created,Modified&$filter=Priority eq '${sanitizeODataString(priority)}' and IsActive eq 1&$top=1`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success(null);
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            if (!data.value || data.value.length === 0) {
                return this.ctx.success(null);
            }
            const item = data.value[0];
            return this.ctx.success({
                id: String(item.Id),
                name: item.Title,
                priority: item.Priority,
                responseTimeMinutes: item.ResponseTimeMinutes || 60,
                resolutionTimeMinutes: item.ResolutionTimeMinutes || 480,
                isActive: item.IsActive !== false,
                escalationContactId: item.EscalationContactId,
                businessHoursOnly: item.BusinessHoursOnly !== false,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            } as ISlaDefinition);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
}
