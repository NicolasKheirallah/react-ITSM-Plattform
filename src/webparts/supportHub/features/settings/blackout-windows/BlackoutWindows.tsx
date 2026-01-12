import * as React from "react";
import { DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, CommandBar, ICommandBarItemProps, Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton, TextField, DatePicker, Spinner, SpinnerSize, Stack, Text, Toggle, MessageBar, MessageBarType, } from "@fluentui/react";
import { useBoolean } from "@fluentui/react-hooks";
import { IBlackoutWindow, IOperationResult } from "../../../data/models";
import { IDataProvider } from "../../../data/providers/IDataProvider";
import * as strings from "SupportHubWebPartStrings";
interface IBlackoutWindowsProps {
    dataProvider: IDataProvider;
}
export const BlackoutWindows: React.FC<IBlackoutWindowsProps> = ({ dataProvider, }) => {
    const [windows, setWindows] = React.useState<IBlackoutWindow[]>([]);
    const [isLoading, setIsLoading] = React.useState<boolean>(true);
    const [isDialogOpen, { setTrue: showDialog, setFalse: hideDialog }] = useBoolean(false);
    const [currentWindow, setCurrentWindow] = React.useState<Partial<IBlackoutWindow>>({});
    const [error, setError] = React.useState<string | undefined>(undefined);
    const fetchWindows = React.useCallback(async () => {
        setIsLoading(true);
        try {
            const result = await dataProvider.getBlackoutWindows();
            if (result.success && result.data) {
                setWindows(result.data);
            }
            else {
                const resAny = result as any;
                setError(resAny.error?.message ||
                    resAny.errorMessage ||
                    strings.SettingsBlackoutLoadError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider]);
    React.useEffect(() => {
        fetchWindows();
    }, [fetchWindows]);
    const onSaveWindow = async () => {
        try {
            let result: IOperationResult<IBlackoutWindow>;
            const windowToSave = {
                ...currentWindow,
                name: currentWindow.name || strings.SettingsBlackoutNewTitle,
                startDate: currentWindow.startDate || new Date().toISOString(),
                endDate: currentWindow.endDate || new Date().toISOString(),
                isHardBlock: currentWindow.isHardBlock ?? false,
                isActive: currentWindow.isActive ?? true,
            };
            if (currentWindow.id) {
                result = await dataProvider.updateBlackoutWindow(currentWindow.id, windowToSave);
            }
            else {
                result = await dataProvider.createBlackoutWindow(windowToSave as any);
            }
            if (result.success) {
                hideDialog();
                fetchWindows();
            }
            else {
                const resAny = result as any;
                setError(resAny.error?.message ||
                    resAny.errorMessage ||
                    strings.SettingsBlackoutSaveError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
    };
    const onDeleteWindow = async (window: IBlackoutWindow) => {
        if (confirm(strings.SettingsBlackoutDeleteConfirm.replace("{0}", window.name))) {
            try {
                await dataProvider.deleteBlackoutWindow(window.id);
                fetchWindows();
            }
            catch (e: any) {
                setError(e.message);
            }
        }
    };
    const columns: IColumn[] = [
        {
            key: "name",
            name: strings.SettingsBlackoutNameCol,
            fieldName: "name",
            minWidth: 150,
            maxWidth: 250,
            isResizable: true,
        },
        {
            key: "start",
            name: strings.SettingsBlackoutStartCol,
            fieldName: "startDate",
            minWidth: 100,
            onRender: (item: IBlackoutWindow) => new Date(item.startDate).toLocaleDateString(),
        },
        {
            key: "end",
            name: strings.SettingsBlackoutEndCol,
            fieldName: "endDate",
            minWidth: 100,
            onRender: (item: IBlackoutWindow) => new Date(item.endDate).toLocaleDateString(),
        },
        {
            key: "hardblock",
            name: strings.SettingsBlackoutHardBlockCol,
            minWidth: 80,
            onRender: (item: IBlackoutWindow) => item.isHardBlock ? strings.YesLabel : strings.NoLabel,
        },
        {
            key: "status",
            name: strings.SettingsBlackoutStatusCol,
            minWidth: 80,
            onRender: (item: IBlackoutWindow) => item.isActive ? "Active" : "Inactive",
        },
        {
            key: "actions",
            name: strings.SettingsBlackoutActionsCol,
            minWidth: 100,
            onRender: (item: IBlackoutWindow) => (<div>
          <PrimaryButton iconProps={{ iconName: "Edit" }} onClick={() => {
                    setCurrentWindow(item);
                    showDialog();
                }} styles={{ root: { marginRight: 8 } }}/>
          <DefaultButton iconProps={{ iconName: "Delete" }} onClick={() => onDeleteWindow(item)}/>
        </div>),
        },
    ];
    const commandBarItems: ICommandBarItemProps[] = [
        {
            key: "newItem",
            text: strings.SettingsBlackoutNewButton,
            iconProps: { iconName: "Add" },
            onClick: () => {
                setCurrentWindow({});
                showDialog();
            },
        },
        {
            key: "refresh",
            text: strings.SettingsBlackoutRefreshButton,
            iconProps: { iconName: "Refresh" },
            onClick: fetchWindows,
        },
    ];
    return (<Stack tokens={{ childrenGap: 10 }} styles={{ root: { padding: 20 } }}>
      <Text variant="xLarge">{strings.SettingsBlackoutTitle}</Text>
      <CommandBar items={commandBarItems}/>
      {error && (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>)}
      {isLoading ? (<Spinner size={SpinnerSize.large} label={strings.SettingsBlackoutLoadingLabel}/>) : (<DetailsList items={windows} columns={columns} layoutMode={DetailsListLayoutMode.justified} selectionMode={SelectionMode.none}/>)}

      <Dialog hidden={!isDialogOpen} onDismiss={hideDialog} dialogContentProps={{
            type: DialogType.normal,
            title: currentWindow.id
                ? strings.SettingsBlackoutEditTitle
                : strings.SettingsBlackoutNewTitle,
        }}>
        <TextField label={strings.SettingsBlackoutNameLabel} value={currentWindow.name} onChange={(_, val) => setCurrentWindow({ ...currentWindow, name: val })} required/>
        <DatePicker label={strings.SettingsBlackoutStartLabel} value={currentWindow.startDate
            ? new Date(currentWindow.startDate)
            : undefined} onSelectDate={(date) => setCurrentWindow({
            ...currentWindow,
            startDate: date?.toISOString(),
        })}/>
        <DatePicker label={strings.SettingsBlackoutEndLabel} value={currentWindow.endDate ? new Date(currentWindow.endDate) : undefined} onSelectDate={(date) => setCurrentWindow({ ...currentWindow, endDate: date?.toISOString() })}/>
        <Toggle label={strings.SettingsBlackoutHardBlockLabel} checked={currentWindow.isHardBlock} onChange={(_, checked) => setCurrentWindow({ ...currentWindow, isHardBlock: checked })}/>
        <Toggle label={strings.SettingsBlackoutActiveLabel} checked={currentWindow.isActive !== false} onChange={(_, checked) => setCurrentWindow({
            ...currentWindow,
            isActive: checked,
        })}/>

        <DialogFooter>
          <PrimaryButton onClick={onSaveWindow} text={strings.Save}/>
          <DefaultButton onClick={hideDialog} text={strings.Cancel}/>
        </DialogFooter>
      </Dialog>
    </Stack>);
};
