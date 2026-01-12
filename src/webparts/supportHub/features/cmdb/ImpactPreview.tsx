import * as React from "react";
import { Stack, Text, Icon, Spinner, SpinnerSize, MessageBar, MessageBarType, DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, } from "@fluentui/react";
import { useDataProvider } from "../../state/AppContext";
import { IConfigurationItem, IImpactPreview, ITicket, IChangeRequest, } from "../../data/models";
import { StatusBadge, PriorityBadge } from "../../components/common";
import { DateUtils } from "../../utils/DateUtils";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ImpactPreview.module.scss";
export interface IImpactPreviewProps {
    ciId: string;
    ciName: string;
}
export const ImpactPreview: React.FC<IImpactPreviewProps> = (props) => {
    const { ciId, ciName } = props;
    const dataProvider = useDataProvider();
    const [impact, setImpact] = React.useState<IImpactPreview | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    React.useEffect(() => {
        const loadImpact = async (): Promise<void> => {
            if (!dataProvider)
                return;
            setIsLoading(true);
            setError(null);
            try {
                const result = await dataProvider.getImpactPreview([ciId]);
                if (result.success && result.data) {
                    setImpact(result.data);
                }
                else {
                    throw new Error(result.error?.message || strings.ImpactPreviewLoadError);
                }
            }
            catch (err) {
                setError(err instanceof Error ? err.message : strings.ImpactPreviewGenericError);
            }
            finally {
                setIsLoading(false);
            }
        };
        loadImpact();
    }, [ciId, dataProvider]);
    const ticketColumns: IColumn[] = [
        {
            key: "number",
            name: strings.ImpactPreviewNumberCol,
            fieldName: "ticketNumber",
            minWidth: 80,
            maxWidth: 100,
        },
        {
            key: "subject",
            name: strings.ImpactPreviewSubjectCol,
            fieldName: "subject",
            minWidth: 150,
            maxWidth: 250,
        },
        {
            key: "status",
            name: strings.Status,
            minWidth: 80,
            maxWidth: 100,
            onRender: (item: ITicket) => (<StatusBadge status={item.status} statusType="ticket" size="small"/>),
        },
        {
            key: "priority",
            name: strings.Priority,
            minWidth: 60,
            maxWidth: 80,
            onRender: (item: ITicket) => (<PriorityBadge priority={item.priority} size="small"/>),
        },
    ];
    const changeColumns: IColumn[] = [
        {
            key: "number",
            name: strings.ImpactPreviewNumberCol,
            fieldName: "changeNumber",
            minWidth: 80,
            maxWidth: 100,
        },
        {
            key: "subject",
            name: strings.ImpactPreviewSubjectCol,
            fieldName: "subject",
            minWidth: 150,
            maxWidth: 250,
        },
        {
            key: "status",
            name: strings.Status,
            minWidth: 80,
            maxWidth: 100,
            onRender: (item: IChangeRequest) => (<StatusBadge status={item.status} statusType="change" size="small"/>),
        },
        {
            key: "planned",
            name: strings.ImpactPreviewPlannedCol,
            minWidth: 100,
            maxWidth: 120,
            onRender: (item: IChangeRequest) => (<Text variant="small">
          {item.plannedStartDate
                    ? DateUtils.formatDate(item.plannedStartDate)
                    : strings.CmdbValuePlaceholder}
        </Text>),
        },
    ];
    if (isLoading) {
        return (<Stack className={styles.container} horizontalAlign="center" tokens={{ childrenGap: 16 }}>
        <Spinner size={SpinnerSize.medium} label={strings.ImpactPreviewLoadingLabel}/>
      </Stack>);
    }
    if (error) {
        return (<Stack className={styles.container}>
        <MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>
      </Stack>);
    }
    if (!impact) {
        return (<Stack className={styles.container}>
        <Text className={styles.emptyText}>{strings.ImpactPreviewNoData}</Text>
      </Stack>);
    }
    const totalImpacted = (impact.upstreamImpact?.length || 0) +
        (impact.downstreamImpact?.length || 0);
    const openTickets = impact.openTicketsOnAffectedCIs?.length || 0;
    const scheduledChanges = impact.scheduledChangesOnAffectedCIs?.length || 0;
    return (<Stack className={styles.container} tokens={{ childrenGap: 8 }}>
      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
        <Icon iconName="Warning" className={styles.headerIcon}/>
        <Text variant="mediumPlus" className={styles.headerTitle}>
          {strings.ImpactPreviewTitle.replace("{0}", ciName)}
        </Text>
      </Stack>

      <MessageBar messageBarType={MessageBarType.info}>
        <Stack horizontal tokens={{ childrenGap: 16 }}>
          <Stack horizontal verticalAlign="center">
            <Icon iconName="Server" className={styles.summaryIcon}/>
            <Text>
              {strings.ImpactPreviewAffectedCIs.replace("{0}", totalImpacted.toString())}
            </Text>
          </Stack>
          <Stack horizontal verticalAlign="center">
            <Icon iconName="Ticket" className={styles.summaryIcon}/>
            <Text>
              {strings.ImpactPreviewOpenTickets.replace("{0}", openTickets.toString())}
            </Text>
          </Stack>
          <Stack horizontal verticalAlign="center">
            <Icon iconName="Switch" className={styles.summaryIcon}/>
            <Text>
              {strings.ImpactPreviewScheduledChanges.replace("{0}", scheduledChanges.toString())}
            </Text>
          </Stack>
        </Stack>
      </MessageBar>

      <Stack className={styles.section}>
        <Stack horizontal verticalAlign="center">
          <Text className={styles.sectionHeader}>
            {strings.ImpactPreviewAffectedSection}
          </Text>
          {totalImpacted > 0 && (<span className={`${styles.countBadge} ${styles.countGreen}`}>
              {totalImpacted}
            </span>)}
        </Stack>

        {totalImpacted === 0 ? (<Text className={styles.emptyText}>
            {strings.ImpactPreviewNoDependencies}
          </Text>) : (<Stack tokens={{ childrenGap: 8 }}>
            {impact.upstreamImpact && impact.upstreamImpact.length > 0 && (<Stack tokens={{ childrenGap: 4 }}>
                <Text variant="small" className={styles.metaText}>
                  {strings.ImpactPreviewUpstreamLabel}
                </Text>
                {impact.upstreamImpact
                    .slice(0, 5)
                    .map((ci: IConfigurationItem) => (<Stack key={ci.id} horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
                      <Icon iconName="ChevronUp" className={styles.upstreamIcon}/>
                      <Text>{ci.name}</Text>
                      <Text variant="small" className={styles.metaText}>
                        ({ci.ciNumber})
                      </Text>
                    </Stack>))}
              </Stack>)}

            {impact.downstreamImpact && impact.downstreamImpact.length > 0 && (<Stack tokens={{ childrenGap: 4 }}>
                <Text variant="small" className={styles.metaText}>
                  {strings.ImpactPreviewDownstreamLabel}
                </Text>
                {impact.downstreamImpact
                    .slice(0, 5)
                    .map((ci: IConfigurationItem) => (<Stack key={ci.id} horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
                      <Icon iconName="ChevronDown" className={styles.downstreamIcon}/>
                      <Text>{ci.name}</Text>
                      <Text variant="small" className={styles.metaText}>
                        ({ci.ciNumber})
                      </Text>
                    </Stack>))}
              </Stack>)}
          </Stack>)}
      </Stack>

      <Stack className={styles.section}>
        <Stack horizontal verticalAlign="center">
          <Text className={styles.sectionHeader}>
            {strings.ImpactPreviewTicketsSection}
          </Text>
          {openTickets > 0 && (<span className={`${styles.countBadge} ${styles.countRed}`}>
              {openTickets}
            </span>)}
        </Stack>

        {openTickets === 0 ? (<Text className={styles.emptyText}>
            {strings.ImpactPreviewNoTickets}
          </Text>) : (<DetailsList items={impact.openTicketsOnAffectedCIs || []} columns={ticketColumns} selectionMode={SelectionMode.none} layoutMode={DetailsListLayoutMode.justified} isHeaderVisible={true} compact={true}/>)}
      </Stack>

      <Stack className={styles.section}>
        <Stack horizontal verticalAlign="center">
          <Text className={styles.sectionHeader}>
            {strings.ImpactPreviewChangesSection}
          </Text>
          {scheduledChanges > 0 && (<span className={`${styles.countBadge} ${styles.countOrange}`}>
              {scheduledChanges}
            </span>)}
        </Stack>

        {scheduledChanges === 0 ? (<Text className={styles.emptyText}>
            {strings.ImpactPreviewNoChanges}
          </Text>) : (<DetailsList items={impact.scheduledChangesOnAffectedCIs || []} columns={changeColumns} selectionMode={SelectionMode.none} layoutMode={DetailsListLayoutMode.justified} isHeaderVisible={true} compact={true}/>)}
      </Stack>
    </Stack>);
};
export default ImpactPreview;
