import { SPHttpClient } from "@microsoft/sp-http";
import { IChangeTask, IOperationResult, ChangeStatus } from "../../models";
import { CHANGE_TASK_LIST_NAME } from "../../provisioning/ListDefinitions";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
export class ChangeTaskProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getChangeTasks(changeId: string): Promise<IOperationResult<IChangeTask[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_TASK_LIST_NAME}')/items?$select=Id,Title,Description,Status,AssignedToId,ChangeRequestId,ChangeRequestNumber,DueDate,CompletedOn,SortOrder,Created,Modified,AssignedTo/Id,AssignedTo/Title,AssignedTo/EMail&$expand=AssignedTo&$filter=ChangeRequestId eq '${sanitizeODataString(changeId)}'&$orderby=SortOrder asc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success([]);
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const tasks = (data.value || []).map((item: any) => this.mapChangeTask(item));
            return this.ctx.success(tasks);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async createChangeTask(task: Omit<IChangeTask, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IChangeTask>> {
        try {
            const payload = {
                Title: task.title,
                Description: task.description,
                Status: task.status || ChangeStatus.New,
                AssignedToId: task.assignedToId,
                ChangeRequestId: task.changeRequestId,
                ChangeRequestNumber: task.changeRequestNumber,
                DueDate: task.dueDate,
                SortOrder: task.sortOrder || 0,
            };
            const result = await this.ctx.createListItem(CHANGE_TASK_LIST_NAME, this.ctx.cleanPayload(payload));
            if (!result.success) {
                return result;
            }
            return this.ctx.success({
                ...task,
                id: String(result.data.Id),
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IChangeTask);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async updateChangeTask(id: string, task: Partial<IChangeTask>): Promise<IOperationResult<IChangeTask>> {
        try {
            const payload: any = {};
            if (task.title)
                payload.Title = task.title;
            if (task.description !== undefined)
                payload.Description = task.description;
            if (task.status)
                payload.Status = task.status;
            if (task.assignedToId)
                payload.AssignedToId = task.assignedToId;
            if (task.dueDate)
                payload.DueDate = task.dueDate;
            if (task.completedOn)
                payload.CompletedOn = task.completedOn;
            if (task.sortOrder !== undefined)
                payload.SortOrder = task.sortOrder;
            const result = await this.ctx.updateListItem(CHANGE_TASK_LIST_NAME, id, this.ctx.cleanPayload(payload));
            if (!result.success) {
                return this.ctx.failure(result.error?.code || "UPDATE_FAILED", result.error?.message || "Update failed");
            }
            return this.ctx.success({
                ...task,
                id,
                modifiedOn: new Date().toISOString(),
            } as IChangeTask);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    private mapChangeTask(item: any): IChangeTask {
        return {
            id: String(item.Id),
            changeRequestId: item.ChangeRequestId || "",
            changeRequestNumber: item.ChangeRequestNumber || "",
            title: item.Title || "",
            description: item.Description || "",
            status: (item.Status as ChangeStatus) || ChangeStatus.New,
            assignedToId: item.AssignedToId ? String(item.AssignedToId) : undefined,
            assignedTo: item.AssignedTo
                ? {
                    id: String(item.AssignedTo.Id),
                    displayName: item.AssignedTo.Title || "",
                    email: item.AssignedTo.EMail || "",
                }
                : undefined,
            dueDate: item.DueDate,
            completedOn: item.CompletedOn,
            sortOrder: item.SortOrder || 0,
            createdOn: item.Created,
            modifiedOn: item.Modified,
        };
    }
    public async deleteChangeTask(id: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_TASK_LIST_NAME}')/items(${id})`;
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                headers: {
                    "X-HTTP-Method": "DELETE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.ctx.success(undefined);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
}
