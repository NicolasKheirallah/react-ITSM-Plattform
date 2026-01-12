import { IChangeRequest, IChangeConflict, ChangeStatus } from '../data/models';
import * as strings from 'SupportHubWebPartStrings';
export class ChangeConflictDetector {
    public detectConflicts(change: IChangeRequest, existingChanges: IChangeRequest[]): IChangeConflict[] {
        const conflicts: IChangeConflict[] = [];
        if (!change.plannedStartDate || !change.plannedEndDate) {
            return conflicts;
        }
        const changeStart = new Date(change.plannedStartDate);
        const changeEnd = new Date(change.plannedEndDate);
        const changeCIIds = change.affectedCIIds || [];
        for (const other of existingChanges) {
            if (other.id === change.id)
                continue;
            if (this.isInactiveStatus(other.status))
                continue;
            if (!other.plannedStartDate || !other.plannedEndDate)
                continue;
            const otherStart = new Date(other.plannedStartDate);
            const otherEnd = new Date(other.plannedEndDate);
            const otherCIIds = other.affectedCIIds || [];
            const hasTimeOverlap = this.hasTimeOverlap(changeStart, changeEnd, otherStart, otherEnd);
            if (hasTimeOverlap) {
                const overlappingCIs = this.findOverlappingCIs(changeCIIds, otherCIIds);
                if (overlappingCIs.length > 0) {
                    conflicts.push({
                        changeId1: change.id,
                        changeId2: other.id,
                        conflictType: 'same_ci',
                        affectedCIIds: overlappingCIs,
                        message: strings.ConflictSameCIMessage.replace('{0}', other.changeNumber).replace('{1}', this.formatDateRange(otherStart, otherEnd))
                    });
                }
                else {
                    conflicts.push({
                        changeId1: change.id,
                        changeId2: other.id,
                        conflictType: 'overlapping_window',
                        message: strings.ConflictOverlappingWindowMessage.replace('{0}', other.changeNumber).replace('{1}', this.formatDateRange(otherStart, otherEnd))
                    });
                }
            }
        }
        return conflicts;
    }
    private isInactiveStatus(status: ChangeStatus): boolean {
        return [
            ChangeStatus.Closed,
            ChangeStatus.Cancelled
        ].includes(status);
    }
    private hasTimeOverlap(start1: Date, end1: Date, start2: Date, end2: Date): boolean {
        return start1 <= end2 && end1 >= start2;
    }
    private findOverlappingCIs(cis1: string[], cis2: string[]): string[] {
        return cis1.filter(ci => cis2.includes(ci));
    }
    private formatDateRange(start: Date, end: Date): string {
        const options: Intl.DateTimeFormatOptions = {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        const startStr = start.toLocaleString(undefined, options);
        const endStr = end.toLocaleString(undefined, options);
        return `${startStr} - ${endStr}`;
    }
    public groupConflictsByType(conflicts: IChangeConflict[]): {
        ciConflicts: IChangeConflict[];
        windowConflicts: IChangeConflict[];
    } {
        const ciConflicts = conflicts.filter(c => c.conflictType === 'same_ci');
        const windowConflicts = conflicts.filter(c => c.conflictType === 'overlapping_window');
        return { ciConflicts, windowConflicts };
    }
    public getConflictSeverity(conflict: IChangeConflict): 'high' | 'medium' | 'low' {
        if (conflict.conflictType === 'same_ci' && conflict.affectedCIIds && conflict.affectedCIIds.length > 2) {
            return 'high';
        }
        if (conflict.conflictType === 'same_ci') {
            return 'medium';
        }
        return 'low';
    }
    public findAllConflicts(changes: IChangeRequest[]): Map<string, IChangeConflict[]> {
        const conflictMap = new Map<string, IChangeConflict[]>();
        for (const change of changes) {
            const conflicts = this.detectConflicts(change, changes);
            if (conflicts.length > 0) {
                conflictMap.set(change.id, conflicts);
            }
        }
        return conflictMap;
    }
}
export const changeConflictDetector = new ChangeConflictDetector();
