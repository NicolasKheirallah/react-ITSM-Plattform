import * as React from "react";
import { Stack, Text, Pivot, PivotItem, Icon, Separator, Dropdown, MessageBar, MessageBarType, PrimaryButton, DefaultButton, IDropdownOption, } from "@fluentui/react";
import * as strings from "SupportHubWebPartStrings";
import styles from "../TicketPanel.module.scss";
import { TicketHeader } from "./TicketHeader";
import { TicketActivityStream } from "./TicketActivityStream";
import { MIMWorkflowPanel } from "./MIMWorkflowPanel";
import { PIRPanel } from "./PIRPanel";
import { LinkedIncidentsPanel } from "./LinkedIncidentsPanel";
import { LinkIncidentDialog } from "./LinkIncidentDialog";
import { LivePersona } from "@pnp/spfx-controls-react/lib/LivePersona";
import { Persona, PersonaSize } from "@fluentui/react";
import { ITicket, ITicketComment, IServiceCatalogApprovalRequest, TicketType, TicketStatus, TicketPriority, IAssignmentGroup, IUserReference, ICurrentUser, ISlaCalculationResult, ISlaProgress, } from "../../../data/models";
import { ISimilarIncidentMatch } from "../../../services/AIService";
export interface ITicketDetailsProps {
    ticket: ITicket;
    currentUser: ICurrentUser | null;
    isAgent: boolean;
    isSaving: boolean;
    formatTimestamp: (value?: string) => string;
    assignmentGroups: IAssignmentGroup[];
    groupOptions: IDropdownOption[];
    statusOptions: IDropdownOption[];
    onStatusChange: (status: TicketStatus) => void;
    onAssignToMe: () => void;
    onAssignmentGroupChange: (option: IDropdownOption) => void;
    requestVariables: Record<string, unknown> | undefined;
    approvalRequired: boolean;
    approvalStatus: string;
    approvalRequests: IServiceCatalogApprovalRequest[];
    approvalRequestError: string | null;
    onApprovalDecision: (approved: boolean) => void;
    comments: ITicketComment[];
    newComment: string;
    isWorkNote: boolean;
    onAddComment: () => void;
    onNewCommentChange: (val: string) => void;
    onIsWorkNoteChange: (val: boolean) => void;
    parentTicket: ITicket | undefined;
    childTickets: ITicket[];
    similarIncidents: ISimilarIncidentMatch[];
    onLinkParent: () => void;
    onLinkChild: () => void;
    onUnlinkParent: () => void;
    onUnlinkChild: (childId: string) => void;
    onViewTicket: (id: string) => void;
    isLinkDialogOpen: boolean;
    linkType: "parent" | "child";
    onLinkDialogDismiss: () => void;
    onLinkTicket: (selected: ITicket[]) => void;
    onTicketUpdate: (ticket: ITicket) => void;
    pirActive: boolean;
    mimActive: boolean;
    slaResult: ISlaCalculationResult | null;
    slaProgress: ISlaProgress | null;
    enableSlaBadges: boolean;
    serviceScope: any;
    webUrl: string;
}
export const TicketDetails: React.FC<ITicketDetailsProps> = ({ ticket, currentUser, isAgent, isSaving, formatTimestamp, assignmentGroups, groupOptions, statusOptions, onStatusChange, onAssignToMe, onAssignmentGroupChange, requestVariables, approvalRequired, approvalStatus, approvalRequests, approvalRequestError, onApprovalDecision, comments, newComment, isWorkNote, onAddComment, onNewCommentChange, onIsWorkNoteChange, parentTicket, childTickets, similarIncidents, onLinkParent, onLinkChild, onUnlinkParent, onUnlinkChild, onViewTicket, isLinkDialogOpen, linkType, onLinkDialogDismiss, onLinkTicket, onTicketUpdate, pirActive, mimActive, slaResult, slaProgress, enableSlaBadges, serviceScope, webUrl, }) => {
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
            return (<LivePersona serviceScope={serviceScope} upn={user.email} template={persona}/>);
        }
        return persona;
    };
    const requestVariableEntries = Object.entries(requestVariables || {}).filter(([key]) => ![
        "approvalRequired",
        "approvalStatus",
        "approvalGroupId",
        "approvalFlowMode",
        "approvalDecidedOn",
        "catalogItemVersion",
    ].includes(key));
    return (<Stack tokens={{ childrenGap: 24 }} className={styles.panelRoot}>
      <TicketHeader ticket={ticket} slaResult={slaResult} slaProgress={slaProgress} enableSlaBadges={enableSlaBadges} isAgent={isAgent} currentUserId={currentUser?.id} isSaving={isSaving} onAssignToMe={onAssignToMe} onStatusChange={onStatusChange}/>

      <Stack horizontal tokens={{ childrenGap: 48 }} wrap>
        <Stack className={styles.detailColumn} tokens={{ childrenGap: 12 }}>
          <div className={styles.detailItem}>
            <Text className={styles.label} block>
              {strings.Requester}
            </Text>
            {renderUserPersona(ticket.requester)}
          </div>

          <div className={styles.detailItem}>
            <Text className={styles.label} block>
              {strings.AssignedTo}
            </Text>
            {renderUserPersona(ticket.assignedTo)}
          </div>

          {(ticket.assignmentGroupName || isAgent) && (<div className={styles.detailItem}>
              <Text className={styles.label} block>
                {strings.AssignmentGroup}
              </Text>
              <Text className={styles.value} block>
                {ticket.assignmentGroupName || strings.Unassigned}
              </Text>
            </div>)}
        </Stack>

        <Stack className={styles.detailColumn} tokens={{ childrenGap: 12 }}>
          <div className={styles.detailItem}>
            <Text className={styles.label} block>
              {strings.Category}
            </Text>
            <Text className={styles.value} block>
              {ticket.category || "-"}
              {ticket.subcategory ? ` / ${ticket.subcategory}` : ""}
            </Text>
          </div>

          <div className={styles.detailItem}>
            <Text className={styles.label} block>
              {strings.CreatedOn}
            </Text>
            <Text className={styles.value} block>
              {formatTimestamp(ticket.createdOn)}
            </Text>
          </div>

          <div className={styles.detailItem}>
            <Text className={styles.label} block>
              {strings.ModifiedOn}
            </Text>
            <Text className={styles.value} block>
              {formatTimestamp(ticket.modifiedOn)}
            </Text>
          </div>
        </Stack>
      </Stack>

      <Separator />

      <div className={styles.section}>
        <Text className={styles.label} block>
          {strings.Description}
        </Text>
        <Text className={`${styles.value} ${styles.descriptionValue}`}>
          {ticket.description}
        </Text>
      </div>

      {isAgent && (<>
          <Separator />
          <Stack horizontal tokens={{ childrenGap: 16 }}>
            <Dropdown label={strings.TicketChangeStatusLabel} selectedKey={ticket.status} options={statusOptions} onChange={(_, option) => {
                if (option?.key) {
                    onStatusChange(option.key as TicketStatus);
                }
            }} className={styles.dropdownCompact} disabled={isSaving}/>

            <Dropdown label={strings.TicketAssignGroupLabel} selectedKey={ticket.assignmentGroupId || ""} options={groupOptions} onChange={(_, option) => {
                if (option)
                    onAssignmentGroupChange(option);
            }} className={styles.dropdownCompact} disabled={isSaving}/>
          </Stack>
        </>)}

      <Separator />

      {mimActive && (<div className={styles.mimBanner}>
          <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
            <Icon iconName="LightningBolt" className={styles.mimIcon}/>
            <Text variant="smallPlus">
              {ticket.isMajorIncident ? (<strong>{strings.TicketMimBannerMajor}</strong>) : (strings.TicketMimBannerCritical)}
            </Text>
          </Stack>
        </div>)}

      <Pivot>
        {ticket.type === TicketType.Request && (<PivotItem headerText={strings.TicketTabRequestDetails} itemIcon="ClipboardList">
            <Stack tokens={{ childrenGap: 16 }} className={styles.tabSection}>
              {approvalRequired && (<Stack tokens={{ childrenGap: 8 }}>
                  <Text variant="mediumPlus">
                    {strings.TicketApprovalHeader}
                  </Text>
                  <Text>
                    {strings.TicketApprovalStatusLabel}: {approvalStatus}
                  </Text>
                  {(requestVariables as any).approvalGroupId && (<Text>
                      {strings.TicketApprovalApproverGroupLabel}:{" "}
                      {(requestVariables as any).approvalGroupId}
                    </Text>)}
                  {approvalStatus === "pending" && isAgent && (<Stack horizontal tokens={{ childrenGap: 8 }}>
                      <PrimaryButton text={strings.TicketApprovalApprove} onClick={() => onApprovalDecision(true)} disabled={isSaving}/>
                      <DefaultButton text={strings.TicketApprovalReject} onClick={() => onApprovalDecision(false)} disabled={isSaving}/>
                    </Stack>)}
                  {approvalRequestError && (<MessageBar messageBarType={MessageBarType.warning}>
                      {approvalRequestError}
                    </MessageBar>)}
                  {approvalRequests.length > 0 && (<Stack tokens={{ childrenGap: 6 }}>
                      <Text variant="smallPlus">
                        {strings.TicketApprovalFlowStatus}
                      </Text>
                      {approvalRequests.map((request) => {
                        const statusIcon = request.status === "sent"
                            ? "CheckMarkCircle"
                            : request.status === "failed"
                                ? "StatusErrorFull"
                                : "Clock";
                        return (<Stack key={request.id} horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                            <Icon iconName={statusIcon}/>
                            <Stack tokens={{ childrenGap: 2 }}>
                              <Text variant="small">
                                {request.flowUrl ||
                                strings.TicketApprovalFlowDefaultLabel}
                              </Text>
                              <Text variant="small" className={styles.requestMuted}>
                                {request.status}
                                {request.responseCode
                                ? ` · HTTP ${request.responseCode}`
                                : ""}
                                {request.errorMessage
                                ? ` · ${request.errorMessage}`
                                : ""}
                              </Text>
                            </Stack>
                          </Stack>);
                    })}
                    </Stack>)}
                </Stack>)}

              <Stack tokens={{ childrenGap: 8 }}>
                <Text variant="mediumPlus">
                  {strings.TicketRequestVariablesLabel}
                </Text>
                {requestVariableEntries.length === 0 ? (<Text variant="small" className={styles.requestMuted}>
                    {strings.TicketRequestNoDetails}
                  </Text>) : (requestVariableEntries.map(([key, value]) => (<Stack key={key} tokens={{ childrenGap: 2 }}>
                      <Text variant="small" className={styles.requestMuted}>
                        {key}
                      </Text>
                      <Text>
                        {typeof value === "string"
                    ? value
                    : JSON.stringify(value)}
                      </Text>
                    </Stack>)))}
              </Stack>
            </Stack>
          </PivotItem>)}

        <PivotItem headerText={strings.TicketTabActivity} itemIcon="History">
          <TicketActivityStream ticket={ticket} comments={comments} approvalRequests={approvalRequests} newComment={newComment} isWorkNote={isWorkNote} serviceScope={serviceScope} webUrl={webUrl} isAgent={isAgent} isSaving={isSaving} onNewCommentChange={onNewCommentChange} onIsWorkNoteChange={onIsWorkNoteChange} onAddComment={onAddComment}/>
        </PivotItem>

        <PivotItem headerText={strings.TicketTabRelated} itemIcon="Link">
          <Stack tokens={{ childrenGap: 16 }} className={styles.tabSection}>
            <LinkedIncidentsPanel ticket={ticket} parentTicket={parentTicket} childTickets={childTickets} onViewTicket={onViewTicket} onLinkParent={onLinkParent} onLinkChild={onLinkChild} onUnlinkParent={onUnlinkParent} onUnlinkChild={onUnlinkChild} canEdit={isAgent}/>

            {similarIncidents.length > 0 && (<div className={`${styles.section} ${styles.similarBlock}`}>
                <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }} className={styles.similarHeader}>
                  <Icon iconName="Intelligence" className={styles.similarIcon}/>
                  <Text variant="mediumPlus" className={styles.similarTitle}>
                    {strings.TicketSimilarIncidentsTitle}
                  </Text>
                </Stack>
                <Stack tokens={{ childrenGap: 8 }}>
                  {similarIncidents.map((match: any) => (<div key={match.ticket.id} className={styles.similarCard} onClick={() => window.open(`?ticketId=${match.ticket.id}`, "_blank")}>
                      <Stack horizontal horizontalAlign="space-between">
                        <Text className={styles.similarTitle}>
                          {match.ticket.ticketNumber}
                        </Text>
                        <div className={styles.similarMatchBadge}>
                          {Math.round(match.similarityScore * 100)}%{" "}
                          {strings.TicketSimilarIncidentsMatchSuffix}
                        </div>
                      </Stack>
                      <Text block variant="small" className={styles.similarSubject}>
                        {match.ticket.subject}
                      </Text>
                      <Text variant="small" className={styles.similarReason}>
                        {strings.TicketSimilarIncidentsMatchesLabel}:{" "}
                        {match.hitReasons.join(", ")}
                      </Text>
                    </div>))}
                </Stack>
              </div>)}
          </Stack>
        </PivotItem>

        {mimActive && (<PivotItem headerText={strings.TicketTabMajorIncident} itemIcon="LightningBolt" itemKey="mim">
            <Stack tokens={{ childrenGap: 16 }} className={styles.tabSection}>
              <MIMWorkflowPanel ticket={ticket} onUpdate={onTicketUpdate}/>
            </Stack>
          </PivotItem>)}

        {pirActive && (<PivotItem headerText={strings.TicketTabPir} itemIcon="Analytics">
            <Stack className={styles.tabSection}>
              <PIRPanel ticket={ticket} onPIRUpdate={(pir) => {
            }}/>
            </Stack>
          </PivotItem>)}
      </Pivot>

      <LinkIncidentDialog isOpen={isLinkDialogOpen} onDismiss={onLinkDialogDismiss} linkType={linkType} currentTicketId={ticket.id} excludeTicketIds={[
            ticket.parentTicketId || "",
            ...(ticket.childTicketIds || []),
        ]} onLink={onLinkTicket}/>
    </Stack>);
};
