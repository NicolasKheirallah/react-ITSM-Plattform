import * as React from "react";
import { Stack, Text, ActivityItem, Icon, Link, mergeStyleSets, Persona, PersonaSize, } from "@fluentui/react";
import { ICIAuditEntry } from "../../data/models";
import { useDataProvider } from "../../state/AppContext";
import { DateUtils } from "../../utils/DateUtils";
export interface ICIAuditHistoryProps {
    ciId: string;
}
const classNames = mergeStyleSets({
    root: {
        padding: 20,
    },
    activityItem: {
        marginTop: 20,
        selectors: {
            "&:first-child": {
                marginTop: 0,
            },
        },
    },
    valueChange: {
        color: "#605e5c",
        fontSize: 12,
        marginTop: 4,
        backgroundColor: "#faf9f8",
        padding: 8,
        borderRadius: 4,
    },
    fieldLabel: {
        fontWeight: 600,
    },
    emptyState: {
        textAlign: "center",
        color: "#605e5c",
        padding: 20,
    },
});
export const CIAuditHistory: React.FC<ICIAuditHistoryProps> = ({ ciId }) => {
    const dataProvider = useDataProvider();
    const [history, setHistory] = React.useState<ICIAuditEntry[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    React.useEffect(() => {
        const fetchHistory = async () => {
            if (!dataProvider)
                return;
            setIsLoading(true);
            try {
                const result = await dataProvider.getCIAuditHistory(ciId);
                if (result.success && result.data) {
                    const sorted = result.data.sort((a, b) => new Date(b.changeDate).getTime() -
                        new Date(a.changeDate).getTime());
                    setHistory(sorted);
                }
            }
            catch (e) {
                console.error("Failed to load audit history", e);
            }
            finally {
                setIsLoading(false);
            }
        };
        if (ciId) {
            fetchHistory();
        }
    }, [ciId, dataProvider]);
    const getActivityIcon = (action: string) => {
        switch (action) {
            case "Created":
                return { iconName: "Add", styles: { root: { color: "#107c10" } } };
            case "Deleted":
                return { iconName: "Delete", styles: { root: { color: "#a4262c" } } };
            case "Updated":
                return { iconName: "Edit", styles: { root: { color: "#0078d4" } } };
            case "Relationship Added":
                return {
                    iconName: "PlugConnected",
                    styles: { root: { color: "#0078d4" } },
                };
            case "Relationship Removed":
                return {
                    iconName: "PlugDisconnected",
                    styles: { root: { color: "#d13438" } },
                };
            default:
                return { iconName: "Info", styles: { root: { color: "#605e5c" } } };
        }
    };
    const renderActivityDescription = (item: ICIAuditEntry) => {
        const renderValueChange = () => {
            if (item.oldValue || item.newValue) {
                return (<div className={classNames.valueChange}>
            {item.oldValue && (<div>
                <span className={classNames.fieldLabel}>Previous: </span>
                <Text>{item.oldValue}</Text>
              </div>)}
            {item.newValue && (<div>
                <span className={classNames.fieldLabel}>New: </span>
                <Text>{item.newValue}</Text>
              </div>)}
          </div>);
            }
            return null;
        };
        return (<Stack>
        <Text>
          <span style={{ fontWeight: 600 }}>
            {item.changedBy?.displayName || "System"}
          </span>{" "}
          {item.action === "Updated" && item.fieldChanged
                ? `updated ${item.fieldChanged}`
                : item.action.toLowerCase()}{" "}
          this Configuration Item.
        </Text>
        {renderValueChange()}
        {item.comments && (<Text variant="small" style={{ fontStyle: "italic", marginTop: 4 }}>
            "{item.comments}"
          </Text>)}
      </Stack>);
    };
    if (isLoading) {
        return <Text>Loading history...</Text>;
    }
    if (history.length === 0) {
        return (<div className={classNames.emptyState}>
        <Icon iconName="History" style={{ fontSize: 24, marginBottom: 8 }}/>
        <Text block>No activity recorded for this item.</Text>
      </div>);
    }
    return (<div className={classNames.root}>
      {history.map((item) => (<ActivityItem key={item.id} activityIcon={<Icon {...getActivityIcon(item.action)}/>} activityDescription={renderActivityDescription(item)} timeStamp={DateUtils.formatDate(item.changeDate)} className={classNames.activityItem}/>))}
    </div>);
};
