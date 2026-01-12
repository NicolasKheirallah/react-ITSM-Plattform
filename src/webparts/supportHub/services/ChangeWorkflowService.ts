import { ChangeStatus, ChangeType, IChangeRequest } from "../data/models";
import * as strings from "SupportHubWebPartStrings";
export interface ITransitionResult {
    allowed: boolean;
    reason?: string;
}
export class ChangeWorkflowService {
    private static instance: ChangeWorkflowService;
    private constructor() { }
    public static getInstance(): ChangeWorkflowService {
        if (!ChangeWorkflowService.instance) {
            ChangeWorkflowService.instance = new ChangeWorkflowService();
        }
        return ChangeWorkflowService.instance;
    }
    public getAvailableTransitions(status: ChangeStatus): ChangeStatus[] {
        switch (status) {
            case ChangeStatus.New:
                return [ChangeStatus.Assess, ChangeStatus.Cancelled];
            case ChangeStatus.Assess:
                return [ChangeStatus.Authorize, ChangeStatus.New, ChangeStatus.Cancelled];
            case ChangeStatus.Authorize:
                return [ChangeStatus.Scheduled, ChangeStatus.Assess, ChangeStatus.New, ChangeStatus.Cancelled];
            case ChangeStatus.Scheduled:
                return [ChangeStatus.Implement, ChangeStatus.Authorize, ChangeStatus.Cancelled];
            case ChangeStatus.Implement:
                return [ChangeStatus.Review, ChangeStatus.Scheduled, ChangeStatus.Cancelled];
            case ChangeStatus.Review:
                return [ChangeStatus.Closed, ChangeStatus.Implement];
            case ChangeStatus.Closed:
            case ChangeStatus.Cancelled:
                return [];
            default:
                return [];
        }
    }
    public canMoveTo(change: IChangeRequest, nextStatus: ChangeStatus): ITransitionResult {
        const validPaths = this.getAvailableTransitions(change.status);
        if (!validPaths.includes(nextStatus)) {
            if (change.status === ChangeStatus.Authorize && nextStatus === ChangeStatus.New) {
                return { allowed: true };
            }
            return { allowed: false, reason: strings.TransitionNotAllowed.replace('{0}', change.status).replace('{1}', nextStatus) };
        }
        switch (nextStatus) {
            case ChangeStatus.Assess:
                if (!change.subject || !change.description || !change.riskLevel) {
                    return { allowed: false, reason: strings.TransitionReqAssess };
                }
                if (!change.implementationPlan || !change.backoutPlan) {
                    return { allowed: false, reason: strings.TransitionReqPlans };
                }
                break;
            case ChangeStatus.Authorize:
                if (!change.riskAssessmentId && change.type === ChangeType.Normal) {
                    return { allowed: false, reason: strings.TransitionReqRisk };
                }
                break;
            case ChangeStatus.Scheduled:
                if (change.type === ChangeType.Normal || change.type === ChangeType.Emergency) {
                    if (!change.plannedStartDate || !change.plannedEndDate) {
                        return { allowed: false, reason: strings.TransitionReqDates };
                    }
                }
                break;
            case ChangeStatus.Implement: {
                const now = new Date();
                if (change.plannedStartDate && new Date(change.plannedStartDate) > now) {
                    return { allowed: true };
                }
                break;
            }
        }
        return { allowed: true };
    }
    public getStageIndex(status: ChangeStatus): number {
        const stages = [
            ChangeStatus.New,
            ChangeStatus.Assess,
            ChangeStatus.Authorize,
            ChangeStatus.Scheduled,
            ChangeStatus.Implement,
            ChangeStatus.Review,
            ChangeStatus.Closed
        ];
        return stages.indexOf(status);
    }
}
