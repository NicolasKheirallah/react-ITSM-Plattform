import * as React from "react";
import { Stack, Text, Pivot, PivotItem, Icon, ActivityItem, Link, Separator, mergeStyleSets, } from "@fluentui/react";
import { IConfigurationItem, ITicket, IChangeRequest, IProblem, TicketStatus, ChangeStatus, ProblemStatus, } from "../../data/models";
import { useDataProvider } from "../../state/AppContext";
import { DateUtils } from "../../utils/DateUtils";
import { StatusBadge, PriorityBadge, } from "../../components/common/PriorityBadge";
export interface ICIRelatedItemsProps {
    ci: IConfigurationItem;
}
const classNames = mergeStyleSets({
    itemRoot: {
        padding: "12px 0",
        borderBottom: "1px solid #edebe9",
        selectors: {
            "&:last-child": {
                borderBottom: "none",
            },
        },
    },
    itemTitle: {
        fontWeight: 600,
        fontSize: 14,
        marginBottom: 4,
        display: "block",
    },
    emptyState: {
        padding: 24,
        textAlign: "center",
        color: "#605e5c",
    },
});
export const CIRelatedItems: React.FC<ICIRelatedItemsProps> = ({ ci }) => {
    const dataProvider = useDataProvider();
    const [incidents, setIncidents] = React.useState<ITicket[]>([]);
    const [changes, setChanges] = React.useState<IChangeRequest[]>([]);
    const [problems, setProblems] = React.useState<IProblem[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    React.useEffect(() => {
        const fetchData = async () => {
            if (!dataProvider)
                return;
            setIsLoading(true);
            try {
                const [ticketsRes, changesRes, problemsRes] = await Promise.all([
                    dataProvider.getTickets({
                        linkedCIId: ci.id,
                        status: [
                            TicketStatus.New,
                            TicketStatus.InProgress,
                            TicketStatus.OnHold,
                            TicketStatus.WaitingForCustomer,
                        ],
                    }),
                    dataProvider.getChangeRequests({
                        affectedCIId: ci.id,
                        status: [
                            ChangeStatus.New,
                            ChangeStatus.Assess,
                            ChangeStatus.Authorize,
                            ChangeStatus.Scheduled,
                            ChangeStatus.Implement,
                        ],
                    }),
                    dataProvider.getProblems({
                        affectedCIId: ci.id,
                        status: [
                            ProblemStatus.New,
                            ProblemStatus.RCAInProgress,
                            ProblemStatus.FixInProgress,
                        ],
                    }),
                ]);
                if (ticketsRes.success && ticketsRes.data)
                    setIncidents(ticketsRes.data.items);
                if (changesRes.success && changesRes.data)
                    setChanges(changesRes.data.items);
                if (problemsRes.success && problemsRes.data)
                    setProblems(problemsRes.data.items);
            }
            catch (e) {
                console.error("Failed to fetch related items", e);
            }
            finally {
                setIsLoading(false);
            }
        };
        if (ci.id && dataProvider) {
            fetchData();
        }
    }, [ci.id, dataProvider]);
    const renderIncident = (ticket: ITicket) => (<div key={ticket.id} className={classNames.itemRoot}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="start">
        <Stack>
          <Text className={classNames.itemTitle}>
            <Link onClick={() => {
        }}>
              {ticket.ticketNumber}
            </Link>{" "}
            - {ticket.subject}
          </Text>
          <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
            <StatusBadge status={ticket.status} statusType="ticket"/>
            <PriorityBadge priority={ticket.priority}/>
            <Text variant="small">
              Created {DateUtils.formatDate(ticket.createdOn)}
            </Text>
          </Stack>
        </Stack>
      </Stack>
    </div>);
    const renderChange = (change: IChangeRequest) => (<div key={change.id} className={classNames.itemRoot}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="start">
        <Stack>
          <Text className={classNames.itemTitle}>
            <Link>{change.changeNumber}</Link> - {change.subject}
          </Text>
          <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
            <StatusBadge status={change.status} statusType="change"/>
            <Text variant="small">Risk: {change.riskLevel}</Text>
            <Text variant="small">
              Start: {DateUtils.formatDate(change.plannedStartDate || "")}
            </Text>
          </Stack>
        </Stack>
      </Stack>
    </div>);
    const renderProblem = (problem: IProblem) => (<div key={problem.id} className={classNames.itemRoot}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="start">
        <Stack>
          <Text className={classNames.itemTitle}>
            <Link>{problem.problemNumber}</Link> - {problem.title}
          </Text>
          <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
            <StatusBadge status={problem.status} statusType="problem"/>
            <PriorityBadge priority={problem.priority}/>
          </Stack>
        </Stack>
      </Stack>
    </div>);
    return (<Stack>
      <Pivot>
        <PivotItem headerText="Incidents" itemCount={incidents.length} itemIcon="Ticket">
          <Stack padding={12}>
            {incidents.length === 0 && !isLoading && (<Text className={classNames.emptyState}>
                No open incidents linked to this CI.
              </Text>)}
            {incidents.map(renderIncident)}
          </Stack>
        </PivotItem>
        <PivotItem headerText="Changes" itemCount={changes.length} itemIcon="GitGraph">
          <Stack padding={12}>
            {changes.length === 0 && !isLoading && (<Text className={classNames.emptyState}>
                No active changes for this CI.
              </Text>)}
            {changes.map(renderChange)}
          </Stack>
        </PivotItem>
        <PivotItem headerText="Problems" itemCount={problems.length} itemIcon="LadybugSolid">
          <Stack padding={12}>
            {problems.length === 0 && !isLoading && (<Text className={classNames.emptyState}>
                No active problems linked to this CI.
              </Text>)}
            {problems.map(renderProblem)}
          </Stack>
        </PivotItem>
      </Pivot>
    </Stack>);
};
