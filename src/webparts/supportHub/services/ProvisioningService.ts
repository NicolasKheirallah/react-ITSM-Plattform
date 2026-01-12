import { SPHttpClient, ISPHttpClientOptions, SPHttpClientResponse, } from "@microsoft/sp-http";
import { Log } from "@microsoft/sp-core-library";
import { Lists, TicketExtraFields, IFieldDefinition, IListDefinition, TICKETS_LIST_NAME, SETTINGS_LIST_NAME, } from "../data/provisioning/ListDefinitions";
import { DEFAULT_APP_SETTINGS } from "../data/models";
import { SeedData, SeedRecord } from "../data/seed";
import { ProvisioningConstants } from "./ProvisioningConstants";
import * as strings from "SupportHubWebPartStrings";
const LOG_SOURCE = "ProvisioningService";
export enum ProvisioningEvent {
    END,
    LIST_ALREADY_EXISTS,
    LIST_CREATED,
    LIST_ERROR,
    FIELD_EXISTS,
    FIELD_CREATED,
    FIELD_UPDATED,
    FIELD_ERROR,
    VIEW_UPDATED,
    VIEW_CREATED,
    VIEW_ERROR,
    SETTINGS_EXISTS,
    SETTINGS_CREATED,
    SETTINGS_ERROR,
    SEED_ITEM,
    SEED_ERROR,
    SEED_END,
    MSG_INFO,
    MSG_WARNING,
    MSG_ERROR
}
export type ProvisioningCallback = (event: ProvisioningEvent, data: {
    list?: string;
    field?: string;
    message?: string;
    error?: Error | unknown;
    progress?: number;
}) => void;
export class ProvisioningService {
    private spHttpClient: SPHttpClient;
    private siteUrl: string;
    private fieldMapCache: Map<string, Map<string, string>> = new Map();
    private listItemEntityTypeCache: Map<string, string> = new Map();
    private cacheExpiry: Map<string, number> = new Map();
    constructor(spHttpClient: SPHttpClient, siteUrl: string) {
        this.spHttpClient = spHttpClient;
        this.siteUrl = siteUrl;
    }
    private encodeForApi(title: string): string {
        if (!title) {
            return "";
        }
        return encodeURIComponent(title.replace(/'/g, "''"));
    }
    private isCacheValid(key: string): boolean {
        const expiry = this.cacheExpiry.get(key);
        return expiry !== undefined && Date.now() < expiry;
    }
    private setCacheWithTTL(key: string): void {
        this.cacheExpiry.set(key, Date.now() + ProvisioningConstants.CACHE_TTL_MS);
    }
    private extractResultsArray(data: unknown): unknown[] {
        if (!data || typeof data !== "object")
            return [];
        const obj = data as Record<string, unknown>;
        const dObj = obj.d as Record<string, unknown> | undefined;
        if (dObj && Array.isArray(dObj.results))
            return dObj.results as unknown[];
        if (Array.isArray(obj.value))
            return obj.value as unknown[];
        return [];
    }
    private async executeWithRetry<T>(operation: () => Promise<T>, operationName: string, maxRetries: number = ProvisioningConstants.MAX_RETRIES): Promise<T> {
        let lastError: Error | unknown;
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                return await operation();
            }
            catch (error) {
                lastError = error;
                let delayMs = ProvisioningConstants.BASE_DELAY_MS * Math.pow(2, attempt);
                const errObj = error as {
                    headers?: {
                        get: (name: string) => string | null;
                    };
                };
                if (errObj?.headers && typeof errObj.headers.get === "function") {
                    const retryAfterInfo = errObj.headers.get("Retry-After");
                    if (retryAfterInfo) {
                        const retrySecs = parseInt(retryAfterInfo, ProvisioningConstants.PARSE_INT_RADIX);
                        if (!isNaN(retrySecs)) {
                            delayMs = retrySecs * 1000;
                            Log.warn(LOG_SOURCE, `${operationName}: Throttled. Waiting ${retrySecs}s as requested by SharePoint.`);
                        }
                    }
                }
                const isRetryable = this.isRetryableError(error);
                if (!isRetryable || attempt === maxRetries - 1) {
                    Log.error(LOG_SOURCE, new Error(`${operationName} failed after ${attempt + 1} attempts: ${error}`));
                    throw error;
                }
                Log.warn(LOG_SOURCE, `${operationName} failed (attempt ${attempt + 1}/${maxRetries}), retrying in ${delayMs}ms...`);
                await this.delay(delayMs);
            }
        }
        throw lastError;
    }
    private isRetryableError(error: unknown): boolean {
        if (error instanceof Error) {
            const message = error.message.toLowerCase();
            const nonRetryableCodes = Array.from(ProvisioningConstants.NON_RETRYABLE_STATUS_CODES);
            for (const code of nonRetryableCodes) {
                if (message.includes(String(code))) {
                    return false;
                }
            }
            return (message.includes("429") ||
                message.includes("503") ||
                message.includes("throttl") ||
                message.includes("timeout") ||
                message.includes("network"));
        }
        return false;
    }
    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    public clearCaches(): void {
        this.fieldMapCache.clear();
        this.listItemEntityTypeCache.clear();
        this.cacheExpiry.clear();
        Log.info(LOG_SOURCE, "Caches cleared");
    }
    private invalidateFieldMapCache(listTitle: string): void {
        const cacheKey = listTitle.toLowerCase();
        this.fieldMapCache.delete(cacheKey);
        this.cacheExpiry.delete(`fieldMap:${cacheKey}`);
        Log.info(LOG_SOURCE, `Field map cache invalidated for list '${listTitle}'`);
    }
    public async ensureProvisioning(options: {
        seedMockData?: boolean;
        forceSeed?: boolean;
        onProgress: ProvisioningCallback;
    }): Promise<void> {
        const report = options.onProgress;
        try {
            const totalLists = Lists.length;
            const totalSteps = totalLists * 3 + 1;
            let completedSteps = 0;
            let hasErrors = false;
            const reportProgress = (event: ProvisioningEvent, data: {
                list?: string;
                field?: string;
                message?: string;
                error?: Error | unknown;
            }) => {
                const progress = Math.round((completedSteps / totalSteps) * 100);
                if (event === ProvisioningEvent.LIST_ERROR ||
                    event === ProvisioningEvent.FIELD_ERROR ||
                    event === ProvisioningEvent.VIEW_ERROR ||
                    event === ProvisioningEvent.SETTINGS_ERROR ||
                    event === ProvisioningEvent.SEED_ERROR ||
                    event === ProvisioningEvent.MSG_ERROR) {
                    hasErrors = true;
                }
                report(event, { ...data, progress });
            };
            reportProgress(ProvisioningEvent.MSG_INFO, {
                message: strings.ProvisioningStarting,
            });
            reportProgress(ProvisioningEvent.MSG_INFO, {
                message: strings.ProvisioningFetchingLists,
            });
            const existingListsMap = await this.getAllLists();
            const existingLists = new Set<string>();
            for (const listDef of Lists) {
                const exists = await this.ensureListExistsWithMap(listDef, existingListsMap, reportProgress);
                if (exists) {
                    existingLists.add(listDef.title);
                }
                completedSteps++;
            }
            for (const listDef of Lists) {
                if (!existingLists.has(listDef.title)) {
                    completedSteps++;
                    continue;
                }
                const fieldsToEnsure = listDef.title === TICKETS_LIST_NAME
                    ? this.mergeFields(listDef.fields, TicketExtraFields)
                    : listDef.fields;
                await this.ensureFieldsOnList(listDef.title, fieldsToEnsure, reportProgress);
                completedSteps++;
            }
            Log.info(LOG_SOURCE, "Starting View Provisioning Phase...");
            for (const listDef of Lists) {
                if (existingLists.has(listDef.title)) {
                    Log.info(LOG_SOURCE, `Processing views for list '${listDef.title}'...`);
                    try {
                        await this.ensureView(listDef, reportProgress);
                    }
                    catch (viewErr) {
                        console.error(`[VIEW ERROR] Failed to ensure view for ${listDef.title}:`, viewErr);
                        reportProgress(ProvisioningEvent.VIEW_ERROR, {
                            list: listDef.title,
                            message: strings.ProvisioningViewCreationError.replace("{0}", listDef.title),
                            error: viewErr,
                        });
                    }
                }
                completedSteps++;
            }
            if (existingLists.has(SETTINGS_LIST_NAME)) {
                try {
                    await this.ensureSettingsItem(reportProgress);
                }
                catch (settingsErr) {
                    hasErrors = true;
                }
            }
            completedSteps++;
            if (options?.seedMockData) {
                await this.seedMockData(options.forceSeed, existingLists, report);
            }
            if (hasErrors) {
                report(ProvisioningEvent.END, {
                    message: "Provisioning finished with some errors. Please check the logs/notifications.",
                    progress: 100,
                });
            }
            else {
                report(ProvisioningEvent.END, {
                    message: "Provisioning complete.",
                    progress: 100,
                });
            }
        }
        catch (error) {
            report(ProvisioningEvent.MSG_ERROR, {
                message: `Provisioning failed: ${error}`,
                error,
            });
            throw error;
        }
    }
    private async getAllLists(): Promise<Map<string, {
        title: string;
        baseTemplate: number;
    }>> {
        const map = new Map<string, {
            title: string;
            baseTemplate: number;
        }>();
        try {
            const url = `${this.siteUrl}/_api/web/lists?$select=Title,BaseTemplate&$filter=Hidden eq false`;
            const response = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (response.ok) {
                const data = await response.json();
                const results = this.extractResultsArray(data);
                for (const item of results) {
                    const listItem = item as {
                        Title?: string;
                        BaseTemplate?: number;
                    };
                    if (listItem.Title) {
                        map.set(listItem.Title.toLowerCase(), {
                            title: listItem.Title,
                            baseTemplate: listItem.BaseTemplate ?? 100,
                        });
                    }
                }
            }
        }
        catch (e) {
            Log.warn(LOG_SOURCE, `Failed to fetch all lists: ${e}`);
        }
        return map;
    }
    private async ensureListExistsWithMap(listDef: IListDefinition, existingListsMap: Map<string, {
        title: string;
        baseTemplate: number;
    }>, report: ProvisioningCallback): Promise<boolean> {
        report(ProvisioningEvent.MSG_INFO, {
            list: listDef.title,
            message: strings.ProvisioningCheckList.replace("{0}", listDef.title),
        });
        const existingList = existingListsMap.get(listDef.title.toLowerCase());
        if (existingList) {
            if (existingList.baseTemplate !== listDef.template) {
                const errorMsg = strings.ProvisioningListExistsWrongTemplate.replace("{0}", listDef.title);
                report(ProvisioningEvent.MSG_WARNING, {
                    list: listDef.title,
                    message: errorMsg,
                });
                Log.warn(LOG_SOURCE, errorMsg);
            }
            report(ProvisioningEvent.LIST_ALREADY_EXISTS, {
                list: listDef.title,
                message: strings.ProvisioningListAlreadyExists.replace("{0}", listDef.title),
            });
            return true;
        }
        try {
            report(ProvisioningEvent.MSG_INFO, {
                list: listDef.title,
                message: strings.ProvisioningCreatingList.replace("{0}", listDef.title),
            });
            await this.createList(listDef);
            const encodedTitle = this.encodeForApi(listDef.title);
            const listUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedTitle}')?$select=Title,BaseTemplate,Id`;
            let verified = false;
            for (let attempt = 0; attempt < ProvisioningConstants.LIST_CREATION_VERIFY_ATTEMPTS; attempt++) {
                await this.delay(ProvisioningConstants.LIST_CREATION_VERIFY_DELAY_MS);
                const verifyResponse = await this.spHttpClient.get(listUrl, SPHttpClient.configurations.v1);
                if (verifyResponse.ok) {
                    verified = true;
                    break;
                }
                Log.warn(LOG_SOURCE, `List '${listDef.title}' verification attempt ${attempt + 1} failed, retrying...`);
            }
            if (!verified) {
                throw new Error(strings.ProvisioningListCreatedNotVerified.replace("{0}", listDef.title));
            }
            report(ProvisioningEvent.LIST_CREATED, {
                list: listDef.title,
                message: strings.ProvisioningListCreatedVerified.replace("{0}", listDef.title),
            });
            return true;
        }
        catch (err) {
            const errorMessage = err instanceof Error ? err.message : String(err);
            report(ProvisioningEvent.LIST_ERROR, {
                list: listDef.title,
                message: strings.ProvisioningListCreationError.replace("{0}", listDef.title).replace("{1}", errorMessage),
                error: err,
            });
            Log.error(LOG_SOURCE, new Error(`Failed to create list '${listDef.title}': ${errorMessage}`));
            return false;
        }
    }
    private async ensureListExists(listDef: IListDefinition, report: ProvisioningCallback): Promise<boolean> {
        report(ProvisioningEvent.MSG_INFO, {
            list: listDef.title,
            message: strings.ProvisioningCheckList.replace("{0}", listDef.title),
        });
        const encodedTitle = this.encodeForApi(listDef.title);
        const listUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedTitle}')?$select=Title,BaseTemplate,Id`;
        try {
            const response = await this.executeWithRetry(() => this.spHttpClient.get(listUrl, SPHttpClient.configurations.v1), `Check list '${listDef.title}'`);
            if (response.ok) {
                const listData = await response.json();
                const actualTemplate = listData.d?.BaseTemplate ?? listData.BaseTemplate;
                if (actualTemplate !== undefined &&
                    actualTemplate !== listDef.template) {
                    const errorMsg = strings.ProvisioningListExistsWrongTemplate.replace("{0}", listDef.title);
                    report(ProvisioningEvent.MSG_WARNING, {
                        list: listDef.title,
                        message: errorMsg,
                    });
                    Log.warn(LOG_SOURCE, errorMsg);
                }
                report(ProvisioningEvent.LIST_ALREADY_EXISTS, {
                    list: listDef.title,
                    message: strings.ProvisioningListAlreadyExists.replace("{0}", listDef.title),
                });
                return true;
            }
            else if (response.status === 404) {
                report(ProvisioningEvent.MSG_INFO, {
                    list: listDef.title,
                    message: strings.ProvisioningCreatingList.replace("{0}", listDef.title),
                });
                await this.createList(listDef);
                let verified = false;
                for (let attempt = 0; attempt < ProvisioningConstants.LIST_CREATION_VERIFY_ATTEMPTS; attempt++) {
                    await this.delay(ProvisioningConstants.LIST_CREATION_VERIFY_DELAY_MS);
                    const verifyResponse = await this.spHttpClient.get(listUrl, SPHttpClient.configurations.v1);
                    if (verifyResponse.ok) {
                        verified = true;
                        break;
                    }
                    Log.warn(LOG_SOURCE, `List '${listDef.title}' verification attempt ${attempt + 1} failed, retrying...`);
                }
                if (!verified) {
                    throw new Error(strings.ProvisioningListCreatedNotVerified.replace("{0}", listDef.title));
                }
                report(ProvisioningEvent.LIST_CREATED, {
                    list: listDef.title,
                    message: strings.ProvisioningListCreatedVerified.replace("{0}", listDef.title),
                });
                return true;
            }
            else {
                throw new Error(`Error checking list '${listDef.title}': ${response.statusText} (${response.status})`);
            }
        }
        catch (err) {
            const errorMessage = err instanceof Error ? err.message : String(err);
            report(ProvisioningEvent.LIST_ERROR, {
                list: listDef.title,
                message: strings.ProvisioningListCreationError.replace("{0}", listDef.title).replace("{1}", errorMessage),
                error: err,
            });
            Log.error(LOG_SOURCE, new Error(`Failed to ensure list '${listDef.title}': ${errorMessage}`));
            return false;
        }
    }
    private async createList(listDef: IListDefinition): Promise<void> {
        const encodedTitle = this.encodeForApi(listDef.title);
        const createUrl = `${this.siteUrl}/_api/web/lists`;
        const payload = {
            __metadata: { type: "SP.List" },
            Title: listDef.title,
            Description: listDef.description,
            BaseTemplate: listDef.template,
            ContentTypesEnabled: false,
        };
        const options: ISPHttpClientOptions = {
            body: JSON.stringify(payload),
            headers: this.getJsonHeaders(),
        };
        const response = await this.executeWithRetry(() => this.spHttpClient.post(createUrl, SPHttpClient.configurations.v1, options), `Create list '${listDef.title}'`);
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(strings.ProvisioningListCreationError.replace("{0}", listDef.title).replace("{1}", `Status: ${response.status}: ${errorText}`));
        }
        Log.info(LOG_SOURCE, `Created list '${listDef.title}'`);
    }
    private async ensureFieldsOnList(listTitle: string, fields: IFieldDefinition[], report: ProvisioningCallback): Promise<void> {
        const dedupedFields = this.dedupeFields(fields);
        try {
            const existingFieldsMap = await this.getFieldMap(listTitle);
            const missingFields: IFieldDefinition[] = [];
            const fieldsToCheckForUpdate: IFieldDefinition[] = [];
            for (const field of dedupedFields) {
                if (!field.internalName || field.internalName.toLowerCase() === "title")
                    continue;
                if (!/^[a-zA-Z0-9]+$/.test(field.internalName)) {
                    const err = new Error(`Invalid Internal Name '${field.internalName}'. Must be alphanumeric with no spaces.`);
                    Log.error(LOG_SOURCE, err);
                    throw err;
                }
                const lowerName = field.internalName.toLowerCase();
                const existingInternalName = existingFieldsMap.get(lowerName);
                const exactMatch = existingInternalName &&
                    existingInternalName.toLowerCase() === lowerName;
                if (!exactMatch) {
                    if (existingInternalName) {
                        Log.warn(LOG_SOURCE, `Field '${field.internalName}' not found exactly. Found similar: '${existingInternalName}'. Will create clean version.`);
                    }
                    missingFields.push(field);
                }
                else {
                    fieldsToCheckForUpdate.push(field);
                }
            }
            if (missingFields.length > 0) {
                report(ProvisioningEvent.MSG_INFO, {
                    list: listTitle,
                    message: strings.ProvisioningBatchCreatingFields.replace("{0}", String(missingFields.length)),
                });
                try {
                    await this.createFieldsBatch(listTitle, missingFields, report);
                    report(ProvisioningEvent.MSG_INFO, {
                        list: listTitle,
                        message: strings.ProvisioningBatchCreatedFields.replace("{0}", String(missingFields.length)),
                    });
                }
                finally {
                    this.invalidateFieldMapCache(listTitle);
                }
            }
            for (const field of fieldsToCheckForUpdate) {
                try {
                    await this.ensureField(listTitle, field, report);
                }
                catch (err) {
                    report(ProvisioningEvent.FIELD_ERROR, {
                        list: listTitle,
                        field: field.internalName,
                        message: `Error updating field '${field.internalName}': ${err}`,
                        error: err,
                    });
                }
            }
        }
        catch (err) {
            report(ProvisioningEvent.MSG_ERROR, {
                list: listTitle,
                message: `Failed to ensure fields on list: ${err}`,
            });
            throw err;
        }
    }
    private async ensureField(listTitle: string, field: IFieldDefinition, report: ProvisioningCallback): Promise<void> {
        const encodedListTitle = this.encodeForApi(listTitle);
        const encodedFieldName = this.encodeForApi(field.internalName);
        const fieldUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListTitle}')/fields/getbyinternalnameortitle('${encodedFieldName}')`;
        try {
            const response = await this.spHttpClient.get(fieldUrl, SPHttpClient.configurations.v1);
            if (response.ok) {
                let needsUpdate = false;
                const updateAttributes: Record<string, boolean | string> = {};
                let newChoices: string[] | undefined = undefined;
                const fieldData = await response.json();
                if (field.type === "Choice" &&
                    field.choices &&
                    field.choices.length > 0) {
                    const existingChoices = fieldData.Choices?.results || fieldData.Choices || [];
                    const missingChoices = field.choices.filter((c) => !existingChoices.includes(c));
                    if (missingChoices.length > 0) {
                        needsUpdate = true;
                        newChoices = [...existingChoices, ...missingChoices];
                    }
                }
                if (field.required !== undefined &&
                    field.required !== fieldData.Required) {
                    needsUpdate = true;
                    updateAttributes.Required = field.required;
                }
                if (field.hidden !== undefined && field.hidden !== fieldData.Hidden) {
                    needsUpdate = true;
                    updateAttributes.Hidden = field.hidden;
                }
                if (field.displayName && field.displayName !== fieldData.Title) {
                    needsUpdate = true;
                    updateAttributes.Title = field.displayName;
                }
                if (field.description && field.description !== fieldData.Description) {
                    needsUpdate = true;
                    updateAttributes.Description = field.description;
                }
                const actualInternalName = fieldData.InternalName;
                if (actualInternalName !== field.internalName) {
                    const warnMsg = `Field mismatch for '${field.internalName}': Found '${actualInternalName}', expected '${field.internalName}'. This means existing SharePoint field has a different internal name. Ignoring update to prevent corruption.`;
                    Log.warn(LOG_SOURCE, warnMsg);
                    return;
                }
                if (needsUpdate) {
                    const updates = [];
                    if (Object.keys(updateAttributes).length > 0)
                        updates.push("properties");
                    if (newChoices)
                        updates.push("choices");
                    report(ProvisioningEvent.MSG_INFO, {
                        list: listTitle,
                        field: field.internalName,
                        message: strings.ProvisioningUpdatingField.replace("{0}", field.internalName),
                    });
                    const entityType = fieldData.__metadata?.type || "SP.Field";
                    await this.updateField(listTitle, actualInternalName, updateAttributes, entityType, newChoices);
                    report(ProvisioningEvent.FIELD_UPDATED, {
                        list: listTitle,
                        field: field.internalName,
                        message: strings.ProvisioningFieldUpdated.replace("{0}", field.internalName),
                    });
                    return;
                }
                report(ProvisioningEvent.FIELD_EXISTS, {
                    list: listTitle,
                    field: field.internalName,
                    message: strings.ProvisioningFieldExists.replace("{0}", field.internalName),
                });
                return;
            }
            if (response.status !== 404) {
                report(ProvisioningEvent.MSG_WARNING, {
                    list: listTitle,
                    field: field.internalName,
                    message: `Failed to check field '${field.internalName}': ${response.statusText}`,
                });
                return;
            }
            report(ProvisioningEvent.MSG_INFO, {
                list: listTitle,
                field: field.internalName,
                message: strings.ProvisioningCreatingField.replace("{0}", field.internalName),
            });
            await this.createField(listTitle, field);
            report(ProvisioningEvent.FIELD_CREATED, {
                list: listTitle,
                field: field.internalName,
                message: strings.ProvisioningFieldCreated.replace("{0}", field.internalName),
            });
        }
        catch (err) {
            const errorMessage = err instanceof Error ? err.message : String(err);
            Log.error(LOG_SOURCE, new Error(`Error ensuring field '${field.internalName}' on '${listTitle}': ${errorMessage}`));
            throw err;
        }
    }
    private generateFieldSchemaXml(field: IFieldDefinition, overrideDisplayName?: string): string {
        let fieldType = "Text";
        let additionalAttrs = "";
        let additionalChildNodes = "";
        switch (field.type) {
            case "Note":
                fieldType = "Note";
                additionalAttrs += ` NumLines="${ProvisioningConstants.DEFAULT_NOTE_LINES}" RichText="FALSE"`;
                break;
            case "DateTime":
                fieldType = "DateTime";
                additionalAttrs += ' Format="DateOnly"';
                break;
            case "Number":
                fieldType = "Number";
                additionalAttrs += ' Decimals="2"';
                break;
            case "Boolean":
                fieldType = "Boolean";
                break;
            case "URL":
                fieldType = "URL";
                additionalAttrs += ' Format="Hyperlink"';
                break;
            case "User":
                fieldType = "User";
                additionalAttrs +=
                    ' UserSelectionMode="PeopleOnly" UserSelectionScope="0"';
                break;
            case "UserMulti":
                fieldType = "UserMulti";
                additionalAttrs +=
                    ' UserSelectionMode="PeopleOnly" UserSelectionScope="0" Mult="TRUE"';
                break;
            case "Choice":
                fieldType = "Choice";
                if (field.choices && field.choices.length > 0) {
                    additionalChildNodes += "<CHOICES>";
                    field.choices.forEach((c) => {
                        additionalChildNodes += `<CHOICE>${this.escapeXml(c)}</CHOICE>`;
                    });
                    additionalChildNodes += "</CHOICES>";
                }
                if (field.format) {
                    additionalAttrs += ` Format="${field.format}"`;
                }
                break;
            case "MultiChoice":
                fieldType = "MultiChoice";
                if (field.choices && field.choices.length > 0) {
                    additionalChildNodes += "<CHOICES>";
                    field.choices.forEach((c) => {
                        additionalChildNodes += `<CHOICE>${this.escapeXml(c)}</CHOICE>`;
                    });
                    additionalChildNodes += "</CHOICES>";
                }
                break;
            case "Lookup":
                fieldType = "Lookup";
                if (field.lookupList) {
                    additionalAttrs += ` List="${this.escapeXml(field.lookupList)}"`;
                }
                if (field.lookupField) {
                    additionalAttrs += ` ShowField="${this.escapeXml(field.lookupField)}"`;
                }
                break;
            case "Currency":
                fieldType = "Currency";
                additionalAttrs += ' Decimals="2" LCID="1033"';
                break;
            case "Calculated":
                fieldType = "Calculated";
                if (field.formula) {
                    additionalChildNodes += `<Formula>${this.escapeXml(field.formula)}</Formula>`;
                }
                additionalAttrs += ' ResultType="Text"';
                break;
            default:
                fieldType = "Text";
                additionalAttrs += ' MaxLength="255"';
                break;
        }
        const internalName = this.escapeXml(field.internalName);
        const displayNameToUse = overrideDisplayName
            ? this.escapeXml(overrideDisplayName)
            : this.escapeXml(field.displayName || field.internalName);
        const requiredAttr = field.required ? "TRUE" : "FALSE";
        const hiddenAttr = field.hidden ? "TRUE" : "FALSE";
        const indexedAttr = field.indexed ? ' Indexed="TRUE"' : "";
        return `<Field Type="${fieldType}" Name="${internalName}" StaticName="${internalName}" DisplayName="${displayNameToUse}" Required="${requiredAttr}" Hidden="${hiddenAttr}"${additionalAttrs}${indexedAttr}>${additionalChildNodes}</Field>`;
    }
    private async getListId(listTitle: string): Promise<string | undefined> {
        const encodedTitle = this.encodeForApi(listTitle);
        const url = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedTitle}')?$select=Id`;
        try {
            const response = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (response.ok) {
                const data = await response.json();
                return data.d?.Id || data.Id;
            }
        }
        catch (e) {
            Log.warn(LOG_SOURCE, `Failed to get ID for list '${listTitle}': ${e}`);
        }
        return undefined;
    }
    private async createFieldsBatch(listTitle: string, fields: IFieldDefinition[], report: ProvisioningCallback): Promise<void> {
        if (!fields || fields.length === 0)
            return;
        Log.info(LOG_SOURCE, `Creating ${fields.length} fields sequentially for list '${listTitle}'...`);
        report(ProvisioningEvent.MSG_INFO, {
            list: listTitle,
            message: strings.ProvisioningBatchCreatingFields.replace("{0}", String(fields.length)),
        });
        const encodedListTitle = this.encodeForApi(listTitle);
        const endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListTitle}')/fields/createfieldasxml`;
        let successCount = 0;
        let firstError: Error | undefined;
        for (const field of fields) {
            let fieldDef = { ...field };
            if (field.type === "Lookup" && field.lookupList) {
                const lookupListId = await this.getListId(field.lookupList);
                if (lookupListId) {
                    fieldDef.lookupList = `{${lookupListId}}`;
                }
                else {
                    Log.warn(LOG_SOURCE, `Could not resolve ID for lookup list '${field.lookupList}'. Trying with title.`);
                }
            }
            const schemaXml = this.generateFieldSchemaXml(fieldDef, fieldDef.internalName);
            const payload = {
                parameters: {
                    __metadata: { type: "SP.XmlSchemaFieldCreationInformation" },
                    SchemaXml: schemaXml,
                    Options: ProvisioningConstants.ADD_FIELD_OPTIONS,
                },
            };
            const options: ISPHttpClientOptions = {
                body: JSON.stringify(payload),
                headers: {
                    Accept: "application/json;odata=verbose",
                    "Content-Type": "application/json;odata=verbose",
                    "odata-version": "",
                },
            };
            try {
                const response = await this.executeWithRetry(() => this.spHttpClient.post(endpoint, SPHttpClient.configurations.v1, options), `Create field '${field.internalName}'`);
                if (response.ok) {
                    successCount++;
                    report(ProvisioningEvent.FIELD_CREATED, {
                        list: listTitle,
                        field: field.internalName,
                        message: strings.ProvisioningFieldCreated.replace("{0}", field.internalName),
                    });
                }
                else {
                    const errorText = await response.text();
                    const isLookupError = field.type === "Lookup" &&
                        errorText.includes("Value does not fall within the expected range");
                    const friendlyMsg = isLookupError
                        ? `Failed to create Lookup field '${field.internalName}'. Ensure target list '${field.lookupList}' exists.`
                        : strings.ProvisioningFieldCreationError.replace("{0}", field.internalName).replace("{1}", "");
                    if (!firstError) {
                        firstError = new Error(`${friendlyMsg} in '${listTitle}': ${response.status} ${response.statusText} - ${errorText}`);
                    }
                    report(ProvisioningEvent.FIELD_ERROR, {
                        list: listTitle,
                        field: field.internalName,
                        message: `${friendlyMsg}: ${response.statusText}`,
                        error: new Error(errorText),
                    });
                    Log.error(LOG_SOURCE, new Error(`${friendlyMsg}: ${errorText}`));
                }
            }
            catch (err) {
                const errorMsg = err instanceof Error ? err.message : String(err);
                if (!firstError) {
                    firstError = new Error(strings.ProvisioningFieldCreationError.replace("{0}", field.internalName).replace("{1}", errorMsg));
                }
                report(ProvisioningEvent.FIELD_ERROR, {
                    list: listTitle,
                    field: field.internalName,
                    message: strings.ProvisioningFieldCreationError.replace("{0}", field.internalName).replace("{1}", errorMsg),
                    error: err,
                });
                Log.error(LOG_SOURCE, new Error(`Error creating field '${field.internalName}': ${errorMsg}`));
            }
        }
        Log.info(LOG_SOURCE, `Field creation complete. ${successCount}/${fields.length} successful.`);
        report(ProvisioningEvent.MSG_INFO, {
            list: listTitle,
            message: strings.ProvisioningBatchCreatedFields.replace("{0}", String(successCount)),
        });
        if (firstError) {
            throw firstError;
        }
    }
    private async createField(listTitle: string, field: IFieldDefinition): Promise<void> {
        const encodedListTitle = this.encodeForApi(listTitle);
        const endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListTitle}')/fields/createfieldasxml`;
        let fieldDef = { ...field };
        if (field.type === "Lookup" && field.lookupList) {
            const lookupListId = await this.getListId(field.lookupList);
            if (lookupListId) {
                fieldDef.lookupList = `{${lookupListId}}`;
            }
        }
        const schemaXml = this.generateFieldSchemaXml(fieldDef, fieldDef.internalName);
        const payload = {
            parameters: {
                __metadata: { type: "SP.XmlSchemaFieldCreationInformation" },
                SchemaXml: schemaXml,
                Options: ProvisioningConstants.ADD_FIELD_OPTIONS,
            },
        };
        const options: ISPHttpClientOptions = {
            body: JSON.stringify(payload),
            headers: this.getJsonHeaders(),
        };
        const response = await this.executeWithRetry(() => this.spHttpClient.post(endpoint, SPHttpClient.configurations.v1, options), `Create field '${field.internalName}' in '${listTitle}'`);
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(strings.ProvisioningFieldCreationError.replace("{0}", field.internalName).replace("{1}", errorText));
        }
    }
    private async ensureView(listDef: IListDefinition, report: ProvisioningCallback): Promise<void> {
        report(ProvisioningEvent.MSG_INFO, {
            list: listDef.title,
            message: strings.ProvisioningCheckView.replace("{0}", listDef.title),
        });
        const viewFields = this.normalizeViewFields(listDef);
        if (viewFields.length === 0) {
            Log.info(LOG_SOURCE, `Skipping view creation for '${listDef.title}' (No fields found)`);
            report(ProvisioningEvent.MSG_INFO, {
                list: listDef.title,
                message: strings.ProvisioningSkipViewNoFields.replace("{0}", listDef.title),
            });
            return;
        }
        const MAX_FIELD_RESOLUTION_ATTEMPTS = 3;
        let finalViewFields: string[] = [];
        let missingFields: string[] = [];
        for (let attempt = 0; attempt < MAX_FIELD_RESOLUTION_ATTEMPTS; attempt++) {
            if (attempt > 0) {
                Log.info(LOG_SOURCE, `Retry ${attempt}: Invalidating field cache and waiting for propagation...`);
                this.invalidateFieldMapCache(listDef.title);
                await this.delay(ProvisioningConstants.LIST_CREATION_VERIFY_DELAY_MS);
            }
            let fieldMap: Map<string, string>;
            try {
                fieldMap = await this.getFieldMap(listDef.title);
            }
            catch (e) {
                const errorMsg = e instanceof Error ? e.message : String(e);
                const userMsg = strings.ProvisioningViewFieldResolutionError.replace("{0}", listDef.title).replace("{1}", errorMsg);
                report(ProvisioningEvent.VIEW_ERROR, {
                    list: listDef.title,
                    message: userMsg,
                });
                Log.error(LOG_SOURCE, new Error(userMsg));
                return;
            }
            finalViewFields = [];
            missingFields = [];
            for (const fieldName of viewFields) {
                const lower = fieldName.toLowerCase();
                const viewFieldKey = `${lower}_viewfield`;
                let internalName = fieldMap.get(viewFieldKey);
                if (!internalName) {
                    internalName = fieldMap.get(lower);
                }
                if (!internalName) {
                    const getFieldDef = (name: string) => {
                        let def = listDef.fields?.find((f) => f.internalName === name);
                        if (!def && listDef.title === TICKETS_LIST_NAME) {
                            def = TicketExtraFields.find((f) => f.internalName === name);
                        }
                        return def;
                    };
                    const fieldDef = getFieldDef(fieldName);
                    if (fieldDef && fieldDef.displayName) {
                        const displayKey = fieldDef.displayName.toLowerCase();
                        internalName = fieldMap.get(displayKey);
                        if (internalName) {
                            Log.info(LOG_SOURCE, `Resolved legacy field '${fieldName}' via Display Name '${fieldDef.displayName}' to '${internalName}'`);
                        }
                    }
                }
                if (!internalName &&
                    ProvisioningConstants.SYSTEM_VIEW_FIELDS.has(lower)) {
                    internalName =
                        ProvisioningConstants.SYSTEM_FIELD_CASING.get(lower) || lower;
                }
                if (internalName) {
                    finalViewFields.push(internalName);
                }
                else {
                    missingFields.push(fieldName);
                }
            }
            if (missingFields.length === 0) {
                break;
            }
            if (attempt < MAX_FIELD_RESOLUTION_ATTEMPTS - 1) {
                Log.warn(LOG_SOURCE, `View field resolution attempt ${attempt + 1}: Missing ${missingFields.length} fields (${missingFields.join(", ")}), retrying...`);
            }
        }
        if (finalViewFields.length === 0) {
            const msg = strings.ProvisioningSkipViewNoFields.replace("{0}", listDef.title);
            report(ProvisioningEvent.MSG_WARNING, {
                list: listDef.title,
                message: msg,
            });
            throw new Error(msg);
        }
        if (missingFields.length > 0) {
            const msg = strings.ProvisioningViewAddFieldsError.replace("{0}", listDef.title).replace("{1}", missingFields.join(", "));
            report(ProvisioningEvent.MSG_ERROR, {
                list: listDef.title,
                message: msg,
            });
            throw new Error(msg);
        }
        const viewTitle = listDef.viewName || ProvisioningConstants.DEFAULT_VIEW_NAME;
        const encodedListTitle = this.encodeForApi(listDef.title);
        const filterViewTitle = viewTitle.replace(/'/g, "''");
        const viewsEndpoint = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListTitle}')/views?$filter=Title eq '${filterViewTitle}'&$select=Id,ServerRelativeUrl`;
        try {
            Log.info(LOG_SOURCE, `Checking if view '${viewTitle}' exists for list '${listDef.title}'`);
            const response = await this.spHttpClient.get(viewsEndpoint, SPHttpClient.configurations.v1);
            if (response.ok) {
                const data = await response.json();
                const views = this.extractResultsArray(data);
                if (views && views.length > 0) {
                    const view = views[0] as {
                        Id: string;
                    };
                    const viewUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListTitle}')/views('${view.Id}')`;
                    Log.info(LOG_SOURCE, `View '${viewTitle}' exists, updating fields...`);
                    report(ProvisioningEvent.MSG_INFO, {
                        list: listDef.title,
                        message: strings.ProvisioningViewExistsUpdating.replace("{0}", viewTitle),
                    });
                    await this.updateViewFields(viewUrl, finalViewFields, listDef.title);
                    report(ProvisioningEvent.VIEW_UPDATED, {
                        list: listDef.title,
                        message: strings.ProvisioningViewUpdated.replace("{0}", viewTitle),
                    });
                    return;
                }
                Log.info(LOG_SOURCE, `View '${viewTitle}' not found, creating...`);
                report(ProvisioningEvent.MSG_INFO, {
                    list: listDef.title,
                    message: strings.ProvisioningViewNotFoundCreating.replace("{0}", viewTitle),
                });
                await this.createView(listDef.title, viewTitle, finalViewFields);
                report(ProvisioningEvent.VIEW_CREATED, {
                    list: listDef.title,
                    message: strings.ProvisioningViewCreated.replace("{0}", viewTitle),
                });
            }
            else {
                Log.warn(LOG_SOURCE, `Failed to check view '${viewTitle}': ${response.statusText}`);
                report(ProvisioningEvent.MSG_WARNING, {
                    list: listDef.title,
                    message: `Failed to check view '${viewTitle}': ${response.statusText}`,
                });
            }
        }
        catch (err) {
            const errorMsg = err instanceof Error ? err.message : String(err);
            report(ProvisioningEvent.VIEW_ERROR, {
                list: listDef.title,
                message: strings.ProvisioningViewCreationError.replace("{0}", listDef.title),
                error: err,
            });
            Log.error(LOG_SOURCE, new Error(`Error ensuring view '${viewTitle}' on '${listDef.title}': ${errorMsg}`));
            throw err;
        }
    }
    private normalizeViewFields(listDef: IListDefinition): string[] {
        const definedFields = new Set<string>();
        definedFields.add("ID");
        definedFields.add("Title");
        definedFields.add("Created");
        definedFields.add("Modified");
        definedFields.add("Author");
        definedFields.add("Editor");
        if (listDef.fields) {
            listDef.fields.forEach((f) => definedFields.add(f.internalName));
        }
        if (listDef.title === TICKETS_LIST_NAME) {
            TicketExtraFields.forEach((f) => definedFields.add(f.internalName));
        }
        if (listDef.viewFields && listDef.viewFields.length > 0) {
            listDef.viewFields.forEach((f) => definedFields.add(f));
        }
        return Array.from(definedFields);
    }
    private async createView(listTitle: string, viewTitle: string, viewFields: string[]): Promise<void> {
        const encodedListTitle = this.encodeForApi(listTitle);
        const viewsUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListTitle}')/views`;
        const payload = {
            __metadata: { type: "SP.View" },
            Title: viewTitle,
            PersonalView: false,
            RowLimit: ProvisioningConstants.DEFAULT_VIEW_ROW_LIMIT,
            DefaultView: true,
        };
        Log.verbose(LOG_SOURCE, `Creating view at ${viewsUrl}`);
        try {
            const response = await this.executeWithRetry(() => this.spHttpClient.post(viewsUrl, SPHttpClient.configurations.v1, {
                headers: {
                    Accept: "application/json;odata=verbose",
                    "Content-Type": "application/json;odata=verbose",
                    "odata-version": "",
                },
                body: JSON.stringify(payload),
            }), `Create view '${viewTitle}'`);
            Log.verbose(LOG_SOURCE, `Create view response: ok=${response.ok}, status=${response.status}`);
            if (!response.ok) {
                const errorText = await response.text();
                Log.error(LOG_SOURCE, new Error(`Failed to create view '${viewTitle}' on list '${listTitle}': ${errorText}`));
                throw new Error(strings.ProvisioningViewCreationError.replace("{0}", listTitle).replace("{1}", `${response.status} - ${errorText}`));
            }
            const data = await response.json();
            const viewId = data.Id || data.d?.Id;
            if (viewId) {
                Log.info(LOG_SOURCE, `View '${viewTitle}' created with ID: ${viewId}`);
                const viewUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListTitle}')/views('${viewId}')`;
                await this.updateViewFields(viewUrl, viewFields, listTitle);
            }
            else {
                throw new Error(`View '${viewTitle}' created but no ID returned`);
            }
        }
        catch (err) {
            Log.error(LOG_SOURCE, new Error(`Exception creating view '${viewTitle}': ${err}`));
            throw err;
        }
    }
    private async updateViewFields(viewUrl: string, viewFields: string[], listTitle: string): Promise<void> {
        try {
            const removeUrl = `${viewUrl}/viewfields/removeallviewfields`;
            Log.info(LOG_SOURCE, `Clearing existing view fields for list '${listTitle}'...`);
            const removeRes = await this.executeWithRetry(() => this.spHttpClient.post(removeUrl, SPHttpClient.configurations.v1, {
                headers: this.getJsonHeaders(),
            }), `Clear view fields for view`);
            if (!removeRes.ok) {
                const errorText = await removeRes.text();
                throw new Error(`Failed to clear view fields: ${removeRes.statusText} - ${errorText}`);
            }
            if (viewFields.length === 0) {
                Log.info(LOG_SOURCE, `No view fields to add, returning.`);
                return;
            }
            Log.info(LOG_SOURCE, `Adding ${viewFields.length} fields to view for '${listTitle}'...`);
            const CHUNK_SIZE = 5;
            const failedFields: string[] = [];
            const errors: string[] = [];
            for (let i = 0; i < viewFields.length; i += CHUNK_SIZE) {
                const chunk = viewFields.slice(i, i + CHUNK_SIZE);
                const promises = chunk.map(async (field) => {
                    const addUrl = `${viewUrl}/viewfields/addviewfield('${field}')`;
                    try {
                        const response = await this.spHttpClient.post(addUrl, SPHttpClient.configurations.v1, {
                            headers: this.getJsonHeaders(),
                        });
                        if (!response.ok) {
                            const txt = await response.text();
                            throw new Error(`${response.statusText} - ${txt}`);
                        }
                    }
                    catch (err) {
                        return { field, error: err };
                    }
                    return null;
                });
                const results = await Promise.all(promises);
                results.forEach((res) => {
                    if (res) {
                        failedFields.push(res.field);
                        errors.push(`${res.field}: ${res.error instanceof Error
                            ? res.error.message
                            : String(res.error)}`);
                    }
                });
            }
            if (failedFields.length > 0) {
                const msg = `Failed to add the following fields to view in '${listTitle}': ${failedFields.join(", ")}. Errors: ${errors.join("; ")}`;
                Log.warn(LOG_SOURCE, msg);
            }
            Log.info(LOG_SOURCE, `Successfully added all ${viewFields.length} fields to view.`);
        }
        catch (err) {
            Log.error(LOG_SOURCE, new Error(`Error updating view fields: ${err}`));
            throw err;
        }
    }
    private getJsonHeaders(): Record<string, string> {
        return {
            Accept: ProvisioningConstants.HEADERS.Accept,
            "Content-Type": ProvisioningConstants.HEADERS["Content-Type"],
            "odata-version": ProvisioningConstants.HEADERS["odata-version"],
        };
    }
    private async ensureSettingsItem(report: ProvisioningCallback): Promise<void> {
        report(ProvisioningEvent.MSG_INFO, {
            message: strings.ProvisioningCheckSettings,
        });
        const settingsItemTitle = "AppSettings";
        const encodedListName = this.encodeForApi(SETTINGS_LIST_NAME);
        const encodedItemTitle = this.encodeForApi(settingsItemTitle);
        const endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListName}')/items?$select=Id&$filter=Title eq '${encodedItemTitle}'&$top=1`;
        try {
            const response = await this.spHttpClient.get(endpoint, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    report(ProvisioningEvent.MSG_WARNING, {
                        message: `Settings item not found: ${response.statusText}`,
                    });
                    return;
                }
                else {
                    report(ProvisioningEvent.MSG_WARNING, {
                        message: `Failed to check settings item: ${response.statusText}`,
                    });
                    return;
                }
            }
            else {
                const data = await response.json();
                const items = data?.d?.results || data?.value || [];
                if (items.length > 0) {
                    report(ProvisioningEvent.SETTINGS_EXISTS, {
                        message: strings.ProvisioningSettingsExists,
                    });
                    return;
                }
            }
            let entityType: string;
            try {
                entityType = await this.getListItemEntityType(SETTINGS_LIST_NAME);
            }
            catch (e) {
                Log.warn(LOG_SOURCE, `Failed to retrieve entity type for ${SETTINGS_LIST_NAME}. Using fallback. Error: ${e}`);
                entityType = "";
            }
            if (!entityType) {
                entityType = "SP.Data.SupportHubSettingsListItem";
            }
            const payload = {
                __metadata: { type: entityType },
                Title: settingsItemTitle,
                ModuleAccess: JSON.stringify(DEFAULT_APP_SETTINGS.moduleAccess),
                AutomationRules: JSON.stringify(DEFAULT_APP_SETTINGS.automationRules),
                GeneralSettings: JSON.stringify(DEFAULT_APP_SETTINGS.generalSettings),
                SettingsAdminGroups: JSON.stringify(DEFAULT_APP_SETTINGS.settingsAdminGroups),
                SettingsAdminUsers: JSON.stringify(DEFAULT_APP_SETTINGS.settingsAdminUsers),
            };
            const createUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListName}')/items`;
            Log.info(LOG_SOURCE, `Creating settings item with type '${entityType}'...`);
            const createResponse = await this.executeWithRetry(() => this.spHttpClient.post(createUrl, SPHttpClient.configurations.v1, {
                headers: this.getJsonHeaders(),
                body: JSON.stringify(payload),
            }), `Create settings item`);
            if (!createResponse.ok) {
                const errorText = await createResponse.text();
                report(ProvisioningEvent.SETTINGS_ERROR, {
                    message: strings.ProvisioningSettingsCreationError.replace("{0}", errorText),
                });
                Log.error(LOG_SOURCE, new Error(`Failed to create settings item (Type: ${entityType}): ${errorText}`));
            }
            else {
                report(ProvisioningEvent.SETTINGS_CREATED, {
                    message: strings.ProvisioningSettingsCreated,
                });
            }
        }
        catch (err) {
            const errorMsg = err instanceof Error ? err.message : String(err);
            report(ProvisioningEvent.SETTINGS_ERROR, {
                message: `Error ensuring settings item: ${errorMsg}`,
                error: err,
            });
            Log.error(LOG_SOURCE, new Error(`Error ensuring settings item: ${errorMsg}`));
        }
    }
    private dedupeFields(fields: IFieldDefinition[]): IFieldDefinition[] {
        const map = new Map<string, IFieldDefinition>();
        for (const field of fields || []) {
            if (!field?.internalName) {
                continue;
            }
            const key = field.internalName.toLowerCase();
            if (!map.has(key)) {
                map.set(key, field);
            }
        }
        return Array.from(map.values());
    }
    private mergeFields(...groups: IFieldDefinition[][]): IFieldDefinition[] {
        return this.dedupeFields(groups.flat());
    }
    private escapeXml(text: string): string {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&apos;");
    }
    private async updateField(listTitle: string, fieldName: string, attributes: Record<string, boolean | string>, entityType: string = "SP.Field", choices?: string[]): Promise<void> {
        const encodedListTitle = this.encodeForApi(listTitle);
        const encodedFieldName = this.encodeForApi(fieldName);
        const fieldUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedListTitle}')/fields/getbyinternalnameortitle('${encodedFieldName}')`;
        interface FieldPayload {
            Required?: boolean;
            Hidden?: boolean;
            Title?: string;
            Description?: string;
            Choices?: {
                results: string[];
            };
        }
        const payload: FieldPayload & {
            __metadata: {
                type: string;
            };
        } = {
            __metadata: { type: entityType },
            ...attributes,
        };
        if (choices) {
            payload.Choices = {
                results: choices,
            };
        }
        const response = await this.spHttpClient.post(fieldUrl, SPHttpClient.configurations.v1, {
            headers: {
                ...this.getJsonHeaders(),
                "X-HTTP-Method": "MERGE",
                "IF-MATCH": "*",
            },
            body: JSON.stringify(payload),
        });
        if (!response.ok) {
            throw new Error(strings.ProvisioningFieldCreationError.replace("{0}", fieldName).replace("{1}", await response.text()));
        }
    }
    public async seedMockData(force: boolean | undefined, existingLists: Set<string> | undefined, report: ProvisioningCallback): Promise<void> {
        report(ProvisioningEvent.MSG_INFO, {
            message: strings.ProvisioningSeedingStart,
        });
        const entries = Object.entries(SeedData);
        for (const [listTitle, items] of entries) {
            if (existingLists && !existingLists.has(listTitle)) {
                continue;
            }
            await this.seedList(listTitle, items, Boolean(force), report);
        }
        report(ProvisioningEvent.SEED_END, {
            message: strings.ProvisioningSeedingComplete,
        });
    }
    private async seedList(listTitle: string, items: SeedRecord[], force: boolean, report: ProvisioningCallback): Promise<void> {
        if (!items || items.length === 0) {
            return;
        }
        const hasItems = await this.listHasItems(listTitle);
        if (hasItems && !force) {
            report(ProvisioningEvent.MSG_INFO, {
                list: listTitle,
                message: strings.ProvisioningSeedSkipExisting.replace("{0}", listTitle),
            });
            return;
        }
        report(ProvisioningEvent.MSG_INFO, {
            list: listTitle,
            message: strings.ProvisioningSeedingItems.replace("{0}", String(items.length)).replace("{1}", listTitle),
        });
        for (const item of items) {
            const payload = this.normalizeSeedItem(item);
            await this.createListItem(listTitle, payload, report);
        }
    }
    private async listHasItems(listTitle: string): Promise<boolean> {
        const endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('${listTitle}')/items?$top=1&$select=Id`;
        try {
            const response = await this.spHttpClient.get(endpoint, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    return false;
                }
                return false;
            }
            const data = await response.json();
            return Array.isArray(data.value) && data.value.length > 0;
        }
        catch (err) {
            return false;
        }
    }
    private normalizeSeedItem(item: SeedRecord): SeedRecord {
        const userFields = new Set([
            "Requester",
            "AssignedTo",
            "Author",
            "Editor",
            "RequesterId",
            "AssignedToId",
            "AuthorId",
            "EditorId",
        ]);
        const payload: SeedRecord = {};
        for (const [key, value] of Object.entries(item)) {
            if (userFields.has(key)) {
                continue;
            }
            if (value === undefined) {
                continue;
            }
            if (value && typeof value === "object") {
                payload[key] = JSON.stringify(value);
            }
            else {
                payload[key] = value;
            }
        }
        if (!payload.Title) {
            if (payload.Name) {
                payload.Title = payload.Name;
            }
            else if (payload.TemplateName) {
                payload.Title = payload.TemplateName;
            }
            else if (payload.AssetTag) {
                payload.Title = payload.AssetTag;
            }
            else {
                payload.Title = "Seed Item";
            }
        }
        return payload;
    }
    private async createListItem(listTitle: string, item: SeedRecord, report: ProvisioningCallback): Promise<void> {
        const endpoint = `${this.siteUrl}/_api/web/lists/getbytitle('${this.encodeForApi(listTitle)}')/items`;
        try {
            const mappedItem = await this.mapSeedPayloadToInternalNames(listTitle, item);
            let entityType = "SP.Data.ListItem";
            try {
                entityType = await this.getListItemEntityType(listTitle);
            }
            catch (e) {
                Log.warn(LOG_SOURCE, `Could not resolve entity type for seeding '${listTitle}', using fallback. Error: ${e}`);
            }
            const payload = {
                __metadata: { type: entityType },
                ...mappedItem,
            };
            const response = await this.executeWithRetry(() => this.spHttpClient.post(endpoint, SPHttpClient.configurations.v1, {
                headers: this.getJsonHeaders(),
                body: JSON.stringify(payload),
            }), `Create seed item in '${listTitle}'`);
            if (!response.ok) {
                report(ProvisioningEvent.MSG_WARNING, {
                    list: listTitle,
                    message: `Failed to seed item in '${listTitle}': ${await response.text()}`,
                });
            }
        }
        catch (err) {
            report(ProvisioningEvent.SEED_ERROR, {
                list: listTitle,
                message: strings.ProvisioningSeedError.replace("{0}", listTitle).replace("{1}", String(err)),
                error: err,
            });
        }
    }
    private async getListItemEntityType(listTitle: string): Promise<string> {
        const cached = this.listItemEntityTypeCache.get(listTitle);
        if (cached)
            return cached;
        const encodedTitle = this.encodeForApi(listTitle);
        const url = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedTitle}')?$select=ListItemEntityTypeFullName`;
        const response = await this.spHttpClient.get(url, SPHttpClient.configurations.v1, {
            headers: this.getJsonHeaders(),
        });
        if (!response.ok) {
            const errorMsg = `Failed to get entity type for list '${listTitle}': ${response.statusText}`;
            Log.error(LOG_SOURCE, new Error(errorMsg));
            throw new Error(errorMsg);
        }
        const data = await response.json();
        const entityType = data?.d?.ListItemEntityTypeFullName || data?.ListItemEntityTypeFullName;
        if (!entityType) {
            const errorMsg = `ListItemEntityTypeFullName not found in response for list '${listTitle}'`;
            Log.error(LOG_SOURCE, new Error(errorMsg));
            throw new Error(errorMsg);
        }
        this.listItemEntityTypeCache.set(listTitle, entityType);
        return entityType;
    }
    private async getFieldMap(listTitle: string): Promise<Map<string, string>> {
        const key = listTitle.toLowerCase();
        const cached = this.fieldMapCache.get(key);
        if (cached && this.isCacheValid(`fieldMap:${key}`)) {
            return cached;
        }
        const map = new Map<string, string>();
        map.set("id", "Id");
        map.set("title", "Title");
        map.set("created", "Created");
        map.set("modified", "Modified");
        map.set("author", "Author");
        map.set("editor", "Editor");
        const encodedTitle = this.encodeForApi(listTitle);
        const url = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedTitle}')/fields?$select=InternalName,Title,TypeAsString,Hidden,ReadOnlyField,Sealed`;
        try {
            const response = await this.spHttpClient.get(url, SPHttpClient.configurations.v1, {
                headers: this.getJsonHeaders(),
            });
            if (!response.ok) {
                const errorMsg = `Failed to fetch fields for list '${listTitle}': ${response.statusText}`;
                Log.error(LOG_SOURCE, new Error(errorMsg));
                throw new Error(errorMsg);
            }
            const data = await response.json();
            const results = this.extractResultsArray(data);
            if (Array.isArray(results)) {
                for (const field of results) {
                    const fieldObj = field as Record<string, unknown>;
                    const internal = fieldObj.InternalName
                        ? String(fieldObj.InternalName)
                        : "";
                    const title = fieldObj.Title ? String(fieldObj.Title) : "";
                    const fieldType = fieldObj.TypeAsString
                        ? String(fieldObj.TypeAsString)
                        : "";
                    const internalLower = internal.toLowerCase();
                    const titleLower = title.toLowerCase();
                    const hidden = Boolean(fieldObj.Hidden);
                    const isHiddenSystemField = internalLower.startsWith("_") &&
                        !ProvisioningConstants.SYSTEM_VIEW_FIELDS.has(internalLower);
                    const isAllowedSystemField = ProvisioningConstants.SYSTEM_VIEW_FIELDS.has(internalLower);
                    const canUseInView = (!hidden && !isHiddenSystemField) || isAllowedSystemField;
                    if (internal && canUseInView) {
                        map.set(internalLower, internal);
                    }
                    if (title && canUseInView) {
                        const existing = map.get(titleLower);
                        if (!existing || internalLower === titleLower) {
                            map.set(titleLower, internal || title);
                        }
                    }
                    if (ProvisioningConstants.USER_FIELD_TYPES.has(fieldType) &&
                        internal) {
                        const idFieldName = `${internal}Id`;
                        const idFieldLower = idFieldName.toLowerCase();
                        if (!map.has(idFieldLower)) {
                            map.set(idFieldLower, idFieldName);
                        }
                        map.set(`${internalLower}_viewfield`, internal);
                        const internalSanitized = internalLower
                            .replace(/_x0020_/g, "")
                            .replace(/[^a-z0-9]/g, "");
                        if (internalSanitized !== internalLower) {
                            map.set(`${internalSanitized}_viewfield`, internal);
                        }
                        if (titleLower && titleLower !== internalLower) {
                            map.set(`${titleLower}_viewfield`, internal);
                            const titleSanitized = titleLower.replace(/\s+/g, "");
                            if (titleSanitized !== titleLower) {
                                map.set(`${titleSanitized}_viewfield`, internal);
                            }
                        }
                    }
                }
            }
        }
        catch (error) {
            const errorMsg = error instanceof Error ? error.message : String(error);
            Log.error(LOG_SOURCE, new Error(`Error fetching field map for '${listTitle}': ${errorMsg}`));
            throw error;
        }
        this.fieldMapCache.set(key, map);
        this.setCacheWithTTL(`fieldMap:${key}`);
        return map;
    }
    private async mapSeedPayloadToInternalNames(listTitle: string, item: SeedRecord): Promise<SeedRecord> {
        const map = await this.getFieldMap(listTitle);
        const mapped: SeedRecord = {};
        for (const [key, value] of Object.entries(item)) {
            const lower = key.toLowerCase();
            const internal = map.get(lower);
            if (internal && !internal.startsWith("_")) {
                mapped[internal] = value;
            }
            else if (lower === "title" || lower === "id") {
                mapped[key] = value;
            }
        }
        return mapped;
    }
    public async resetApplication(confirmSpecificSafetyCheck: string, report: ProvisioningCallback): Promise<void> {
        if (confirmSpecificSafetyCheck !== "I UNDERSTAND THIS IS DESTRUCTIVE") {
            throw new Error(strings.ProvisioningResetSafetyCheck);
        }
        try {
            Log.info(LOG_SOURCE, "Starting application reset (DESTRUCTIVE)...");
            report(ProvisioningEvent.MSG_INFO, {
                message: strings.ProvisioningResetStart,
            });
            for (const listDef of Lists) {
                await this.deleteList(listDef.title);
            }
            Log.info(LOG_SOURCE, "Application reset complete.");
            report(ProvisioningEvent.MSG_INFO, {
                message: strings.ProvisioningResetComplete,
            });
        }
        catch (error) {
            Log.error(LOG_SOURCE, new Error(`Reset failed: ${error instanceof Error ? error.message : String(error)}`));
            throw error;
        }
    }
    private async deleteList(listTitle: string): Promise<void> {
        const encodedTitle = this.encodeForApi(listTitle);
        const listUrl = `${this.siteUrl}/_api/web/lists/getbytitle('${encodedTitle}')`;
        try {
            const response = await this.executeWithRetry(() => this.spHttpClient.post(listUrl, SPHttpClient.configurations.v1, {
                headers: {
                    "X-HTTP-Method": "DELETE",
                    "IF-MATCH": "*",
                },
            }), `Delete list '${listTitle}'`);
            if (response.ok) {
                Log.info(LOG_SOURCE, `List '${listTitle}' deleted.`);
            }
            else if (response.status !== 404) {
                const errorText = await response.text();
                throw new Error(strings.ProvisioningListDeleteError.replace("{0}", listTitle).replace("{1}", `${response.statusText} - ${errorText}`));
            }
        }
        catch (err) {
            Log.error(LOG_SOURCE, new Error(`Error deleting list ${listTitle}: ${err instanceof Error ? err.message : String(err)}`));
            throw err;
        }
    }
}
