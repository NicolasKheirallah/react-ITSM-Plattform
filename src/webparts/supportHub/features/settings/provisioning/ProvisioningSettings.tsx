import * as React from "react";
import { Stack, Text, PrimaryButton, DefaultButton, Checkbox, Toggle, Icon, ProgressIndicator, DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, MessageBar, MessageBarType, Separator, IStackTokens, Dialog, DialogType, DialogFooter, Spinner, SpinnerSize, } from "@fluentui/react";
import { useAppContext } from "../../../state/AppContext";
import { ProvisioningService, ProvisioningEvent, } from "../../../services/ProvisioningService";
import { SPHttpClient } from "@microsoft/sp-http";
import { Lists, TicketExtraFields, TICKETS_LIST_NAME, } from "../../../data/provisioning/ListDefinitions";
import styles from "./ProvisioningSettings.module.scss";
import * as strings from "SupportHubWebPartStrings";
export const ProvisioningSettings: React.FC = () => {
    const { state, canAccessSettings } = useAppContext();
    const [isProvisioning, setIsProvisioning] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [success, setSuccess] = React.useState(false);
    const [isResetDialogOpen, setIsResetDialogOpen] = React.useState(false);
    const [currentActivity, setCurrentActivity] = React.useState<string>("");
    const [forceSeed, setForceSeed] = React.useState(false);
    type FieldProgress = {
        internalName: string;
        required?: boolean;
        done: boolean;
        error?: string;
    };
    type ListProgress = {
        title: string;
        listDone: boolean;
        viewDone: boolean;
        fields: FieldProgress[];
        error?: string;
    };
    type ProvisioningProgress = {
        lists: ListProgress[];
        settingsDone: boolean;
        seedDone: boolean;
    };
    const listDefinitions = React.useMemo(() => {
        const dedupe = (fields: {
            internalName: string;
            required?: boolean;
        }[]) => {
            const map = new Map<string, {
                internalName: string;
                required?: boolean;
            }>();
            fields.forEach((field) => {
                if (!field?.internalName)
                    return;
                const key = field.internalName.toLowerCase();
                if (!map.has(key)) {
                    map.set(key, {
                        internalName: field.internalName,
                        required: field.required,
                    });
                }
            });
            return Array.from(map.values());
        };
        return Lists.map((list) => {
            const combined = list.title === TICKETS_LIST_NAME
                ? dedupe([...(list.fields || []), ...(TicketExtraFields || [])])
                : dedupe(list.fields || []);
            const filtered = combined.filter((field) => field.internalName.toLowerCase() !== "title");
            return {
                title: list.title,
                fields: filtered,
                viewFields: list.viewFields || [],
            };
        });
    }, []);
    const buildProgress = React.useCallback((): ProvisioningProgress => ({
        lists: listDefinitions.map((list) => ({
            title: list.title,
            listDone: false,
            viewDone: false,
            fields: list.fields.map((field) => ({
                internalName: field.internalName,
                required: field.required,
                done: false,
            })),
        })),
        settingsDone: false,
        seedDone: false,
    }), [listDefinitions]);
    const [progress, setProgress] = React.useState<ProvisioningProgress>(() => buildProgress());
    const resetProgress = React.useCallback(() => {
        setProgress(buildProgress());
    }, [buildProgress]);
    const markListDone = React.useCallback((title: string) => {
        setProgress((prev) => ({
            ...prev,
            lists: prev.lists.map((list) => list.title.toLowerCase() === title.toLowerCase()
                ? { ...list, listDone: true, error: list.error }
                : list),
        }));
    }, []);
    const markFieldDone = React.useCallback((listTitle: string, fieldName: string) => {
        setProgress((prev) => ({
            ...prev,
            lists: prev.lists.map((list) => {
                if (list.title.toLowerCase() !== listTitle.toLowerCase()) {
                    return list;
                }
                return {
                    ...list,
                    fields: list.fields.map((field) => field.internalName.toLowerCase() === fieldName.toLowerCase()
                        ? { ...field, done: true }
                        : field),
                };
            }),
        }));
    }, []);
    const markViewDone = React.useCallback((listTitle: string) => {
        setProgress((prev) => ({
            ...prev,
            lists: prev.lists.map((list) => list.title.toLowerCase() === listTitle.toLowerCase()
                ? { ...list, viewDone: true }
                : list),
        }));
    }, []);
    const markListError = React.useCallback((listTitle: string, message: string) => {
        setProgress((prev) => ({
            ...prev,
            lists: prev.lists.map((list) => list.title.toLowerCase() === listTitle.toLowerCase()
                ? { ...list, error: message }
                : list),
        }));
    }, []);
    const markFieldError = React.useCallback((listTitle: string, fieldName: string, message: string) => {
        setProgress((prev) => ({
            ...prev,
            lists: prev.lists.map((list) => {
                if (list.title.toLowerCase() !== listTitle.toLowerCase()) {
                    return list;
                }
                return {
                    ...list,
                    fields: list.fields.map((field) => field.internalName.toLowerCase() === fieldName.toLowerCase()
                        ? { ...field, error: message }
                        : field),
                };
            }),
        }));
    }, []);
    const markSettingsDone = React.useCallback(() => {
        setProgress((prev) => ({ ...prev, settingsDone: true }));
    }, []);
    const markSeedDone = React.useCallback(() => {
        setProgress((prev) => ({ ...prev, seedDone: true }));
    }, []);
    const handleProgress = React.useCallback((event: ProvisioningEvent, data: {
        list?: string;
        field?: string;
        message?: string;
        error?: any;
    }) => {
        const { list, field, message } = data;
        switch (event) {
            case ProvisioningEvent.LIST_ALREADY_EXISTS:
            case ProvisioningEvent.LIST_CREATED:
                if (list)
                    markListDone(list);
                break;
            case ProvisioningEvent.LIST_ERROR:
                if (list && message)
                    markListError(list, message);
                break;
            case ProvisioningEvent.FIELD_EXISTS:
            case ProvisioningEvent.FIELD_CREATED:
            case ProvisioningEvent.FIELD_UPDATED:
                if (list && field)
                    markFieldDone(list, field);
                break;
            case ProvisioningEvent.FIELD_ERROR:
                if (list && field && message)
                    markFieldError(list, field, message);
                break;
            case ProvisioningEvent.VIEW_CREATED:
            case ProvisioningEvent.VIEW_UPDATED:
                if (list)
                    markViewDone(list);
                break;
            case ProvisioningEvent.VIEW_ERROR:
                if (list && message)
                    markListError(list, message);
                break;
            case ProvisioningEvent.SETTINGS_EXISTS:
            case ProvisioningEvent.SETTINGS_CREATED:
                markSettingsDone();
                break;
            case ProvisioningEvent.SEED_END:
                markSeedDone();
                break;
            case ProvisioningEvent.MSG_INFO:
            case ProvisioningEvent.MSG_WARNING:
                if (message) {
                    setCurrentActivity(message);
                }
                break;
            case ProvisioningEvent.MSG_ERROR:
                if (message)
                    console.error(message);
                break;
        }
    }, [
        markListDone,
        markFieldDone,
        markViewDone,
        markFieldError,
        markListError,
        markSettingsDone,
        markSeedDone,
    ]);
    const checklistItems = React.useMemo(() => progress.lists.map((list) => {
        const totalFields = list.fields.length;
        const doneFields = list.fields.filter((field) => field.done).length;
        const hasErrors = Boolean(list.error) || list.fields.some((field) => field.error);
        const isDone = list.listDone &&
            list.viewDone &&
            list.fields.every((field) => field.done);
        return {
            key: list.title,
            title: list.title,
            listDone: list.listDone,
            viewDone: list.viewDone,
            doneFields,
            totalFields,
            error: list.error,
            hasErrors,
            isDone,
        };
    }), [progress]);
    const checklistColumns = React.useMemo<IColumn[]>(() => [
        {
            key: "list",
            name: strings.ProvisioningListColumnList,
            minWidth: 180,
            onRender: (item) => (<Stack>
            <Text variant="mediumPlus" className={styles.headingMedium}>
              {item.title}
            </Text>
            {item.error && (<Text variant="small" className={styles.textError}>
                {item.error}
              </Text>)}
          </Stack>),
        },
        {
            key: "listCreated",
            name: strings.ProvisioningListColumnListCreated,
            minWidth: 80,
            maxWidth: 90,
            onRender: (item) => (<Checkbox label={strings.ProvisioningListCreatedLabel} checked={item.listDone} disabled/>),
        },
        {
            key: "fields",
            name: strings.ProvisioningListColumnFields,
            minWidth: 140,
            onRender: (item) => (<Stack tokens={{ childrenGap: 6 }}>
            <Text variant="small">
              {item.doneFields}/{item.totalFields}{" "}
              {strings.ProvisioningFieldsReadyLabel}
            </Text>
            <ProgressIndicator percentComplete={item.totalFields === 0 ? 0 : item.doneFields / item.totalFields}/>
          </Stack>),
        },
        {
            key: "view",
            name: strings.ProvisioningListColumnView,
            minWidth: 90,
            onRender: (item) => (<Checkbox label={strings.ProvisioningListCreatedLabel} checked={item.viewDone} disabled/>),
        },
        {
            key: "status",
            name: strings.ProvisioningListColumnStatus,
            minWidth: 120,
            onRender: (item) => {
                if (item.hasErrors) {
                    return (<Stack horizontal verticalAlign="center" tokens={{ childrenGap: 6 }}>
                <Icon iconName="ErrorBadge" className={styles.statusIconWarning}/>
                <Text variant="small">
                  {strings.ProvisioningStatusNeedsAttention}
                </Text>
              </Stack>);
                }
                if (item.isDone) {
                    return (<Stack horizontal verticalAlign="center" tokens={{ childrenGap: 6 }}>
                <Icon iconName="Completed" className={styles.statusIconSuccess}/>
                <Text variant="small">
                  {strings.ProvisioningStatusComplete}
                </Text>
              </Stack>);
                }
                if (isProvisioning) {
                    return (<Stack horizontal verticalAlign="center" tokens={{ childrenGap: 6 }}>
                <Spinner size={SpinnerSize.xSmall}/>
                <Text variant="small">
                  {strings.ProvisioningStatusInProgress}
                </Text>
              </Stack>);
                }
                return (<Stack horizontal verticalAlign="center" tokens={{ childrenGap: 6 }}>
              <Icon iconName="CircleRing" className={styles.statusIconNeutral}/>
              <Text variant="small">Pending</Text>
            </Stack>);
            },
        },
    ], [isProvisioning]);
    const handleProvision = async (seedMockData: boolean) => {
        if (!canAccessSettings()) {
            setError(strings.ProvisioningPermissionError);
            return;
        }
        if (!state.webPartContext) {
            setError(strings.ProvisioningContextMissing);
            return;
        }
        setIsProvisioning(true);
        setError(null);
        setSuccess(false);
        setCurrentActivity("Initializing...");
        resetProgress();
        try {
            const service = new ProvisioningService(state.webPartContext.spHttpClient as SPHttpClient, state.webPartContext.pageContext.web.absoluteUrl);
            await service.ensureProvisioning({
                seedMockData,
                forceSeed,
                onProgress: handleProgress,
            });
            setSuccess(true);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.ProvisioningFailed);
        }
        finally {
            setIsProvisioning(false);
        }
    };
    const stackTokens: IStackTokens = { childrenGap: 16 };
    const getStatPillClass = (tone: "neutral" | "success" | "warning") => `${styles.statPill} ${tone === "success"
        ? styles.statSuccess
        : tone === "warning"
            ? styles.statWarning
            : styles.statNeutral}`;
    const progressSummary = React.useMemo(() => {
        const totalLists = progress.lists.length;
        const doneLists = progress.lists.filter((list) => list.listDone).length;
        const doneViews = progress.lists.filter((list) => list.viewDone).length;
        const totalFields = progress.lists.reduce((sum, list) => sum + list.fields.length, 0);
        const doneFields = progress.lists.reduce((sum, list) => sum + list.fields.filter((field) => field.done).length, 0);
        const errorCount = progress.lists.filter((list) => list.error).length +
            progress.lists.reduce((sum, list) => sum + list.fields.filter((field) => field.error).length, 0);
        const overallTotal = totalFields + totalLists + totalLists + 1;
        const overallDone = doneFields + doneLists + doneViews + (progress.settingsDone ? 1 : 0);
        return {
            totalLists,
            doneLists,
            doneViews,
            totalFields,
            doneFields,
            errorCount,
            overallPercent: overallTotal === 0 ? 0 : Math.min(1, overallDone / overallTotal),
        };
    }, [progress]);
    return (<Stack tokens={stackTokens} className={styles.root}>
      <div className={styles.header}>
        <Icon iconName="DatabaseSync" className={styles.headerIcon}/>
        <Stack>
          <Text variant="xLarge" className={styles.headerTitle}>
            {strings.ProvisioningTitle}
          </Text>
          <Text className={styles.headerSubtitle}>
            {strings.ProvisioningSubtitle}
          </Text>
        </Stack>
      </div>

      <Stack className={styles.card} tokens={{ childrenGap: 12 }}>
        <Text>{strings.ProvisioningIntro}</Text>

        <Stack horizontal tokens={{ childrenGap: 16 }}>
          <Stack tokens={{ childrenGap: 6 }} className={styles.introColumn}>
            <Text variant="mediumPlus" className={styles.headingMedium}>
              {strings.ProvisioningWhatItDoesTitle}
            </Text>
            <Text>- {strings.ProvisioningBulletCreateLists}</Text>
            <Text>- {strings.ProvisioningBulletEnsureSettings}</Text>
            <Text>- {strings.ProvisioningBulletMockData}</Text>
          </Stack>
          <Stack tokens={{ childrenGap: 6 }}>
            <Text variant="mediumPlus" className={styles.headingMedium}>
              {strings.ProvisioningRequirementsTitle}
            </Text>
            <Text>- {strings.ProvisioningRequirementManageLists}</Text>
            <Text>- {strings.ProvisioningRequirementSitePermissions}</Text>
          </Stack>
        </Stack>
        <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
          <Icon iconName="Info" className={styles.infoIcon}/>
          <Text variant="small" className={styles.mutedText}>
            {strings.ProvisioningInfoNote}
          </Text>
        </Stack>
      </Stack>

      <Stack horizontal tokens={{ childrenGap: 16 }}>
        <Stack className={styles.actionCard} tokens={{ childrenGap: 12 }} grow>
          <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
            <Icon iconName="Database"/>
            <Text variant="mediumPlus">
              {strings.ProvisioningProvisionListsTitle}
            </Text>
          </Stack>
          <Text variant="small">
            {strings.ProvisioningProvisionListsDescription}
          </Text>
          <PrimaryButton text={isProvisioning
            ? strings.ProvisioningInProgressLabel
            : strings.ProvisioningProvisionListsButton} onClick={() => handleProvision(false)} disabled={isProvisioning} iconProps={{ iconName: "DatabaseSync" }}/>
        </Stack>

        <Stack className={styles.actionCard} tokens={{ childrenGap: 12 }} grow>
          <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
            <Icon iconName="TestBeaker"/>
            <Text variant="mediumPlus">
              {strings.ProvisioningSeedMockTitle}
            </Text>
          </Stack>
          <Text variant="small">{strings.ProvisioningSeedMockDescription}</Text>
          <PrimaryButton text={isProvisioning
            ? strings.ProvisioningInProgressLabel
            : strings.ProvisioningSeedMockButton} onClick={() => handleProvision(true)} disabled={isProvisioning} iconProps={{ iconName: "Database" }}/>
        </Stack>
      </Stack>

      <Stack horizontal tokens={{ childrenGap: 16 }} verticalAlign="center">
        <Toggle label={strings.ProvisioningForceReseedLabel} checked={forceSeed} onChange={(_, checked) => setForceSeed(Boolean(checked))} onText={strings.ToggleEnabled} offText={strings.ToggleDisabled} inlineLabel/>
        <Text variant="small" className={styles.mutedText}>
          {strings.ProvisioningForceReseedHelp}
        </Text>
      </Stack>

      <Stack className={styles.card} tokens={{ childrenGap: 12 }}>
        <Stack horizontal verticalAlign="center" horizontalAlign="space-between">
          <Stack tokens={{ childrenGap: 6 }}>
            <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
              <Icon iconName="Checklist"/>
              <Text variant="mediumPlus">
                {strings.ProvisioningChecklistTitle}
              </Text>
              {isProvisioning && (<Stack horizontal verticalAlign="center" tokens={{ childrenGap: 6 }}>
                  {currentActivity && (<Text variant="small" className={`${styles.mutedText} ${styles.italicText}`}>
                      {currentActivity}
                    </Text>)}
                  {!currentActivity && (<Text variant="small" className={styles.mutedText}>
                      {strings.ProvisioningChecklistRunning}
                    </Text>)}
                </Stack>)}
            </Stack>
            <ProgressIndicator label={strings.ProvisioningChecklistOverall} percentComplete={progressSummary.overallPercent} className={styles.progressIndicator}/>
          </Stack>
        </Stack>

        <Stack horizontal tokens={{ childrenGap: 12 }} className={styles.statWrap}>
          <div className={getStatPillClass("neutral")}>
            <Icon iconName="ViewList"/>
            <span>
              {strings.ProvisioningStatListsLabel} {progressSummary.doneLists}/
              {progressSummary.totalLists}
            </span>
          </div>
          <div className={getStatPillClass("neutral")}>
            <Icon iconName="BulletedList"/>
            <span>
              {strings.ProvisioningStatFieldsLabel} {progressSummary.doneFields}
              /{progressSummary.totalFields}
            </span>
          </div>
          <div className={getStatPillClass("neutral")}>
            <Icon iconName="View"/>
            <span>
              {strings.ProvisioningStatViewsLabel} {progressSummary.doneViews}/
              {progressSummary.totalLists}
            </span>
          </div>
          <div className={getStatPillClass(progressSummary.errorCount > 0 ? "warning" : "success")}>
            <Icon iconName={progressSummary.errorCount > 0 ? "ErrorBadge" : "Completed"}/>
            <span>
              {progressSummary.errorCount > 0
            ? `${progressSummary.errorCount} ${strings.ProvisioningStatIssues}`
            : strings.ProvisioningStatNoIssues}
            </span>
          </div>
        </Stack>

        <DetailsList items={checklistItems} columns={checklistColumns} selectionMode={SelectionMode.none} layoutMode={DetailsListLayoutMode.justified} compact/>

        <Separator />

        <Stack horizontal tokens={{ childrenGap: 24 }} className={styles.checklistFooter}>
          <Checkbox label={strings.ProvisioningSettingsItemCreatedLabel} checked={progress.settingsDone} disabled/>
          <Checkbox label={strings.ProvisioningMockDataSeededLabel} checked={progress.seedDone} disabled/>
        </Stack>
      </Stack>

      <Stack className={styles.actionCard} tokens={{ childrenGap: 10 }}>
        <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
          <Icon iconName="Warning" className={styles.warningIcon}/>
          <Text variant="mediumPlus">{strings.ProvisioningResetTitle}</Text>
        </Stack>
        <Text variant="small">{strings.ProvisioningResetDescription}</Text>
        <DefaultButton text={strings.ProvisioningResetButton} onClick={() => setIsResetDialogOpen(true)} disabled={isProvisioning} iconProps={{ iconName: "Delete" }} className={styles.dangerButton}/>
      </Stack>

      <Dialog hidden={!isResetDialogOpen} onDismiss={() => setIsResetDialogOpen(false)} dialogContentProps={{
            type: DialogType.normal,
            title: strings.ProvisioningResetTitle,
            subText: strings.ProvisioningResetConfirm,
        }} modalProps={{
            isBlocking: true,
        }}>
        <DialogFooter>
          <PrimaryButton text="Reset Application" onClick={async () => {
            setIsResetDialogOpen(false);
            setIsProvisioning(true);
            resetProgress();
            setError(null);
            setSuccess(false);
            if (!state.webPartContext) {
                setError(strings.ProvisioningContextMissing);
                setIsProvisioning(false);
                return;
            }
            try {
                if (!canAccessSettings()) {
                    setError(strings.ProvisioningPermissionResetError);
                    setIsProvisioning(false);
                    return;
                }
                const service = new ProvisioningService(state.webPartContext.spHttpClient as SPHttpClient, state.webPartContext.pageContext.web.absoluteUrl);
                await service.resetApplication("I UNDERSTAND THIS IS DESTRUCTIVE", handleProgress);
                setSuccess(true);
            }
            catch (e) {
                setError(strings.ProvisioningResetFailed);
            }
            finally {
                setIsProvisioning(false);
            }
        }} styles={{
            root: { backgroundColor: "#d13438", borderColor: "#d13438" },
        }}/>
          <DefaultButton text="Cancel" onClick={() => setIsResetDialogOpen(false)}/>
        </DialogFooter>
      </Dialog>

      {error && (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>)}

      {success && (<MessageBar messageBarType={MessageBarType.success}>
          {strings.ProvisioningSuccessMessage}
        </MessageBar>)}
    </Stack>);
};
