import { SPHttpClient } from "@microsoft/sp-http";
import { ICABMeeting, IBlackoutWindow, IChangeAffectedItem, IChangeConflict, IChangeRequest, IOperationResult, } from "../../models";
import { CAB_MEETINGS_LIST_NAME, CHANGE_REQUESTS_LIST_NAME, BLACKOUT_WINDOWS_LIST_NAME, } from "../../provisioning/ListDefinitions";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
export class CABManagementProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getCABMeetings(startDate: Date, endDate: Date): Promise<IOperationResult<ICABMeeting[]>> {
        try {
            const startStr = startDate.toISOString();
            const endStr = endDate.toISOString();
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CAB_MEETINGS_LIST_NAME}')/items?$select=Id,Title,MeetingDate,StartTime,EndTime,Location,MeetingLink,Status,FacilitatorId,Facilitator/Id,Facilitator/Title,Facilitator/EMail,AttendeesJson,Created,Modified&$expand=Facilitator&$filter=MeetingDate ge '${startStr}' and MeetingDate le '${endStr}'&$orderby=MeetingDate asc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success([]);
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const meetings = (data.value || []).map((item: any) => this.mapCABMeeting(item));
            return this.ctx.success(meetings);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getCABMeeting(id: string): Promise<IOperationResult<ICABMeeting>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CAB_MEETINGS_LIST_NAME}')/items(${id})?$select=Id,Title,MeetingDate,StartTime,EndTime,Location,MeetingLink,Status,FacilitatorId,Facilitator/Id,Facilitator/Title,Facilitator/EMail,AttendeesJson,Created,Modified&$expand=Facilitator`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const item = await response.json();
            const meeting = this.mapCABMeeting(item);
            const changesUrl = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_REQUESTS_LIST_NAME}')/items?$filter=CabMeetingId eq '${id}'`;
            const changesResp = await this.ctx.spHttpClient.get(changesUrl, SPHttpClient.configurations.v1);
            if (changesResp.ok) {
                const changesData = await changesResp.json();
                meeting.agendaItems = (changesData.value || []).map((c: any) => ({
                    id: String(c.Id),
                    changeNumber: c.ChangeNumber || `CHG${c.Id}`,
                    type: c.ChangeType,
                    subject: c.Title,
                    status: c.Status,
                } as IChangeRequest));
            }
            return this.ctx.success(meeting);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async createCABMeeting(meeting: Omit<ICABMeeting, "id" | "createdOn" | "modifiedOn" | "agendaItems">): Promise<IOperationResult<ICABMeeting>> {
        try {
            const payload = {
                Title: meeting.title,
                MeetingDate: meeting.meetingDate,
                StartTime: meeting.startTime,
                EndTime: meeting.endTime,
                Location: meeting.location,
                MeetingLink: meeting.meetingLink,
                Status: meeting.status,
                FacilitatorId: meeting.facilitator?.id ? Number(meeting.facilitator.id) : undefined,
                AttendeesJson: meeting.attendees ? JSON.stringify(meeting.attendees) : "[]",
            };
            const result = await this.ctx.createListItem(CAB_MEETINGS_LIST_NAME, this.ctx.cleanPayload(payload));
            if (!result.success)
                throw new Error(result.error?.message);
            return this.ctx.success({
                ...meeting,
                id: String(result.data.Id),
                agendaItems: [],
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as ICABMeeting);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async updateCABMeeting(id: string, meeting: Partial<ICABMeeting>): Promise<IOperationResult<ICABMeeting>> {
        try {
            const payload: any = {};
            if (meeting.title)
                payload.Title = meeting.title;
            if (meeting.meetingDate)
                payload.MeetingDate = meeting.meetingDate;
            if (meeting.startTime)
                payload.StartTime = meeting.startTime;
            if (meeting.endTime)
                payload.EndTime = meeting.endTime;
            if (meeting.location)
                payload.Location = meeting.location;
            if (meeting.meetingLink)
                payload.MeetingLink = meeting.meetingLink;
            if (meeting.status)
                payload.Status = meeting.status;
            if (meeting.attendees)
                payload.AttendeesJson = JSON.stringify(meeting.attendees);
            const result = await this.ctx.updateListItem(CAB_MEETINGS_LIST_NAME, id, this.ctx.cleanPayload(payload));
            if (!result.success)
                throw new Error(result.error?.message);
            return this.ctx.success({
                ...meeting,
                id,
                modifiedOn: new Date().toISOString(),
            } as ICABMeeting);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async addChangeToCABMeeting(meetingId: string, changeId: string): Promise<IOperationResult<void>> {
        try {
            const payload = { CabMeetingId: meetingId };
            await this.ctx.updateListItem(CHANGE_REQUESTS_LIST_NAME, changeId, payload);
            return this.ctx.success(undefined);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async removeChangeFromCABMeeting(_meetingId: string, changeId: string): Promise<IOperationResult<void>> {
        try {
            const payload = { CabMeetingId: null };
            await this.ctx.updateListItem(CHANGE_REQUESTS_LIST_NAME, changeId, payload);
            return this.ctx.success(undefined);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getBlackoutWindows(activeOnly?: boolean): Promise<IOperationResult<IBlackoutWindow[]>> {
        try {
            let url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${BLACKOUT_WINDOWS_LIST_NAME}')/items?$select=Id,Title,Description,StartDate,EndDate,IsHardBlock,AppliesToServiceIds,Notes,IsActive,Created,Modified`;
            if (activeOnly) {
                url += `&$filter=IsActive eq 1`;
            }
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success([]);
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const windows = (data.value || []).map((item: any) => this.mapBlackoutWindow(item));
            return this.ctx.success(windows);
        }
        catch (e: any) {
            return this.ctx.success([]);
        }
    }
    public async checkBlackoutConflict(startDate: Date, endDate: Date, serviceIds?: string[]): Promise<IOperationResult<IBlackoutWindow[]>> {
        try {
            const startStr = startDate.toISOString();
            const endStr = endDate.toISOString();
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${BLACKOUT_WINDOWS_LIST_NAME}')/items?$filter=IsActive eq 1 and StartDate lt '${endStr}' and EndDate gt '${startStr}'`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok)
                return this.ctx.success([]);
            const data = await response.json();
            let windows: IBlackoutWindow[] = (data.value || []).map((item: any) => this.mapBlackoutWindow(item));
            if (serviceIds && serviceIds.length > 0) {
                windows = windows.filter((w) => {
                    if (!w.appliesToServiceIds || w.appliesToServiceIds.length === 0)
                        return true;
                    return w.appliesToServiceIds.some((id: string) => serviceIds.includes(id));
                });
            }
            return this.ctx.success(windows);
        }
        catch (e: any) {
            return this.ctx.success([]);
        }
    }
    public async createBlackoutWindow(window: Omit<IBlackoutWindow, "id" | "createdOn" | "modifiedOn">): Promise<IOperationResult<IBlackoutWindow>> {
        try {
            const payload = {
                Title: window.name,
                Description: window.description,
                StartDate: window.startDate,
                EndDate: window.endDate,
                IsHardBlock: window.isHardBlock,
                AppliesToServiceIds: window.appliesToServiceIds ? JSON.stringify(window.appliesToServiceIds) : undefined,
                Notes: window.notes,
                IsActive: window.isActive,
            };
            const response = await this.ctx.spHttpClient.post(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('${BLACKOUT_WINDOWS_LIST_NAME}')/items`, SPHttpClient.configurations.v1, { body: JSON.stringify(this.ctx.cleanPayload(payload)) });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const item = await response.json();
            return this.ctx.success({
                ...window,
                id: String(item.Id),
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IBlackoutWindow);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async updateBlackoutWindow(id: string, window: Partial<IBlackoutWindow>): Promise<IOperationResult<IBlackoutWindow>> {
        try {
            const payload: any = {};
            if (window.name)
                payload.Title = window.name;
            if (window.description !== undefined)
                payload.Description = window.description;
            if (window.startDate)
                payload.StartDate = window.startDate;
            if (window.endDate)
                payload.EndDate = window.endDate;
            if (window.isHardBlock !== undefined)
                payload.IsHardBlock = window.isHardBlock;
            if (window.appliesToServiceIds)
                payload.AppliesToServiceIds = JSON.stringify(window.appliesToServiceIds);
            if (window.notes !== undefined)
                payload.Notes = window.notes;
            if (window.isActive !== undefined)
                payload.IsActive = window.isActive;
            const response = await this.ctx.spHttpClient.post(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('${BLACKOUT_WINDOWS_LIST_NAME}')/items(${id})`, SPHttpClient.configurations.v1, {
                headers: { "X-HTTP-Method": "MERGE", "IF-MATCH": "*" },
                body: JSON.stringify(this.ctx.cleanPayload(payload)),
            });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.ctx.success({
                ...window,
                id,
                modifiedOn: new Date().toISOString(),
            } as IBlackoutWindow);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async deleteBlackoutWindow(id: string): Promise<IOperationResult<void>> {
        try {
            const response = await this.ctx.spHttpClient.post(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('${BLACKOUT_WINDOWS_LIST_NAME}')/items(${id})`, SPHttpClient.configurations.v1, { headers: { "X-HTTP-Method": "DELETE", "IF-MATCH": "*" } });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.ctx.success(undefined);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getChangeAffectedItems(changeId: string): Promise<IOperationResult<IChangeAffectedItem[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ChangeAffectedItems')/items?$filter=ChangeRequestId eq '${sanitizeODataString(changeId)}'`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404)
                    return this.ctx.success([]);
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const items = (data.value || []).map((item: any) => ({
                id: String(item.Id),
                changeRequestId: item.ChangeRequestId,
                ciId: item.CIId,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            }));
            return this.ctx.success(items);
        }
        catch (e: any) {
            return this.ctx.success([]);
        }
    }
    public async addChangeAffectedItem(changeId: string, ciId: string): Promise<IOperationResult<IChangeAffectedItem>> {
        try {
            const payload = {
                Title: `${changeId} - ${ciId}`,
                ChangeRequestId: changeId,
                CIId: ciId,
            };
            const response = await this.ctx.spHttpClient.post(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('ChangeAffectedItems')/items`, SPHttpClient.configurations.v1, { body: JSON.stringify(payload) });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const item = await response.json();
            return this.ctx.success({
                id: String(item.Id),
                changeRequestId: changeId,
                ciId,
                createdOn: item.Created,
                modifiedOn: item.Modified,
            } as IChangeAffectedItem);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async removeChangeAffectedItem(id: string): Promise<IOperationResult<void>> {
        try {
            const response = await this.ctx.spHttpClient.post(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('ChangeAffectedItems')/items(${id})`, SPHttpClient.configurations.v1, { headers: { "X-HTTP-Method": "DELETE", "IF-MATCH": "*" } });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.ctx.success(undefined);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async detectChangeConflicts(changeId: string, plannedStartDate: Date, plannedEndDate: Date, affectedCIIds: string[]): Promise<IOperationResult<IChangeConflict[]>> {
        try {
            const startStr = plannedStartDate.toISOString();
            const endStr = plannedEndDate.toISOString();
            const conflicts: IChangeConflict[] = [];
            const blackoutResult = await this.checkBlackoutConflict(plannedStartDate, plannedEndDate);
            if (blackoutResult.success && blackoutResult.data) {
                for (const blackout of blackoutResult.data) {
                    conflicts.push({
                        changeId1: changeId,
                        changeId2: "",
                        conflictType: "overlapping_window",
                        message: `Conflicts with blackout window: ${blackout.name}`,
                    });
                }
            }
            const timeFilter = `(PlannedStartDate lt '${endStr}' and PlannedEndDate gt '${startStr}') and Id ne ${changeId}`;
            const timeSelect = "Id,ChangeNumber,Title,PlannedStartDate,PlannedEndDate,Status";
            const timeUrl = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('${CHANGE_REQUESTS_LIST_NAME}')/items?$select=${timeSelect}&$filter=${timeFilter}`;
            const timeResponse = await this.ctx.spHttpClient.get(timeUrl, SPHttpClient.configurations.v1);
            const timeCandidates = timeResponse.ok ? (await timeResponse.json()).value : [];
            let ciCandidateIds: string[] = [];
            if (affectedCIIds && affectedCIIds.length > 0) {
                const queryCIs = affectedCIIds.slice(0, 20);
                const ciFilters = queryCIs.map((id) => `CIId eq '${sanitizeODataString(id)}'`).join(" or ");
                const ciUrl = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('ChangeAffectedItems')/items?$filter=(${ciFilters}) and ChangeRequestId ne '${sanitizeODataString(changeId)}'&$select=ChangeRequestId`;
                try {
                    const ciResponse = await this.ctx.spHttpClient.get(ciUrl, SPHttpClient.configurations.v1);
                    if (ciResponse.ok) {
                        const ciData = await ciResponse.json();
                        ciCandidateIds = (ciData.value || []).map((i: any) => i.ChangeRequestId);
                    }
                }
                catch {
                }
            }
            for (const timeChange of timeCandidates) {
                const tId = String(timeChange.Id);
                const isCIConflict = ciCandidateIds.includes(tId);
                if (isCIConflict) {
                    conflicts.push({
                        changeId1: changeId,
                        changeId2: tId,
                        conflictType: "same_ci",
                        affectedCIIds: affectedCIIds,
                        message: `Conflict with change ${timeChange.ChangeNumber || tId} on shared CIs`,
                    });
                }
                else {
                    conflicts.push({
                        changeId1: changeId,
                        changeId2: tId,
                        conflictType: "overlapping_window",
                        message: `Time overlap with change ${timeChange.ChangeNumber || tId}`,
                    });
                }
            }
            return this.ctx.success(conflicts);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    private mapCABMeeting(item: any): ICABMeeting {
        return {
            id: String(item.Id),
            title: item.Title,
            meetingDate: item.MeetingDate,
            startTime: item.StartTime,
            endTime: item.EndTime,
            location: item.Location,
            meetingLink: item.MeetingLink,
            status: item.Status || "scheduled",
            facilitatorId: item.FacilitatorId ? String(item.FacilitatorId) : undefined,
            facilitator: item.Facilitator
                ? {
                    id: String(item.Facilitator.Id),
                    displayName: item.Facilitator.Title,
                    email: item.Facilitator.EMail,
                }
                : undefined,
            attendees: item.AttendeesJson ? JSON.parse(item.AttendeesJson) : [],
            agendaItems: [],
            createdOn: item.Created,
            modifiedOn: item.Modified,
        };
    }
    private mapBlackoutWindow(item: any): IBlackoutWindow {
        return {
            id: String(item.Id),
            name: item.Title,
            description: item.Description,
            startDate: item.StartDate,
            endDate: item.EndDate,
            isHardBlock: item.IsHardBlock === true,
            appliesToServiceIds: item.AppliesToServiceIds ? JSON.parse(item.AppliesToServiceIds) : [],
            notes: item.Notes,
            isActive: item.IsActive !== false,
            createdOn: item.Created,
            modifiedOn: item.Modified,
        };
    }
}
