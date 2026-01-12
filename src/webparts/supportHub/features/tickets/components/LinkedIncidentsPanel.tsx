import * as React from "react";
import { Stack, Text, Icon, IconButton, Link, MessageBar, MessageBarType, Spinner, SpinnerSize, DefaultButton, mergeStyles, getTheme, TooltipHost, } from "@fluentui/react";
import { ITicket, TicketStatus } from "../../../data/models";
import { StateFlowService } from "../../../services/StateFlowService";
import * as strings from "SupportHubWebPartStrings";
const theme = getTheme();
const containerStyles = mergeStyles({
    padding: 16,
    borderRadius: 8,
    border: `1px solid ${theme.palette.neutralLight}`,
    backgroundColor: theme.palette.white,
});
const headerStyles = mergeStyles({
    marginBottom: 12,
    paddingBottom: 8,
    borderBottom: `1px solid ${theme.palette.neutralLight}`,
});
const ticketRowStyles = mergeStyles({
    padding: "8px 12px",
    borderRadius: 6,
    backgroundColor: theme.palette.neutralLighterAlt,
    marginBottom: 4,
    transition: "background-color 0.15s ease",
    ":hover": {
        backgroundColor: theme.palette.neutralLight,
    },
});
const parentRowStyles = mergeStyles({
    borderLeft: `3px solid ${theme.palette.themePrimary}`,
    backgroundColor: theme.palette.themeLighterAlt,
    ":hover": {
        backgroundColor: theme.palette.themeLighter,
    },
});
const statusDotStyles = (status: TicketStatus) => {
    const stateFlow = StateFlowService.getInstance();
    return mergeStyles({
        width: 8,
        height: 8,
        borderRadius: "50%",
        backgroundColor: stateFlow.getStatusColor(status),
        display: "inline-block",
        marginRight: 8,
    });
};
const emptyStateStyles = mergeStyles({
    padding: 24,
    textAlign: "center",
    color: theme.palette.neutralSecondary,
});
export interface ILinkedIncidentsPanelProps {
    ticket: ITicket;
    parentTicket?: ITicket;
    childTickets?: ITicket[];
    isLoading?: boolean;
    onViewTicket: (ticketId: string) => void;
    onLinkParent: () => void;
    onLinkChild: () => void;
    onUnlinkParent?: () => void;
    onUnlinkChild?: (childId: string) => void;
    canEdit?: boolean;
}
export const LinkedIncidentsPanel: React.FC<ILinkedIncidentsPanelProps> = ({ ticket, parentTicket, childTickets = [], isLoading = false, onViewTicket, onLinkParent, onLinkChild, onUnlinkParent, onUnlinkChild, canEdit = true, }) => {
    const stateFlow = StateFlowService.getInstance();
    const hasParent = !!parentTicket;
    const hasChildren = childTickets.length > 0;
    const hasLinks = hasParent || hasChildren;
    const renderTicketRow = (linkedTicket: ITicket, isParent: boolean = false, onUnlink?: () => void): JSX.Element => (<Stack key={linkedTicket.id} horizontal horizontalAlign="space-between" verticalAlign="center" className={`${ticketRowStyles} ${isParent ? parentRowStyles : ""}`}>
      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
        {isParent && (<TooltipHost content={strings.TicketLinkedIncidentsParentTooltip}>
            <Icon iconName="Up" styles={{ root: { color: theme.palette.themePrimary } }}/>
          </TooltipHost>)}
        <span className={statusDotStyles(linkedTicket.status)}/>
        <Link onClick={() => onViewTicket(linkedTicket.id)}>
          {linkedTicket.ticketNumber}
        </Link>
        <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
          {linkedTicket.subject.length > 40
            ? `${linkedTicket.subject.substring(0, 40)}...`
            : linkedTicket.subject}
        </Text>
      </Stack>

      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
        <Text variant="xSmall" styles={{
            root: {
                padding: "2px 6px",
                borderRadius: 4,
                backgroundColor: theme.palette.neutralLighter,
                color: theme.palette.neutralSecondary,
            },
        }}>
          {stateFlow.getStatusLabel(linkedTicket.status)}
        </Text>

        {canEdit && onUnlink && (<TooltipHost content={strings.TicketLinkedIncidentsUnlinkTooltip}>
            <IconButton iconProps={{ iconName: "Cancel" }} styles={{
                root: { width: 24, height: 24 },
                icon: { fontSize: 12 },
            }} onClick={(e) => {
                e.stopPropagation();
                onUnlink();
            }}/>
          </TooltipHost>)}
      </Stack>
    </Stack>);
    if (isLoading) {
        return (<div className={containerStyles}>
        <Stack horizontalAlign="center" verticalAlign="center" styles={{ root: { minHeight: 100 } }}>
          <Spinner size={SpinnerSize.small} label={strings.TicketLinkedIncidentsLoading}/>
        </Stack>
      </div>);
    }
    return (<div className={containerStyles}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={headerStyles}>
        <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
          <Icon iconName="Link" styles={{ root: { color: theme.palette.themePrimary } }}/>
          <Text variant="mediumPlus" styles={{ root: { fontWeight: 600 } }}>
            {strings.TicketLinkedIncidentsTitle}
          </Text>
          {hasLinks && (<Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
              ({(hasParent ? 1 : 0) + childTickets.length})
            </Text>)}
        </Stack>

        {canEdit && (<Stack horizontal tokens={{ childrenGap: 8 }}>
            {!hasParent && (<TooltipHost content={strings.TicketLinkedIncidentsLinkParentTooltip}>
                <IconButton iconProps={{ iconName: "Up" }} title={strings.TicketLinkedIncidentsLinkParentLabel} onClick={onLinkParent}/>
              </TooltipHost>)}
            <TooltipHost content={strings.TicketLinkedIncidentsLinkChildTooltip}>
              <IconButton iconProps={{ iconName: "Add" }} title={strings.TicketLinkedIncidentsLinkChildLabel} onClick={onLinkChild}/>
            </TooltipHost>
          </Stack>)}
      </Stack>

      {hasParent && (<Stack tokens={{ childrenGap: 4 }} styles={{ root: { marginBottom: 12 } }}>
          <Text variant="small" styles={{
                root: { color: theme.palette.neutralSecondary, fontWeight: 600 },
            }}>
            {strings.TicketLinkedIncidentsParentHeader}
          </Text>
          {renderTicketRow(parentTicket!, true, onUnlinkParent)}
        </Stack>)}

      {hasChildren && (<Stack tokens={{ childrenGap: 4 }}>
          <Text variant="small" styles={{
                root: { color: theme.palette.neutralSecondary, fontWeight: 600 },
            }}>
            {strings.TicketLinkedIncidentsChildHeader} ({childTickets.length})
          </Text>
          {childTickets.map((child) => renderTicketRow(child, false, () => onUnlinkChild?.(child.id)))}
        </Stack>)}

      {!hasLinks && (<div className={emptyStateStyles}>
          <Icon iconName="Link" styles={{
                root: {
                    fontSize: 32,
                    color: theme.palette.neutralTertiary,
                    marginBottom: 8,
                },
            }}/>
          <Text block variant="small" styles={{ root: { marginBottom: 12 } }}>
            {strings.TicketLinkedIncidentsNoLinks}
          </Text>
          {canEdit && (<Stack horizontal horizontalAlign="center" tokens={{ childrenGap: 8 }}>
              <DefaultButton iconProps={{ iconName: "Up" }} text={strings.TicketLinkedIncidentsLinkParentLabel} onClick={onLinkParent}/>
              <DefaultButton iconProps={{ iconName: "Add" }} text={strings.TicketLinkedIncidentsLinkChildLabel} onClick={onLinkChild}/>
            </Stack>)}
        </div>)}

      {ticket.isChildTicket && !hasParent && (<MessageBar messageBarType={MessageBarType.warning} styles={{ root: { marginTop: 12 } }}>
          {strings.TicketLinkedIncidentsChildWarning}
        </MessageBar>)}
    </div>);
};
export default LinkedIncidentsPanel;
