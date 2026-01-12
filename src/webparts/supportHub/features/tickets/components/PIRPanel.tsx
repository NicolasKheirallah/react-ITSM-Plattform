import * as React from "react";
import { Stack, Text, TextField, PrimaryButton, DefaultButton, Dropdown, IDropdownOption, DatePicker, Pivot, PivotItem, Icon, MessageBar, MessageBarType, Spinner, SpinnerSize, Separator, mergeStyles, getTheme, Persona, PersonaSize, IconButton, } from "@fluentui/react";
import { ITicket, IPostIncidentReview, PIRStatus, IPIRTimelineEvent, IPIRActionItem, } from "../../../data/models";
import { useDataProvider } from "../../../state/AppContext";
import { PIRService } from "../../../services/PIRService";
import { DateUtils } from "../../../utils/DateUtils";
import styles from "./PIRPanel.module.scss";
export interface IPIRPanelProps {
    ticket: ITicket;
    onPIRUpdate: (pir: IPostIncidentReview) => void;
}
const theme = getTheme();
const fullHeightStyles = mergeStyles({
    height: "100%",
    "& > div": { height: "100%" },
});
const sectionStyles = mergeStyles({
    padding: 16,
    backgroundColor: theme.palette.white,
    borderRadius: 4,
    marginBottom: 16,
    boxShadow: theme.effects.elevation4,
});
const timelineItemStyles = mergeStyles({
    padding: "8px 12px",
    borderLeft: `2px solid ${theme.palette.themePrimary}`,
    backgroundColor: theme.palette.neutralLighter,
    marginBottom: 8,
});
export const PIRPanel: React.FC<IPIRPanelProps> = ({ ticket, onPIRUpdate }) => {
    const dataProvider = useDataProvider();
    const pirService = PIRService.getInstance();
    const [pir, setPir] = React.useState<IPostIncidentReview | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isSaving, setIsSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [newActionDescription, setNewActionDescription] = React.useState("");
    const [newTimelineEvent, setNewTimelineEvent] = React.useState<IPIRTimelineEvent>({
        timestamp: new Date().toISOString(),
        description: "",
        eventType: "other",
    });
    React.useEffect(() => {
        loadPIR();
    }, [ticket.id]);
    const loadPIR = async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        try {
            let loadedPir = await pirService.getPIRByTicketId(dataProvider, ticket.id);
            if (!loadedPir) {
                loadedPir = await pirService.createPIR(dataProvider, ticket, {
                    ticketId: ticket.id,
                    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                });
            }
            setPir(loadedPir);
        }
        catch (err) {
            setError("Failed to load or create PIR record");
            console.error(err);
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleSave = async (updates: Partial<IPostIncidentReview>) => {
        if (!pir || !dataProvider)
            return;
        setIsSaving(true);
        setError(null);
        try {
            const updated = await pirService.updatePIR(dataProvider, pir.id, updates);
            setPir(updated);
            onPIRUpdate(updated);
        }
        catch (err) {
            setError("Failed to save changes");
            console.error(err);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handlePublish = async () => {
        if (!pir || !dataProvider)
            return;
        if (!confirm("Are you sure you want to publish this PIR? This will verify the review is complete."))
            return;
        setIsSaving(true);
        try {
            const updated = await pirService.publishPIR(dataProvider, pir.id);
            setPir(updated);
            onPIRUpdate(updated);
        }
        catch (err) {
            setError("Failed to publish PIR");
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleAddActionItem = async () => {
        if (!pir || !dataProvider || !newActionDescription.trim())
            return;
        setIsSaving(true);
        try {
            const newItem: IPIRActionItem = {
                id: `action-${Date.now()}`,
                description: newActionDescription,
                status: "pending",
                dueDate: undefined,
            };
            const updatedItems = [...(pir.actionItems || []), newItem];
            await handleSave({ actionItems: updatedItems });
            setNewActionDescription("");
        }
        catch (err) {
            console.error(err);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleUpdateActionItem = async (id: string, status: "pending" | "in_progress" | "completed") => {
        if (!pir || !dataProvider)
            return;
        setIsSaving(true);
        try {
            const updatedItems = (pir.actionItems || []).map((item) => item.id === id
                ? {
                    ...item,
                    status,
                    completedOn: status === "completed" ? new Date().toISOString() : undefined,
                }
                : item);
            await handleSave({ actionItems: updatedItems });
        }
        catch (err) {
            console.error(err);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleDeleteActionItem = async (id: string) => {
        if (!pir || !dataProvider)
            return;
        if (!confirm("Delete this action item?"))
            return;
        setIsSaving(true);
        try {
            const updatedItems = (pir.actionItems || []).filter((item) => item.id !== id);
            await handleSave({ actionItems: updatedItems });
        }
        catch (err) {
            console.error(err);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleAddTimelineEvent = async () => {
        if (!pir || !dataProvider || !newTimelineEvent.description)
            return;
        setIsSaving(true);
        try {
            const updatedTimeline = [...pir.timelineOfEvents, newTimelineEvent].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
            await handleSave({ timelineOfEvents: updatedTimeline });
            setNewTimelineEvent({
                timestamp: new Date().toISOString(),
                description: "",
                eventType: "other",
            });
        }
        catch (err) {
            setError("Failed to add timeline event");
            console.error(err);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleDeleteTimelineEvent = async (index: number) => {
        if (!pir || !dataProvider)
            return;
        if (!confirm("Remove this event from the timeline?"))
            return;
        setIsSaving(true);
        try {
            const updatedTimeline = [...pir.timelineOfEvents];
            updatedTimeline.splice(index, 1);
            await handleSave({ timelineOfEvents: updatedTimeline });
        }
        catch (err) {
            setError("Failed to delete timeline event");
            console.error(err);
        }
        finally {
            setIsSaving(false);
        }
    };
    if (isLoading) {
        return <Spinner size={SpinnerSize.large} label="Loading PIR..."/>;
    }
    if (!pir) {
        return (<MessageBar messageBarType={MessageBarType.error}>
        Could not load PIR data.
      </MessageBar>);
    }
    return (<Stack className={fullHeightStyles}>
      <div className={`${sectionStyles} ${styles.headerSection}`}>
        <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
          <Stack>
            <Text variant="xLarge">Post-Incident Review</Text>
            <Text variant="small">
              Analyze the root cause and improve future responses
            </Text>
          </Stack>
          <div className={styles.headerActions}>
            <div className={`${styles.statusBadge} ${pir.status === PIRStatus.Published
            ? styles.statusBadgePublished
            : styles.statusBadgeDefault}`}>
              {(pir.status || PIRStatus.NotStarted)
            .toUpperCase()
            .replace("_", " ")}
            </div>
            {pir.status !== PIRStatus.Published && (<PrimaryButton text="Publish Record" onClick={handlePublish} disabled={isSaving}/>)}
          </div>
        </Stack>
      </div>

      {error && (<MessageBar messageBarType={MessageBarType.error} styles={{ root: { marginBottom: 16 } }}>
          {error}
        </MessageBar>)}

      <Pivot styles={{ root: { marginBottom: 16 } }}>
        <PivotItem headerText="Analysis" itemIcon="Analytics">
          <div className={sectionStyles}>
            <Stack tokens={{ childrenGap: 16 }}>
              <TextField label="Root Cause Analysis" multiline rows={4} value={pir.rootCause} onChange={(_, v) => setPir((prev) => prev ? { ...prev, rootCause: v || "" } : null)} onBlur={() => handleSave({ rootCause: pir.rootCause })}/>
              <TextField label="Impact Summary" multiline rows={3} value={pir.impactSummary} onChange={(_, v) => setPir((prev) => prev ? { ...prev, impactSummary: v || "" } : null)} onBlur={() => handleSave({ impactSummary: pir.impactSummary })}/>

              <Separator>Lessons Learned</Separator>

              <div className={styles.lessonsGrid}>
                <TextField label="What Worked Well?" multiline rows={4} value={pir.whatWorkedWell} onChange={(_, v) => setPir((prev) => prev ? { ...prev, whatWorkedWell: v || "" } : null)} onBlur={() => handleSave({ whatWorkedWell: pir.whatWorkedWell })}/>
                <TextField label="Areas for Improvement" multiline rows={4} value={pir.areasForImprovement} onChange={(_, v) => setPir((prev) => prev ? { ...prev, areasForImprovement: v || "" } : null)} onBlur={() => handleSave({ areasForImprovement: pir.areasForImprovement })}/>
              </div>
            </Stack>
          </div>
        </PivotItem>

        <PivotItem headerText="Timeline" itemIcon="Timeline">
          <div className={sectionStyles}>
            <Text variant="mediumPlus" block styles={{ root: { marginBottom: 16 } }}>
              Incident Timeline
            </Text>

            <Stack tokens={{ childrenGap: 16 }}>
              <Stack tokens={{ childrenGap: 8 }} styles={{
            root: {
                padding: 12,
                border: `1px solid ${theme.palette.neutralLight}`,
                borderRadius: 4,
            },
        }}>
                <Text variant="small" styles={{ root: { fontWeight: 600 } }}>
                  Add Timeline Event
                </Text>
                <Stack horizontal tokens={{ childrenGap: 8 }}>
                  <DatePicker label="Date/Time" value={new Date(newTimelineEvent.timestamp)} onSelectDate={(date) => {
            if (date) {
                setNewTimelineEvent((prev) => ({
                    ...prev,
                    timestamp: date.toISOString(),
                }));
            }
        }} styles={{ root: { width: 150 } }}/>
                  <Dropdown label="Type" selectedKey={newTimelineEvent.eventType} options={[
            { key: "detection", text: "Detection" },
            { key: "escalation", text: "Escalation" },
            { key: "investigation", text: "Investigation" },
            { key: "mitigation", text: "Mitigation" },
            { key: "resolution", text: "Resolution" },
            { key: "communication", text: "Communication" },
            { key: "other", text: "Other" },
        ]} onChange={(_, opt) => setNewTimelineEvent((prev) => ({
            ...prev,
            eventType: (opt?.key as any) || "other",
        }))} styles={{ root: { width: 150 } }}/>
                  <TextField label="Description" value={newTimelineEvent.description} onChange={(_, v) => setNewTimelineEvent((prev) => ({
            ...prev,
            description: v || "",
        }))} styles={{ root: { flexGrow: 1 } }}/>
                </Stack>
                <PrimaryButton text="Add Event" onClick={handleAddTimelineEvent} disabled={!newTimelineEvent.description || isSaving} styles={{ root: { alignSelf: "flex-start" } }}/>
              </Stack>

              <Separator />

              <Stack tokens={{ childrenGap: 8 }}>
                {pir.timelineOfEvents.map((event, idx) => (<div key={idx} className={timelineItemStyles}>
                    <Stack horizontal horizontalAlign="space-between" verticalAlign="start">
                      <Stack>
                        <Text variant="small" styles={{ root: { fontWeight: 600 } }}>
                          {DateUtils.formatDate(event.timestamp)}
                        </Text>
                        <Text>{event.description}</Text>
                      </Stack>
                      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
                        <span className={styles.eventTypeBadge}>
                          {(event.eventType || "unknown").toUpperCase()}
                        </span>
                        <IconButton iconProps={{ iconName: "Delete" }} title="Remove event" ariaLabel="Remove event" onClick={() => handleDeleteTimelineEvent(idx)} disabled={isSaving} styles={{ root: { color: theme.palette.redDark } }}/>
                      </Stack>
                    </Stack>
                  </div>))}
              </Stack>
            </Stack>
          </div>
        </PivotItem>

        <PivotItem headerText="Action Items" itemIcon="TaskManager">
          <div className={sectionStyles}>
            <Stack tokens={{ childrenGap: 16 }}>
              <Text variant="mediumPlus">Action Items</Text>

              <Stack horizontal tokens={{ childrenGap: 8 }}>
                <TextField placeholder="Describe the action item..." value={newActionDescription} onChange={(_, v) => setNewActionDescription(v || "")} styles={{ root: { flexGrow: 1 } }}/>
                <PrimaryButton text="Add" iconProps={{ iconName: "Add" }} onClick={handleAddActionItem} disabled={!newActionDescription.trim() || isSaving}/>
              </Stack>

              <Stack tokens={{ childrenGap: 8 }}>
                {pir.actionItems && pir.actionItems.length > 0 ? (pir.actionItems.map((item) => (<div key={item.id} className={timelineItemStyles}>
                      <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                        <Stack>
                          <Text variant="small" styles={{ root: { fontWeight: 600 } }}>
                            {item.description}
                          </Text>
                          <Text variant="small">Status: {item.status}</Text>
                        </Stack>
                        <Stack horizontal tokens={{ childrenGap: 8 }}>
                          {item.status !== "completed" && (<PrimaryButton text="Complete" onClick={() => handleUpdateActionItem(item.id, "completed")} disabled={isSaving}/>)}
                          <DefaultButton iconProps={{ iconName: "Delete" }} onClick={() => handleDeleteActionItem(item.id)} disabled={isSaving}/>
                        </Stack>
                      </Stack>
                    </div>))) : (<Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
                    No action items yet. Add tasks to ensure preventative
                    measures are implemented.
                  </Text>)}
              </Stack>
            </Stack>
          </div>
        </PivotItem>
      </Pivot>
    </Stack>);
};
