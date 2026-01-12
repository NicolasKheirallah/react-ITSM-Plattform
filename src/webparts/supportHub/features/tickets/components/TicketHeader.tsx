import * as React from "react";
import { Stack, Text, ProgressIndicator, DefaultButton, PrimaryButton, } from "@fluentui/react";
import { StatusBadge, PriorityBadge, SlaBadge, } from "../../../components/common";
import { ITicket, TicketStatus, ISlaCalculationResult, ISlaProgress, } from "../../../data/models";
import { DateUtils } from "../../../utils/DateUtils";
import * as strings from "SupportHubWebPartStrings";
import styles from "../TicketPanel.module.scss";
export interface ITicketHeaderProps {
    ticket: ITicket;
    slaResult: ISlaCalculationResult | null;
    slaProgress: ISlaProgress | null;
    enableSlaBadges: boolean;
    isAgent: boolean;
    currentUserId?: string;
    isSaving: boolean;
    onAssignToMe: () => void;
    onStatusChange: (status: TicketStatus) => void;
}
export const TicketHeader: React.FC<ITicketHeaderProps> = ({ ticket, slaResult, slaProgress, enableSlaBadges, isAgent, currentUserId, isSaving, onAssignToMe, onStatusChange, }) => {
    return (<>
      <Stack horizontal tokens={{ childrenGap: 12 }} wrap>
        <StatusBadge status={ticket.status} statusType="ticket"/>
        <PriorityBadge priority={ticket.priority}/>
        {enableSlaBadges && slaResult && (<SlaBadge status={slaResult.resolutionStatus} timeRemaining={slaResult.resolutionTimeRemaining}/>)}
      </Stack>

      {enableSlaBadges && slaProgress && (<ProgressIndicator label={`${strings.TicketSlaDueLabel} ${DateUtils.formatDate(slaProgress.dueDate, { includeTime: true })}`} percentComplete={slaProgress.progress} description={slaProgress.isBreached
                ? strings.TicketSlaBreached
                : strings.TicketSlaTimeRemaining}/>)}

      {isAgent && (<Stack horizontal tokens={{ childrenGap: 8 }}>
          {currentUserId && ticket.assignedToId !== currentUserId && (<PrimaryButton text={strings.TicketAssignToMe} iconProps={{ iconName: "Contact" }} onClick={onAssignToMe} disabled={isSaving}/>)}
          {ticket.status === TicketStatus.New && (<DefaultButton text={strings.TicketStartWork} iconProps={{ iconName: "Play" }} onClick={() => onStatusChange(TicketStatus.InProgress)} disabled={isSaving}/>)}
          {ticket.status === TicketStatus.InProgress && (<>
              <DefaultButton text={strings.TicketPutOnHold} iconProps={{ iconName: "Pause" }} onClick={() => onStatusChange(TicketStatus.OnHold)} disabled={isSaving}/>
              <PrimaryButton text={strings.TicketResolve} iconProps={{ iconName: "Completed" }} onClick={() => onStatusChange(TicketStatus.Resolved)} disabled={isSaving}/>
            </>)}
          {ticket.status === TicketStatus.OnHold && (<DefaultButton text={strings.TicketResume} iconProps={{ iconName: "Play" }} onClick={() => onStatusChange(TicketStatus.InProgress)} disabled={isSaving}/>)}
        </Stack>)}

      <div className={styles.section}>
        <Text variant="xLarge" className={styles.subjectTitle}>
          {ticket.subject}
        </Text>
      </div>
    </>);
};
