import * as React from "react";
import { Stack, Text, Pivot, PivotItem, Calendar, PrimaryButton, DefaultButton, CommandBar, ICommandBarItemProps, DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, Persona, PersonaSize, Icon, MessageBar, MessageBarType, Spinner, SpinnerSize, Panel, PanelType, TextField, DatePicker, ComboBox, IComboBoxOption, Dialog, DialogType, DialogFooter, } from "@fluentui/react";
import { useDataProvider, useWebPartContext, useAppContext, } from "../../state/AppContext";
import { ICABMeeting, IChangeRequest, ChangeStatus, ChangeType, } from "../../data/models";
import { StatusBadge, PriorityBadge, ListShimmer, EmptyState, } from "../../components/common";
import { DateUtils } from "../../utils/DateUtils";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ChangeList.module.scss";
export const CABWorkbench: React.FC = () => {
    const dataProvider = useDataProvider();
    const { dispatch } = useAppContext();
    const webPartContext = useWebPartContext();
    const [meetings, setMeetings] = React.useState<ICABMeeting[]>([]);
    const [selectedMeeting, setSelectedMeeting] = React.useState<ICABMeeting | undefined>(undefined);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [viewMode, setViewMode] = React.useState<"calendar" | "agenda">("agenda");
    const [currentDate, setCurrentDate] = React.useState(new Date());
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    const [meetingForm, setMeetingForm] = React.useState<Partial<ICABMeeting>>({});
    const [isAddChangePanelOpen, setIsAddChangePanelOpen] = React.useState(false);
    const [eligibleChanges, setEligibleChanges] = React.useState<IChangeRequest[]>([]);
    const [selectedChangeIdToAdd, setSelectedChangeIdToAdd] = React.useState<string | undefined>(undefined);
    const loadMeetings = React.useCallback(async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        try {
            const start = DateUtils.startOfMonth(DateUtils.addMonths(currentDate, -1));
            const end = DateUtils.endOfMonth(DateUtils.addMonths(currentDate, 1));
            const result = await dataProvider.getCABMeetings(start, end);
            if (result.success && result.data) {
                setMeetings(result.data);
                if (!selectedMeeting && result.data.length > 0) {
                    const now = new Date();
                    const sorted = [...result.data].sort((a, b) => new Date(a.meetingDate).getTime() -
                        new Date(b.meetingDate).getTime());
                    const upcoming = sorted.find((m) => new Date(m.meetingDate) >= now);
                    setSelectedMeeting(upcoming || sorted[sorted.length - 1]);
                }
            }
            else {
                setError(result.error?.message || "Failed to load meetings");
            }
        }
        catch (err: any) {
            setError(err.message);
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider, currentDate]);
    React.useEffect(() => {
        loadMeetings();
    }, [loadMeetings]);
    const handleCreateMeeting = async () => {
        if (!dataProvider || !meetingForm.meetingDate)
            return;
        try {
            const newMeeting: any = {
                title: "CAB Meeting",
                meetingDate: meetingForm.meetingDate,
                startTime: meetingForm.startTime || meetingForm.meetingDate,
                endTime: meetingForm.endTime || meetingForm.meetingDate,
                location: meetingForm.location,
                meetingLink: meetingForm.meetingLink,
                status: "scheduled",
                attendees: [],
            };
            const result = await dataProvider.createCABMeeting(newMeeting);
            if (result.success) {
                setIsPanelOpen(false);
                loadMeetings();
            }
            else {
                setError(result.error?.message || "Failed to create meeting");
            }
        }
        catch (e: any) {
            setError(e.message);
        }
    };
    React.useEffect(() => {
        if (isAddChangePanelOpen && dataProvider) {
            dataProvider
                .getChangeRequests({ status: [ChangeStatus.Authorize] })
                .then((res) => {
                if (res.success && res.data) {
                    setEligibleChanges(res.data.items);
                }
            });
        }
    }, [isAddChangePanelOpen, dataProvider]);
    const handleAddChangeToMeeting = async () => {
        if (!selectedMeeting || !selectedChangeIdToAdd || !dataProvider)
            return;
        try {
            await dataProvider.updateChangeRequest(selectedChangeIdToAdd, {
                cabMeetingId: selectedMeeting.id,
            });
            setIsAddChangePanelOpen(false);
            loadMeetings();
        }
        catch (e: any) {
            setError(e.message);
        }
    };
    const agendaColumns: IColumn[] = [
        {
            key: "changeNumber",
            name: "Change #",
            fieldName: "changeNumber",
            minWidth: 100,
            maxWidth: 120,
            onRender: (item: IChangeRequest) => <Text>{item.changeNumber}</Text>,
        },
        {
            key: "subject",
            name: "Subject",
            fieldName: "subject",
            minWidth: 200,
            maxWidth: 300,
            onRender: (item: IChangeRequest) => <Text>{item.subject}</Text>,
        },
        {
            key: "risk",
            name: "Risk",
            fieldName: "riskLevel",
            minWidth: 80,
            maxWidth: 100,
            onRender: (item: IChangeRequest) => (<PriorityBadge priority={item.riskLevel}/>),
        },
        {
            key: "status",
            name: "Status",
            fieldName: "status",
            minWidth: 100,
            maxWidth: 120,
            onRender: (item: IChangeRequest) => (<StatusBadge status={item.status} statusType="change"/>),
        },
        {
            key: "assignee",
            name: "Assigned To",
            minWidth: 150,
            onRender: (item: IChangeRequest) => item.assignedTo ? (<Persona text={item.assignedTo.displayName} size={PersonaSize.size24}/>) : (<Text>-</Text>),
        },
    ];
    return (<Stack tokens={{ childrenGap: 20 }} className={styles.changeListRoot}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
        <Text variant="xLarge">CAB Workbench</Text>
        <CommandBar items={[
            {
                key: "new",
                text: "Schedule Meeting",
                iconProps: { iconName: "Add" },
                onClick: () => {
                    setMeetingForm({});
                    setIsPanelOpen(true);
                },
            },
            {
                key: "refresh",
                text: "Refresh",
                iconProps: { iconName: "Refresh" },
                onClick: loadMeetings,
            },
        ]}/>
      </Stack>

      <Pivot selectedKey={viewMode} onLinkClick={(item) => setViewMode(item?.props.itemKey as any)}>
        <PivotItem headerText="Agenda" itemKey="agenda" itemIcon="Dictionary"/>
        <PivotItem headerText="Calendar" itemKey="calendar" itemIcon="Calendar"/>
      </Pivot>

      {isLoading ? (<Spinner size={SpinnerSize.large}/>) : viewMode === "calendar" ? (<Stack horizontal tokens={{ childrenGap: 20 }}>
          <div style={{ width: 300, height: 300 }}>
            <Calendar value={currentDate} onSelectDate={(date) => {
                setCurrentDate(date!);
            }} dateRangeType={0} showGoToToday/>
          </div>
          <Stack grow>
            <Text variant="large">
              Meetings on {currentDate.toLocaleDateString()}
            </Text>
            {meetings
                .filter((m) => new Date(m.meetingDate).toDateString() ===
                currentDate.toDateString())
                .map((m) => (<div key={m.id} onClick={() => setSelectedMeeting(m)} style={{
                    padding: 10,
                    cursor: "pointer",
                    background: selectedMeeting?.id === m.id ? "#f3f2f1" : "transparent",
                }}>
                  <Text>
                    {m.title} - {new Date(m.startTime).toLocaleTimeString()}
                  </Text>
                </div>))}
          </Stack>
        </Stack>) : (<Stack horizontal tokens={{ childrenGap: 20 }}>
          <Stack styles={{ root: { width: 300, borderRight: "1px solid #edebe9" } }}>
            <Text variant="mediumPlus" styles={{ root: { padding: 10 } }}>
              Upcoming Meetings
            </Text>
            {meetings.map((m) => (<div key={m.id} onClick={() => setSelectedMeeting(m)} style={{
                    padding: "10px 15px",
                    cursor: "pointer",
                    backgroundColor: selectedMeeting?.id === m.id ? "#eff6fc" : "transparent",
                    borderLeft: selectedMeeting?.id === m.id
                        ? "3px solid #0078d4"
                        : "3px solid transparent",
                }}>
                <Text block variant="medium">
                  {new Date(m.meetingDate).toLocaleDateString()}
                </Text>
                <Text variant="small" color="gray">
                  {new Date(m.startTime).toLocaleTimeString()} -{" "}
                  {m.location || "Teams"}
                </Text>
              </div>))}
          </Stack>

          <Stack grow>
            {!selectedMeeting ? (<EmptyState iconName="Event" title="No Meeting Selected" description="Select a meeting to view its agenda."/>) : (<Stack tokens={{ childrenGap: 15 }}>
                <Stack horizontal horizontalAlign="space-between">
                  <Stack>
                    <Text variant="xLarge">{selectedMeeting.title}</Text>
                    <Text>
                      {selectedMeeting.location} |{" "}
                      {selectedMeeting.meetingLink && (<a href={selectedMeeting.meetingLink} target="_blank" rel="noreferrer">
                          Join Meeting
                        </a>)}
                    </Text>
                  </Stack>
                  <DefaultButton text="Edit Meeting" iconProps={{ iconName: "Edit" }}/>
                </Stack>

                <Text variant="large" styles={{ root: { marginTop: 20 } }}>
                  Agenda Items
                </Text>
                {selectedMeeting.agendaItems &&
                    selectedMeeting.agendaItems.length > 0 ? (<DetailsList items={selectedMeeting.agendaItems} columns={agendaColumns} selectionMode={SelectionMode.none} layoutMode={DetailsListLayoutMode.justified} onItemInvoked={(item) => dispatch({ type: "SELECT_CHANGE", changeId: item.id })}/>) : (<MessageBar messageBarType={MessageBarType.info}>
                    No changes are scheduled for this CAB meeting.
                  </MessageBar>)}

                <PrimaryButton text="Add Change to Agenda" iconProps={{ iconName: "Add" }} onClick={() => setIsAddChangePanelOpen(true)}/>
              </Stack>)}
          </Stack>
        </Stack>)}

      <Panel isOpen={isPanelOpen} onDismiss={() => setIsPanelOpen(false)} headerText="Schedule CAB Meeting" type={PanelType.medium}>
        <Stack tokens={{ childrenGap: 15 }}>
          <DatePicker label="Meeting Date" value={meetingForm.meetingDate
            ? new Date(meetingForm.meetingDate)
            : undefined} onSelectDate={(date) => setMeetingForm({
            ...meetingForm,
            meetingDate: date?.toISOString(),
        })} isRequired/>
          <TextField label="Location" value={meetingForm.location} onChange={(_, v) => setMeetingForm({ ...meetingForm, location: v })}/>
          <TextField label="Meeting Link" value={meetingForm.meetingLink} onChange={(_, v) => setMeetingForm({ ...meetingForm, meetingLink: v })}/>
          <DialogFooter>
            <PrimaryButton text="Schedule" onClick={handleCreateMeeting}/>
            <DefaultButton text="Cancel" onClick={() => setIsPanelOpen(false)}/>
          </DialogFooter>
        </Stack>
      </Panel>
      <Panel isOpen={isAddChangePanelOpen} onDismiss={() => setIsAddChangePanelOpen(false)} headerText="Add Change to Agenda" type={PanelType.medium}>
        <Stack tokens={{ childrenGap: 15 }}>
          <MessageBar>
            Select a change request currently in 'Authorize' status to add to
            this CAB meeting.
          </MessageBar>
          <ComboBox label="Select Change Request" placeholder="Select a change..." options={eligibleChanges.map((c) => ({
            key: c.id,
            text: `${c.changeNumber} - ${c.subject}`,
        }))} selectedKey={selectedChangeIdToAdd} onChange={(e, o) => setSelectedChangeIdToAdd(o?.key as string)}/>
          <PrimaryButton text="Add to Agenda" disabled={!selectedChangeIdToAdd} onClick={handleAddChangeToMeeting}/>
        </Stack>
      </Panel>
    </Stack>);
};
