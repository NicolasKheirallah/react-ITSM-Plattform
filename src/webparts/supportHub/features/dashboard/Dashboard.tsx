import * as React from "react";
import { Stack, Text, Spinner, SpinnerSize, MessageBar, MessageBarType, IStackTokens, Pivot, PivotItem, } from "@fluentui/react";
import { useDataProvider, useAppContext } from "../../state/AppContext";
import { ITicket, TicketPriority, TicketStatus } from "../../data/models";
import { TicketStatsService, IDashboardStats } from "./TicketStatsService";
import { MetricCard } from "./MetricCard";
import { SimpleChart } from "./SimpleChart";
import { MajorIncidentDashboard } from "../tickets/MajorIncidentDashboard";
import * as strings from "SupportHubWebPartStrings";
import styles from "./Dashboard.module.scss";
export const Dashboard: React.FC = () => {
    const dataProvider = useDataProvider();
    const { dispatch } = useAppContext();
    const [tickets, setTickets] = React.useState<ITicket[]>([]);
    const [stats, setStats] = React.useState<IDashboardStats | null>(null);
    const [trends, setTrends] = React.useState<{
        label: string;
        value: number;
    }[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const statsCache = React.useRef<{
        stats: IDashboardStats;
        timestamp: number;
    } | null>(null);
    const CACHE_DURATION_MS = 60000;
    React.useEffect(() => {
        let isCancelled = false;
        const loadDashboardData = async (): Promise<void> => {
            if (!dataProvider)
                return;
            if (statsCache.current &&
                Date.now() - statsCache.current.timestamp < CACHE_DURATION_MS) {
                setStats(statsCache.current.stats);
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            setError(null);
            try {
                const [openTicketsResult, newTicketsResult, criticalTicketsResult, unassignedResult,] = await Promise.all([
                    dataProvider.getTickets({
                        status: [
                            TicketStatus.New,
                            TicketStatus.InProgress,
                            TicketStatus.OnHold,
                            TicketStatus.WaitingForCustomer,
                        ],
                    }, { pageSize: 100 }),
                    dataProvider.getTickets({ status: [TicketStatus.New] }, { pageSize: 50 }),
                    dataProvider.getTickets({
                        priority: [TicketPriority.Critical],
                        status: [TicketStatus.New, TicketStatus.InProgress],
                    }, { pageSize: 50 }),
                    dataProvider.getTickets({ status: [TicketStatus.New, TicketStatus.InProgress] }, { pageSize: 100 }),
                ]);
                if (isCancelled)
                    return;
                const openTickets = openTicketsResult.success && openTicketsResult.data
                    ? openTicketsResult.data.items
                    : [];
                const criticalTickets = criticalTicketsResult.success && criticalTicketsResult.data
                    ? criticalTicketsResult.data.items
                    : [];
                const allTickets = unassignedResult.success && unassignedResult.data
                    ? unassignedResult.data.items
                    : [];
                const unassignedTickets = allTickets.filter((t) => !t.assignedToId);
                const calculatedStats: IDashboardStats = {
                    openTickets: openTicketsResult.success && openTicketsResult.data
                        ? openTicketsResult.data.totalCount
                        : openTickets.length,
                    unassignedTickets: unassignedTickets.length,
                    breachedSlaTickets: 0,
                    criticalTickets: criticalTickets.length,
                    ticketsByPriority: {
                        [TicketPriority.Critical]: criticalTickets.length,
                        [TicketPriority.High]: openTickets.filter((t) => t.priority === TicketPriority.High).length,
                        [TicketPriority.Medium]: openTickets.filter((t) => t.priority === TicketPriority.Medium).length,
                        [TicketPriority.Low]: openTickets.filter((t) => t.priority === TicketPriority.Low).length,
                    },
                    ticketsByStatus: {
                        [TicketStatus.New]: newTicketsResult.success && newTicketsResult.data
                            ? newTicketsResult.data.items.length
                            : 0,
                        [TicketStatus.InProgress]: openTickets.filter((t) => t.status === TicketStatus.InProgress).length,
                        [TicketStatus.OnHold]: openTickets.filter((t) => t.status === TicketStatus.OnHold).length,
                        [TicketStatus.WaitingForCustomer]: openTickets.filter((t) => t.status === TicketStatus.WaitingForCustomer).length,
                        [TicketStatus.Resolved]: 0,
                        [TicketStatus.Closed]: 0,
                        [TicketStatus.Cancelled]: 0,
                    },
                };
                statsCache.current = { stats: calculatedStats, timestamp: Date.now() };
                setTickets(openTickets);
                setStats(calculatedStats);
                const priorityDistribution = [
                    {
                        label: strings.DashboardPriorityCritical,
                        value: calculatedStats.ticketsByPriority[TicketPriority.Critical],
                    },
                    {
                        label: strings.DashboardPriorityHigh,
                        value: calculatedStats.ticketsByPriority[TicketPriority.High],
                    },
                    {
                        label: strings.DashboardPriorityMedium,
                        value: calculatedStats.ticketsByPriority[TicketPriority.Medium],
                    },
                    {
                        label: strings.DashboardPriorityLow,
                        value: calculatedStats.ticketsByPriority[TicketPriority.Low],
                    },
                ];
                setTrends(priorityDistribution);
            }
            catch (err) {
                if (!isCancelled) {
                    setError(err instanceof Error ? err.message : strings.DashboardLoadError);
                }
            }
            finally {
                if (!isCancelled) {
                    setIsLoading(false);
                }
            }
        };
        loadDashboardData();
        return () => {
            isCancelled = true;
        };
    }, [dataProvider]);
    const sectionGap: IStackTokens = { childrenGap: 24 };
    const cardGap: IStackTokens = { childrenGap: 16 };
    if (isLoading) {
        return (<Stack horizontalAlign="center" verticalAlign="center" className={styles.loadingContainer}>
        <Spinner size={SpinnerSize.large} label={strings.DashboardLoadingLabel}/>
      </Stack>);
    }
    if (error) {
        return (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>);
    }
    return (<Stack className={styles.dashboardRoot} tokens={sectionGap}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
        <Stack>
          <Text variant="xLarge" className={styles.headerTitle}>
            {strings.DashboardTitle}
          </Text>
          <Text variant="medium" className={styles.headerSubtitle}>
            {strings.DashboardSubtitle}
          </Text>
        </Stack>
        <Stack horizontal tokens={{ childrenGap: 8 }}></Stack>
      </Stack>

      <Pivot>
        <PivotItem headerText={strings.DashboardOverviewTab} itemIcon="ViewDashboard">
          <Stack tokens={sectionGap} className={styles.overviewSection}>
            {stats && (<Stack horizontal tokens={cardGap} wrap>
                <MetricCard title={strings.DashboardMetricOpenTickets} value={stats.openTickets} iconName="Ticket" color="#0078d4" trend="up" trendValue={strings.DashboardTrendOpenTickets}/>
                <MetricCard title={strings.DashboardMetricUnassigned} value={stats.unassignedTickets} iconName="AddGroup" color="#ff8c00"/>
                <MetricCard title={strings.DashboardMetricCritical} value={stats.criticalTickets} iconName="Warning" color="#d13438"/>
                <MetricCard title={strings.DashboardMetricSatisfaction} value={strings.DashboardDefaultSatisfaction} iconName="Heart" color="#d13438" trend="up" trendValue={strings.DashboardTrendSatisfaction}/>
              </Stack>)}

            <Stack horizontal tokens={cardGap} className={styles.chartsRow}>
              <Stack.Item grow={1} className={styles.chartItem}>
                <SimpleChart type="bar" data={trends} title={strings.DashboardPriorityChartTitle} height={250} color="#0078d4"/>
              </Stack.Item>

              <Stack.Item grow={1} className={styles.chartItem}>
                <SimpleChart type="bar" data={[
            {
                label: strings.DashboardStatusNew,
                value: stats?.ticketsByStatus[TicketStatus.New] || 0,
            },
            {
                label: strings.DashboardStatusInProgress,
                value: stats?.ticketsByStatus[TicketStatus.InProgress] || 0,
            },
            {
                label: strings.DashboardStatusOnHold,
                value: stats?.ticketsByStatus[TicketStatus.OnHold] || 0,
            },
            {
                label: strings.DashboardStatusWaiting,
                value: stats?.ticketsByStatus[TicketStatus.WaitingForCustomer] || 0,
            },
            {
                label: strings.DashboardStatusResolved,
                value: stats?.ticketsByStatus[TicketStatus.Resolved] || 0,
            },
        ]} title={strings.DashboardStatusChartTitle} height={250} color="#107c10"/>
              </Stack.Item>
            </Stack>

            <Stack>
              <Text variant="large" className={styles.recentTitle}>
                {strings.DashboardRecentTitle}
              </Text>
              <Text>{strings.DashboardRecentPlaceholder}</Text>
            </Stack>
          </Stack>
        </PivotItem>

        <PivotItem headerText={strings.DashboardMajorIncidentsTab} itemIcon="LightningBolt">
          <MajorIncidentDashboard onOpenTicket={(ticket) => {
            dispatch({ type: "SELECT_TICKET", ticketId: ticket.id });
        }}/>
        </PivotItem>
      </Pivot>
    </Stack>);
};
