import * as React from "react";
import { Stack, Dropdown, IDropdownOption, IDropdownStyles, Icon, Text, Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton, TextField, mergeStyles, getTheme, } from "@fluentui/react";
import { TicketStatus, ITicket } from "../../../data/models";
import { StateFlowService } from "../../../services/StateFlowService";
import { useCurrentUser } from "../../../state/AppContext";
import * as strings from "SupportHubWebPartStrings";
import { Text as FormatText } from "@microsoft/sp-core-library";
const theme = getTheme();
const dropdownStyles: Partial<IDropdownStyles> = {
    dropdown: {
        minWidth: 180,
    },
};
const statusOptionStyles = mergeStyles({
    display: "flex",
    alignItems: "center",
    gap: 8,
});
export interface IStateFlowDropdownProps {
    ticket: ITicket;
    disabled?: boolean;
    onChange: (newStatus: TicketStatus, reason?: string) => void;
}
export const StateFlowDropdown: React.FC<IStateFlowDropdownProps> = ({ ticket, disabled = false, onChange, }) => {
    const stateFlow = StateFlowService.getInstance();
    const currentUser = useCurrentUser();
    const [showReopenDialog, setShowReopenDialog] = React.useState(false);
    const [reopenReason, setReopenReason] = React.useState("");
    const [pendingStatus, setPendingStatus] = React.useState<TicketStatus | null>(null);
    const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
    const options = React.useMemo((): IDropdownOption[] => {
        const currentStatus = ticket.status;
        const validTransitions = stateFlow.getValidTransitions(currentStatus);
        const opts: IDropdownOption[] = [
            {
                key: currentStatus,
                text: stateFlow.getStatusLabel(currentStatus),
                selected: true,
                data: {
                    icon: stateFlow.getStatusIcon(currentStatus),
                    color: stateFlow.getStatusColor(currentStatus),
                    isCurrent: true,
                },
            },
        ];
        if (validTransitions.length > 0) {
            opts.push({
                key: "divider",
                text: "-",
                itemType: 1,
            });
            validTransitions.forEach((status) => {
                opts.push({
                    key: status,
                    text: stateFlow.getTransitionActionText(currentStatus, status),
                    data: {
                        icon: stateFlow.getStatusIcon(status),
                        color: stateFlow.getStatusColor(status),
                        isReopen: currentStatus === TicketStatus.Resolved &&
                            status === TicketStatus.InProgress,
                    },
                });
            });
        }
        return opts;
    }, [ticket.status, stateFlow]);
    const handleChange = (_event: React.FormEvent<HTMLDivElement>, option?: IDropdownOption): void => {
        if (!option || option.data?.isCurrent)
            return;
        const newStatus = option.key as TicketStatus;
        const result = stateFlow.validateTransition({
            ticket,
            newStatus,
            userId: currentUser?.id || "current-user",
        });
        if (!result.allowed) {
            if (result.requiresReason && result.isReopen) {
                setPendingStatus(newStatus);
                setShowReopenDialog(true);
                setReopenReason("");
                setErrorMessage(null);
            }
            else {
                setErrorMessage(result.reason || strings.StateFlowInvalidTransition);
                setTimeout(() => setErrorMessage(null), 3000);
            }
            return;
        }
        if (result.isReopen) {
            setPendingStatus(newStatus);
            setShowReopenDialog(true);
            setReopenReason("");
            setErrorMessage(null);
            return;
        }
        onChange(newStatus);
    };
    const handleReopenConfirm = (): void => {
        if (!pendingStatus)
            return;
        const result = stateFlow.validateTransition({
            ticket,
            newStatus: pendingStatus,
            reason: reopenReason,
            userId: currentUser?.id || "current-user",
        });
        if (!result.allowed) {
            setErrorMessage(result.reason || strings.StateFlowCannotReopen);
            return;
        }
        onChange(pendingStatus, reopenReason);
        setShowReopenDialog(false);
        setPendingStatus(null);
        setReopenReason("");
    };
    const handleReopenCancel = (): void => {
        setShowReopenDialog(false);
        setPendingStatus(null);
        setReopenReason("");
        setErrorMessage(null);
    };
    const renderOption = (option?: IDropdownOption): JSX.Element | null => {
        if (!option)
            return null;
        return (<div className={statusOptionStyles}>
        <Icon iconName={option.data?.icon || "StatusCircleQuestionMark"} styles={{
                root: {
                    color: option.data?.color || theme.palette.neutralSecondary,
                    fontSize: 14,
                },
            }}/>
        <span>{option.text}</span>
        {option.data?.isReopen && (<Icon iconName="Refresh" styles={{ root: { fontSize: 12, marginLeft: 4 } }}/>)}
      </div>);
    };
    return (<>
      <Stack tokens={{ childrenGap: 4 }}>
        <Dropdown label={strings.StateFlowStatusLabel} selectedKey={ticket.status} options={options} onChange={handleChange} disabled={disabled || stateFlow.isTerminalStatus(ticket.status)} styles={dropdownStyles} onRenderOption={renderOption} onRenderTitle={(options) => renderOption(options?.[0])}/>

        {errorMessage && (<Text variant="small" styles={{ root: { color: theme.palette.redDark } }}>
            {errorMessage}
          </Text>)}

        {stateFlow.isTerminalStatus(ticket.status) && (<Text variant="xSmall" styles={{
                root: {
                    color: theme.palette.neutralSecondary,
                    fontStyle: "italic",
                },
            }}>
            {strings.StateFlowTerminalStateMessage}
          </Text>)}

        {(ticket.reopenCount ?? 0) > 0 && (<Text variant="xSmall" styles={{ root: { color: theme.palette.neutralSecondary } }}>
            {(ticket.reopenCount ?? 0) === 1
                ? FormatText.format(strings.StateFlowReopenedCountSingle, ticket.reopenCount!)
                : FormatText.format(strings.StateFlowReopenedCountPlural, ticket.reopenCount!)}
          </Text>)}
      </Stack>

      <Dialog hidden={!showReopenDialog} onDismiss={handleReopenCancel} dialogContentProps={{
            type: DialogType.normal,
            title: strings.ReopenTicketTitle,
            subText: FormatText.format(strings.ReopenTicketSubText, ticket.ticketNumber),
        }} modalProps={{
            isBlocking: true,
        }}>
        <Stack tokens={{ childrenGap: 16 }}>
          <TextField label={strings.ReopenTicketReasonLabel} multiline rows={3} value={reopenReason} onChange={(_, value) => setReopenReason(value || "")} placeholder={strings.ReopenTicketReasonPlaceholder} required/>

          {errorMessage && (<Text styles={{ root: { color: theme.palette.redDark } }}>
              {errorMessage}
            </Text>)}

          <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
            {(ticket.reopenCount ?? 0) === 1
            ? FormatText.format(strings.StateFlowReopenedCountPreviouslySingle, ticket.reopenCount!)
            : FormatText.format(strings.StateFlowReopenedCountPreviouslyPlural, ticket.reopenCount!)}
            {(ticket.reopenCount ?? 0) >= 2 && (<Text styles={{
                root: {
                    color: theme.palette.orange,
                    fontWeight: 600,
                    display: "block",
                    marginTop: 4,
                },
            }}>
                {strings.StateFlowEscalationWarning}
              </Text>)}
          </Text>
        </Stack>

        <DialogFooter>
          <PrimaryButton onClick={handleReopenConfirm} text={strings.ReopenTicketSubmit} disabled={!reopenReason.trim()}/>
          <DefaultButton onClick={handleReopenCancel} text={strings.ReopenTicketCancel}/>
        </DialogFooter>
      </Dialog>
    </>);
};
export default StateFlowDropdown;
