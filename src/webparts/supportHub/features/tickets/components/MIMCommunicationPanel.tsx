import * as React from "react";
import { Stack, Text, TextField, PrimaryButton, DefaultButton, Dropdown, IDropdownOption, Separator, MessageBar, MessageBarType, Spinner, SpinnerSize, DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, Dialog, DialogType, DialogFooter, } from "@fluentui/react";
import { ITicket, IMajorIncidentCommunication, CommunicationType, CommunicationChannel, UserRole, } from "../../../data/models";
import { useDataProvider, useAppContext } from "../../../state/AppContext";
import { DateUtils } from "../../../utils/DateUtils";
export interface IMIMCommunicationPanelProps {
    ticket: ITicket;
}
const communicationTypes: IDropdownOption[] = [
    { key: "status_update", text: "Status Update" },
    { key: "stakeholder", text: "Stakeholder Notification" },
    { key: "all_hands", text: "All Employee Blast" },
    { key: "resolution", text: "Resolution Notification" },
];
const channels: IDropdownOption[] = [
    { key: "email", text: "Email" },
    { key: "teams", text: "Microsoft Teams" },
    { key: "both", text: "Email & Teams" },
];
export const MIMCommunicationPanel: React.FC<IMIMCommunicationPanelProps> = ({ ticket, }) => {
    const dataProvider = useDataProvider();
    const { state } = useAppContext();
    if (!dataProvider)
        return null;
    const [history, setHistory] = React.useState<IMajorIncidentCommunication[]>([]);
    const [isLoading, setIsLoading] = React.useState(false);
    const [type, setType] = React.useState<CommunicationType>("status_update");
    const [subject, setSubject] = React.useState("");
    const [body, setBody] = React.useState("");
    const [channel, setChannel] = React.useState<CommunicationChannel>("email");
    const [recipientSummary, setRecipientSummary] = React.useState("");
    const [isSending, setIsSending] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [success, setSuccess] = React.useState<string | null>(null);
    const [confirmDialogVisible, setConfirmDialogVisible] = React.useState(false);
    React.useEffect(() => {
        loadHistory();
    }, [ticket.id]);
    React.useEffect(() => {
        if (type === "status_update") {
            setSubject(`Update on ${ticket.ticketNumber}: ${ticket.subject}`);
            setBody(`Current Status: ${ticket.majorIncidentStatus}\nEstimated Resolution: ${ticket.slaResolutionDue || "TBD"}\n\nLatest Update: \n`);
        }
        else if (type === "resolution") {
            setSubject(`RESOLVED: ${ticket.ticketNumber} - ${ticket.subject}`);
            setBody(`The major incident has been resolved.\n\nRoot Cause: [Pending PIR]\nResolution: All services restored.`);
        }
    }, [type, ticket]);
    const loadHistory = async () => {
        setIsLoading(true);
        const result = await dataProvider.getMajorIncidentCommunications(ticket.id);
        if (result.success && result.data) {
            setHistory(result.data);
        }
        setIsLoading(false);
    };
    const handleSendClick = () => {
        if (!subject || !body) {
            setError("Subject and Body are required.");
            return;
        }
        setConfirmDialogVisible(true);
    };
    const handleSendConfirm = async () => {
        setConfirmDialogVisible(false);
        setIsSending(true);
        setError(null);
        setSuccess(null);
        const comm: Omit<IMajorIncidentCommunication, "id" | "ticketNumber" | "sentDate" | "sentBy" | "createdOn" | "modifiedOn"> = {
            ticketId: ticket.id,
            communicationType: type,
            subject: subject,
            body: body,
            channel: channel,
            status: "sent",
            recipientGroups: [recipientSummary],
        };
        const result = await dataProvider.addMajorIncidentCommunication(comm);
        if (result.success) {
            setSuccess("Communication sent successfully.");
            setBody("");
            loadHistory();
        }
        else {
            setError(result.error?.message || "Failed to send communication");
        }
        setIsSending(false);
    };
    const columns: IColumn[] = [
        {
            key: "date",
            name: "Date",
            minWidth: 100,
            maxWidth: 150,
            onRender: (item) => DateUtils.formatDate(item.sentDate),
        },
        {
            key: "type",
            name: "Type",
            minWidth: 100,
            maxWidth: 120,
            fieldName: "communicationType",
        },
        {
            key: "subject",
            name: "Subject",
            minWidth: 200,
            maxWidth: 300,
            fieldName: "subject",
            isResizable: true,
        },
        {
            key: "channel",
            name: "Channel",
            minWidth: 80,
            maxWidth: 100,
            fieldName: "channel",
        },
        {
            key: "sentBy",
            name: "Sent By",
            minWidth: 100,
            onRender: (item) => item.sentBy?.displayName || "System",
        },
    ];
    const canCommunicate = state.currentUser?.roles.includes(UserRole.Admin) ||
        state.currentUser?.id === ticket.communicationLeadId ||
        state.currentUser?.id === ticket.incidentCommanderId;
    if (!canCommunicate) {
        return (<MessageBar messageBarType={MessageBarType.info}>
        Only the Incident Commander, Communication Lead, or Admins can send
        major incident communications.
      </MessageBar>);
    }
    return (<Stack tokens={{ childrenGap: 20 }}>
      <Stack tokens={{ childrenGap: 15 }} styles={{
            root: { border: "1px solid #edebe9", padding: 15, borderRadius: 4 },
        }}>
        <Text variant="large" styles={{ root: { fontWeight: 600 } }}>
          Draft Communication
        </Text>

        <Stack horizontal tokens={{ childrenGap: 15 }}>
          <Dropdown label="Communication Type" options={communicationTypes} selectedKey={type} onChange={(_, opt) => opt && setType(opt.key as CommunicationType)} styles={{ root: { width: 200 } }}/>
          <Dropdown label="Channel" options={channels} selectedKey={channel} onChange={(_, opt) => opt && setChannel(opt.key as CommunicationChannel)} styles={{ root: { width: 150 } }}/>
          <TextField label="Recipients (Summary)" value={recipientSummary} onChange={(_, val) => setRecipientSummary(val || "")} placeholder="e.g. All Staff, Execs" styles={{ root: { flexGrow: 1 } }}/>
        </Stack>

        <TextField label="Subject" value={subject} onChange={(_, val) => setSubject(val || "")} required/>

        <TextField label="Message Body" multiline rows={5} value={body} onChange={(_, val) => setBody(val || "")} required/>

        {error && (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>)}
        {success && (<MessageBar messageBarType={MessageBarType.success}>
            {success}
          </MessageBar>)}

        <Stack horizontal horizontalAlign="end">
          <PrimaryButton text={isSending ? "Sending..." : "Send Communication"} onClick={handleSendClick} disabled={isSending} iconProps={{ iconName: "Send" }}/>
        </Stack>
      </Stack>

      <Separator />

      <Stack>
        <Text variant="large" styles={{ root: { marginBottom: 10, fontWeight: 600 } }}>
          Communication History
        </Text>
        {isLoading ? (<Spinner size={SpinnerSize.medium}/>) : (<DetailsList items={history} columns={columns} layoutMode={DetailsListLayoutMode.justified} selectionMode={SelectionMode.none} compact={true}/>)}
        {!isLoading && history.length === 0 && (<Text>No communications have been sent for this incident.</Text>)}
      </Stack>

      <Dialog hidden={!confirmDialogVisible} onDismiss={() => setConfirmDialogVisible(false)} dialogContentProps={{
            type: DialogType.normal,
            title: "Confirm Send",
            subText: `Are you sure you want to send this ${type} via ${channel}? This will be visible to recipients immediately.`,
        }}>
        <DialogFooter>
          <PrimaryButton onClick={handleSendConfirm} text="Send"/>
          <DefaultButton onClick={() => setConfirmDialogVisible(false)} text="Cancel"/>
        </DialogFooter>
      </Dialog>
    </Stack>);
};
