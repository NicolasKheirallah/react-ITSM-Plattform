import * as React from "react";
import { DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, CommandBar, ICommandBarItemProps, Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton, TextField, DatePicker, Dropdown, } from "@fluentui/react";
import { useBoolean } from "@fluentui/react-hooks";
import { IChangeTask, IOperationResult, ChangeStatus } from "../../data/models";
import { IDataProvider } from "../../data/providers/IDataProvider";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ChangeTaskList.module.scss";
interface IChangeTaskListProps {
    changeId: string;
    dataProvider: IDataProvider;
    readOnly?: boolean;
}
export const ChangeTaskList: React.FC<IChangeTaskListProps> = ({ changeId, dataProvider, readOnly, }) => {
    const [tasks, setTasks] = React.useState<IChangeTask[]>([]);
    const [isLoading, setIsLoading] = React.useState<boolean>(true);
    const [isTaskDialogOpen, { setTrue: showTaskDialog, setFalse: hideTaskDialog },] = useBoolean(false);
    const [currentTask, setCurrentTask] = React.useState<Partial<IChangeTask>>({});
    const [error, setError] = React.useState<string | undefined>(undefined);
    const fetchTasks = React.useCallback(async () => {
        setIsLoading(true);
        try {
            const result = await dataProvider.getChangeTasks(changeId);
            if (result.success && result.data) {
                setTasks(result.data);
            }
            else {
                const resAny = result as any;
                setError(resAny.error?.message ||
                    resAny.errorMessage ||
                    strings.ChangeTaskLoadError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
        finally {
            setIsLoading(false);
        }
    }, [changeId, dataProvider]);
    React.useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);
    const onSaveTask = async () => {
        try {
            let result: IOperationResult<IChangeTask>;
            if (currentTask.id) {
                result = await dataProvider.updateChangeTask(currentTask.id, currentTask);
            }
            else {
                result = await dataProvider.createChangeTask({
                    ...currentTask,
                    changeRequestId: changeId,
                    changeRequestNumber: "",
                    title: currentTask.title || strings.ChangeTaskNew,
                    description: currentTask.description || "",
                    status: currentTask.status || ChangeStatus.New,
                    sortOrder: tasks.length + 1,
                } as any);
            }
            if (result.success) {
                hideTaskDialog();
                fetchTasks();
            }
            else {
                const resAny = result as any;
                setError(resAny.error?.message ||
                    resAny.errorMessage ||
                    strings.ChangeTaskSaveError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
    };
    const onDeleteTask = async (task: IChangeTask): Promise<void> => {
        if (confirm(strings.ChangeTaskDeleteConfirm.replace("{0}", task.title || ""))) {
            await dataProvider.deleteChangeTask(task.id);
            fetchTasks();
        }
    };
    const columns: IColumn[] = [
        {
            key: "title",
            name: strings.ChangeTaskTitleCol,
            fieldName: "title",
            minWidth: 200,
            maxWidth: 300,
            isResizable: true,
        },
        {
            key: "status",
            name: strings.ChangeTaskStatusCol,
            fieldName: "status",
            minWidth: 100,
            maxWidth: 150,
            isResizable: true,
        },
        {
            key: "dueDate",
            name: strings.ChangeTaskDueDateCol,
            fieldName: "dueDate",
            minWidth: 100,
            maxWidth: 150,
            onRender: (item: IChangeTask) => item.dueDate
                ? new Date(item.dueDate).toLocaleDateString()
                : strings.ChangeTaskNoDate,
        },
        {
            key: "assignedTo",
            name: strings.ChangeTaskAssignedToCol,
            fieldName: "assignedTo",
            minWidth: 150,
            onRender: (item: IChangeTask) => item.assignedTo?.displayName || strings.ChangeTaskUnassigned,
        },
        {
            key: "actions",
            name: strings.ChangeTaskActionsCol,
            minWidth: 100,
            onRender: (item: IChangeTask) => !readOnly && (<div className={styles.actionButtons}>
            <PrimaryButton iconProps={{ iconName: "Edit" }} onClick={() => {
                    setCurrentTask(item);
                    showTaskDialog();
                }}/>
            <DefaultButton iconProps={{ iconName: "Delete" }} onClick={() => {
                    onDeleteTask(item).catch(console.error);
                }}/>
          </div>),
        },
    ];
    const commandBarItems: ICommandBarItemProps[] = [
        {
            key: "newItem",
            text: strings.ChangeTaskNew,
            iconProps: { iconName: "Add" },
            onClick: () => {
                setCurrentTask({});
                showTaskDialog();
            },
            disabled: readOnly,
        },
        {
            key: "refresh",
            text: strings.ChangeTaskRefresh,
            iconProps: { iconName: "Refresh" },
            onClick: () => {
                fetchTasks().catch(console.error);
            },
        },
    ];
    return (<div>
      <CommandBar items={commandBarItems}/>
      {error && <div className={styles.errorText}>{error}</div>}
      <DetailsList items={tasks} columns={columns} layoutMode={DetailsListLayoutMode.justified} selectionMode={SelectionMode.none}/>

      <Dialog hidden={!isTaskDialogOpen} onDismiss={hideTaskDialog} dialogContentProps={{
            type: DialogType.normal,
            title: currentTask.id
                ? strings.ChangeTaskEditTitle
                : strings.ChangeTaskNewTitle,
        }}>
        <TextField label={strings.ChangeTaskTitleLabel} value={currentTask.title} onChange={(_, val) => setCurrentTask({ ...currentTask, title: val })} required/>
        <TextField label={strings.ChangeTaskDescriptionLabel} value={currentTask.description} onChange={(_, val) => setCurrentTask({ ...currentTask, description: val })} multiline rows={3}/>
        <Dropdown label={strings.ChangeTaskStatusLabel} selectedKey={currentTask.status} onChange={(_, opt) => setCurrentTask({ ...currentTask, status: opt?.key as ChangeStatus })} options={[
            {
                key: ChangeStatus.New,
                text: strings.ChangeTaskStatusDraft,
            },
            {
                key: ChangeStatus.Assess,
                text: strings.ChangeTaskStatusPendingAnalysis,
            },
            {
                key: ChangeStatus.Implement,
                text: strings.ChangeTaskStatusInProgress,
            },
            {
                key: ChangeStatus.Closed,
                text: strings.ChangeTaskStatusCompleted,
            },
        ]}/>
        <DatePicker label={strings.ChangeTaskDueDateLabel} value={currentTask.dueDate ? new Date(currentTask.dueDate) : undefined} onSelectDate={(date) => setCurrentTask({ ...currentTask, dueDate: date?.toISOString() })}/>
        <DialogFooter>
          <PrimaryButton onClick={onSaveTask} text={strings.ChangeTaskSaveLabel}/>
          <DefaultButton onClick={hideTaskDialog} text={strings.ChangeTaskCancelLabel}/>
        </DialogFooter>
      </Dialog>
    </div>);
};
