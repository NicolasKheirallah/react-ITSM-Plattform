import { SPHttpClient } from "@microsoft/sp-http";
import { IMaintenanceSchedule, IRiskAssessment, IRiskAssessmentQuestion, IOperationResult, RiskLevel, } from "../../models";
import { MAINTENANCE_SCHEDULES_LIST_NAME, RISK_ASSESSMENTS_LIST_NAME, } from "../../provisioning/ListDefinitions";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
export class MaintenanceProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getMaintenanceSchedules(ciId?: string): Promise<IOperationResult<IMaintenanceSchedule[]>> {
        try {
            let filter = "";
            if (ciId) {
                filter = `&$filter=CIId eq '${sanitizeODataString(ciId)}'`;
            }
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${MAINTENANCE_SCHEDULES_LIST_NAME}')/items?$select=Id,Title,CIId,ScheduleRecurrence,NextRun,DurationMinutes,IsActive,Created,Modified&$orderby=NextRun asc${filter}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success([]);
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const schedules = (data.value || []).map((item: any) => ({
                id: String(item.Id),
                name: item.Title,
                ciId: item.CIId,
                scheduleRecurrence: item.ScheduleRecurrence || "",
                nextRun: item.NextRun,
                durationMinutes: item.DurationMinutes || 0,
                isActive: item.IsActive !== false,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            })) as IMaintenanceSchedule[];
            return this.ctx.success(schedules);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async createMaintenanceSchedule(schedule: Omit<IMaintenanceSchedule, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IMaintenanceSchedule>> {
        try {
            const payload = {
                Title: schedule.name,
                CIId: schedule.ciId,
                ScheduleRecurrence: schedule.scheduleRecurrence,
                NextRun: schedule.nextRun,
                DurationMinutes: schedule.durationMinutes,
                IsActive: schedule.isActive ?? true,
            };
            const result = await this.ctx.createListItem(MAINTENANCE_SCHEDULES_LIST_NAME, this.ctx.cleanPayload(payload));
            if (!result.success)
                return result;
            return this.ctx.success({
                ...schedule,
                id: String(result.data.Id),
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IMaintenanceSchedule);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async updateMaintenanceSchedule(id: string, schedule: Partial<IMaintenanceSchedule>): Promise<IOperationResult<IMaintenanceSchedule>> {
        try {
            const payload: any = {};
            if (schedule.name)
                payload.Title = schedule.name;
            if (schedule.ciId)
                payload.CIId = schedule.ciId;
            if (schedule.scheduleRecurrence)
                payload.ScheduleRecurrence = schedule.scheduleRecurrence;
            if (schedule.nextRun)
                payload.NextRun = schedule.nextRun;
            if (schedule.durationMinutes !== undefined)
                payload.DurationMinutes = schedule.durationMinutes;
            if (schedule.isActive !== undefined)
                payload.IsActive = schedule.isActive;
            const result = await this.ctx.updateListItem(MAINTENANCE_SCHEDULES_LIST_NAME, id, this.ctx.cleanPayload(payload));
            if (!result.success) {
                return this.ctx.failure(result.error?.code || "UPDATE_FAILED", result.error?.message || "Update failed");
            }
            return this.ctx.success({
                ...schedule,
                id,
                modifiedOn: new Date().toISOString(),
            } as IMaintenanceSchedule);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async deleteMaintenanceSchedule(id: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${MAINTENANCE_SCHEDULES_LIST_NAME}')/items(${id})`;
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                headers: { "X-HTTP-Method": "DELETE", "IF-MATCH": "*" },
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
    public async getRiskAssessment(changeId: string): Promise<IOperationResult<IRiskAssessment | null>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${RISK_ASSESSMENTS_LIST_NAME}')/items?$filter=ChangeRequestId eq '${sanitizeODataString(changeId)}'&$orderby=Created desc&$top=1`;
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
            let responses: IRiskAssessment["responses"] = [];
            if (item.ResponsesJson) {
                try {
                    responses = JSON.parse(item.ResponsesJson);
                }
                catch {
                    responses = [];
                }
            }
            return this.ctx.success({
                id: String(item.Id),
                changeRequestId: item.ChangeRequestId,
                totalScore: item.TotalScore || 0,
                riskLevel: item.RiskLevel || RiskLevel.Low,
                responses,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            } as IRiskAssessment);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async saveRiskAssessment(assessment: Omit<IRiskAssessment, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IRiskAssessment>> {
        try {
            const payload = {
                Title: `Risk Assessment - ${assessment.changeRequestId}`,
                ChangeRequestId: assessment.changeRequestId,
                TotalScore: assessment.totalScore,
                RiskLevel: assessment.riskLevel,
                ResponsesJson: JSON.stringify(assessment.responses || []),
            };
            const result = await this.ctx.createListItem(RISK_ASSESSMENTS_LIST_NAME, this.ctx.cleanPayload(payload));
            if (!result.success)
                return result;
            return this.ctx.success({
                ...assessment,
                id: String(result.data.Id),
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IRiskAssessment);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getRiskAssessmentQuestions(): Promise<IOperationResult<IRiskAssessmentQuestion[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('RiskAssessmentQuestions')/items?$select=Id,Title,Text,Category,Weight,OptionsJson,SortOrder,IsActive&$filter=IsActive eq 1&$orderby=SortOrder asc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success([]);
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const questions = (data.value || []).map((item: any) => {
                let options: {
                    text: string;
                    value: number;
                }[] = [];
                if (item.OptionsJson) {
                    try {
                        options = JSON.parse(item.OptionsJson);
                    }
                    catch {
                        options = [];
                    }
                }
                return {
                    id: String(item.Id),
                    text: item.Text || item.Title,
                    category: item.Category || "impact",
                    weight: item.Weight || 1,
                    options,
                };
            }) as IRiskAssessmentQuestion[];
            return this.ctx.success(questions);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
}
