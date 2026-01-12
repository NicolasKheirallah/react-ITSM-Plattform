import * as React from "react";
import { Stack, CommandBar, ICommandBarItemProps, Panel, PanelType, Text, Spinner, Pivot, PivotItem, Icon, Separator, } from "@fluentui/react";
import { useDataProvider, useCurrentUser } from "../../state/AppContext";
import { IAsset, AssetStatus, AssetType } from "../../data/models";
import { AssetList } from "./AssetList";
import { AssetForm } from "./AssetForm";
import { AssetTypeSelector, ISelectedAssetTypeInfo } from "./AssetTypeSelector";
import { ITAMDashboard } from "./ITAMDashboard";
import { M365LicenseDashboard } from "./M365LicenseDashboard";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ITAM.module.scss";
import { IntuneService } from "../../services/IntuneService";
type ViewMode = "dashboard" | "assets" | "intune" | "licenses";
export const AssetManagement: React.FC = () => {
    const dataProvider = useDataProvider();
    const currentUser = useCurrentUser();
    const [assets, setAssets] = React.useState<IAsset[]>([]);
    const [viewMode, setViewMode] = React.useState<ViewMode>("dashboard");
    const [isLoading, setIsLoading] = React.useState(true);
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    const [showTypeSelector, setShowTypeSelector] = React.useState(false);
    const [selectedAssetTypeInfo, setSelectedAssetTypeInfo] = React.useState<ISelectedAssetTypeInfo | null>(null);
    const [selectedAsset, setSelectedAsset] = React.useState<Partial<IAsset> | undefined>(undefined);
    const [isSaving, setIsSaving] = React.useState(false);
    const [isSyncing, setIsSyncing] = React.useState(false);
    const loadAssets = React.useCallback(async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        try {
            const result = await dataProvider.getAssets();
            if (result.success && result.data) {
                setAssets(result.data.items);
            }
        }
        catch (e) {
            console.error(e);
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider]);
    React.useEffect(() => {
        loadAssets();
    }, [loadAssets]);
    const handleCreate = async (asset: Partial<IAsset>) => {
        if (!dataProvider)
            return;
        setIsSaving(true);
        try {
            const currentUserData = await dataProvider.getCurrentUser();
            if (selectedAsset && selectedAsset.id) {
                await dataProvider.updateAsset(selectedAsset.id, asset);
                const changes: string[] = [];
                if (asset.status && asset.status !== selectedAsset.status)
                    changes.push(`Status: ${selectedAsset.status} -> ${asset.status}`);
                if (asset.assignedToUser?.id !== selectedAsset.assignedToUser?.id) {
                    const oldUser = selectedAsset.assignedToUser?.displayName || "None";
                    const newUser = asset.assignedToUser?.displayName || "None";
                    changes.push(`Assigned To: ${oldUser} -> ${newUser}`);
                    if (asset.status === AssetStatus.Assigned) {
                        await dataProvider.createAssetHistory({
                            assetId: selectedAsset.id,
                            action: "Assigned",
                            newValue: newUser,
                            changeDate: new Date().toISOString(),
                            changedBy: {
                                id: currentUserData.id,
                                displayName: currentUserData.displayName,
                                email: currentUserData.email || "",
                            },
                            source: "Manual",
                        });
                    }
                }
                if (changes.length > 0) {
                    await dataProvider.createAssetHistory({
                        assetId: selectedAsset.id,
                        action: "Updated",
                        fieldChanged: "Multiple",
                        newValue: changes.join(", "),
                        changeDate: new Date().toISOString(),
                        changedBy: {
                            id: currentUserData.id,
                            displayName: currentUserData.displayName,
                            email: currentUserData.email || "",
                        },
                        source: "Manual",
                    });
                }
            }
            else {
                const result = await dataProvider.createAsset(asset);
                if (result.success && result.data) {
                    await dataProvider.createAssetHistory({
                        assetId: result.data.id,
                        action: "Created",
                        changeDate: new Date().toISOString(),
                        changedBy: {
                            id: currentUserData.id,
                            displayName: currentUserData.displayName,
                            email: currentUserData.email || "",
                        },
                        source: "Manual",
                    });
                }
            }
            setIsPanelOpen(false);
            loadAssets();
        }
        catch (e) {
            console.error(e);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleSyncIntune = async () => {
        if (!dataProvider)
            return;
        setIsSyncing(true);
        try {
            const currentUserData = await dataProvider.getCurrentUser();
            const graphClient = await dataProvider.getGraphClient();
            const intuneService = new IntuneService(graphClient);
            const devices = await intuneService.getManagedDevices();
            let createdCount = 0;
            let updatedCount = 0;
            for (const device of devices) {
                if (!device.serialNumber)
                    continue;
                const existingAsset = assets.find((a) => a.serialNumber === device.serialNumber);
                const mappedAsset = intuneService.mapIntuneDeviceToAsset(device);
                if (existingAsset) {
                    if (existingAsset.osVersion !== mappedAsset.osVersion ||
                        existingAsset.lastCheckIn !== mappedAsset.lastCheckIn ||
                        existingAsset.deviceId !== mappedAsset.deviceId) {
                        await dataProvider.updateAsset(existingAsset.id, mappedAsset);
                        await dataProvider.createAssetHistory({
                            assetId: existingAsset.id,
                            action: "Synced",
                            fieldChanged: "Device Details",
                            newValue: "Updated from Intune",
                            changeDate: new Date().toISOString(),
                            changedBy: {
                                id: currentUserData.id,
                                displayName: "System (Intune)",
                                email: "",
                            },
                            source: "IntuneSync",
                        });
                        updatedCount++;
                    }
                }
                else {
                    const result = await dataProvider.createAsset({
                        ...mappedAsset,
                        status: AssetStatus.InStock,
                    });
                    if (result.success && result.data) {
                        await dataProvider.createAssetHistory({
                            assetId: result.data.id,
                            action: "Created",
                            changeDate: new Date().toISOString(),
                            changedBy: {
                                id: currentUserData.id,
                                displayName: "System (Intune)",
                                email: "",
                            },
                            source: "IntuneSync",
                        });
                        createdCount++;
                    }
                }
            }
            alert(`Sync Complete.\nFound: ${devices.length}\nCreated: ${createdCount}\nUpdated: ${updatedCount}`);
            loadAssets();
        }
        catch (e) {
            console.error("Intune Sync Failed", e);
            alert("Failed to sync from Intune. Check console for details.");
        }
        finally {
            setIsSyncing(false);
        }
    };
    const handleNewClick = () => {
        setSelectedAsset(undefined);
        setSelectedAssetTypeInfo(null);
        setShowTypeSelector(true);
        setIsPanelOpen(true);
    };
    const handleItemClick = (asset: IAsset) => {
        setSelectedAsset(asset);
        setShowTypeSelector(false);
        setIsPanelOpen(true);
    };
    const handleTypeSelect = (type: AssetType, typeInfo: ISelectedAssetTypeInfo) => {
        setSelectedAsset({
            assetTag: "",
            serialNumber: "",
            model: "",
            manufacturer: "",
            assetType: type,
            status: AssetStatus.InStock,
            cost: 0,
            location: "",
            notes: "",
            image: "",
        } as unknown as IAsset);
        setSelectedAssetTypeInfo(typeInfo);
        setShowTypeSelector(false);
    };
    const handleRetireAsset = async (asset: IAsset) => {
        if (!dataProvider || !confirm(`Retire asset ${asset.assetTag}?`))
            return;
        try {
            await dataProvider.updateAsset(asset.id, { status: AssetStatus.Retired });
            const currentUserData = await dataProvider.getCurrentUser();
            await dataProvider.createAssetHistory({
                assetId: asset.id as string,
                action: "Retired",
                changeDate: new Date().toISOString(),
                changedBy: {
                    id: currentUserData.id,
                    displayName: currentUserData.displayName,
                    email: currentUserData.email || "",
                },
                source: "Manual",
            });
            loadAssets();
        }
        catch (e) {
            console.error(e);
        }
    };
    const commandBarItems: ICommandBarItemProps[] = [
        {
            key: "newItem",
            text: strings.AssetManagementNew,
            iconProps: { iconName: "Add" },
            onClick: handleNewClick,
        },
        {
            key: "syncIntune",
            text: isSyncing ? "Syncing..." : "Sync from Intune",
            iconProps: { iconName: "Sync" },
            disabled: isSyncing,
            onClick: () => {
                void handleSyncIntune();
            },
        },
        {
            key: "refresh",
            text: strings.AssetManagementRefresh,
            iconProps: { iconName: "Refresh" },
            onClick: () => {
                void loadAssets();
            },
        },
    ];
    const renderContent = () => {
        switch (viewMode) {
            case "dashboard":
                return <ITAMDashboard />;
            case "licenses":
                return <M365LicenseDashboard />;
            case "assets":
                if (isLoading) {
                    return <Spinner label={strings.AssetManagementLoadingLabel}/>;
                }
                return (<AssetList assets={assets} isLoading={isLoading} onAssetSelected={handleItemClick} onAssetEdit={handleItemClick} onAssetRetire={handleRetireAsset} onRefresh={loadAssets}/>);
            default:
                return null;
        }
    };
    return (<Stack tokens={{ childrenGap: 16 }} className={styles.pageContainer}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.pageHeader}>
        <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 12 }}>
          <Icon iconName="ProductCatalog" styles={{ root: { fontSize: 24, color: "#0f6cbd" } }}/>
          <Stack>
            <h1 className={styles.pageTitle}>IT Asset Management</h1>
            <p className={styles.pageSubtitle}>
              Manage hardware, software, and licenses
            </p>
          </Stack>
        </Stack>
      </Stack>

      <Pivot aria-label="ITAM Views" selectedKey={viewMode} onLinkClick={(item) => setViewMode((item?.props.itemKey as ViewMode) || "dashboard")} styles={{
            root: { borderBottom: "1px solid #e0e0e0", marginBottom: 8 },
            link: { marginRight: 8 },
            linkIsSelected: { fontWeight: 600 },
        }}>
        <PivotItem headerText="Dashboard" itemKey="dashboard" itemIcon="ViewDashboard"/>
        <PivotItem headerText="All Assets" itemKey="assets" itemIcon="AllApps" itemCount={assets.length}/>

        <PivotItem headerText="Licenses" itemKey="licenses" itemIcon="Ribbon"/>
      </Pivot>

      {viewMode === "assets" && (<CommandBar items={commandBarItems} styles={{ root: { padding: 0, marginBottom: 8 } }}/>)}

      {renderContent()}

      <Panel isOpen={isPanelOpen} onDismiss={() => setIsPanelOpen(false)} headerText={showTypeSelector
            ? "Create New Asset"
            : selectedAsset?.id
                ? `Edit: ${selectedAsset.assetTag}`
                : "New Asset Details"} type={PanelType.medium} closeButtonAriaLabel={strings.Close} styles={{
            main: { backgroundColor: "#fafafa" },
            headerText: { fontSize: 20, fontWeight: 600 },
            header: {
                borderBottom: "1px solid #e0e0e0",
                paddingBottom: 16,
                marginBottom: 0,
            },
            content: { paddingTop: 20 },
            commands: { marginTop: 0 },
        }} isFooterAtBottom={true}>
        {isPanelOpen && (<Stack tokens={{ childrenGap: 16 }}>
            {showTypeSelector ? (<AssetTypeSelector onSelect={handleTypeSelect}/>) : (<AssetForm asset={selectedAsset as IAsset} onSave={handleCreate} onCancel={() => setIsPanelOpen(false)} isSaving={isSaving} selectedTypeInfo={selectedAssetTypeInfo} onChangeType={() => setShowTypeSelector(true)} isCreateMode={!selectedAsset?.id}/>)}
          </Stack>)}
      </Panel>
    </Stack>);
};
export default AssetManagement;
