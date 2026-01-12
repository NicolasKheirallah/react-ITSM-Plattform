import * as React from "react";
import { DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, CommandBar, ICommandBarItemProps, Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton, TextField, DatePicker, Spinner, SpinnerSize, Stack, Text, Persona, PersonaSize, } from "@fluentui/react";
import { useBoolean } from "@fluentui/react-hooks";
import { ICABMeeting, IOperationResult } from "../../data/models";
import { IDataProvider } from "../../data/providers/IDataProvider";
import * as strings from "SupportHubWebPartStrings";
import styles from "./CABSchedule.module.scss";
interface ICABScheduleProps {
    dataProvider: IDataProvider;
    onSelectMeeting?: (meeting: ICABMeeting) => void;
}
export const CABSchedule: React.FC<ICABScheduleProps> = ({ dataProvider, onSelectMeeting, }) => {
    const [meetings, setMeetings] = React.useState<ICABMeeting[]>([]);
    const [isLoading, setIsLoading] = React.useState<boolean>(true);
    const [isDialogOpen, { setTrue: showDialog, setFalse: hideDialog }] = useBoolean(false);
    const [currentMeeting, setCurrentMeeting] = React.useState<Partial<ICABMeeting>>({});
    const [error, setError] = React.useState<string | undefined>(undefined);
    const [startDate, setStartDate] = React.useState<Date>(new Date(new Date().setDate(new Date().getDate() - 7)));
    const [endDate, setEndDate] = React.useState<Date>(new Date(new Date().setDate(new Date().getDate() + 30)));
    const fetchMeetings = React.useCallback(async () => {
        setIsLoading(true);
        try {
            const result = await dataProvider.getCABMeetings(startDate, endDate);
            if (result.success && result.data) {
                setMeetings(result.data);
            }
            else {
                const resAny = result as any;
                setError(resAny.error?.message ||
                    resAny.errorMessage ||
                    strings.CABScheduleLoadError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider, startDate, endDate]);
    React.useEffect(() => {
        fetchMeetings();
    }, [fetchMeetings]);
    const onSaveMeeting = async () => {
        try {
            let result: IOperationResult<ICABMeeting>;
            if (currentMeeting.id) {
                result = await dataProvider.updateCABMeeting(currentMeeting.id, currentMeeting);
            }
            else {
                result = await dataProvider.createCABMeeting({
                    ...currentMeeting,
                    title: currentMeeting.title || strings.CABScheduleDefaultSubject,
                    meetingDate: currentMeeting.meetingDate || new Date().toISOString(),
                    startTime: currentMeeting.startTime || "10:00",
                    endTime: currentMeeting.endTime || "11:00",
                    status: "scheduled",
                    agendaItems: [],
                } as any);
            }
            if (result.success) {
                hideDialog();
                fetchMeetings();
            }
            else {
                const resAny = result as any;
                setError(resAny.error?.message ||
                    resAny.errorMessage ||
                    strings.CABScheduleSaveError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
    };
    const columns: IColumn[] = [
        {
            key: "date",
            name: strings.CABScheduleDateCol,
            fieldName: "meetingDate",
            minWidth: 100,
            maxWidth: 120,
            onRender: (item: ICABMeeting) => new Date(item.meetingDate).toLocaleDateString(),
        },
        {
            key: "title",
            name: strings.CABScheduleTitleCol,
            fieldName: "title",
            minWidth: 150,
            maxWidth: 250,
            isResizable: true,
        },
        {
            key: "time",
            name: strings.CABScheduleTimeCol,
            minWidth: 100,
            onRender: (item: ICABMeeting) => `${item.startTime} - ${item.endTime}`,
        },
        {
            key: "agenda",
            name: strings.CABScheduleAgendaCol,
            minWidth: 100,
            onRender: (item: ICABMeeting) => item.agendaItems?.length || 0,
        },
        {
            key: "facilitator",
            name: strings.CABScheduleFacilitatorCol,
            minWidth: 150,
            onRender: (item: ICABMeeting) => item.facilitator ? (<Persona text={item.facilitator.displayName} size={PersonaSize.size24}/>) : (strings.CABScheduleNoFacilitator),
        },
        {
            key: "actions",
            name: "",
            minWidth: 100,
            onRender: (item: ICABMeeting) => (<PrimaryButton text={strings.CABScheduleViewLabel} onClick={() => onSelectMeeting && onSelectMeeting(item)}/>),
        },
    ];
    const commandBarItems: ICommandBarItemProps[] = [
        {
            key: "newItem",
            text: strings.CABScheduleNewMeeting,
            iconProps: { iconName: "CalendarAdgenda" },
            onClick: () => {
                setCurrentMeeting({});
                showDialog();
            },
        },
        {
            key: "refresh",
            text: strings.CABScheduleRefresh,
            iconProps: { iconName: "Refresh" },
            onClick: fetchMeetings,
        },
    ];
    return (<Stack tokens={{ childrenGap: 10 }} className={styles.cabSchedule}>
      <CommandBar items={commandBarItems}/>
      {error && <Text className={styles.errorText}>{error}</Text>}
      {isLoading ? (<Spinner size={SpinnerSize.large} label={strings.CABScheduleLoadingLabel}/>) : (<DetailsList items={meetings} columns={columns} layoutMode={DetailsListLayoutMode.justified} selectionMode={SelectionMode.none}/>)}

      <Dialog hidden={!isDialogOpen} onDismiss={hideDialog} dialogContentProps={{
            type: DialogType.normal,
            title: currentMeeting.id
                ? strings.CABScheduleEditTitle
                : strings.CABScheduleNewTitle,
        }}>
        <TextField label={strings.CABScheduleTitleLabel} value={currentMeeting.title} onChange={(_, val) => setCurrentMeeting({ ...currentMeeting, title: val })} required/>
        <DatePicker label={strings.CABScheduleDateLabel} value={currentMeeting.meetingDate
            ? new Date(currentMeeting.meetingDate)
            : undefined} onSelectDate={(date) => setCurrentMeeting({
            ...currentMeeting,
            meetingDate: date?.toISOString(),
        })}/>
        <Stack horizontal tokens={{ childrenGap: 10 }}>
          <TextField label={strings.CABScheduleStartTimeLabel} value={currentMeeting.startTime} onChange={(_, val) => setCurrentMeeting({ ...currentMeeting, startTime: val })}/>
          <TextField label={strings.CABScheduleEndTimeLabel} value={currentMeeting.endTime} onChange={(_, val) => setCurrentMeeting({ ...currentMeeting, endTime: val })}/>
        </Stack>
        <TextField label={strings.CABScheduleLocationLabel} value={currentMeeting.location} onChange={(_, val) => setCurrentMeeting({ ...currentMeeting, location: val })}/>

        <DialogFooter>
          <PrimaryButton onClick={onSaveMeeting} text={strings.CABScheduleSaveLabel}/>
          <DefaultButton onClick={hideDialog} text={strings.CABScheduleCancelLabel}/>
        </DialogFooter>
      </Dialog>
    </Stack>);
};
