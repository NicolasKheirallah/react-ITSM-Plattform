import * as React from "react";
import { Stack, Text, PrimaryButton, DefaultButton, Dropdown, IDropdownOption, TextField, Separator, MessageBar, MessageBarType, Spinner, SpinnerSize, getTheme, mergeStyles, } from "@fluentui/react";
import { ITicket, MajorIncidentStatus, TicketPriority, } from "../../../data/models";
import { MajorIncidentService } from "../../../services/MajorIncidentService";
import { useDataProvider } from "../../../state/AppContext";
import { DateUtils } from "../../../utils/DateUtils";
import { MIMCommunicationPanel } from "./MIMCommunicationPanel";
import styles from "./MIMWorkflowPanel.module.scss";
export interface IMIMWorkflowPanelProps {
    ticket: ITicket;
    onUpdate: (updatedTicket: ITicket) => void;
}
const theme = getTheme();
const statusStepStyles = mergeStyles({
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
});
export const MIMWorkflowPanel: React.FC<IMIMWorkflowPanelProps> = ({ ticket, onUpdate, }) => {
    const dataProvider = useDataProvider();
    const service = MajorIncidentService.getInstance();
    const [isProcessing, setIsProcessing] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [selectedStatus, setSelectedStatus] = React.useState<MajorIncidentStatus | undefined>(ticket.majorIncidentStatus);
    const [impactedServices, setImpactedServices] = React.useState<string>((ticket.impactedServices || []).join(", "));
    const [affectedUsers, setAffectedUsers] = React.useState<string>(ticket.affectedUserCount?.toString() || "");
    const isMIM = ticket.isMajorIncident;
    const currentStatus = ticket.majorIncidentStatus || MajorIncidentStatus.Declared;
    const handlePromote = async () => {
        if (!dataProvider) {
            setError("Data provider not available");
            return;
        }
        setIsProcessing(true);
        setError(null);
        try {
            const updated = await service.declareMajorIncident(dataProvider, ticket, ticket.assignedToId);
            onUpdate(updated);
        }
        catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Failed to promote to Major Incident");
        }
        finally {
            setIsProcessing(false);
        }
    };
    const handleDemote = async () => {
        if (!dataProvider)
            return;
        if (!confirm("Are you sure you want to demote this Major Incident? This will remove MIM tracking."))
            return;
        setIsProcessing(true);
        setError(null);
        try {
            const updated = await service.demoteMajorIncident(dataProvider, ticket);
            onUpdate(updated);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Failed to demote");
        }
        finally {
            setIsProcessing(false);
        }
    };
    const handleUpdateStatus = async () => {
        if (!selectedStatus || !dataProvider)
            return;
        setIsProcessing(true);
        setError(null);
        try {
            const services = impactedServices
                .split(",")
                .map((s) => s.trim())
                .filter((s) => s);
            const userCount = parseInt(affectedUsers) || 0;
            const updated = await service.updateStatus(dataProvider, ticket, selectedStatus, services, userCount);
            onUpdate(updated);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update status");
        }
        finally {
            setIsProcessing(false);
        }
    };
    const validNextStatuses = service.getNextValidStatuses(currentStatus);
    const statusOptions: IDropdownOption[] = validNextStatuses.map((s) => ({
        key: s,
        text: service.getStatusLabel(s),
    }));
    if (!statusOptions.find((o) => o.key === currentStatus)) {
        statusOptions.unshift({
            key: currentStatus,
            text: service.getStatusLabel(currentStatus),
        });
    }
    if (!isMIM) {
        return (<Stack tokens={{ childrenGap: 12 }} className={styles.promoteSection}>
        <Text variant="mediumPlus" styles={{ root: { fontWeight: 600 } }}>
          Major Incident Management
        </Text>
        <Text>
          Promote this incident to a Major Incident to activate MIM workflow,
          dedicated roles, and communication tools.
        </Text>
        {ticket.priority !== TicketPriority.Critical && (<MessageBar messageBarType={MessageBarType.warning}>
            Usually only Critical priority incidents are promoted to Major
            Incidents.
          </MessageBar>)}
        <PrimaryButton text="Promote to Major Incident" iconProps={{ iconName: "LightningBolt" }} onClick={handlePromote} disabled={isProcessing}/>
        {error && (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>)}
      </Stack>);
    }
    return (<Stack tokens={{ childrenGap: 16 }}>
      <div className={styles.mimActiveHeader}>
        <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
          <Stack.Item>
            <Text variant="large" styles={{ root: { color: "white", fontWeight: 600 } }}>
              🚨 MAJOR INCIDENT ACTIVE
            </Text>
            <div className={styles.statusMarginTop}>
              Status:{" "}
              <strong>
                {(service.getStatusLabel(currentStatus) || "-").toUpperCase()}
              </strong>
            </div>
          </Stack.Item>
          <DefaultButton text="Demote" onClick={handleDemote} className={styles.demoteButton}/>
        </Stack>
      </div>

      {error && (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>)}

      <Stack tokens={{ childrenGap: 12 }}>
        <Text variant="medium" styles={{ root: { fontWeight: 600 } }}>
          Update Status
        </Text>

        <Dropdown label="MIM Workflow Status" selectedKey={selectedStatus} options={statusOptions} onChange={(_, opt) => setSelectedStatus(opt?.key as MajorIncidentStatus)} disabled={isProcessing}/>

        <TextField label="Impacted Services (comma separated)" value={impactedServices} onChange={(_, val) => setImpactedServices(val || "")} placeholder="e.g. Email, SharePoint, Teams"/>

        <TextField label="Affected Users (Est.)" value={affectedUsers} onChange={(_, val) => setAffectedUsers(val || "")} type="number"/>

        <Stack horizontal tokens={{ childrenGap: 8 }} className={styles.updateButtonRow}>
          <PrimaryButton text="Update Status" onClick={handleUpdateStatus} disabled={isProcessing || selectedStatus === currentStatus}/>
        </Stack>
      </Stack>

      <Separator />

      <Stack tokens={{ childrenGap: 8 }}>
        <Text variant="medium" styles={{ root: { fontWeight: 600 } }}>
          Timeline
        </Text>
        <Text variant="small">
          Declared on:{" "}
          {DateUtils.formatDate(ticket.mimDeclaredOn || ticket.createdOn)}
        </Text>
        {ticket.mimResolvedOn && (<Text variant="small">
            Resolved on: {DateUtils.formatDate(ticket.mimResolvedOn)}
          </Text>)}
      </Stack>

      <Separator />

      <MIMCommunicationPanel ticket={ticket}/>
    </Stack>);
};
