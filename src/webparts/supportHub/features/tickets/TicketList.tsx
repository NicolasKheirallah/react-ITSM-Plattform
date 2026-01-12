import * as React from "react";
import { Stack, SearchBox, Dropdown, IDropdownOption, Text, Link, Persona, PersonaSize, IconButton, MessageBar, MessageBarType, Icon, TooltipHost, } from "@fluentui/react";
import { useAppContext, useDataProvider, useCurrentUser, useAssignmentGroups, useConfig, useWebPartContext, } from "../../state/AppContext";
import { ITicket, ITicketFilter, TicketStatus, TicketPriority, TicketType, IPagedResult, SlaStatus, } from "../../data/models";
import { EmptyState, ListShimmer, NoResultsState, } from "../../components/common";
import { DateUtils } from "../../utils/DateUtils";
import { SlaCalculator } from "../../utils/SlaCalculator";
import * as strings from "SupportHubWebPartStrings";
import { LivePersona } from "@pnp/spfx-controls-react/lib/LivePersona";
import styles from "./TicketList.module.scss";
export interface ITicketListProps {
    viewMode: "my" | "assigned" | "team";
    ticketType?: TicketType;
}
const priorityColors: Record<TicketPriority, string> = {
    [TicketPriority.Critical]: "#d13438",
    [TicketPriority.High]: "#ff8c00",
    [TicketPriority.Medium]: "#ffb900",
    [TicketPriority.Low]: "#8a8886",
};
const statusConfig: Record<TicketStatus, {
    label: string;
    color: string;
    bg: string;
}> = {
    [TicketStatus.New]: { label: "New", color: "#0078d4", bg: "#e8f4fd" },
    [TicketStatus.InProgress]: {
        label: "In Progress",
        color: "#8764b8",
        bg: "#f3e8ff",
    },
    [TicketStatus.OnHold]: { label: "On Hold", color: "#8a6914", bg: "#fff4ce" },
    [TicketStatus.WaitingForCustomer]: {
        label: "Waiting",
        color: "#ca5010",
        bg: "#fff3e0",
    },
    [TicketStatus.Resolved]: {
        label: "Resolved",
        color: "#107c10",
        bg: "#e8f5e9",
    },
    [TicketStatus.Closed]: { label: "Closed", color: "#605e5c", bg: "#f3f2f1" },
    [TicketStatus.Cancelled]: {
        label: "Cancelled",
        color: "#605e5c",
        bg: "#f3f2f1",
    },
};
const slaColors = {
    onTrack: "#107c10",
    warning: "#ffb900",
    breached: "#d13438",
};
export const TicketList: React.FC<ITicketListProps> = (props) => {
    const { viewMode, ticketType } = props;
    const { state, dispatch } = useAppContext();
    const dataProvider = useDataProvider();
    const currentUser = useCurrentUser();
    const assignmentGroups = useAssignmentGroups();
    const config = useConfig();
    const webPartContext = useWebPartContext();
    const [tickets, setTickets] = React.useState<ITicket[]>([]);
    const [totalCount, setTotalCount] = React.useState(0);
    const [hasMore, setHasMore] = React.useState(false);
    const [nextPageToken, setNextPageToken] = React.useState<string | undefined>();
    const [isLoading, setIsLoading] = React.useState(true);
    const [isLoadingMore, setIsLoadingMore] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [assigningTicketId, setAssigningTicketId] = React.useState<string | null>(null);
    const [hoveredTicketId, setHoveredTicketId] = React.useState<string | null>(null);
    const [slaResults, setSlaResults] = React.useState<Map<string, ReturnType<SlaCalculator["calculateSla"]>>>(new Map());
    const [searchText, setSearchText] = React.useState("");
    const [debouncedSearchText, setDebouncedSearchText] = React.useState("");
    const [filtersInitialized, setFiltersInitialized] = React.useState(false);
    const [activeFilter, setActiveFilter] = React.useState<"all" | "open" | "waiting" | "resolved">("all");
    const [statusFilter, setStatusFilter] = React.useState<TicketStatus[]>([]);
    const [priorityFilter, setPriorityFilter] = React.useState<TicketPriority[]>([]);
    const [assignmentGroupFilter, setAssignmentGroupFilter] = React.useState<string>("");
    const [filterCounts, setFilterCounts] = React.useState({
        all: 0,
        open: 0,
        waiting: 0,
        resolved: 0,
    });
    const slaCalculator = React.useMemo(() => {
        return new SlaCalculator(config.businessHours);
    }, [config.businessHours]);
    const webUrl = webPartContext?.pageContext.web.absoluteUrl || "";
    const getUserPhotoUrl = React.useCallback((email?: string): string | undefined => {
        if (!email || !webUrl)
            return undefined;
        return `${webUrl}/_layouts/15/userphoto.aspx?size=M&accountname=${encodeURIComponent(email)}`;
    }, [webUrl]);
    React.useEffect(() => {
        if (filtersInitialized)
            return;
        const persisted = state.ticketFilters || {};
        setSearchText(persisted.searchText || "");
        setStatusFilter((persisted.status || []) as TicketStatus[]);
        setPriorityFilter((persisted.priority || []) as TicketPriority[]);
        setAssignmentGroupFilter(persisted.assignmentGroupId || "");
        setFiltersInitialized(true);
    }, [filtersInitialized, state.ticketFilters]);
    React.useEffect(() => {
        if (!filtersInitialized)
            return;
        dispatch({
            type: "SET_TICKET_FILTERS",
            filters: {
                searchText,
                status: statusFilter,
                priority: priorityFilter,
                assignmentGroupId: assignmentGroupFilter || undefined,
            },
        });
    }, [
        filtersInitialized,
        searchText,
        statusFilter,
        priorityFilter,
        assignmentGroupFilter,
        dispatch,
    ]);
    React.useEffect(() => {
        const handle = window.setTimeout(() => {
            setDebouncedSearchText(searchText);
        }, 300);
        return () => window.clearTimeout(handle);
    }, [searchText]);
    const applyFilter = React.useCallback((filter: "all" | "open" | "waiting" | "resolved") => {
        setActiveFilter(filter);
        if (filter === "all") {
            setStatusFilter([]);
        }
        else if (filter === "waiting") {
            setStatusFilter([TicketStatus.WaitingForCustomer]);
        }
        else if (filter === "resolved") {
            setStatusFilter([TicketStatus.Resolved, TicketStatus.Closed]);
        }
        else {
            setStatusFilter([
                TicketStatus.New,
                TicketStatus.InProgress,
                TicketStatus.OnHold,
                TicketStatus.WaitingForCustomer,
            ]);
        }
    }, []);
    React.useEffect(() => {
        const counts = { all: tickets.length, open: 0, waiting: 0, resolved: 0 };
        tickets.forEach((t) => {
            if ([
                TicketStatus.New,
                TicketStatus.InProgress,
                TicketStatus.OnHold,
                TicketStatus.WaitingForCustomer,
            ].includes(t.status)) {
                counts.open++;
            }
            if (t.status === TicketStatus.WaitingForCustomer) {
                counts.waiting++;
            }
            if ([TicketStatus.Resolved, TicketStatus.Closed].includes(t.status)) {
                counts.resolved++;
            }
        });
        counts.all = totalCount || tickets.length;
        setFilterCounts(counts);
    }, [tickets, totalCount]);
    const loadTickets = React.useCallback(async (append: boolean = false): Promise<void> => {
        if (!dataProvider)
            return;
        if (append) {
            setIsLoadingMore(true);
        }
        else {
            setIsLoading(true);
            setError(null);
        }
        try {
            const filter: ITicketFilter = {
                searchText: debouncedSearchText || undefined,
                status: statusFilter.length > 0 ? statusFilter : undefined,
                priority: priorityFilter.length > 0 ? priorityFilter : undefined,
                assignmentGroupId: assignmentGroupFilter || undefined,
                type: ticketType ? [ticketType] : undefined,
            };
            const options = {
                pageSize: 25,
                pageToken: append ? nextPageToken : undefined,
                orderBy: "createdOn",
                orderDirection: "desc" as const,
            };
            let result: {
                success: boolean;
                data?: IPagedResult<ITicket>;
                error?: {
                    message: string;
                };
            };
            if (viewMode === "my") {
                if (!currentUser?.id) {
                    throw new Error(strings.TicketListErrorNoUser);
                }
                result = await dataProvider.getTickets({ ...filter, requesterId: currentUser.id }, options);
            }
            else if (viewMode === "assigned") {
                if (!currentUser?.id) {
                    throw new Error(strings.TicketListErrorNoUser);
                }
                result = await dataProvider.getTickets({ ...filter, assignedToId: currentUser.id }, options);
            }
            else {
                const groupIds = currentUser?.assignmentGroupIds || [];
                result = await dataProvider.getTeamQueue(groupIds, filter, options);
            }
            if (!result.success) {
                throw new Error(result.error?.message || strings.TicketListErrorLoad);
            }
            const { items, totalCount: total, hasMore: more, nextPageToken: token, } = result.data!;
            const newSlaResults = new Map<string, ReturnType<SlaCalculator["calculateSla"]>>();
            items.forEach((ticket) => {
                newSlaResults.set(ticket.id, slaCalculator.calculateSla(ticket));
            });
            if (append) {
                setTickets((prev) => [...prev, ...items]);
                setSlaResults((prev) => {
                    const merged = new Map(prev);
                    newSlaResults.forEach((v, k) => merged.set(k, v));
                    return merged;
                });
            }
            else {
                setTickets(items);
                setSlaResults(newSlaResults);
            }
            setTotalCount(total);
            setHasMore(more);
            setNextPageToken(token);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.TicketListErrorGeneric);
        }
        finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, [
        dataProvider,
        viewMode,
        currentUser,
        debouncedSearchText,
        statusFilter,
        priorityFilter,
        assignmentGroupFilter,
        nextPageToken,
        slaCalculator,
    ]);
    React.useEffect(() => {
        if (!dataProvider)
            return;
        loadTickets();
    }, [
        dataProvider,
        viewMode,
        debouncedSearchText,
        statusFilter,
        priorityFilter,
        assignmentGroupFilter,
    ]);
    React.useEffect(() => {
        const handleRefresh = (): void => {
            loadTickets();
        };
        window.addEventListener("supporthub:refresh", handleRefresh);
        return () => window.removeEventListener("supporthub:refresh", handleRefresh);
    }, [loadTickets]);
    const handleRowClick = React.useCallback((item: ITicket): void => {
        dispatch({ type: "SELECT_TICKET", ticketId: item.id });
    }, [dispatch]);
    const handleAssignToMe = React.useCallback(async (ticket: ITicket): Promise<void> => {
        if (!dataProvider || !currentUser?.id)
            return;
        setAssigningTicketId(ticket.id);
        try {
            const result = await dataProvider.updateTicket(ticket.id, {
                assignedToId: currentUser.id,
                activityEntry: {
                    id: `assignee-${Date.now()}`,
                    type: "assignment",
                    title: strings.TicketActivityAssignedToMe,
                    timestamp: new Date().toISOString(),
                    author: {
                        id: currentUser.id,
                        displayName: currentUser.displayName,
                        email: currentUser.email,
                    },
                },
            });
            if (!result.success) {
                throw new Error(result.error?.message || strings.TicketListErrorAssign);
            }
            await loadTickets(false);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.TicketListErrorAssign);
        }
        finally {
            setAssigningTicketId(null);
        }
    }, [dataProvider, currentUser, loadTickets]);
    const renderUserPersona = React.useCallback((user?: ITicket["requester"], compact: boolean = false): JSX.Element => {
        if (!user) {
            return <span className={styles.unassigned}>{strings.Unassigned}</span>;
        }
        const persona = (<Persona text={user.displayName} size={compact ? PersonaSize.size24 : PersonaSize.size32} imageUrl={user.avatarUrl || getUserPhotoUrl(user.email)} hidePersonaDetails={compact}/>);
        if (webPartContext?.serviceScope && user.email) {
            return (<LivePersona serviceScope={webPartContext.serviceScope as never} upn={user.email} template={persona}/>);
        }
        return persona;
    }, [getUserPhotoUrl, webPartContext]);
    const getSlaInfo = React.useCallback((ticket: ITicket) => {
        const sla = slaResults.get(ticket.id);
        if (!sla)
            return null;
        const { resolutionStatus, resolutionTimeRemaining } = sla;
        let color = slaColors.onTrack;
        let icon = "Clock";
        if (resolutionStatus === SlaStatus.Breached) {
            color = slaColors.breached;
            icon = "Warning";
        }
        else if (resolutionStatus === SlaStatus.AtRisk) {
            color = slaColors.warning;
            icon = "Clock";
        }
        const formattedTime = resolutionTimeRemaining !== undefined
            ? SlaCalculator.formatTimeRemaining(resolutionTimeRemaining)
            : "";
        return {
            color,
            icon,
            timeRemaining: formattedTime,
            status: resolutionStatus,
        };
    }, [slaResults]);
    const priorityOptions: IDropdownOption[] = [
        { key: "", text: strings.TicketListAllPriorities },
        { key: TicketPriority.Critical, text: strings.PriorityCritical },
        { key: TicketPriority.High, text: strings.PriorityHigh },
        { key: TicketPriority.Medium, text: strings.PriorityMedium },
        { key: TicketPriority.Low, text: strings.PriorityLow },
    ];
    const groupOptions: IDropdownOption[] = [
        { key: "", text: strings.TicketListAllGroups },
        ...assignmentGroups.map((g) => ({ key: g.id, text: g.name })),
    ];
    if (isLoading && tickets.length === 0) {
        return <ListShimmer rowCount={10} columns={7}/>;
    }
    if (error) {
        return (<MessageBar messageBarType={MessageBarType.error} isMultiline={false} onDismiss={() => setError(null)} dismissButtonAriaLabel={strings.Close}>
        {error}
        <IconButton iconProps={{ iconName: "Refresh" }} title={strings.TicketListRetryLabel} onClick={() => loadTickets()}/>
      </MessageBar>);
    }
    if (viewMode === "team" &&
        !isLoading &&
        (currentUser?.assignmentGroupIds || []).length === 0) {
        return (<EmptyState iconName="Group" title={strings.TicketListNoGroupsTitle} description={strings.TicketListNoGroupsDescription}/>);
    }
    return (<div className={styles.container}>
      
      <div className={styles.filterTabs}>
        <button className={`${styles.filterTab} ${activeFilter === "all" ? styles.filterTabActive : ""}`} onClick={() => applyFilter("all")}>
          All
          <span className={styles.filterCount}>{filterCounts.all}</span>
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "open" ? styles.filterTabActive : ""}`} onClick={() => applyFilter("open")}>
          Open
          <span className={styles.filterCount}>{filterCounts.open}</span>
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "waiting" ? styles.filterTabActive : ""}`} onClick={() => applyFilter("waiting")}>
          Waiting
          <span className={styles.filterCount}>{filterCounts.waiting}</span>
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "resolved" ? styles.filterTabActive : ""}`} onClick={() => applyFilter("resolved")}>
          Resolved
          <span className={styles.filterCount}>{filterCounts.resolved}</span>
        </button>
      </div>

      
      <div className={styles.searchRow}>
        <div className={styles.searchWrapper}>
          <Icon iconName="Search" className={styles.searchIcon}/>
          <SearchBox placeholder={strings.Search} value={searchText} onChange={(_, value) => setSearchText(value || "")} onClear={() => setSearchText("")} className={styles.searchBox} aria-label={strings.TicketListSearchAria}/>
        </div>

        {viewMode !== "my" && (<Stack horizontal tokens={{ childrenGap: 8 }}>
            <Dropdown placeholder={strings.TicketListPriorityPlaceholder} selectedKey={priorityFilter[0] || ""} options={priorityOptions} onChange={(_, option) => setPriorityFilter(option?.key ? [option.key as TicketPriority] : [])} className={styles.filterDropdown}/>
            <Dropdown placeholder={strings.TicketListAssignmentGroupPlaceholder} selectedKey={assignmentGroupFilter} options={groupOptions} onChange={(_, option) => setAssignmentGroupFilter((option?.key as string) || "")} className={styles.filterDropdown}/>
          </Stack>)}

        <Text variant="small" className={styles.ticketCount}>
          {totalCount}{" "}
          {totalCount === 1
            ? strings.TicketCountSingle
            : strings.TicketCountPlural}
        </Text>
      </div>

      
      <div className={styles.ticketList}>
        {tickets.length === 0 ? (searchText || statusFilter.length > 0 || priorityFilter.length > 0 ? (<NoResultsState searchText={searchText} onClearFilters={() => {
                setSearchText("");
                setStatusFilter([]);
                setPriorityFilter([]);
                setAssignmentGroupFilter("");
            }}/>) : (<EmptyState iconName="Ticket" title={strings.NoTickets} description={strings.NoTicketsAction} actionLabel={strings.NewTicket} onAction={() => dispatch({ type: "OPEN_PANEL", mode: "create" })}/>)) : (<>
            {tickets.map((ticket) => {
                const slaInfo = getSlaInfo(ticket);
                const isHovered = hoveredTicketId === ticket.id;
                const statusStyle = statusConfig[ticket.status] || {
                    label: ticket.status || "Unknown",
                    color: "#605e5c",
                    bg: "#f3f2f1",
                };
                const priorityColor = priorityColors[ticket.priority] || "#8a8886";
                const isIncident = ticket.type === TicketType.Incident;
                return (<div key={ticket.id} className={`${styles.ticketRow} ${isHovered ? styles.ticketRowHovered : ""}`} onClick={() => handleRowClick(ticket)} onMouseEnter={() => setHoveredTicketId(ticket.id)} onMouseLeave={() => setHoveredTicketId(null)} style={{
                        ["--priority-color" as string]: priorityColor,
                    } as React.CSSProperties}>
                  
                  <div className={styles.priorityBar}/>

                  
                  <div className={styles.ticketContent}>
                    
                    <div className={styles.ticketHeader}>
                      <div className={styles.ticketIdSection}>
                        <Icon iconName={isIncident ? "Ticket" : "ClipboardList"} className={styles.typeIcon} title={isIncident ? "Incident" : "Request"}/>
                        <Link className={styles.ticketId} onClick={(e) => {
                        e.stopPropagation();
                        handleRowClick(ticket);
                    }}>
                          {ticket.ticketNumber}
                        </Link>
                      </div>
                      <h3 className={styles.ticketSubject}>{ticket.subject}</h3>
                      {config.enableSlaBadges && slaInfo && (<TooltipHost content={`SLA: ${slaInfo.timeRemaining}`}>
                          <div className={styles.slaBadge} style={{ color: slaInfo.color }}>
                            <Icon iconName={slaInfo.icon}/>
                            <span>{slaInfo.timeRemaining}</span>
                          </div>
                        </TooltipHost>)}
                    </div>

                    
                    <div className={styles.ticketMeta}>
                      <span className={styles.statusBadge} style={{
                        color: statusStyle.color,
                        backgroundColor: statusStyle.bg,
                    }}>
                        {statusStyle.label}
                      </span>
                      <div className={styles.requester}>
                        {renderUserPersona(ticket.requester, true)}
                      </div>
                      <span className={styles.createdDate}>
                        {DateUtils.formatDate(ticket.createdOn, {
                        relative: true,
                    })}
                      </span>
                    </div>
                  </div>

                  
                  <div className={`${styles.hoverActions} ${isHovered ? styles.visible : ""}`}>
                    <TooltipHost content="View details">
                      <IconButton iconProps={{ iconName: "View" }} className={styles.actionBtn} onClick={(e) => {
                        e.stopPropagation();
                        handleRowClick(ticket);
                    }}/>
                    </TooltipHost>
                    <TooltipHost content="Reply">
                      <IconButton iconProps={{ iconName: "Reply" }} className={styles.actionBtn} onClick={(e) => {
                        e.stopPropagation();
                        handleRowClick(ticket);
                    }}/>
                    </TooltipHost>
                    {viewMode === "team" &&
                        currentUser?.id &&
                        ticket.assignedToId !== currentUser.id && (<TooltipHost content={strings.TicketListAssignToMeLabel}>
                          <IconButton iconProps={{ iconName: "UserFollowed" }} className={styles.actionBtn} onClick={(e) => {
                            e.stopPropagation();
                            handleAssignToMe(ticket);
                        }} disabled={assigningTicketId === ticket.id}/>
                        </TooltipHost>)}
                  </div>
                </div>);
            })}

            {hasMore && (<div className={styles.loadMore}>
                <button className={styles.loadMoreBtn} onClick={() => loadTickets(true)} disabled={isLoadingMore}>
                  {isLoadingMore ? "Loading..." : "Load more tickets"}
                  <Icon iconName="ChevronDown"/>
                </button>
              </div>)}
          </>)}
      </div>
    </div>);
};
export default TicketList;
