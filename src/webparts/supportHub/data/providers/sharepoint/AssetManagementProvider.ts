import { SPHttpClient } from "@microsoft/sp-http";
import { IAsset, IAssetFilter, IAssetHistory, AssetStatus, AssetType, IStockroom, IOperationResult, IPagedResult, IQueryOptions, } from "../../models";
import { ASSET_HISTORY_LIST_NAME, STOCKROOMS_LIST_NAME, ASSETS_LIST_NAME, } from "../../provisioning/ListDefinitions";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
import { SharePointQueryBuilder } from "../../../utils/SharePointQueryBuilder";
import { sanitizeODataString } from "../../../utils/Sanitization";
export class AssetManagementProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getAssets(filter?: IAssetFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IAsset>>> {
        try {
            const listTitle = ASSETS_LIST_NAME;
            const builder = new SharePointQueryBuilder();
            const fieldMap = await this.ctx.getListFieldMap(listTitle);
            const getField = (name: string) => fieldMap.get(name.toLowerCase());
            const desiredFields = [
                "Id",
                "Title",
                "AssetTag",
                "SerialNumber",
                "Model",
                "Manufacturer",
                "AssetType",
                "Status",
                "Cost",
                "PurchaseDate",
                "WarrantyExpiration",
                "WarrantySupportLink",
                "Vendor",
                "Location",
                "Stockroom",
                "SupportTeam",
                "DeviceID",
                "EntraDeviceId",
                "HardwareHash",
                "MACAddress",
                "IPAddress",
                "OSVersion",
                "LastCheckIn",
                "Created",
                "Modified",
            ];
            desiredFields.forEach((f) => {
                const actual = getField(f);
                if (actual)
                    builder.select(actual);
            });
            const assignedToField = getField("AssignedTo");
            if (assignedToField) {
                builder
                    .select(`${assignedToField}/Title`, `${assignedToField}/Id`, `${assignedToField}/EMail`)
                    .expand(assignedToField);
            }
            if (filter?.status && filter.status.length > 0) {
                const statusFilters = filter.status
                    .map((s) => `Status eq '${s}'`)
                    .join(" or ");
                builder.filter(`(${statusFilters})`);
            }
            const endpoint = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items?${builder.build()}`;
            const safeResult = await this.ctx.safeGet<any>(endpoint);
            if (!safeResult.success) {
                return this.ctx.failure(safeResult.error!.code, safeResult.error!.message);
            }
            if (!safeResult.data) {
                console.warn(`[Resilient] Assets list not found or invalid schema.`);
                return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
            }
            const json = safeResult.data;
            const assets: IAsset[] = json.value.map((item: any) => this.mapAsset(item, fieldMap, getField));
            return this.ctx.success({
                items: assets,
                totalCount: assets.length,
                hasMore: !!json["odata.nextLink"],
                hasNext: !!json["odata.nextLink"],
                nextLink: json["odata.nextLink"],
            });
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getAsset(id: string): Promise<IOperationResult<IAsset>> {
        try {
            const listTitle = ASSETS_LIST_NAME;
            const builder = new SharePointQueryBuilder();
            const fieldMap = await this.ctx.getListFieldMap(listTitle);
            const getField = (name: string) => fieldMap.get(name.toLowerCase());
            const desiredFields = [
                "Id",
                "Title",
                "AssetTag",
                "SerialNumber",
                "Model",
                "Manufacturer",
                "AssetType",
                "Status",
                "Cost",
                "PurchaseDate",
                "WarrantyExpiration",
                "WarrantySupportLink",
                "Vendor",
                "Location",
                "Stockroom",
                "SupportTeam",
                "DeviceID",
                "EntraDeviceId",
                "HardwareHash",
                "MACAddress",
                "IPAddress",
                "OSVersion",
                "LastCheckIn",
                "Created",
                "Modified",
            ];
            desiredFields.forEach((f) => {
                const actual = getField(f);
                if (actual)
                    builder.select(actual);
            });
            const assignedToField = getField("AssignedTo");
            if (assignedToField) {
                builder
                    .select(`${assignedToField}/Title`, `${assignedToField}/Id`, `${assignedToField}/EMail`)
                    .expand(assignedToField);
            }
            const endpoint = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items(${id})?${builder.build()}`;
            const result = await this.ctx.safeGet<any>(endpoint);
            if (!result.success)
                return this.ctx.failure(result.error!.code, result.error!.message);
            if (!result.data)
                return this.ctx.failure("NOT_FOUND", "Asset not found");
            return this.ctx.success(this.mapAsset(result.data, fieldMap, getField));
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async createAsset(asset: Partial<IAsset>): Promise<IOperationResult<IAsset>> {
        try {
            const payload = {
                AssetTag: asset.assetTag,
                SerialNumber: asset.serialNumber,
                Model: asset.model,
                Manufacturer: asset.manufacturer,
                AssetType: asset.assetType,
                Status: asset.status || AssetStatus.InStock,
                Cost: asset.cost,
                PurchaseDate: asset.purchaseDate,
                WarrantyExpiration: asset.warrantyExpiration,
                WarrantySupportLink: asset.warrantySupportLink,
                Vendor: asset.vendor,
                Location: asset.location,
                Stockroom: asset.stockroom,
                SupportTeam: asset.supportTeam,
                DeviceID: asset.deviceId,
                EntraDeviceId: asset.entraDeviceId,
                HardwareHash: asset.hardwareHash,
                MACAddress: asset.macAddress,
                IPAddress: asset.ipAddress,
                OSVersion: asset.osVersion,
            };
            const result = await this.ctx.createListItem(ASSETS_LIST_NAME, this.ctx.cleanPayload(payload));
            if (!result.success)
                return this.ctx.failure(result.error!.code, result.error!.message);
            return this.ctx.success({
                ...asset,
                id: String(result.data.Id),
            } as IAsset);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async updateAsset(id: string, asset: Partial<IAsset>): Promise<IOperationResult<IAsset>> {
        try {
            const payload: any = {};
            if (asset.assetTag)
                payload.AssetTag = asset.assetTag;
            if (asset.serialNumber)
                payload.SerialNumber = asset.serialNumber;
            if (asset.model)
                payload.Model = asset.model;
            if (asset.manufacturer)
                payload.Manufacturer = asset.manufacturer;
            if (asset.assetType)
                payload.AssetType = asset.assetType;
            if (asset.status)
                payload.Status = asset.status;
            if (asset.cost !== undefined)
                payload.Cost = asset.cost;
            if (asset.purchaseDate)
                payload.PurchaseDate = asset.purchaseDate;
            if (asset.warrantyExpiration)
                payload.WarrantyExpiration = asset.warrantyExpiration;
            if (asset.warrantySupportLink !== undefined)
                payload.WarrantySupportLink = asset.warrantySupportLink;
            if (asset.vendor !== undefined)
                payload.Vendor = asset.vendor;
            if (asset.location !== undefined)
                payload.Location = asset.location;
            if (asset.stockroom !== undefined)
                payload.Stockroom = asset.stockroom;
            if (asset.supportTeam !== undefined)
                payload.SupportTeam = asset.supportTeam;
            const result = await this.ctx.updateListItem(ASSETS_LIST_NAME, id, this.ctx.cleanPayload(payload));
            if (!result.success)
                return this.ctx.failure(result.error!.code, result.error!.message);
            return this.ctx.success({ ...asset, id } as IAsset);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async deleteAsset(id: string): Promise<IOperationResult<void>> {
        try {
            const result = await this.ctx.deleteListItem(ASSETS_LIST_NAME, id);
            if (!result.success)
                return result;
            return this.ctx.success(undefined);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getAssetHistory(assetId: string): Promise<IOperationResult<IAssetHistory[]>> {
        try {
            const builder = new SharePointQueryBuilder()
                .select("Id", "Title", "AssetId", "Action", "FieldChanged", "OldValue", "NewValue", "Source", "CorrelationId", "Created", "Author/Id", "Author/Title", "Author/EMail")
                .expand("Author")
                .filter(`AssetId eq '${assetId}'`)
                .orderBy("Created", "desc");
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${ASSET_HISTORY_LIST_NAME}')/items?${builder.build()}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404)
                    return this.ctx.success([]);
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const history = (data.value || []).map((item: any) => ({
                id: item.Id,
                assetId: item.AssetId,
                action: item.Action,
                fieldChanged: item.FieldChanged,
                oldValue: item.OldValue,
                newValue: item.NewValue,
                changedBy: item.Author
                    ? {
                        id: String(item.Author.Id),
                        displayName: item.Author.Title,
                        email: item.Author.EMail,
                    }
                    : { id: "", displayName: "System", email: "" },
                changeDate: item.Created,
                source: item.Source || "Manual",
                correlationId: item.CorrelationId,
            })) as IAssetHistory[];
            return this.ctx.success(history);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async createAssetHistory(history: Partial<IAssetHistory>): Promise<IOperationResult<IAssetHistory>> {
        try {
            const payload = {
                Title: `${history.assetId} - ${history.action}`,
                AssetId: history.assetId,
                Action: history.action,
                FieldChanged: history.fieldChanged,
                OldValue: history.oldValue,
                NewValue: history.newValue,
                Source: history.source || "Manual",
                CorrelationId: history.correlationId,
            };
            const result = await this.ctx.createListItem(ASSET_HISTORY_LIST_NAME, this.ctx.cleanPayload(payload));
            if (!result.success)
                return result;
            return this.ctx.success({
                ...history,
                id: result.data.Id,
                changeDate: new Date().toISOString(),
                changedBy: history.changedBy || {
                    id: "",
                    displayName: "System",
                    email: "",
                },
                source: history.source || "Manual",
            } as IAssetHistory);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getStockrooms(): Promise<IOperationResult<IStockroom[]>> {
        try {
            const builder = new SharePointQueryBuilder()
                .select("Id", "Title", "Location", "ManagerId", "IsActive", "Description", "Created", "Modified")
                .filter("IsActive eq 1")
                .orderBy("Title");
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${STOCKROOMS_LIST_NAME}')/items?${builder.build()}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (response.ok) {
                const data = await response.json();
                const stockrooms = (data.value || []).map((item: any) => ({
                    id: String(item.Id),
                    name: item.Title,
                    location: item.Location,
                    managerId: item.ManagerId ? String(item.ManagerId) : undefined,
                    isActive: item.IsActive !== false,
                    description: item.Description,
                    created: item.Created,
                    modified: item.Modified,
                }));
                return this.ctx.success(stockrooms);
            }
            if (response.status === 404)
                return this.ctx.success([]);
            return this.ctx.failure("SP_ERROR", response.statusText, true);
        }
        catch (error) {
            console.error("Error getting stockrooms:", error);
            return this.ctx.failure("SP_ERROR", (error as Error).message, false);
        }
    }
    private mapAsset(item: any, fieldMap: Map<string, string>, getField: (name: string) => string | undefined): IAsset {
        const assignedToInternal = getField("AssignedTo");
        const assignedToObj = assignedToInternal
            ? item[assignedToInternal]
            : item.AssignedTo;
        return {
            id: item.Id.toString(),
            assetTag: this.ctx.getFieldValue<string>(item, "AssetTag", fieldMap) || "",
            serialNumber: this.ctx.getFieldValue<string>(item, "SerialNumber", fieldMap) || "",
            model: this.ctx.getFieldValue<string>(item, "Model", fieldMap) || "",
            manufacturer: this.ctx.getFieldValue<string>(item, "Manufacturer", fieldMap) || "",
            assetType: (this.ctx.getFieldValue<string>(item, "AssetType", fieldMap) as AssetType) || AssetType.Other,
            cost: this.ctx.getFieldValue<number>(item, "Cost", fieldMap),
            purchaseDate: this.ctx.getFieldValue<string>(item, "PurchaseDate", fieldMap),
            warrantyExpiration: this.ctx.getFieldValue<string>(item, "WarrantyExpiration", fieldMap),
            warrantySupportLink: this.ctx.getFieldValue<string>(item, "WarrantySupportLink", fieldMap),
            vendor: this.ctx.getFieldValue<string>(item, "Vendor", fieldMap),
            status: (this.ctx.getFieldValue<string>(item, "Status", fieldMap) as AssetStatus) || AssetStatus.InStock,
            location: this.ctx.getFieldValue<string>(item, "Location", fieldMap),
            stockroom: this.ctx.getFieldValue<string>(item, "Stockroom", fieldMap),
            supportTeam: this.ctx.getFieldValue<string>(item, "SupportTeam", fieldMap),
            deviceId: this.ctx.getFieldValue<string>(item, "DeviceID", fieldMap),
            entraDeviceId: this.ctx.getFieldValue<string>(item, "EntraDeviceId", fieldMap),
            hardwareHash: this.ctx.getFieldValue<string>(item, "HardwareHash", fieldMap),
            macAddress: this.ctx.getFieldValue<string>(item, "MACAddress", fieldMap),
            ipAddress: this.ctx.getFieldValue<string>(item, "IPAddress", fieldMap),
            osVersion: this.ctx.getFieldValue<string>(item, "OSVersion", fieldMap),
            lastCheckIn: this.ctx.getFieldValue<string>(item, "LastCheckIn", fieldMap),
            assignedToUser: assignedToObj
                ? {
                    id: assignedToObj.Id.toString(),
                    displayName: assignedToObj.Title,
                    email: assignedToObj.EMail,
                }
                : undefined,
            createdOn: item.Created,
            modifiedOn: item.Modified,
        };
    }
}
