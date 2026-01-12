import * as React from "react";
import { Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton, SearchBox, DetailsList, DetailsListLayoutMode, SelectionMode, Selection, IColumn, Spinner, SpinnerSize, Text, Stack, MessageBar, MessageBarType, } from "@fluentui/react";
import { ITicket, TicketStatus } from "../../../data/models";
import { useDataProvider } from "../../../state/AppContext";
import { StateFlowService } from "../../../services/StateFlowService";
import styles from "./LinkIncidentDialog.module.scss";
export interface ILinkIncidentDialogProps {
    isOpen: boolean;
    onDismiss: () => void;
    onLink: (tickets: ITicket[]) => void;
    linkType: "parent" | "child";
    currentTicketId: string;
    excludeTicketIds?: string[];
}
export const LinkIncidentDialog: React.FC<ILinkIncidentDialogProps> = ({ isOpen, onDismiss, onLink, linkType, currentTicketId, excludeTicketIds = [], }) => {
    const dataProvider = useDataProvider();
    const [searchQuery, setSearchQuery] = React.useState("");
    const [results, setResults] = React.useState<ITicket[]>([]);
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [selectionCount, setSelectionCount] = React.useState(0);
    const selectionRef = React.useRef<Selection | null>(null);
    if (!selectionRef.current) {
        selectionRef.current = new Selection({
            onSelectionChanged: () => {
                if (selectionRef.current) {
                    setSelectionCount(selectionRef.current.getSelectedCount());
                }
            },
            selectionMode: linkType === "parent" ? SelectionMode.single : SelectionMode.multiple,
        });
    }
    const selection = selectionRef.current;
    React.useEffect(() => {
        if (isOpen) {
            setSearchQuery("");
            setResults([]);
            setError(null);
            selection.setAllSelected(false);
            searchTickets("");
        }
    }, [isOpen]);
    const searchTickets = async (query: string): Promise<void> => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        setError(null);
        try {
            const result = await dataProvider.getTickets({
                searchText: query,
                status: [
                    TicketStatus.New,
                    TicketStatus.InProgress,
                    TicketStatus.OnHold,
                    TicketStatus.WaitingForCustomer,
                    TicketStatus.Resolved,
                ],
            }, { pageSize: 50 });
            if (result.success && result.data) {
                const items = result.data.items.filter((t) => t.id !== currentTicketId && !excludeTicketIds.includes(t.id));
                setResults(items);
            }
            else {
                setError(result.error?.message || "Failed to search incidents");
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Search failed");
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleLink = () => {
        const selectedTickets = selection.getSelection() as ITicket[];
        onLink(selectedTickets);
    };
    const columns: IColumn[] = [
        {
            key: "ticketNumber",
            name: "Ticket #",
            fieldName: "ticketNumber",
            minWidth: 80,
            maxWidth: 100,
            isResizable: true,
        },
        {
            key: "subject",
            name: "Subject",
            fieldName: "subject",
            minWidth: 200,
            maxWidth: 400,
            isResizable: true,
        },
        {
            key: "status",
            name: "Status",
            fieldName: "status",
            minWidth: 100,
            maxWidth: 120,
            onRender: (item: ITicket) => (<Text>
          {StateFlowService.getInstance().getStatusLabel(item.status)}
        </Text>),
        },
        {
            key: "created",
            name: "Created",
            fieldName: "createdOn",
            minWidth: 100,
            onRender: (item: ITicket) => new Date(item.createdOn).toLocaleDateString(),
        },
    ];
    return (<Dialog hidden={!isOpen} onDismiss={onDismiss} dialogContentProps={{
            type: DialogType.normal,
            title: linkType === "parent"
                ? "Link Parent Incident"
                : "Link Child Incidents",
            subText: linkType === "parent"
                ? "Search for an incident to set as the parent. This incident will become a child of the selected incident."
                : "Search for incidents to link as children to this incident.",
        }} modalProps={{
            isBlocking: false,
            styles: { main: { maxWidth: 800, minWidth: 600 } },
        }}>
      <Stack tokens={{ childrenGap: 16 }}>
        <SearchBox placeholder="Search by ticket number or subject..." onSearch={searchTickets} onChange={(_, newValue) => setSearchQuery(newValue || "")} onClear={() => {
            setSearchQuery("");
            setResults([]);
        }} value={searchQuery}/>

        {error && (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>)}

        <div className={styles.resultsContainer}>
          {isLoading ? (<Stack horizontalAlign="center" verticalAlign="center" styles={{ root: { height: "100%" } }}>
              <Spinner size={SpinnerSize.large}/>
            </Stack>) : results.length === 0 ? (<Stack horizontalAlign="center" verticalAlign="center" styles={{ root: { height: "100%" } }}>
              <Text variant="small" styles={{ root: { color: "#666" } }}>
                {searchQuery ? "No incidents found" : "Enter a search term"}
              </Text>
            </Stack>) : (<DetailsList items={results} columns={columns} layoutMode={DetailsListLayoutMode.justified} selectionMode={linkType === "parent"
                ? SelectionMode.single
                : SelectionMode.multiple} selection={selection} checkButtonAriaLabel="select row"/>)}
        </div>

        {selectionCount > 0 && (<Text variant="small">Selected: {selectionCount}</Text>)}
      </Stack>

      <DialogFooter>
        <PrimaryButton onClick={handleLink} text="Link Selected" disabled={selectionCount === 0 || isLoading}/>
        <DefaultButton onClick={onDismiss} text="Cancel"/>
      </DialogFooter>
    </Dialog>);
};
