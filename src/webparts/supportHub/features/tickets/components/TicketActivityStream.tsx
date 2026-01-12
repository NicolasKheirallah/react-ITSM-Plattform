import * as React from "react";
import { Stack, Text, TextField, PrimaryButton, DefaultButton, Icon, Persona, PersonaSize, } from "@fluentui/react";
import { LivePersona } from "@pnp/spfx-controls-react/lib/LivePersona";
import { ServiceScope } from "@microsoft/sp-core-library";
import * as strings from "SupportHubWebPartStrings";
import styles from "../TicketPanel.module.scss";
import { ITicket, ITicketComment, IServiceCatalogApprovalRequest, IUserReference, } from "../../../data/models";
import { DateUtils } from "../../../utils/DateUtils";
export interface ITicketActivityStreamProps {
    ticket: ITicket;
    comments: ITicketComment[];
    approvalRequests: IServiceCatalogApprovalRequest[];
    newComment: string;
    isWorkNote: boolean;
    serviceScope: ServiceScope;
    webUrl: string;
    isAgent: boolean;
    isSaving: boolean;
    onNewCommentChange: (val: string) => void;
    onIsWorkNoteChange: (val: boolean) => void;
    onAddComment: () => void;
}
export const TicketActivityStream: React.FC<ITicketActivityStreamProps> = ({ ticket, comments, approvalRequests, newComment, isWorkNote, serviceScope, webUrl, isAgent, isSaving, onNewCommentChange, onIsWorkNoteChange, onAddComment, }) => {
    const getUserPhotoUrl = React.useCallback((email?: string): string | undefined => {
        if (!email || !webUrl)
            return undefined;
        return `${webUrl}/_layouts/15/userphoto.aspx?size=M&accountname=${encodeURIComponent(email)}`;
    }, [webUrl]);
    const renderUserPersona = (user?: IUserReference): JSX.Element => {
        if (!user) {
            return (<Text className={`${styles.value} ${styles.valueMuted}`} block>
          {strings.Unassigned}
        </Text>);
        }
        const persona = (<Persona text={user.displayName} secondaryText={user.email} size={PersonaSize.size32} imageUrl={user.avatarUrl || getUserPhotoUrl(user.email)}/>);
        if (serviceScope && user.email) {
            return (<LivePersona serviceScope={serviceScope as any} upn={user.email} template={persona}/>);
        }
        return persona;
    };
    const activityItems = React.useMemo(() => {
        if (!ticket)
            return [];
        const items: Array<{
            id: string;
            type: "system" | "comment" | "approval";
            title: string;
            timestamp: string;
            content?: string;
            isWorkNote?: boolean;
            author?: IUserReference;
        }> = [];
        const seen = new Set<string>();
        const historyEntries = ticket.activityHistory || [];
        historyEntries.forEach((entry) => {
            if (!entry?.id || seen.has(entry.id))
                return;
            seen.add(entry.id);
            items.push({
                id: entry.id,
                type: entry.type === "comment" ? "comment" : "system",
                title: entry.title,
                timestamp: entry.timestamp,
                content: entry.content,
                isWorkNote: entry.isWorkNote,
                author: entry.author,
            });
        });
        const hasCreatedEntry = historyEntries.some((entry) => entry.type === "system" &&
            entry.title === strings.TicketActivityTicketCreated);
        if (ticket.createdOn && !hasCreatedEntry) {
            const id = `created-${ticket.id}`;
            if (!seen.has(id)) {
                seen.add(id);
                items.push({
                    id: `created-${ticket.id}`,
                    type: "system",
                    title: strings.TicketActivityTicketCreated,
                    timestamp: ticket.createdOn,
                });
            }
        }
        const hasModifiedEntry = historyEntries.some((entry) => entry.type === "system" &&
            entry.title === strings.TicketActivityTicketUpdated);
        if (ticket.modifiedOn && !hasModifiedEntry) {
            const id = `modified-${ticket.id}`;
            if (!seen.has(id)) {
                seen.add(id);
                items.push({
                    id: `modified-${ticket.id}`,
                    type: "system",
                    title: strings.TicketActivityTicketUpdated,
                    timestamp: ticket.modifiedOn,
                });
            }
        }
        comments.forEach((comment) => {
            const commentKey = `comment-${comment.id}`;
            if (seen.has(commentKey))
                return;
            seen.add(commentKey);
            items.push({
                id: commentKey,
                type: "comment",
                title: comment.isWorkNote
                    ? strings.TicketActivityWorkNoteLabel
                    : strings.TicketActivityCommentLabel,
                timestamp: comment.createdOn,
                content: comment.content,
                isWorkNote: comment.isWorkNote,
                author: comment.author,
            });
        });
        approvalRequests.forEach((request) => {
            const id = `approval-${request.id}`;
            if (seen.has(id))
                return;
            seen.add(id);
            items.push({
                id,
                type: "approval",
                title: `${strings.TicketApprovalHeader} ${request.status}`,
                timestamp: request.createdOn ||
                    request.requestedOn ||
                    ticket.modifiedOn ||
                    ticket.createdOn,
                content: request.flowUrl || undefined,
            });
        });
        return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [ticket, comments, approvalRequests]);
    return (<Stack tokens={{ childrenGap: 16 }} className={styles.tabSection}>
      <Stack tokens={{ childrenGap: 8 }}>
        <TextField multiline rows={3} placeholder={isWorkNote
            ? strings.TicketAddWorkNotePlaceholder
            : strings.TicketAddCommentPlaceholder} value={newComment} onChange={(_, value) => onNewCommentChange(value || "")}/>
        <Stack horizontal tokens={{ childrenGap: 8 }}>
          <PrimaryButton text={isWorkNote ? strings.AddWorkNote : strings.AddComment} onClick={onAddComment} disabled={!newComment.trim() || isSaving}/>
          {isAgent && (<DefaultButton text={isWorkNote
                ? strings.TicketSwitchToComment
                : strings.TicketSwitchToWorkNote} onClick={() => onIsWorkNoteChange(!isWorkNote)}/>)}
        </Stack>
      </Stack>

      <Stack tokens={{ childrenGap: 12 }}>
        {activityItems.length === 0 ? (<Text className={styles.activityEmpty}>
            {strings.TicketNoActivity}
          </Text>) : (activityItems.map((item) => (<Stack key={item.id} className={item.type === "comment" && item.isWorkNote
                ? `${styles.activityCard} ${styles.activityCardWorkNote}`
                : styles.activityCard}>
              <Stack horizontal horizontalAlign="space-between">
                <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                  {item.type === "comment" ? (<Persona text={item.author?.displayName} size={PersonaSize.size24}/>) : (<Icon iconName="Info"/>)}
                  <Text variant="smallPlus">{item.title}</Text>
                </Stack>
                <Text variant="small" className={styles.activityTimestamp}>
                  {DateUtils.formatDate(item.timestamp, {
                relative: true,
            })}
                </Text>
              </Stack>
              {item.content && (<Text className={styles.activityContent}>{item.content}</Text>)}
            </Stack>)))}
      </Stack>
    </Stack>);
};
