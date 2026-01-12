import * as React from "react";
import { DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, Stack, SearchBox, Dropdown, IDropdownOption, Text, Persona, PersonaSize, Pivot, PivotItem, Calendar, MessageBar, MessageBarType, Selection, Icon, TooltipHost, PrimaryButton, DefaultButton, IconButton, Dialog, DialogType, DialogFooter, ComboBox, IContextualMenuProps, } from "@fluentui/react";
import { StandardChangeCatalog } from "./StandardChangeCatalog";
import { CABWorkbench } from "./CABWorkbench";
import { useAppContext, useDataProvider, useAssignmentGroups, useWebPartContext, } from "../../state/AppContext";
import { LivePersona } from "@pnp/spfx-controls-react/lib/LivePersona";
import { IChangeRequest, IChangeFilter, ChangeStatus, ChangeType, RiskLevel, IChangeConflict, } from "../../data/models";
import { StatusBadge, EmptyState, ListShimmer, NoResultsState, } from "../../components/common";
import { DateUtils } from "../../utils/DateUtils";
import { ChangeConflictDetector } from "../../utils/ChangeConflictDetector";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ChangeList.module.scss";
import { ICABMeeting } from "../../data/models";
const typeIcons: Record<ChangeType, string> = {
    [ChangeType.Normal]: "Switch",
    [ChangeType.Standard]: "Shield",
    [ChangeType.Emergency]: "AlertSolid",
};
const riskIcons: Record<RiskLevel, string> = {
    [RiskLevel.Low]: "CheckMark",
    [RiskLevel.Medium]: "Warning",
    [RiskLevel.High]: "Warning12",
};
const statusIcons: Record<string, string> = {
    [ChangeStatus.New]: "Edit",
    [ChangeStatus.Assess]: "Lightbulb",
    [ChangeStatus.Authorize]: "Clock",
    [ChangeStatus.Scheduled]: "Calendar",
    [ChangeStatus.Implement]: "Play",
    [ChangeStatus.Review]: "ComplianceAudit",
    [ChangeStatus.Closed]: "Completed",
    [ChangeStatus.Cancelled]: "Cancel",
};
const getTypeClassName = (type: ChangeType): string => {
    const map: Record<ChangeType, string> = {
        [ChangeType.Normal]: styles.normal,
        [ChangeType.Standard]: styles.standard,
        [ChangeType.Emergency]: styles.emergency,
    };
    return map[type] || styles.normal;
};
const getRiskClassName = (risk: RiskLevel): string => {
    const map: Record<RiskLevel, string> = {
        [RiskLevel.Low]: styles.low,
        [RiskLevel.Medium]: styles.medium,
        [RiskLevel.High]: styles.high,
    };
    return map[risk] || styles.medium;
};
const getStatusClassName = (status: ChangeStatus): string => {
    const map: Record<string, string> = {
        [ChangeStatus.New]: styles.draft,
        [ChangeStatus.Assess]: styles.draft,
        [ChangeStatus.Authorize]: styles.pendingApproval,
        [ChangeStatus.Scheduled]: styles.scheduled,
        [ChangeStatus.Implement]: styles.inProgress,
        [ChangeStatus.Review]: styles.inProgress,
        [ChangeStatus.Closed]: styles.completed,
        [ChangeStatus.Cancelled]: styles.cancelled,
    };
    return map[status] || styles.draft;
};
const getRiskLabel = (risk: RiskLevel): string => {
    const map: Record<RiskLevel, string> = {
        [RiskLevel.Low]: "Low",
        [RiskLevel.Medium]: "Medium",
        [RiskLevel.High]: "High",
    };
    return map[risk] || "Medium";
};
const getStatusLabel = (status: ChangeStatus): string => {
    const map: Record<string, string> = {
        [ChangeStatus.New]: "Draft",
        [ChangeStatus.Assess]: "Assess",
        [ChangeStatus.Authorize]: "Pending Approval",
        [ChangeStatus.Scheduled]: "Scheduled",
        [ChangeStatus.Implement]: "In Progress",
        [ChangeStatus.Review]: "Review",
        [ChangeStatus.Closed]: "Completed",
        [ChangeStatus.Cancelled]: "Cancelled",
    };
    return map[status] || status;
};
const ChangeListActions: React.FC<{
    change: IChangeRequest;
    onAddToCAB: () => void;
}> = ({ change, onAddToCAB }) => {
    const menuProps: IContextualMenuProps = React.useMemo(() => ({
        items: [
            {
                key: "view",
                text: "View Details",
                iconProps: { iconName: "View" },
            },
            {
                key: "edit",
                text: "Edit Change",
                iconProps: { iconName: "Edit" },
            },
            {
                key: "divider",
                itemType: 1,
            },
            {
                key: "addToCab",
                text: "Add to CAB Agenda",
                iconProps: { iconName: "AddEvent" },
                disabled: change.status !== ChangeStatus.Authorize,
                onClick: onAddToCAB,
            },
        ],
    }), [change.status, onAddToCAB]);
    return (<div className={styles.rowActions}>
      <IconButton iconProps={{ iconName: "MoreVertical" }} menuProps={menuProps} className={styles.moreButton} ariaLabel="More actions"/>
    </div>);
};
export const ChangeList: React.FC = () => {
    const { dispatch } = useAppContext();
    const dataProvider = useDataProvider();
    const assignmentGroups = useAssignmentGroups();
    const webPartContext = useWebPartContext();
    const webUrl = webPartContext?.pageContext.web.absoluteUrl || "";
    if (!dataProvider) {
        return <ListShimmer rowCount={5} columns={6}/>;
    }
    const getUserPhotoUrl = React.useCallback((email?: string): string | undefined => {
        if (!email || !webUrl)
            return undefined;
        return `${webUrl}/_layouts/15/userphoto.aspx?size=M&accountname=${encodeURIComponent(email)}`;
    }, [webUrl]);
    const renderUserPersona = React.useCallback((user?: IChangeRequest["requester"]): JSX.Element => {
        if (!user) {
            return (<Text className={styles.personaEmpty}>{strings.Unassigned}</Text>);
        }
        const persona = (<Persona text={user.displayName} secondaryText={user.email} size={PersonaSize.size24} imageUrl={user.avatarUrl || getUserPhotoUrl(user.email)} hidePersonaDetails={false} className={styles.requesterPersona}/>);
        if (webPartContext?.serviceScope && user.email) {
            const scope = webPartContext.serviceScope as any;
            return (<LivePersona serviceScope={scope} upn={user.email} template={persona}/>);
        }
        return persona;
    }, [getUserPhotoUrl, webPartContext]);
    const [changes, setChanges] = React.useState<IChangeRequest[]>([]);
    const [totalCount, setTotalCount] = React.useState(0);
    const [hasMore, setHasMore] = React.useState(false);
    const [nextPageToken, setNextPageToken] = React.useState<string | undefined>();
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [conflicts, setConflicts] = React.useState<Map<string, IChangeConflict[]>>(new Map());
    const [viewMode, setViewMode] = React.useState<"list" | "calendar">("list");
    const [showCatalog, setShowCatalog] = React.useState(false);
    const [showCAB, setShowCAB] = React.useState(false);
    const [calendarDate, setCalendarDate] = React.useState(new Date());
    const [isCABDialogVisible, setIsCABDialogVisible] = React.useState(false);
    const [selectedChangeForCAB, setSelectedChangeForCAB] = React.useState<IChangeRequest | null>(null);
    const [availableMeetings, setAvailableMeetings] = React.useState<ICABMeeting[]>([]);
    const [selectedMeetingId, setSelectedMeetingId] = React.useState<string | undefined>(undefined);
    React.useEffect(() => {
        if (isCABDialogVisible && dataProvider) {
            const start = new Date();
            const end = DateUtils.addMonths(start, 3);
            dataProvider.getCABMeetings(start, end).then((res) => {
                if (res.success && res.data) {
                    setAvailableMeetings(res.data.filter((m) => m.status === "scheduled"));
                }
            });
        }
    }, [isCABDialogVisible, dataProvider]);
    const [searchText, setSearchText] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState<ChangeStatus[]>([]);
    const [typeFilter, setTypeFilter] = React.useState<ChangeType[]>([]);
    const conflictDetector = React.useMemo(() => new ChangeConflictDetector(), []);
    const selection = React.useMemo(() => new Selection({
        onSelectionChanged: () => {
            const selected = selection.getSelection()[0] as IChangeRequest;
            if (selected) {
                dispatch({ type: "SELECT_CHANGE", changeId: selected.id });
            }
        },
    }), [dispatch]);
    const loadChanges = React.useCallback(async (append: boolean = false): Promise<void> => {
        if (!dataProvider)
            return;
        setIsLoading(!append);
        setError(null);
        try {
            const filter: IChangeFilter = {
                searchText: searchText || undefined,
                status: statusFilter.length > 0 ? statusFilter : undefined,
                type: typeFilter.length > 0 ? typeFilter : undefined,
            };
            const options = {
                pageSize: 25,
                pageToken: append ? nextPageToken : undefined,
                orderBy: "plannedStartDate",
                orderDirection: "desc" as const,
            };
            const result = await dataProvider.getChangeRequests(filter, options);
            if (!result.success) {
                throw new Error(result.error?.message || "Failed to load changes");
            }
            const { items, totalCount: total, hasMore: more, nextPageToken: token, } = result.data!;
            if (append) {
                setChanges((prev) => [...prev, ...items]);
            }
            else {
                setChanges(items);
                const conflictMap = conflictDetector.findAllConflicts(items);
                setConflicts(conflictMap);
            }
            setTotalCount(total);
            setHasMore(more);
            setNextPageToken(token);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred");
        }
        finally {
            setIsLoading(false);
        }
    }, [
        dataProvider,
        searchText,
        statusFilter,
        typeFilter,
        nextPageToken,
        conflictDetector,
    ]);
    React.useEffect(() => {
        loadChanges();
    }, [searchText, statusFilter, typeFilter]);
    React.useEffect(() => {
        const handleRefresh = (): void => {
            loadChanges();
        };
        window.addEventListener("supporthub:refresh", handleRefresh);
        return () => window.removeEventListener("supporthub:refresh", handleRefresh);
    }, [loadChanges]);
    const handleRowClick = React.useCallback((item: IChangeRequest): void => {
        dispatch({ type: "SELECT_CHANGE", changeId: item.id });
    }, [dispatch]);
    const formatImplementationWindow = (startDate?: Date | string, endDate?: Date | string): {
        date: string;
        time: string;
    } | null => {
        if (!startDate)
            return null;
        const start = new Date(startDate);
        const end = endDate ? new Date(endDate) : start;
        const dateStr = start.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
        const startTime = start.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
        });
        const endTime = end.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
        });
        return {
            date: dateStr,
            time: `${startTime} → ${endTime}`,
        };
    };
    const columns: IColumn[] = React.useMemo(() => [
        {
            key: "changeNumber",
            name: strings.ChangeNumber,
            fieldName: "changeNumber",
            minWidth: 140,
            maxWidth: 180,
            isResizable: true,
            onRender: (item: IChangeRequest) => (<div className={styles.changeCell}>
            <div className={`${styles.changeTypeIcon} ${getTypeClassName(item.type)}`}>
              <Icon iconName={typeIcons[item.type]}/>
            </div>
            <div className={styles.changeInfo}>
              <span className={styles.changeNumberLink} onClick={() => handleRowClick(item)}>
                {item.changeNumber}
              </span>
            </div>
            {conflicts.has(item.id) && (<TooltipHost content={strings.ConflictDetected}>
                <Icon iconName="Warning" className={styles.conflictIcon} aria-label={strings.ConflictWarning}/>
              </TooltipHost>)}
          </div>),
        },
        {
            key: "type",
            name: strings.ChangeType,
            fieldName: "type",
            minWidth: 100,
            maxWidth: 120,
            onRender: (item: IChangeRequest) => (<span className={`${styles.typeBadge} ${getTypeClassName(item.type)}`}>
            {getChangeTypeLabel(item.type)}
          </span>),
        },
        {
            key: "subject",
            name: strings.Subject,
            fieldName: "subject",
            minWidth: 200,
            maxWidth: 350,
            isResizable: true,
            onRender: (item: IChangeRequest) => (<span className={styles.subjectText}>{item.subject}</span>),
        },
        {
            key: "status",
            name: strings.Status,
            fieldName: "status",
            minWidth: 130,
            maxWidth: 150,
            onRender: (item: IChangeRequest) => (<span className={`${styles.statusBadge} ${getStatusClassName(item.status)}`}>
            <Icon iconName={statusIcons[item.status] || "CircleFill"}/>
            {getStatusLabel(item.status)}
          </span>),
        },
        {
            key: "riskLevel",
            name: strings.RiskLevel,
            fieldName: "riskLevel",
            minWidth: 90,
            maxWidth: 110,
            onRender: (item: IChangeRequest) => (<span className={`${styles.riskBadge} ${getRiskClassName(item.riskLevel)}`}>
            <Icon iconName={riskIcons[item.riskLevel]}/>
            {getRiskLabel(item.riskLevel)}
          </span>),
        },
        {
            key: "plannedWindow",
            name: strings.ImplementationWindow,
            minWidth: 160,
            maxWidth: 200,
            onRender: (item: IChangeRequest) => {
                const window = formatImplementationWindow(item.plannedStartDate, item.plannedEndDate);
                if (!window)
                    return <span className={styles.personaEmpty}>—</span>;
                return (<div className={styles.implementationWindow}>
              <span className={styles.windowDate}>{window.date}</span>
              <span className={styles.windowTime}>
                <Icon iconName="Clock"/>
                {window.time}
              </span>
            </div>);
            },
        },
        {
            key: "requester",
            name: strings.Requester,
            minWidth: 150,
            maxWidth: 200,
            onRender: (item: IChangeRequest) => renderUserPersona(item.requester),
        },
        {
            key: "actions",
            name: "",
            minWidth: 48,
            maxWidth: 48,
            onRender: (item: IChangeRequest) => (<ChangeListActions change={item} onAddToCAB={() => {
                    setSelectedChangeForCAB(item);
                    setIsCABDialogVisible(true);
                }}/>),
        },
    ], [handleRowClick, conflicts, renderUserPersona]);
    const statusOptions: IDropdownOption[] = [
        { key: "", text: strings.ChangeListAllStatuses },
        { key: ChangeStatus.New, text: strings.ChangeStatusDraft || "New" },
        { key: ChangeStatus.Assess, text: "Assess" },
        {
            key: ChangeStatus.Authorize,
            text: strings.ChangeStatusPendingApproval || "Authorize",
        },
        {
            key: ChangeStatus.Scheduled,
            text: strings.ChangeStatusScheduled || "Scheduled",
        },
        {
            key: ChangeStatus.Implement,
            text: "Implement",
        },
        { key: ChangeStatus.Review, text: "Review" },
        {
            key: ChangeStatus.Closed,
            text: strings.ChangeStatusCompleted || "Closed",
        },
        {
            key: ChangeStatus.Cancelled,
            text: strings.ChangeStatusCancelled || "Cancelled",
        },
    ];
    const typeOptions: IDropdownOption[] = [
        { key: "", text: strings.ChangeListAllTypes },
        { key: ChangeType.Standard, text: strings.ChangeTypeStandard },
        { key: ChangeType.Normal, text: strings.ChangeTypeNormal },
        { key: ChangeType.Emergency, text: strings.ChangeTypeEmergency },
    ];
    const [activeFilter, setActiveFilter] = React.useState<"all" | "pending" | "scheduled" | "closed">("all");
    const filterCounts = React.useMemo(() => {
        const counts = { all: totalCount, pending: 0, scheduled: 0, closed: 0 };
        changes.forEach((c) => {
            if ([ChangeStatus.New, ChangeStatus.Assess, ChangeStatus.Authorize].includes(c.status)) {
                counts.pending++;
            }
            if ([ChangeStatus.Scheduled, ChangeStatus.Implement].includes(c.status)) {
                counts.scheduled++;
            }
            if ([ChangeStatus.Closed, ChangeStatus.Cancelled].includes(c.status)) {
                counts.closed++;
            }
        });
        return counts;
    }, [changes, totalCount]);
    const applyFilter = React.useCallback((filter: "all" | "pending" | "scheduled" | "closed") => {
        setActiveFilter(filter);
        if (filter === "all") {
            setStatusFilter([]);
        }
        else if (filter === "pending") {
            setStatusFilter([
                ChangeStatus.New,
                ChangeStatus.Assess,
                ChangeStatus.Authorize,
            ]);
        }
        else if (filter === "scheduled") {
            setStatusFilter([ChangeStatus.Scheduled, ChangeStatus.Implement]);
        }
        else {
            setStatusFilter([ChangeStatus.Closed, ChangeStatus.Cancelled]);
        }
    }, []);
    if (isLoading && changes.length === 0) {
        return <ListShimmer rowCount={10} columns={6}/>;
    }
    if (error) {
        return (<MessageBar messageBarType={MessageBarType.error} onDismiss={() => setError(null)}>
        {error}
      </MessageBar>);
    }
    if (showCatalog) {
        return (<StandardChangeCatalog dataProvider={dataProvider} currentUser={webPartContext
                ? {
                    id: webPartContext.pageContext.user.email,
                    displayName: webPartContext.pageContext.user.displayName,
                }
                : { id: "", displayName: "" }} onTemplateSelected={(id: string) => {
                setShowCatalog(false);
                dispatch({ type: "SELECT_CHANGE", changeId: id });
            }} onCancel={() => setShowCatalog(false)}/>);
    }
    if (showCAB) {
        return (<Stack>
        <DefaultButton text="Back to Changes" iconProps={{ iconName: "Back" }} onClick={() => setShowCAB(false)} styles={{ root: { marginBottom: 10, width: 150 } }}/>
        <CABWorkbench />
      </Stack>);
    }
    return (<div className={styles.changeListRoot}>
      
      <div className={styles.filterTabs}>
        <button className={`${styles.filterTab} ${activeFilter === "all" ? styles.filterTabActive : ""}`} onClick={() => applyFilter("all")}>
          All
          <span className={styles.filterTabCount}>{filterCounts.all}</span>
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "pending" ? styles.filterTabActive : ""}`} onClick={() => applyFilter("pending")}>
          Pending
          <span className={styles.filterTabCount}>{filterCounts.pending}</span>
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "scheduled" ? styles.filterTabActive : ""}`} onClick={() => applyFilter("scheduled")}>
          Scheduled
          <span className={styles.filterTabCount}>{filterCounts.scheduled}</span>
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "closed" ? styles.filterTabActive : ""}`} onClick={() => applyFilter("closed")}>
          Closed
          <span className={styles.filterTabCount}>{filterCounts.closed}</span>
        </button>
      </div>

      
      <div className={styles.filterBar}>
        <SearchBox placeholder={strings.Search} value={searchText} onChange={(_, value) => setSearchText(value || "")} onClear={() => setSearchText("")} className={styles.searchBox} aria-label={strings.ChangeListSearchAria}/>

        <Dropdown placeholder={strings.ChangeListTypePlaceholder} selectedKey={typeFilter[0] || ""} options={typeOptions} onChange={(_, option) => setTypeFilter(option?.key ? [option.key as ChangeType] : [])} className={styles.filterDropdown} aria-label={strings.ChangeListTypeAria}/>

        <PrimaryButton text={strings.NewChange} iconProps={{ iconName: "Add" }} onClick={() => dispatch({ type: "OPEN_PANEL", mode: "create" })}/>

        <DefaultButton text="CAB Workbench" iconProps={{ iconName: "Meeting" }} onClick={() => setShowCAB(true)}/>

        <Text variant="small" className={styles.changeCount}>
          {totalCount} {totalCount === 1 ? "change" : "changes"}
        </Text>

        <Pivot selectedKey={viewMode} onLinkClick={(item) => setViewMode((item?.props.itemKey as "list" | "calendar") || "list")} className={styles.viewPivot}>
          <PivotItem headerText={strings.ChangeListViewList} itemKey="list" itemIcon="List"/>
          <PivotItem headerText={strings.ChangeCalendar} itemKey="calendar" itemIcon="Calendar"/>
        </Pivot>
      </div>

      
      <div className={styles.listContainer}>
        {viewMode === "list" ? (changes.length === 0 ? (searchText || statusFilter.length > 0 || typeFilter.length > 0 ? (<NoResultsState searchText={searchText} onClearFilters={() => {
                setSearchText("");
                setStatusFilter([]);
                setTypeFilter([]);
                setActiveFilter("all");
            }}/>) : (<EmptyState iconName="Switch" title={strings.NoChanges} description={strings.NoChangesAction} actionLabel={strings.NewChange} onAction={() => {
                dispatch({ type: "OPEN_PANEL", mode: "create" });
            }}/>)) : (<>
              {changes.map((change) => {
                const isEmergency = change.type === ChangeType.Emergency;
                const window = formatImplementationWindow(change.plannedStartDate, change.plannedEndDate);
                return (<div key={change.id} className={`${styles.changeRow} ${isEmergency ? styles.changeRowEmergency : ""}`} onClick={() => handleRowClick(change)}>
                    
                    <div className={`${styles.typeBar} ${getTypeClassName(change.type)}`}/>

                    
                    <div className={styles.changeContent}>
                      
                      <div className={styles.changeHeader}>
                        <div className={styles.changeIdSection}>
                          <div className={`${styles.changeTypeIcon} ${getTypeClassName(change.type)}`}>
                            <Icon iconName={typeIcons[change.type]}/>
                          </div>
                          <span className={styles.changeNumberLink} onClick={(e) => {
                        e.stopPropagation();
                        handleRowClick(change);
                    }}>
                            {change.changeNumber}
                          </span>
                        </div>
                        <h3 className={styles.changeSubject}>{change.subject}</h3>
                        {conflicts.has(change.id) && (<TooltipHost content={strings.ConflictDetected}>
                            <Icon iconName="Warning" className={styles.conflictIcon}/>
                          </TooltipHost>)}
                      </div>

                      
                      <div className={styles.changeMeta}>
                        <span className={`${styles.statusBadge} ${getStatusClassName(change.status)}`}>
                          <Icon iconName={statusIcons[change.status] || "CircleFill"}/>
                          {getStatusLabel(change.status)}
                        </span>
                        <span className={`${styles.riskBadge} ${getRiskClassName(change.riskLevel)}`}>
                          <Icon iconName={riskIcons[change.riskLevel]}/>
                          {getRiskLabel(change.riskLevel)}
                        </span>
                        <span className={`${styles.typeBadge} ${getTypeClassName(change.type)}`}>
                          {getChangeTypeLabel(change.type)}
                        </span>
                        {window && (<span className={styles.implementationWindow}>
                            <Icon iconName="Calendar"/>
                            {window.date} · {window.time}
                          </span>)}
                        <div className={styles.requester}>
                          {renderUserPersona(change.requester)}
                        </div>
                      </div>
                    </div>

                    
                    <div className={styles.hoverActions}>
                      <TooltipHost content="View details">
                        <IconButton iconProps={{ iconName: "View" }} className={styles.actionBtn} onClick={(e) => {
                        e.stopPropagation();
                        handleRowClick(change);
                    }}/>
                      </TooltipHost>
                      <TooltipHost content="Edit change">
                        <IconButton iconProps={{ iconName: "Edit" }} className={styles.actionBtn} onClick={(e) => {
                        e.stopPropagation();
                        handleRowClick(change);
                    }}/>
                      </TooltipHost>
                      {change.status === ChangeStatus.Authorize && (<TooltipHost content="Add to CAB Agenda">
                          <IconButton iconProps={{ iconName: "AddEvent" }} className={styles.actionBtn} onClick={(e) => {
                            e.stopPropagation();
                            setSelectedChangeForCAB(change);
                            setIsCABDialogVisible(true);
                        }}/>
                        </TooltipHost>)}
                    </div>
                  </div>);
            })}

              {hasMore && (<div className={styles.loadMore}>
                  <button className={styles.loadMoreBtn} onClick={() => loadChanges(true)} disabled={isLoading}>
                    {isLoading ? "Loading..." : "Load more changes"}
                    <Icon iconName="ChevronDown"/>
                  </button>
                </div>)}
            </>)) : (<ChangeCalendarView changes={changes} selectedDate={calendarDate} onSelectDate={setCalendarDate} onSelectChange={(change) => dispatch({ type: "SELECT_CHANGE", changeId: change.id })} conflicts={conflicts}/>)}
      </div>

      <Dialog hidden={!isCABDialogVisible} onDismiss={() => setIsCABDialogVisible(false)} dialogContentProps={{
            type: DialogType.normal,
            title: "Add to CAB Agenda",
            subText: selectedChangeForCAB
                ? `Select a CAB meeting to add change ${selectedChangeForCAB.changeNumber} to.`
                : "",
        }}>
        <ComboBox label="Select CAB Meeting" placeholder="Select a meeting..." options={availableMeetings.map((m) => ({
            key: m.id,
            text: `${m.title} - ${new Date(m.meetingDate).toLocaleDateString()}`,
        }))} selectedKey={selectedMeetingId} onChange={(e, o) => setSelectedMeetingId(o?.key as string)}/>
        <DialogFooter>
          <PrimaryButton text="Add to Agenda" disabled={!selectedMeetingId} onClick={async () => {
            if (selectedChangeForCAB && selectedMeetingId && dataProvider) {
                try {
                    await dataProvider.updateChangeRequest(selectedChangeForCAB.id, {
                        cabMeetingId: selectedMeetingId,
                    });
                    setIsCABDialogVisible(false);
                    loadChanges();
                }
                catch (error) {
                    console.error("Failed to add change to CAB meeting", error);
                }
            }
        }}/>
          <DefaultButton text="Cancel" onClick={() => setIsCABDialogVisible(false)}/>
        </DialogFooter>
      </Dialog>
    </div>);
};
interface IChangeCalendarViewProps {
    changes: IChangeRequest[];
    selectedDate: Date;
    onSelectDate: (date: Date) => void;
    onSelectChange: (change: IChangeRequest) => void;
    conflicts: Map<string, IChangeConflict[]>;
}
const ChangeCalendarView: React.FC<IChangeCalendarViewProps> = (props) => {
    const { changes, selectedDate, onSelectDate, onSelectChange, conflicts } = props;
    const changesForDate = React.useMemo(() => {
        const dateStart = DateUtils.startOfDay(selectedDate);
        const dateEnd = DateUtils.endOfDay(selectedDate);
        return changes.filter((change) => {
            if (!change.plannedStartDate)
                return false;
            const start = new Date(change.plannedStartDate);
            const end = change.plannedEndDate
                ? new Date(change.plannedEndDate)
                : start;
            return start <= dateEnd && end >= dateStart;
        });
    }, [changes, selectedDate]);
    const datesWithChanges = React.useMemo(() => {
        const dates = new Set<string>();
        changes.forEach((change) => {
            if (change.plannedStartDate) {
                const date = new Date(change.plannedStartDate);
                dates.add(date.toDateString());
            }
        });
        return dates;
    }, [changes]);
    return (<Stack horizontal tokens={{ childrenGap: 24 }} className={styles.calendarContainer}>
      <Calendar value={selectedDate} onSelectDate={(date) => date && onSelectDate(date)} showMonthPickerAsOverlay highlightSelectedMonth isDayPickerVisible calendarDayProps={{
            customDayCellRef: (element, date) => {
                if (element && date) {
                    if (datesWithChanges.has(date.toDateString())) {
                        element.classList.add(styles.calendarHighlight);
                    }
                    else {
                        element.classList.remove(styles.calendarHighlight);
                    }
                }
            },
        }}/>

      <Stack className={styles.calendarPanel}>
        <div className={styles.calendarTitle}>
          Changes for{" "}
          {selectedDate.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
        })}
        </div>

        {changesForDate.length === 0 ? (<div className={styles.calendarEmpty}>
            No changes scheduled for this date
          </div>) : (<Stack tokens={{ childrenGap: 8 }}>
            {changesForDate.map((change) => (<div key={change.id} className={`${styles.changeCard} ${conflicts.has(change.id) ? styles.changeCardConflict : ""} ${change.type === ChangeType.Emergency
                    ? styles.changeCardConflict
                    : ""}`} onClick={() => onSelectChange(change)}>
                <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 12 }}>
                  <div className={`${styles.changeTypeIcon} ${getTypeClassName(change.type)}`}>
                    <Icon iconName={typeIcons[change.type]}/>
                  </div>
                  <div className={styles.changeCardContent}>
                    <span className={styles.changeCardNumber}>
                      {change.changeNumber}
                    </span>
                    <span className={styles.changeCardSubject}>
                      {change.subject}
                    </span>
                  </div>
                  <span className={`${styles.statusBadge} ${getStatusClassName(change.status)}`}>
                    <Icon iconName={statusIcons[change.status] || "CircleFill"}/>
                    {getStatusLabel(change.status)}
                  </span>
                  {conflicts.has(change.id) && (<TooltipHost content="Scheduling conflict detected">
                      <Icon iconName="Warning" className={styles.conflictIcon}/>
                    </TooltipHost>)}
                </Stack>
              </div>))}
          </Stack>)}
      </Stack>
    </Stack>);
};
function getChangeTypeLabel(type: ChangeType): string {
    switch (type) {
        case ChangeType.Standard:
            return strings.ChangeTypeStandard;
        case ChangeType.Normal:
            return strings.ChangeTypeNormal;
        case ChangeType.Emergency:
            return strings.ChangeTypeEmergency;
        default:
            return type;
    }
}
export default ChangeList;
