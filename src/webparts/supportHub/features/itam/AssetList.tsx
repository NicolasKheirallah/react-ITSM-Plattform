import * as React from "react";
import { ShimmeredDetailsList, IColumn, SelectionMode, Selection, CheckboxVisibility, DetailsListLayoutMode, SearchBox, Dropdown, IDropdownOption, Stack, Text, IconButton, Icon, DefaultButton, CommandBar, ICommandBarItemProps, Panel, PanelType, Persona, PersonaSize, Spinner, SpinnerSize, MessageBar, } from "@fluentui/react";
import { IAsset, AssetStatus, AssetType, IAssetHistory, } from "../../data/models";
import { useDataProvider } from "../../state/AppContext";
import styles from "./ITAM.module.scss";
export interface IAssetListProps {
    assets: IAsset[];
    isLoading?: boolean;
    onAssetSelected?: (asset: IAsset) => void;
    onAssetEdit?: (asset: IAsset) => void;
    onAssetRetire?: (asset: IAsset) => void;
    onRefresh?: () => void;
    readOnly?: boolean;
}
const getStatusClassName = (status: AssetStatus): string => {
    const statusMap: Record<string, string> = {
        [AssetStatus.InStock]: styles.inStock,
        [AssetStatus.Assigned]: styles.assigned,
        [AssetStatus.InTransit]: styles.inTransit,
        [AssetStatus.InRepair]: styles.inRepair,
        [AssetStatus.Retired]: styles.retired,
        [AssetStatus.Disposed]: styles.disposed,
        [AssetStatus.Lost]: styles.lost,
        [AssetStatus.OnOrder]: styles.onOrder,
        [AssetStatus.Reserved]: styles.inStock,
        [AssetStatus.Loaner]: styles.assigned,
        [AssetStatus.RMA]: styles.inRepair,
        [AssetStatus.EndOfLife]: styles.retired,
        [AssetStatus.PendingReceipt]: styles.pending,
    };
    return statusMap[status] || styles.pending;
};
const getAssetTypeIcon = (type: AssetType): string => {
    const iconMap: Record<string, string> = {
        [AssetType.Laptop]: "LaptopSecure",
        [AssetType.Desktop]: "TVMonitor",
        [AssetType.Mobile]: "CellPhone",
        [AssetType.Tablet]: "Tablet",
        [AssetType.Printer]: "Print",
        [AssetType.Server]: "Server",
        [AssetType.Network]: "NetworkTower",
        [AssetType.Accessory]: "Headset",
        [AssetType.Other]: "Devices2",
    };
    return iconMap[type] || "Devices2";
};
const getAssetTypeClassName = (type: AssetType): string => {
    const classMap: Record<string, string> = {
        [AssetType.Laptop]: styles.laptop,
        [AssetType.Desktop]: styles.desktop,
        [AssetType.Mobile]: styles.mobile,
        [AssetType.Tablet]: styles.tablet,
        [AssetType.Printer]: styles.printer,
        [AssetType.Server]: styles.server,
        [AssetType.Network]: styles.network,
        [AssetType.Accessory]: styles.accessory,
        [AssetType.Other]: styles.other,
    };
    return classMap[type] || styles.default;
};
export const AssetList: React.FC<IAssetListProps> = ({ assets, isLoading = false, onAssetSelected, onAssetEdit, onAssetRetire, onRefresh, readOnly = false, }) => {
    const dataProvider = useDataProvider();
    const [filteredAssets, setFilteredAssets] = React.useState<IAsset[]>(assets);
    const [searchText, setSearchText] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState<string>("all");
    const [typeFilter, setTypeFilter] = React.useState<string>("all");
    const [sortColumn, setSortColumn] = React.useState<string>("assetTag");
    const [sortAscending, setSortAscending] = React.useState(true);
    const [selectedAssets, setSelectedAssets] = React.useState<IAsset[]>([]);
    const [historyPanelOpen, setHistoryPanelOpen] = React.useState(false);
    const [historyAsset, setHistoryAsset] = React.useState<IAsset | null>(null);
    const [assetHistory, setAssetHistory] = React.useState<IAssetHistory[]>([]);
    const [isLoadingHistory, setIsLoadingHistory] = React.useState(false);
    const selection = React.useMemo(() => new Selection({
        onSelectionChanged: () => {
            setSelectedAssets(selection.getSelection() as IAsset[]);
        },
    }), []);
    React.useEffect(() => {
        let result = [...assets];
        if (searchText) {
            const search = searchText.toLowerCase();
            result = result.filter((a) => a.assetTag?.toLowerCase().includes(search) ||
                a.model?.toLowerCase().includes(search) ||
                a.serialNumber?.toLowerCase().includes(search) ||
                a.manufacturer?.toLowerCase().includes(search) ||
                a.assignedToUser?.displayName?.toLowerCase().includes(search));
        }
        if (statusFilter !== "all") {
            result = result.filter((a) => a.status === statusFilter);
        }
        if (typeFilter !== "all") {
            result = result.filter((a) => a.assetType === typeFilter);
        }
        result.sort((a, b) => {
            const aVal = (a as any)[sortColumn] || "";
            const bVal = (b as any)[sortColumn] || "";
            const cmp = String(aVal).localeCompare(String(bVal));
            return sortAscending ? cmp : -cmp;
        });
        setFilteredAssets(result);
    }, [assets, searchText, statusFilter, typeFilter, sortColumn, sortAscending]);
    const handleSearchChange = React.useCallback((_?: React.ChangeEvent<HTMLInputElement>, newValue?: string) => {
        setSearchText(newValue || "");
    }, []);
    const handleColumnClick = (_ev?: React.MouseEvent<HTMLElement>, column?: IColumn) => {
        if (!column)
            return;
        if (sortColumn === column.fieldName) {
            setSortAscending(!sortAscending);
        }
        else {
            setSortColumn(column.fieldName || "assetTag");
            setSortAscending(true);
        }
    };
    const handleViewHistory = async (asset: IAsset) => {
        if (!dataProvider)
            return;
        setHistoryAsset(asset);
        setHistoryPanelOpen(true);
        setIsLoadingHistory(true);
        try {
            if (asset.id) {
                const result = await dataProvider.getAssetHistory(asset.id);
                if (result.success && result.data) {
                    setAssetHistory(result.data);
                }
                else {
                    setAssetHistory([]);
                }
            }
        }
        catch (err) {
            console.error("Error loading asset history:", err);
            setAssetHistory([]);
        }
        finally {
            setIsLoadingHistory(false);
        }
    };
    const handleExport = () => {
        const headers = [
            "Asset Tag",
            "Serial Number",
            "Model",
            "Manufacturer",
            "Type",
            "Status",
            "Assigned To",
        ];
        const rows = filteredAssets.map((a) => [
            a.assetTag,
            a.serialNumber,
            a.model,
            a.manufacturer,
            a.assetType,
            a.status,
            a.assignedToUser?.displayName || "",
        ]);
        const csv = [headers, ...rows]
            .map((r) => r.map((c) => `"${c || ""}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `assets_${new Date().toISOString().split("T")[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };
    const handleBulkRetire = () => {
        if (confirm(`Retire ${selectedAssets.length} selected asset(s)?`)) {
            selectedAssets.forEach((asset) => onAssetRetire?.(asset));
        }
    };
    const statusOptions: IDropdownOption[] = [
        { key: "all", text: "All Status" },
        ...Object.values(AssetStatus).map((s) => ({ key: s, text: s })),
    ];
    const typeOptions: IDropdownOption[] = [
        { key: "all", text: "All Types" },
        ...Object.values(AssetType).map((t) => ({ key: t, text: t })),
    ];
    const commandBarItems: ICommandBarItemProps[] = [
        {
            key: "refresh",
            text: "Refresh",
            iconProps: { iconName: "Refresh" },
            onClick: () => onRefresh?.(),
        },
        {
            key: "export",
            text: "Export",
            iconProps: { iconName: "Download" },
            onClick: handleExport,
        },
    ];
    if (readOnly) {
        const exportIndex = commandBarItems.findIndex((i) => i.key === "export");
        if (exportIndex > -1) {
            commandBarItems.splice(exportIndex, 1);
        }
    }
    const getStatusIcon = (status: AssetStatus): string => {
        const iconMap: Record<string, string> = {
            [AssetStatus.InStock]: "CheckMark",
            [AssetStatus.Assigned]: "Contact",
            [AssetStatus.InTransit]: "DeliveryTruck",
            [AssetStatus.InRepair]: "Repair",
            [AssetStatus.Retired]: "Archive",
            [AssetStatus.Disposed]: "Delete",
            [AssetStatus.Lost]: "Warning",
            [AssetStatus.OnOrder]: "ShoppingCart",
            [AssetStatus.Reserved]: "LockSolid",
            [AssetStatus.Loaner]: "Switch",
            [AssetStatus.RMA]: "Package",
            [AssetStatus.EndOfLife]: "Clock",
            [AssetStatus.PendingReceipt]: "ReceiptProcessing",
        };
        return iconMap[status] || "StatusCircleQuestionMark";
    };
    const columns: IColumn[] = [
        {
            key: "asset",
            name: "Asset",
            minWidth: 280,
            maxWidth: 340,
            isResizable: true,
            isSorted: sortColumn === "assetTag",
            isSortedDescending: sortColumn === "assetTag" && !sortAscending,
            onColumnClick: handleColumnClick,
            onRender: (item: IAsset) => (<div className={styles.assetCell}>
          <div className={`${styles.assetIcon} ${getAssetTypeClassName(item.assetType)}`}>
            <Icon iconName={getAssetTypeIcon(item.assetType)}/>
          </div>
          <div className={styles.assetInfo}>
            <Text className={styles.assetTag}>{item.assetTag}</Text>
            <Text className={styles.assetModel}>
              {item.model} · {item.manufacturer}
            </Text>
          </div>
        </div>),
        },
        {
            key: "serialNumber",
            name: "Serial",
            fieldName: "serialNumber",
            minWidth: 120,
            maxWidth: 160,
            isResizable: true,
            isSorted: sortColumn === "serialNumber",
            isSortedDescending: sortColumn === "serialNumber" && !sortAscending,
            onColumnClick: handleColumnClick,
            onRender: (item: IAsset) => (<Text className={styles.serialNumber}>{item.serialNumber}</Text>),
        },
        {
            key: "status",
            name: "Status",
            fieldName: "status",
            minWidth: 120,
            maxWidth: 140,
            isResizable: true,
            isSorted: sortColumn === "status",
            isSortedDescending: sortColumn === "status" && !sortAscending,
            onColumnClick: handleColumnClick,
            onRender: (item: IAsset) => (<div className={`${styles.statusBadge} ${getStatusClassName(item.status)}`}>
          <Icon iconName={getStatusIcon(item.status)} className={styles.statusIcon}/>
          <span>{item.status}</span>
        </div>),
        },
        {
            key: "assignedTo",
            name: "Assigned To",
            minWidth: 180,
            maxWidth: 240,
            isResizable: true,
            onRender: (item: IAsset) => item.assignedToUser ? (<Persona text={item.assignedToUser.displayName} size={PersonaSize.size32} secondaryText={item.assignedToUser.email} showSecondaryText={false} styles={{
                    root: { gap: 12 },
                    primaryText: { fontWeight: 500, fontSize: 14 },
                }}/>) : (<Text className={styles.unassigned}>Unassigned</Text>),
        },
        {
            key: "actions",
            name: "",
            minWidth: 44,
            maxWidth: 44,
            onRender: (item: IAsset) => (<div className={styles.rowActions}>
          <IconButton iconProps={{ iconName: "MoreVertical" }} className={styles.moreButton} title="Actions" ariaLabel="More actions" menuProps={{
                    items: [
                        {
                            key: "edit",
                            text: "Edit",
                            iconProps: { iconName: "Edit" },
                            onClick: () => onAssetEdit?.(item),
                        },
                        {
                            key: "history",
                            text: "View history",
                            iconProps: { iconName: "History" },
                            onClick: () => void handleViewHistory(item),
                        },
                        {
                            key: "divider",
                            itemType: 1,
                        },
                        {
                            key: "transfer",
                            text: "Transfer",
                            iconProps: { iconName: "Switch" },
                        },
                        {
                            key: "retire",
                            text: "Retire",
                            iconProps: { iconName: "Archive" },
                            onClick: () => onAssetRetire?.(item),
                        },
                    ],
                }}/>
        </div>),
        },
    ];
    const visibleColumns = readOnly
        ? columns.filter((c) => c.key !== "actions")
        : columns;
    return (<Stack tokens={{ childrenGap: 12 }}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
        <CommandBar items={commandBarItems} styles={{ root: { padding: 0 } }}/>
      </Stack>

      {selectedAssets.length > 0 && !readOnly && (<div className={styles.bulkActionsBar}>
          <Icon iconName="CheckboxComposite" styles={{ root: { color: "#0078d4", fontSize: 16 } }}/>
          <span className={styles.selectedCount}>
            {selectedAssets.length} item{selectedAssets.length > 1 ? "s" : ""}{" "}
            selected
          </span>
          <div className={styles.bulkButtons}>
            <DefaultButton text="Retire" iconProps={{ iconName: "Archive" }} onClick={handleBulkRetire}/>
            <DefaultButton text="Clear" onClick={() => selection.setAllSelected(false)}/>
          </div>
        </div>)}

      <div className={styles.filterBar}>
        <SearchBox placeholder="Search assets..." value={searchText} onChange={handleSearchChange} styles={{ root: { width: 260 } }}/>
        <Dropdown placeholder="Status" options={statusOptions} selectedKey={statusFilter} onChange={(_, opt) => setStatusFilter((opt?.key as string) || "all")} styles={{ root: { width: 140 } }}/>
        <Dropdown placeholder="Type" options={typeOptions} selectedKey={typeFilter} onChange={(_, opt) => setTypeFilter((opt?.key as string) || "all")} styles={{ root: { width: 140 } }}/>
        <span className={styles.filterCount}>
          {filteredAssets.length} of {assets.length} assets
        </span>
      </div>

      <div className={styles.tableContainer}>
        <ShimmeredDetailsList items={filteredAssets} columns={visibleColumns} selectionMode={readOnly ? SelectionMode.none : SelectionMode.multiple} selection={selection} checkboxVisibility={CheckboxVisibility.onHover} layoutMode={DetailsListLayoutMode.justified} enableShimmer={isLoading} shimmerLines={10} onItemInvoked={(item) => onAssetSelected?.(item as IAsset)}/>
      </div>

      <Panel isOpen={historyPanelOpen} onDismiss={() => setHistoryPanelOpen(false)} headerText={`History: ${historyAsset?.assetTag || "Asset"}`} type={PanelType.medium}>
        {isLoadingHistory ? (<Stack horizontalAlign="center" styles={{ root: { padding: 40 } }}>
            <Spinner size={SpinnerSize.large} label="Loading history..."/>
          </Stack>) : assetHistory.length === 0 ? (<MessageBar>No history available for this asset.</MessageBar>) : (<div className={styles.historyTimeline}>
            {assetHistory.map((h, idx) => (<div key={idx} className={styles.historyItem}>
                <div className={styles.historyIcon}>
                  <Icon iconName={getHistoryIcon(h.action)}/>
                </div>
                <div className={styles.historyContent}>
                  <div className={styles.historyAction}>{h.action}</div>
                  {h.fieldChanged && (<div className={styles.historyDetail}>
                      <strong>{h.fieldChanged}</strong>:{" "}
                      {h.oldValue || "(empty)"} → {h.newValue || "(empty)"}
                    </div>)}
                  <div className={styles.historyMeta}>
                    <span>{h.changedBy?.displayName || "System"}</span>
                    <span>{new Date(h.changeDate).toLocaleString()}</span>
                    <span className={styles.historySource}>
                      <Icon iconName={getSourceIcon(h.source)} styles={{ root: { fontSize: 10 } }}/>
                      {h.source}
                    </span>
                  </div>
                </div>
              </div>))}
          </div>)}
      </Panel>
    </Stack>);
};
function getHistoryIcon(action: string): string {
    const icons: Record<string, string> = {
        Created: "Add",
        Updated: "Edit",
        Deleted: "Delete",
        Assigned: "Contact",
        Retired: "Archive",
        Transferred: "Switch",
        Synced: "Sync",
    };
    return icons[action] || "Info";
}
function getSourceIcon(source: string): string {
    const icons: Record<string, string> = {
        Manual: "Edit",
        IntuneSync: "Sync",
        Automation: "Robot",
        API: "Code",
        Import: "Upload",
        System: "Settings",
    };
    return icons[source] || "Info";
}
export default AssetList;
