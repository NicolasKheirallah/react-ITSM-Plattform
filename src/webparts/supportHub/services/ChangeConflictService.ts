import { IDataProvider } from "../data/providers/IDataProvider";
import { IChangeConflict, IBlackoutWindow, RelationshipType, } from "../data/models";
import * as strings from "SupportHubWebPartStrings";
import { Logger } from "../utils/Logger";
export interface IConflictResult {
    hasConflict: boolean;
    changeConflicts: IChangeConflict[];
    blackoutConflicts: IBlackoutWindow[];
    messages: string[];
}
export class ChangeConflictService {
    private dataProvider: IDataProvider;
    constructor(dataProvider: IDataProvider) {
        this.dataProvider = dataProvider;
    }
    public async checkAllConflicts(changeId: string, startDate: Date, endDate: Date, serviceIds: string[] = [], ciIds: string[] = []): Promise<IConflictResult> {
        const result: IConflictResult = {
            hasConflict: false,
            changeConflicts: [],
            blackoutConflicts: [],
            messages: [],
        };
        try {
            let checkCIIds = [...ciIds];
            if (ciIds.length > 0) {
                try {
                    for (const ciId of ciIds) {
                        const rels = await this.dataProvider.getCIRelationships(ciId);
                        if (rels.success && rels.data) {
                            const downstream = rels.data.filter((r) => r.targetCIId === ciId &&
                                (r.relationshipType === RelationshipType.DependsOn ||
                                    r.relationshipType === RelationshipType.HostedOn));
                            downstream.forEach((d) => checkCIIds.push(d.sourceCIId));
                        }
                    }
                    checkCIIds = Array.from(new Set(checkCIIds));
                }
                catch (e) {
                    Logger.warn(strings.ConflictCheckExpandRelationsFailed, e);
                }
            }
            const changeConflictOp = await this.dataProvider.detectChangeConflicts(changeId, startDate, endDate, checkCIIds);
            if (changeConflictOp.success &&
                changeConflictOp.data &&
                changeConflictOp.data.length > 0) {
                result.changeConflicts = changeConflictOp.data;
                result.hasConflict = true;
                result.changeConflicts.forEach((c) => {
                    result.messages.push(`${strings.ConflictPrefix}${c.message}`);
                });
            }
            const blackoutInScope = await this.dataProvider.checkBlackoutConflict(startDate, endDate, serviceIds);
            if (blackoutInScope.success &&
                blackoutInScope.data &&
                blackoutInScope.data.length > 0) {
                const activeBlackouts = blackoutInScope.data.filter((b) => b.isActive);
                if (activeBlackouts.length > 0) {
                    result.blackoutConflicts = activeBlackouts;
                    const hasHardBlock = activeBlackouts.some((b) => b.isHardBlock);
                    if (hasHardBlock) {
                        result.hasConflict = true;
                    }
                    activeBlackouts.forEach((b) => {
                        const type = b.isHardBlock
                            ? strings.BlackoutHardBlock
                            : strings.BlackoutWarning;
                        result.messages.push(strings.BlackoutWindowMessage.replace("{0}", type).replace("{1}", b.name));
                    });
                }
            }
        }
        catch (error) {
            Logger.error(strings.ConflictCheckError, error);
            result.messages.push(strings.ConflictCheckErrorMessage);
        }
        return result;
    }
}
