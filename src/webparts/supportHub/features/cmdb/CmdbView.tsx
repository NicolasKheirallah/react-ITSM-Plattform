import * as React from "react";
import { DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, Stack, SearchBox, Dropdown, IDropdownOption, Text, Selection, Link, TooltipHost, IconButton, Icon, Panel, PanelType, PrimaryButton, DefaultButton, Dialog, DialogType, DialogFooter, } from "@fluentui/react";
import { useAppContext, useDataProvider } from "../../state/AppContext";
import { downloadCSV, parseCSV } from "../../utils/importExportUtils";
import { IConfigurationItem, ICIFilter, CIType, CILifecycleState, } from "../../data/models";
import { EmptyState, ListShimmer, NoResultsState, ErrorState, } from "../../components/common";
import { CIForm } from "./CIForm";
import { CITypeSelector, ISelectedCITypeInfo } from "./CITypeSelector";
import * as strings from "SupportHubWebPartStrings";
import styles from "./CmdbView.module.scss";
export const CmdbView: React.FC = () => {
    const { dispatch } = useAppContext();
    const dataProvider = useDataProvider();
    const [items, setItems] = React.useState<IConfigurationItem[]>([]);
    const [totalCount, setTotalCount] = React.useState(0);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [searchText, setSearchText] = React.useState("");
    const [activeFilter, setActiveFilter] = React.useState<"all" | "production" | "development" | "retired">("all");
    const [hoveredCiId, setHoveredCiId] = React.useState<string | null>(null);
    const [isCreatePanelOpen, setIsCreatePanelOpen] = React.useState(false);
    const [showTypeSelector, setShowTypeSelector] = React.useState(false);
    const [selectedCITypeInfo, setSelectedCITypeInfo] = React.useState<ISelectedCITypeInfo | null>(null);
    const [selectedCIType, setSelectedCIType] = React.useState<CIType>(CIType.Device);
    const [isSaving, setIsSaving] = React.useState(false);
    const [isImportConfirmOpen, setIsImportConfirmOpen] = React.useState(false);
    const [importFile, setImportFile] = React.useState<File | null>(null);
    const lifecycleColors: Record<string, string> = {
        [CILifecycleState.Production]: "#107c10",
        [CILifecycleState.Development]: "#0078d4",
        [CILifecycleState.Retiring]: "#ff8c00",
        [CILifecycleState.Retired]: "#605e5c",
        [CILifecycleState.Planning]: "#8764b8",
    };
    const loadCIs = React.useCallback(async (): Promise<void> => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        setError(null);
        try {
            const filter: ICIFilter = {
                searchText: searchText || undefined,
                lifecycleState: activeFilter !== "all"
                    ? activeFilter === "production"
                        ? [CILifecycleState.Production]
                        : activeFilter === "development"
                            ? [CILifecycleState.Development]
                            : activeFilter === "retired"
                                ? [CILifecycleState.Retired, CILifecycleState.Retiring]
                                : undefined
                    : undefined,
            };
            const result = await dataProvider.getConfigurationItems(filter, {
                pageSize: 100,
            });
            if (!result.success) {
                throw new Error(result.error?.message || strings.CmdbLoadError);
            }
            setItems(result.data!.items);
            setTotalCount(result.data!.totalCount);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.CmdbGenericError);
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider, searchText, activeFilter]);
    React.useEffect(() => {
        loadCIs();
    }, [searchText, activeFilter]);
    const handleRowClick = React.useCallback((item: IConfigurationItem): void => {
        dispatch({ type: "SELECT_CI", ciId: item.id });
        dispatch({ type: "OPEN_PANEL", mode: "view" });
    }, [dispatch]);
    const handleCreateCI = async (ci: Partial<IConfigurationItem>) => {
        if (!dataProvider)
            return;
        setIsSaving(true);
        try {
            const result = await dataProvider.createConfigurationItem(ci);
            if (result.success) {
                setItems((prev) => [result.data!, ...prev]);
                setIsCreatePanelOpen(false);
                setTotalCount((prev) => prev + 1);
            }
            else {
                setError(result.error?.message || strings.CmdbCreateError);
            }
        }
        catch (e) {
            setError(e instanceof Error ? e.message : strings.CmdbGenericError);
        }
        finally {
            setIsSaving(false);
        }
    };
    const filterCounts = React.useMemo(() => {
        return {
            all: activeFilter === "all" ? totalCount : "-",
            production: activeFilter === "production" ? totalCount : "-",
            development: activeFilter === "development" ? totalCount : "-",
            retired: activeFilter === "retired" ? totalCount : "-",
        };
    }, [activeFilter, totalCount]);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const handleExport = () => {
        const exportData = items.map((item) => ({
            ...item,
            ownerName: item.owner?.displayName || "",
            ownerEmail: item.owner?.email || "",
            ...item.attributes,
        }));
        downloadCSV(exportData, `cmdb_export_${new Date().toISOString().split("T")[0]}.csv`);
    };
    const handleImportClick = () => {
        fileInputRef.current?.click();
    };
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setImportFile(file);
            setIsImportConfirmOpen(true);
        }
    };
    const confirmImport = async () => {
        if (!importFile || !dataProvider)
            return;
        setIsImportConfirmOpen(false);
        try {
            setIsLoading(true);
            const data = await parseCSV(importFile);
            let successCount = 0;
            let failCount = 0;
            for (const row of data) {
                const { name, ciNumber, type, lifecycleState, ...rest } = row;
                if (!name) {
                    failCount++;
                    continue;
                }
                const ci: Partial<IConfigurationItem> = {
                    name,
                    ciNumber: ciNumber || `CI-${Math.floor(Math.random() * 100000)}`,
                    type: (Object.values(CIType).includes(type)
                        ? type
                        : CIType.Device) as CIType,
                    lifecycleState: (Object.values(CILifecycleState).includes(lifecycleState)
                        ? lifecycleState
                        : CILifecycleState.Production) as CILifecycleState,
                    attributes: {},
                };
                const knownProps = ["location", "environment", "supportGroupName"];
                Object.entries(rest).forEach(([k, v]) => {
                    if (knownProps.includes(k)) {
                        (ci as any)[k] = v;
                    }
                    else if (k !== "ownerName" && k !== "ownerEmail") {
                        if (ci.attributes)
                            ci.attributes[k] = String(v);
                    }
                });
                const res = await dataProvider.createConfigurationItem(ci);
                if (res.success)
                    successCount++;
                else
                    failCount++;
            }
            alert(`Import complete. Success: ${successCount}, Failed: ${failCount}`);
            loadCIs();
        }
        catch (e) {
            console.error("Import failed", e);
            setError("Import failed: " + (e instanceof Error ? e.message : "Unknown error"));
        }
        finally {
            setIsLoading(false);
            setImportFile(null);
            if (fileInputRef.current)
                fileInputRef.current.value = "";
        }
    };
    const cancelImport = () => {
        setImportFile(null);
        setIsImportConfirmOpen(false);
        if (fileInputRef.current)
            fileInputRef.current.value = "";
    };
    if (isLoading && items.length === 0) {
        return <ListShimmer rowCount={10} columns={5}/>;
    }
    return (<div className={styles.cmdbRoot}>
      <input type="file" ref={fileInputRef} style={{ display: "none" }} accept=".csv" onChange={handleFileChange}/>
      <div className={styles.filterTabs}>
        <button className={`${styles.filterTab} ${activeFilter === "all" ? styles.filterTabActive : ""}`} onClick={() => setActiveFilter("all")}>
          All
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "production" ? styles.filterTabActive : ""}`} onClick={() => setActiveFilter("production")}>
          Production
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "development" ? styles.filterTabActive : ""}`} onClick={() => setActiveFilter("development")}>
          Development
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "retired" ? styles.filterTabActive : ""}`} onClick={() => setActiveFilter("retired")}>
          Retired
        </button>
      </div>

      <div className={styles.searchRow}>
        <Stack horizontal tokens={{ childrenGap: 8 }}>
          <PrimaryButton text={strings.CmdbNewCi} iconProps={{ iconName: "Add" }} onClick={() => {
            setSelectedCITypeInfo(null);
            setShowTypeSelector(true);
            setIsCreatePanelOpen(true);
        }}/>
          <DefaultButton text="Import" iconProps={{ iconName: "Upload" }} onClick={handleImportClick}/>
          <DefaultButton text="Export" iconProps={{ iconName: "Download" }} onClick={handleExport} disabled={items.length === 0}/>
        </Stack>
        <SearchBox placeholder={strings.CISearch} value={searchText} onChange={(_, value) => setSearchText(value || "")} onClear={() => setSearchText("")} className={styles.searchBox}/>
        <Text variant="small" className={styles.totalCount}>
          {totalCount} items
        </Text>
      </div>

      <div className={styles.listList}>
        {items.length === 0 ? (<EmptyState iconName="Server" title={strings.NoCIs} description={strings.NoCIsAction}/>) : (items.map((item) => {
            const lifecycleColor = lifecycleColors[item.lifecycleState] || "#605e5c";
            const isHovered = hoveredCiId === item.id;
            return (<div key={item.id} className={`${styles.ciRow} ${isHovered ? styles.ciRowHovered : ""}`} onClick={() => handleRowClick(item)} onMouseEnter={() => setHoveredCiId(item.id)} onMouseLeave={() => setHoveredCiId(null)} style={{
                    "--lifecycle-color": lifecycleColor,
                } as React.CSSProperties}>
                <div className={styles.lifecycleBar}/>
                <div className={styles.ciContent}>
                  <div className={styles.ciHeader}>
                    <div className={styles.ciNameSection}>
                      <Icon iconName={getCITypeIcon(item.type)} className={styles.typeIcon}/>
                      <Link className={styles.ciName} onClick={(e) => {
                    e.stopPropagation();
                    handleRowClick(item);
                }}>
                        {item.name}
                      </Link>
                    </div>
                    <LifecycleBadge state={item.lifecycleState}/>
                  </div>

                  <div className={styles.ciMetaRow}>
                    <span className={styles.metaItem}>
                      <Icon iconName="Tag"/>
                      {getCITypeLabel(item.type)}
                    </span>
                    {item.owner && (<span className={styles.metaItem}>
                        <Icon iconName="Contact"/>
                        {item.owner.displayName}
                      </span>)}
                    {item.location && (<span className={styles.metaItem}>
                        <Icon iconName="POI"/>
                        {item.location}
                      </span>)}
                  </div>
                </div>

                <div className={`${styles.hoverActions} ${isHovered ? styles.visible : ""}`}>
                  <TooltipHost content="Edit CI">
                    <IconButton iconProps={{ iconName: "Edit" }} className={styles.actionBtn} onClick={(e) => {
                    e.stopPropagation();
                    handleRowClick(item);
                }}/>
                  </TooltipHost>
                </div>
              </div>);
        }))}
      </div>

      <Panel isOpen={isCreatePanelOpen} onDismiss={() => {
            setIsCreatePanelOpen(false);
            setShowTypeSelector(false);
            setSelectedCITypeInfo(null);
        }} headerText={showTypeSelector ? "Select CI Type" : strings.CmdbNewPanelTitle} type={PanelType.medium} closeButtonAriaLabel={strings.Close} styles={{
            main: { borderTopLeftRadius: 12 },
            headerText: {
                fontSize: 20,
                fontWeight: 600,
            },
            header: {
                borderBottom: "1px solid #e0e0e0",
                paddingBottom: 16,
                marginBottom: 0,
            },
            content: { paddingTop: 20 },
        }}>
        {showTypeSelector ? (<CITypeSelector onSelect={(type, typeInfo) => {
                setSelectedCIType(type);
                setSelectedCITypeInfo(typeInfo);
                setShowTypeSelector(false);
            }}/>) : (<CIForm onSave={handleCreateCI} onCancel={() => setIsCreatePanelOpen(false)} isSaving={isSaving} selectedTypeInfo={selectedCITypeInfo} onChangeType={() => setShowTypeSelector(true)} isCreateMode={true}/>)}
      </Panel>

      <Dialog hidden={!isImportConfirmOpen} onDismiss={cancelImport} dialogContentProps={{
            type: DialogType.normal,
            title: "Confirm Import",
            subText: `Are you sure you want to import configuration items from '${importFile?.name || "file"}'? This action will add new items.`,
        }} modalProps={{
            isBlocking: true,
        }}>
        <DialogFooter>
          <PrimaryButton onClick={confirmImport} text="Import"/>
          <DefaultButton onClick={cancelImport} text="Cancel"/>
        </DialogFooter>
      </Dialog>
    </div>);
};
const LifecycleBadge: React.FC<{
    state: CILifecycleState;
}> = ({ state }) => {
    const getConfig = (): {
        label: string;
        color: string;
    } => {
        switch (state) {
            case CILifecycleState.Production:
                return { label: strings.CmdbStateProduction, color: "#107c10" };
            case CILifecycleState.Development:
                return { label: strings.CmdbStateDevelopment, color: "#0078d4" };
            case CILifecycleState.Retiring:
                return { label: strings.CmdbStateRetiring, color: "#ff8c00" };
            case CILifecycleState.Retired:
                return { label: strings.CmdbStateRetired, color: "#605e5c" };
            case CILifecycleState.Planning:
                return { label: strings.CmdbStatePlanning, color: "#8764b8" };
            default:
                return { label: state, color: "#605e5c" };
        }
    };
    const config = getConfig();
    const statusClass = state === CILifecycleState.Production
        ? styles.statusProduction
        : state === CILifecycleState.Development
            ? styles.statusDevelopment
            : state === CILifecycleState.Retiring
                ? styles.statusRetiring
                : state === CILifecycleState.Planning
                    ? styles.statusPlanning
                    : styles.statusRetired;
    return (<span className={`${styles.statusBadge} ${statusClass}`}>
      {config.label}
    </span>);
};
function getCITypeIcon(type: CIType): string {
    switch (type) {
        case CIType.Device:
            return "Devices2";
        case CIType.Application:
            return "AppIconDefault";
        case CIType.Service:
            return "CloudImportExport";
        case CIType.Server:
            return "Server";
        default:
            return "Settings";
    }
}
function getCITypeLabel(type: CIType): string {
    switch (type) {
        case CIType.Device:
            return strings.CmdbTypeDevice;
        case CIType.Application:
            return strings.CmdbTypeApplication;
        case CIType.Service:
            return strings.CmdbTypeService;
        case CIType.Server:
            return strings.CmdbTypeServer;
        default:
            return type;
    }
}
export default CmdbView;
