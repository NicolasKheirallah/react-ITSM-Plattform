import * as React from "react";
import { Stack, Text, Spinner, SpinnerSize, MessageBar, MessageBarType, SearchBox, Icon, SelectionMode, CheckboxVisibility, DetailsListLayoutMode, Panel, PanelType, PrimaryButton, DefaultButton, Persona, PersonaSize, IconButton, TooltipHost, Label, ShimmeredDetailsList, IColumn, } from "@fluentui/react";
import { PeoplePicker, PrincipalType, IPeoplePickerContext, } from "@pnp/spfx-controls-react/lib/PeoplePicker";
import { useAppContext, useDataProvider } from "../../state/AppContext";
import { M365LicenseService } from "../../services/M365LicenseService";
import { IM365License, ILicenseAssignment } from "../../data/models";
import styles from "./ITAM.module.scss";
function getLicenseIcon(skuPartNumber: string): {
    icon: string;
    category: string;
} {
    const sku = skuPartNumber.toLowerCase();
    if (sku.includes("copilot"))
        return { icon: "Robot", category: "copilot" };
    if (sku.includes("teams"))
        return { icon: "TeamsLogo", category: "teams" };
    if (sku.includes("power_bi"))
        return { icon: "PowerBILogo", category: "powerbi" };
    if (sku.includes("project"))
        return { icon: "ProjectLogo32", category: "office" };
    if (sku.includes("visio"))
        return { icon: "VisioLogo", category: "office" };
    if (sku.includes("intune"))
        return { icon: "Devices3", category: "security" };
    if (sku.includes("defender") || sku.includes("atp"))
        return { icon: "Shield", category: "security" };
    if (sku.includes("ems") || sku.includes("aad"))
        return { icon: "AADLogo", category: "security" };
    if (sku.includes("exchange"))
        return { icon: "ExchangeLogo", category: "office" };
    if (sku.includes("flow") || sku.includes("power_automate"))
        return { icon: "Flow", category: "powerbi" };
    if (sku.includes("powerapps"))
        return { icon: "PowerApps", category: "powerbi" };
    if (sku.includes("spe_") ||
        sku.includes("m365") ||
        sku.includes("enterprise") ||
        sku.includes("developerpack") ||
        sku.includes("office"))
        return { icon: "OfficeLogo", category: "office" };
    return { icon: "ProductCatalog", category: "default" };
}
function getUtilizationStatus(available: number, total: number): "healthy" | "warning" | "critical" {
    if (total === 0)
        return "healthy";
    const utilizationPct = ((total - available) / total) * 100;
    if (available === 0)
        return "critical";
    if (available < 5 || utilizationPct > 90)
        return "warning";
    return "healthy";
}
function getCategoryClassName(category: string): string {
    const categoryMap: Record<string, string> = {
        office: styles.office,
        teams: styles.teams,
        powerbi: styles.powerbi,
        copilot: styles.copilot,
        security: styles.security,
        default: styles.default,
    };
    return categoryMap[category] || styles.default;
}
function getStatusClassName(status: "healthy" | "warning" | "critical"): string {
    const statusMap: Record<string, string> = {
        healthy: styles.healthy,
        warning: styles.warning,
        critical: styles.critical,
    };
    return statusMap[status] || styles.healthy;
}
export const M365LicenseDashboard: React.FC = () => {
    const { state } = useAppContext();
    const dataProvider = useDataProvider();
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [licenses, setLicenses] = React.useState<IM365License[]>([]);
    const [selectedLicense, setSelectedLicense] = React.useState<IM365License | null>(null);
    const [licenseAssignments, setLicenseAssignments] = React.useState<ILicenseAssignment[]>([]);
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    const [isAssignPanelOpen, setIsAssignPanelOpen] = React.useState(false);
    const [isLoadingAssignments, setIsLoadingAssignments] = React.useState(false);
    const [searchText, setSearchText] = React.useState("");
    const [totalLicenses, setTotalLicenses] = React.useState(0);
    const [usedLicenses, setUsedLicenses] = React.useState(0);
    const [isAssigning, setIsAssigning] = React.useState(false);
    const [selectedUsers, setSelectedUsers] = React.useState<Array<{
        id: string;
        loginName: string;
    }>>([]);
    const peoplePickerContext: IPeoplePickerContext | undefined = React.useMemo(() => {
        if (!state.webPartContext)
            return undefined;
        return {
            absoluteUrl: state.webPartContext.pageContext.web.absoluteUrl,
            msGraphClientFactory: state.webPartContext.msGraphClientFactory,
            spHttpClient: state.webPartContext.spHttpClient,
        } as unknown as IPeoplePickerContext;
    }, [state.webPartContext]);
    const loadLicenses = React.useCallback(async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        setError(null);
        try {
            const graphClient = await dataProvider.getGraphClient();
            const licenseService = new M365LicenseService(graphClient);
            const summary = await licenseService.getLicenseSummary();
            setLicenses(summary.licenses);
            setTotalLicenses(summary.totalLicenses);
            setUsedLicenses(summary.usedLicenses);
        }
        catch (err) {
            console.error("Error loading licenses:", err);
            setError("Failed to load M365 licenses. Ensure Organization.Read.All permission is granted.");
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider]);
    React.useEffect(() => {
        loadLicenses();
    }, [loadLicenses]);
    const handleLicenseClick = async (license: IM365License) => {
        if (!dataProvider)
            return;
        setSelectedLicense(license);
        setIsPanelOpen(true);
        setIsLoadingAssignments(true);
        try {
            const graphClient = await dataProvider.getGraphClient();
            const licenseService = new M365LicenseService(graphClient);
            const assignments = await licenseService.getUsersWithLicense(license.skuId);
            setLicenseAssignments(assignments);
        }
        catch (err) {
            console.error("Error loading license assignments:", err);
        }
        finally {
            setIsLoadingAssignments(false);
        }
    };
    const handleRemoveLicense = async (userId: string, skuId: string) => {
        if (!dataProvider || !confirm("Remove this license from the user?"))
            return;
        try {
            const graphClient = await dataProvider.getGraphClient();
            const licenseService = new M365LicenseService(graphClient);
            await licenseService.removeLicense(userId, skuId);
            if (selectedLicense) {
                const assignments = await licenseService.getUsersWithLicense(skuId);
                setLicenseAssignments(assignments);
            }
            await loadLicenses();
        }
        catch (err) {
            console.error("Error removing license:", err);
            alert("Failed to remove license.");
        }
    };
    const handleBulkAssignLicense = async () => {
        if (!dataProvider || !selectedLicense || selectedUsers.length === 0)
            return;
        setIsAssigning(true);
        let successCount = 0;
        let failCount = 0;
        try {
            const graphClient = await dataProvider.getGraphClient();
            const licenseService = new M365LicenseService(graphClient);
            for (const user of selectedUsers) {
                try {
                    await licenseService.assignLicense({
                        userId: user.loginName,
                        skuId: selectedLicense.skuId,
                    });
                    successCount++;
                }
                catch (e) {
                    console.error(`Failed to assign to ${user.loginName}`, e);
                    failCount++;
                }
            }
            const assignments = await licenseService.getUsersWithLicense(selectedLicense.skuId);
            setLicenseAssignments(assignments);
            await loadLicenses();
            setIsAssignPanelOpen(false);
            setSelectedUsers([]);
            if (failCount > 0) {
                alert(`Assignment Complete.\nSuccess: ${successCount}\nFailed: ${failCount}`);
            }
        }
        catch (err) {
            console.error("Error assigning license:", err);
            alert("Failed to assign license. Please check permissions.");
        }
        finally {
            setIsAssigning(false);
        }
    };
    const filteredLicenses = React.useMemo(() => {
        if (!searchText)
            return licenses;
        const search = searchText.toLowerCase();
        return licenses.filter((l) => l.displayName.toLowerCase().includes(search) ||
            l.skuPartNumber.toLowerCase().includes(search));
    }, [licenses, searchText]);
    const assignmentColumns: IColumn[] = [
        {
            key: "user",
            name: "User",
            minWidth: 200,
            maxWidth: 350,
            onRender: (item: ILicenseAssignment) => (<Persona text={item.userDisplayName} secondaryText={item.userEmail} size={PersonaSize.size32} showSecondaryText styles={{
                    primaryText: { fontWeight: 500, fontSize: 13 },
                    secondaryText: { fontSize: 12 },
                }}/>),
        },
        {
            key: "actions",
            name: "",
            minWidth: 40,
            maxWidth: 40,
            onRender: (item: ILicenseAssignment) => (<IconButton iconProps={{ iconName: "Cancel" }} title="Remove license" ariaLabel="Remove license" className={styles.removeUserButton} onClick={() => void handleRemoveLicense(item.userId, item.skuId)}/>),
        },
    ];
    if (isLoading) {
        return (<Stack horizontalAlign="center" verticalAlign="center" styles={{ root: { minHeight: 400 } }}>
        <Spinner size={SpinnerSize.large} label="Loading M365 licenses..."/>
      </Stack>);
    }
    if (error) {
        return <MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>;
    }
    const usagePercent = totalLicenses > 0 ? Math.round((usedLicenses / totalLicenses) * 100) : 0;
    const availableLicenses = totalLicenses - usedLicenses;
    return (<div className={styles.licenseDashboard}>
      
      <div className={styles.licenseHeader}>
        <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
          <div>
            <h1 className={styles.licenseTitle}>
              <Icon iconName="OfficeLogo" style={{ fontSize: 24, color: "#d83b01" }}/>
              M365 License Management
            </h1>
            <p className={styles.licenseSubtitle}>View and manage organization licenses</p>
          </div>
          <TooltipHost content="Refresh licenses">
            <IconButton iconProps={{ iconName: "Refresh" }} onClick={() => void loadLicenses()} styles={{
            root: {
                backgroundColor: "#f5f5f5",
                borderRadius: 8,
                width: 36,
                height: 36,
            },
        }}/>
          </TooltipHost>
        </Stack>
      </div>

      
      <div className={styles.licenseSummaryGrid}>
        <div className={`${styles.licenseKpiCard} ${styles.primary}`}>
          <div className={`${styles.kpiIconWrapper} ${styles.primary}`}>
            <Icon iconName="Database"/>
          </div>
          <div className={styles.kpiLabel}>Total Licenses</div>
          <div className={`${styles.kpiValue} ${styles.primary}`}>
            {totalLicenses.toLocaleString()}
          </div>
        </div>

        <div className={styles.licenseKpiCard}>
          <div className={`${styles.kpiIconWrapper} ${styles.neutral}`}>
            <Icon iconName="ContactCard"/>
          </div>
          <div className={styles.kpiLabel}>Assigned</div>
          <div className={styles.kpiValue}>{usedLicenses.toLocaleString()}</div>
          <div className={styles.kpiSubtext}>{usagePercent}% utilized</div>
        </div>

        <div className={`${styles.licenseKpiCard} ${styles.success}`}>
          <div className={`${styles.kpiIconWrapper} ${styles.success}`}>
            <Icon iconName="CheckboxComposite"/>
          </div>
          <div className={styles.kpiLabel}>Available</div>
          <div className={`${styles.kpiValue} ${styles.success}`}>
            {availableLicenses.toLocaleString()}
          </div>
        </div>

        <div className={styles.licenseKpiCard}>
          <div className={`${styles.kpiIconWrapper} ${styles.neutral}`}>
            <Icon iconName="ProductCatalog"/>
          </div>
          <div className={styles.kpiLabel}>License Types</div>
          <div className={styles.kpiValue}>{licenses.length}</div>
        </div>
      </div>

      
      <div className={styles.licenseFilterBar}>
        <SearchBox placeholder="Search licenses..." value={searchText} onChange={(_, v) => setSearchText(v || "")} styles={{
            root: { maxWidth: 320, minWidth: 200 },
            field: { fontSize: 14 },
        }}/>
        <span className={styles.filterCount}>
          {filteredLicenses.length} of {licenses.length} licenses
        </span>
      </div>

      
      <div className={styles.licenseSectionTitle}>All Licenses</div>

      
      <div className={styles.licenseCardsGrid}>
        {filteredLicenses.map((license) => {
            const pct = license.totalLicenses > 0
                ? (license.consumedLicenses / license.totalLicenses) * 100
                : 0;
            const status = getUtilizationStatus(license.availableLicenses, license.totalLicenses);
            const { icon, category } = getLicenseIcon(license.skuPartNumber);
            return (<div key={license.id} className={`${styles.licenseCard} ${getStatusClassName(status)}`} onClick={() => void handleLicenseClick(license)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && void handleLicenseClick(license)}>
              <div className={styles.licenseCardHeader}>
                <div className={styles.licenseCardInfo}>
                  <div className={styles.licenseCardName}>{license.displayName}</div>
                  <div className={styles.licenseCardSku}>{license.skuPartNumber}</div>
                </div>
                <div className={`${styles.licenseCardIcon} ${getCategoryClassName(category)}`}>
                  <Icon iconName={icon}/>
                </div>
              </div>

              <div className={styles.licenseProgressWrapper}>
                <div className={styles.licenseProgressBar}>
                  <div className={`${styles.licenseProgressFill} ${getStatusClassName(status)}`} style={{ width: `${Math.min(pct, 100)}%` }}/>
                </div>
                <div className={styles.licenseProgressLabel}>
                  <span className={styles.licenseUsageText}>
                    <strong>{license.consumedLicenses.toLocaleString()}</strong> / {license.totalLicenses.toLocaleString()} used
                  </span>
                  <span className={`${styles.licenseAvailableText} ${getStatusClassName(status)}`}>
                    {license.availableLicenses.toLocaleString()} available
                  </span>
                </div>
              </div>

              {status === "warning" && license.availableLicenses > 0 && (<div className={`${styles.licenseAlert} ${styles.warning}`}>
                  <Icon iconName="Warning"/>
                  <span>Low availability — only {license.availableLicenses} remaining</span>
                </div>)}

              {status === "critical" && (<div className={`${styles.licenseAlert} ${styles.critical}`}>
                  <Icon iconName="ErrorBadge"/>
                  <span>No licenses available</span>
                </div>)}
            </div>);
        })}
      </div>

      
      <Panel isOpen={isPanelOpen} onDismiss={() => setIsPanelOpen(false)} headerText={selectedLicense?.displayName || "License Details"} type={PanelType.medium} isLightDismiss={false} styles={{
            headerText: { fontSize: 18, fontWeight: 600 },
            header: { borderBottom: "1px solid #e0e0e0", paddingBottom: 12 },
            content: { padding: 20 },
        }}>
        {selectedLicense && (<Stack tokens={{ childrenGap: 24 }}>
            
            <div className={styles.licensePanelHeader}>
              <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 16 }}>
                <div className={`${styles.licenseCardIcon} ${getCategoryClassName(getLicenseIcon(selectedLicense.skuPartNumber).category)}`} style={{ width: 56, height: 56, fontSize: 28 }}>
                  <Icon iconName={getLicenseIcon(selectedLicense.skuPartNumber).icon}/>
                </div>
                <div>
                  <Text style={{ fontSize: 11, color: "#616161", display: "block", marginBottom: 2 }}>
                    {selectedLicense.skuPartNumber}
                  </Text>
                  <Text style={{ fontSize: 16, fontWeight: 600, display: "block" }}>
                    {selectedLicense.displayName}
                  </Text>
                  <div className={`${styles.utilizationBadge} ${getStatusClassName(getUtilizationStatus(selectedLicense.availableLicenses, selectedLicense.totalLicenses))}`} style={{ marginTop: 8 }}>
                    <Icon iconName={selectedLicense.status === "Enabled" ? "CheckMark" : "StatusCircleQuestionMark"} style={{ fontSize: 10 }}/>
                    {selectedLicense.status}
                  </div>
                </div>
              </Stack>

              <div className={styles.licensePanelGrid}>
                <div className={styles.licensePanelStat}>
                  <div className={styles.statValue}>{selectedLicense.totalLicenses.toLocaleString()}</div>
                  <div className={styles.statLabel}>Total</div>
                </div>
                <div className={styles.licensePanelStat}>
                  <div className={`${styles.statValue} ${styles.consumed}`}>{selectedLicense.consumedLicenses.toLocaleString()}</div>
                  <div className={styles.statLabel}>Consumed</div>
                </div>
                <div className={styles.licensePanelStat}>
                  <div className={`${styles.statValue} ${styles.available}`}>{selectedLicense.availableLicenses.toLocaleString()}</div>
                  <div className={styles.statLabel}>Available</div>
                </div>
              </div>
            </div>

            
            <div className={styles.licensePanelSection}>
              <div className={styles.licenseSectionTitle}>
                Service Plans ({selectedLicense.servicePlans.length})
              </div>
              <div className={styles.servicePlansContainer}>
                {selectedLicense.servicePlans.slice(0, 15).map((sp, idx) => (<div key={idx} className={styles.servicePlanItem}>
                    <span className={styles.servicePlanName}>{sp.servicePlanName}</span>
                    <span className={`${styles.servicePlanStatus} ${sp.provisioningStatus === "Success" ? styles.enabled : sp.provisioningStatus === "Disabled" ? styles.disabled : styles.pending}`}>
                      <Icon iconName={sp.provisioningStatus === "Success" ? "CheckMark" : sp.provisioningStatus === "Disabled" ? "Cancel" : "Clock"} style={{ fontSize: 10 }}/>
                      {sp.provisioningStatus === "Success" ? "Enabled" : sp.provisioningStatus}
                    </span>
                  </div>))}
                {selectedLicense.servicePlans.length > 15 && (<div style={{ padding: "12px 16px", color: "#8a8a8a", fontSize: 12 }}>
                    +{selectedLicense.servicePlans.length - 15} more service plans
                  </div>)}
              </div>
            </div>

            
            <div className={styles.licensePanelSection}>
              <div className={styles.assignedUsersHeader}>
                <span className={styles.assignedUsersTitle}>
                  Assigned Users ({licenseAssignments.length})
                </span>
                <PrimaryButton iconProps={{ iconName: "Add" }} text="Assign" onClick={() => setIsAssignPanelOpen(true)} disabled={selectedLicense.availableLicenses === 0} styles={{ root: { borderRadius: 6, height: 32 } }}/>
              </div>

              {isLoadingAssignments ? (<Spinner size={SpinnerSize.medium} label="Loading users..."/>) : licenseAssignments.length > 0 ? (<div className={styles.assignedUsersContainer}>
                  <ShimmeredDetailsList items={licenseAssignments} columns={assignmentColumns} selectionMode={SelectionMode.none} checkboxVisibility={CheckboxVisibility.hidden} layoutMode={DetailsListLayoutMode.justified} compact/>
                </div>) : (<div className={styles.emptyUsersState}>
                  <Icon iconName="People"/>
                  <span>No users assigned to this license</span>
                </div>)}
            </div>
          </Stack>)}
      </Panel>

      
      <Panel isOpen={isAssignPanelOpen} onDismiss={() => {
            setIsAssignPanelOpen(false);
            setSelectedUsers([]);
        }} headerText="Assign License" type={PanelType.smallFixedFar} isLightDismiss={false} isBlocking={true} styles={{
            headerText: { fontSize: 18, fontWeight: 600 },
            header: { borderBottom: "1px solid #e0e0e0", paddingBottom: 12 },
            content: { padding: 20 },
        }} onRenderFooterContent={() => (<Stack horizontal tokens={{ childrenGap: 8 }} style={{ padding: "16px 0" }}>
            <PrimaryButton text={isAssigning ? "Assigning..." : "Assign License"} onClick={() => void handleBulkAssignLicense()} disabled={selectedUsers.length === 0 || isAssigning} styles={{ root: { borderRadius: 6 } }}/>
            <DefaultButton text="Cancel" onClick={() => {
                setIsAssignPanelOpen(false);
                setSelectedUsers([]);
            }} styles={{ root: { borderRadius: 6 } }}/>
          </Stack>)} isFooterAtBottom>
        <Stack tokens={{ childrenGap: 20 }}>
          {selectedLicense && (<div className={styles.assignmentPreview}>
              <div className={styles.assignmentPreviewIcon}>
                <Icon iconName={getLicenseIcon(selectedLicense.skuPartNumber).icon}/>
              </div>
              <div className={styles.assignmentPreviewInfo}>
                <div className={styles.assignmentPreviewName}>{selectedLicense.displayName}</div>
                <div className={styles.assignmentPreviewAvailable}>
                  {selectedLicense.availableLicenses.toLocaleString()} licenses available
                </div>
              </div>
            </div>)}

          <div>
            <Label required>Select Users (Max 10)</Label>
            {peoplePickerContext ? (<PeoplePicker context={peoplePickerContext} personSelectionLimit={10} required showHiddenInUI={false} principalTypes={[PrincipalType.User]} resolveDelay={300} placeholder="Search for users..." onChange={(items) => {
                if (items && items.length > 0) {
                    const newUsers = items.map((item) => {
                        const anyItem = item as any;
                        let email = anyItem.secondaryText || "";
                        if (!email && anyItem.loginName) {
                            const loginName = anyItem.loginName as string;
                            if (loginName.includes("|")) {
                                const parts = loginName.split("|");
                                email = parts[parts.length - 1] || "";
                            }
                            else if (loginName.includes("@")) {
                                email = loginName;
                            }
                        }
                        if (!email && anyItem.text && anyItem.text.includes("@")) {
                            email = anyItem.text;
                        }
                        return {
                            id: anyItem.id || "",
                            loginName: email,
                        };
                    });
                    setSelectedUsers(newUsers);
                }
                else {
                    setSelectedUsers([]);
                }
            }}/>) : (<MessageBar messageBarType={MessageBarType.warning}>
                PeoplePicker context not available. Please ensure the web part is properly configured.
              </MessageBar>)}
            <Text style={{ fontSize: 12, color: "#616161", marginTop: 8, display: "block" }}>
              Start typing to search for users in your organization.
            </Text>
          </div>

          {selectedUsers.length > 0 && (<div className={styles.assignmentReadyBanner}>
              <Icon iconName="CheckMark"/>
              <span>
                Ready to assign to <strong>{selectedUsers.length} user{selectedUsers.length > 1 ? "s" : ""}</strong>
              </span>
            </div>)}
        </Stack>
      </Panel>
    </div>);
};
export default M365LicenseDashboard;
