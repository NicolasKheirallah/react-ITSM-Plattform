import * as React from "react";
import { Stack, Spinner, SpinnerSize, MessageBar, MessageBarType, Icon, IconButton, TooltipHost, } from "@fluentui/react";
import { useAppContext, useDataProvider } from "../../state/AppContext";
import { IAsset, AssetStatus, AssetType, IM365License, } from "../../data/models";
import { M365LicenseService } from "../../services/M365LicenseService";
import styles from "./ITAM.module.scss";
const typeIcons: Record<string, string> = {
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
const statusIcons: Record<string, string> = {
    [AssetStatus.InStock]: "CheckMark",
    [AssetStatus.Assigned]: "Contact",
    [AssetStatus.InTransit]: "Car",
    [AssetStatus.InRepair]: "Repair",
    [AssetStatus.Retired]: "Archive",
    [AssetStatus.Disposed]: "Delete",
    [AssetStatus.Lost]: "Warning",
    [AssetStatus.OnOrder]: "ShoppingCart",
    [AssetStatus.Reserved]: "Clock",
    [AssetStatus.Loaner]: "TemporaryUser",
    [AssetStatus.RMA]: "Return",
    [AssetStatus.EndOfLife]: "EventDeclined",
    [AssetStatus.PendingReceipt]: "Package",
};
const getStatusClassName = (status: AssetStatus): string => {
    const map: Record<string, string> = {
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
    return map[status] || styles.default;
};
const getTypeClassName = (type: string): string => {
    const typeKey = type.toLowerCase();
    const map: Record<string, string> = {
        laptop: styles.laptop,
        desktop: styles.desktop,
        mobile: styles.mobile,
        tablet: styles.tablet,
        printer: styles.printer,
        server: styles.server,
        network: styles.network,
        accessory: styles.accessory,
        other: styles.other,
    };
    return map[typeKey] || styles.other;
};
const getLicenseStatus = (available: number, total: number): "healthy" | "warning" | "critical" => {
    if (total === 0)
        return "healthy";
    const utilizationPct = ((total - available) / total) * 100;
    if (available === 0)
        return "critical";
    if (available < 5 || utilizationPct > 90)
        return "warning";
    return "healthy";
};
const getLicenseStatusClassName = (status: "healthy" | "warning" | "critical"): string => {
    const map: Record<string, string> = {
        healthy: styles.healthy,
        warning: styles.warning,
        critical: styles.critical,
    };
    return map[status] || styles.healthy;
};
interface IDashboardSummary {
    totalAssets: number;
    totalValue: number;
    totalDepreciatedValue: number;
    byStatus: Record<string, number>;
    byType: Record<string, number>;
    warrantyExpiring: IAsset[];
    recentActivity: IAsset[];
    unassigned: number;
    licensed: {
        total: number;
        available: number;
    };
}
export const ITAMDashboard: React.FC = () => {
    const { state } = useAppContext();
    const dataProvider = useDataProvider();
    const settings = state.settings?.generalSettings;
    const currencySymbol = settings?.itamCurrencySymbol || "$";
    const warrantyAlertDays = settings?.itamWarrantyAlertDays || 30;
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [summary, setSummary] = React.useState<IDashboardSummary | null>(null);
    const [licenses, setLicenses] = React.useState<IM365License[]>([]);
    const loadDashboard = React.useCallback(async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        setError(null);
        try {
            const assetsResult = await dataProvider.getAssets();
            const assets = assetsResult.success && assetsResult.data
                ? assetsResult.data.items
                : [];
            const byStatus: Record<string, number> = {};
            const byType: Record<string, number> = {};
            let totalValue = 0;
            let totalDepreciatedValue = 0;
            let unassigned = 0;
            const warrantyExpiring: IAsset[] = [];
            const alertDate = new Date();
            alertDate.setDate(alertDate.getDate() + warrantyAlertDays);
            const now = new Date();
            for (const asset of assets) {
                byStatus[asset.status] = (byStatus[asset.status] || 0) + 1;
                byType[asset.assetType] = (byType[asset.assetType] || 0) + 1;
                if (asset.cost) {
                    totalValue += asset.cost;
                    if (asset.purchaseDate) {
                        const purchaseDate = new Date(asset.purchaseDate);
                        const ageInMilliseconds = now.getTime() - purchaseDate.getTime();
                        const ageInDays = ageInMilliseconds / (1000 * 60 * 60 * 24);
                        const usefulLifeDays = 4 * 365;
                        if (ageInDays < usefulLifeDays && ageInDays > 0) {
                            const remainingValue = asset.cost * (1 - ageInDays / usefulLifeDays);
                            totalDepreciatedValue += remainingValue;
                        }
                    }
                    else {
                        totalDepreciatedValue += asset.cost;
                    }
                }
                if (asset.status === AssetStatus.InStock)
                    unassigned++;
                if (asset.warrantyExpiration) {
                    const expDate = new Date(asset.warrantyExpiration);
                    if (expDate <= alertDate && expDate >= new Date()) {
                        warrantyExpiring.push(asset);
                    }
                }
            }
            const recentActivity = [...assets]
                .sort((a, b) => new Date(b.modifiedOn || b.createdOn || 0).getTime() -
                new Date(a.modifiedOn || a.createdOn || 0).getTime())
                .slice(0, 5);
            try {
                const graphClient = await dataProvider.getGraphClient();
                const licenseService = new M365LicenseService(graphClient);
                const licenseSummary = await licenseService.getLicenseSummary();
                setLicenses(licenseSummary.licenses);
                setSummary({
                    totalAssets: assets.length,
                    totalValue,
                    totalDepreciatedValue: Math.round(totalDepreciatedValue),
                    byStatus,
                    byType,
                    warrantyExpiring,
                    recentActivity,
                    unassigned,
                    licensed: {
                        total: licenseSummary.totalLicenses,
                        available: licenseSummary.availableLicenses,
                    },
                });
            }
            catch {
                setSummary({
                    totalAssets: assets.length,
                    totalValue,
                    totalDepreciatedValue: totalValue,
                    byStatus,
                    byType,
                    warrantyExpiring,
                    recentActivity,
                    unassigned,
                    licensed: { total: 0, available: 0 },
                });
            }
        }
        catch (err) {
            console.error("Error loading dashboard:", err);
            setError("Failed to load dashboard data.");
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider, warrantyAlertDays]);
    React.useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);
    if (isLoading) {
        return (<Stack horizontalAlign="center" verticalAlign="center" styles={{ root: { minHeight: 400 } }}>
        <Spinner size={SpinnerSize.large} label="Loading ITAM dashboard..."/>
      </Stack>);
    }
    if (error) {
        return (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>);
    }
    if (!summary)
        return null;
    return (<div className={styles.pageContainer}>
      <div className={styles.dashboardHeader}>
        <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
          <div>
            <h1 className={styles.pageTitle}>IT Asset Management</h1>
            <p className={styles.pageSubtitle}>
              Overview of hardware assets and software licenses
            </p>
          </div>
          <TooltipHost content="Refresh dashboard">
            <IconButton iconProps={{ iconName: "Refresh" }} onClick={() => void loadDashboard()} className={styles.refreshButton}/>
          </TooltipHost>
        </Stack>
      </div>

      <div className={styles.dashboardKpiGrid}>
        <div className={`${styles.dashboardKpiCard} ${styles.blue}`}>
          <div className={`${styles.dashboardKpiIcon} ${styles.blue}`}>
            <Icon iconName="Devices3"/>
          </div>
          <span className={styles.dashboardKpiLabel}>Total Assets</span>
          <span className={`${styles.dashboardKpiValue} ${styles.blue}`}>
            {summary.totalAssets.toLocaleString()}
          </span>
        </div>

        <div className={`${styles.dashboardKpiCard} ${styles.green}`}>
          <div className={`${styles.dashboardKpiIcon} ${styles.green}`}>
            <Icon iconName="Money"/>
          </div>
          <span className={styles.dashboardKpiLabel}>Total Value</span>
          <span className={`${styles.dashboardKpiValue} ${styles.green}`}>
            {summary.totalValue.toLocaleString()} {currencySymbol}
          </span>
          <span className={styles.dashboardKpiSubtext}>Purchase cost</span>
        </div>

        <div className={`${styles.dashboardKpiCard} ${styles.teal}`}>
          <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 6 }}>
            <div className={`${styles.dashboardKpiIcon} ${styles.teal}`}>
              <Icon iconName="CalculatorPercentage"/>
            </div>
          </Stack>
          <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 6 }}>
            <span className={styles.dashboardKpiLabel}>Depreciated Value</span>
            <TooltipHost content="4-year straight line depreciation">
              <Icon iconName="Info" style={{ fontSize: 10, color: "#999" }}/>
            </TooltipHost>
          </Stack>
          <span className={`${styles.dashboardKpiValue} ${styles.teal}`}>
            {summary.totalDepreciatedValue.toLocaleString()} {currencySymbol}
          </span>
        </div>

        <div className={`${styles.dashboardKpiCard} ${styles.orange}`}>
          <div className={`${styles.dashboardKpiIcon} ${styles.orange}`}>
            <Icon iconName="BoxCheckmarkSolid"/>
          </div>
          <span className={styles.dashboardKpiLabel}>In Stock</span>
          <span className={styles.dashboardKpiValue}>{summary.unassigned}</span>
          <span className={styles.dashboardKpiSubtext}>Ready to assign</span>
        </div>

        <div className={`${styles.dashboardKpiCard} ${styles.purple}`}>
          <div className={`${styles.dashboardKpiIcon} ${styles.purple}`}>
            <Icon iconName="Certificate"/>
          </div>
          <span className={styles.dashboardKpiLabel}>M365 Licenses</span>
          <span className={styles.dashboardKpiValue}>
            {summary.licensed.total.toLocaleString()}
          </span>
          <span className={styles.dashboardKpiSubtext}>
            {summary.licensed.available.toLocaleString()} available
          </span>
        </div>
      </div>

      {summary.warrantyExpiring.length > 0 && (<div className={styles.dashboardWarrantyAlert}>
          <div className={styles.warrantyAlertIcon}>
            <Icon iconName="Warning"/>
          </div>
          <div className={styles.warrantyAlertContent}>
            <div className={styles.warrantyAlertTitle}>
              {summary.warrantyExpiring.length} asset
              {summary.warrantyExpiring.length > 1 ? "s" : ""} with warranties
              expiring in the next {warrantyAlertDays} days
            </div>
            <div className={styles.warrantyAlertText}>
              {summary.warrantyExpiring
                .slice(0, 3)
                .map((a) => a.assetTag)
                .join(", ")}
              {summary.warrantyExpiring.length > 3 &&
                ` and ${summary.warrantyExpiring.length - 3} more`}
            </div>
          </div>
        </div>)}

      <div className={styles.dashboardChartsGrid}>
        <div className={styles.dashboardChartCard}>
          <div className={`${styles.dashboardChartTitle} ${styles.statusChart}`}>
            Assets by Status
          </div>
          <div>
            {Object.entries(summary.byStatus)
            .sort((a, b) => b[1] - a[1])
            .map(([status, count]) => (<div key={status} className={styles.dashboardStatusRow}>
                  <span className={`${styles.dashboardStatusBadge} ${getStatusClassName(status as AssetStatus)}`}>
                    <Icon iconName={statusIcons[status] || "CircleFill"}/>
                    {status}
                  </span>
                  <span className={styles.dashboardStatusCount}>{count}</span>
                </div>))}
            {Object.keys(summary.byStatus).length === 0 && (<div className={styles.dashboardEmptyState}>
                <Icon iconName="DocumentSearch"/>
                <span>No assets found</span>
              </div>)}
          </div>
        </div>

        <div className={styles.dashboardChartCard}>
          <div className={`${styles.dashboardChartTitle} ${styles.typeChart}`}>
            Assets by Type
          </div>
          <div>
            {Object.entries(summary.byType)
            .sort((a, b) => b[1] - a[1])
            .map(([type, count]) => (<div key={type} className={styles.dashboardTypeRow}>
                  <div className={styles.dashboardTypeInfo}>
                    <div className={`${styles.dashboardTypeIcon} ${getTypeClassName(type)}`}>
                      <Icon iconName={typeIcons[type] || "Devices2"}/>
                    </div>
                    <span className={styles.dashboardTypeName}>{type}</span>
                  </div>
                  <span className={styles.dashboardTypeCount}>{count}</span>
                </div>))}
            {Object.keys(summary.byType).length === 0 && (<div className={styles.dashboardEmptyState}>
                <Icon iconName="Devices3"/>
                <span>No assets found</span>
              </div>)}
          </div>
        </div>

        <div className={styles.dashboardChartCard}>
          <div className={`${styles.dashboardChartTitle} ${styles.licenseChart}`}>
            Top Licenses by Usage
          </div>
          <div>
            {licenses.slice(0, 6).map((license) => {
            const pct = license.totalLicenses > 0
                ? (license.consumedLicenses / license.totalLicenses) * 100
                : 0;
            const status = getLicenseStatus(license.availableLicenses, license.totalLicenses);
            return (<div key={license.id} className={styles.dashboardLicenseRow}>
                  <div className={styles.dashboardLicenseHeader}>
                    <span className={styles.dashboardLicenseName}>
                      {license.displayName}
                    </span>
                    <span className={styles.dashboardLicenseStats}>
                      {license.consumedLicenses}/{license.totalLicenses}
                    </span>
                  </div>
                  <div className={styles.dashboardLicenseBar}>
                    <div className={`${styles.dashboardLicenseFill} ${getLicenseStatusClassName(status)}`} style={{ width: `${Math.min(pct, 100)}%` }}/>
                  </div>
                </div>);
        })}
            {licenses.length === 0 && (<div className={styles.dashboardEmptyState}>
                <Icon iconName="Certificate"/>
                <span>No license data available</span>
              </div>)}
          </div>
        </div>
      </div>

      <div className={styles.dashboardActivityCard}>
        <div className={styles.dashboardActivityTitle}>
          Recent Asset Activity
        </div>
        <div className={styles.dashboardActivityList}>
          {summary.recentActivity.map((asset) => (<div key={asset.id} className={styles.dashboardActivityRow}>
              <div className={styles.dashboardActivityLeft}>
                <div className={`${styles.dashboardActivityIcon} ${getTypeClassName(asset.assetType)}`}>
                  <Icon iconName={typeIcons[asset.assetType] || "Devices2"}/>
                </div>
                <div className={styles.dashboardActivityInfo}>
                  <span className={styles.dashboardActivityTag}>
                    {asset.assetTag}
                  </span>
                  <span className={styles.dashboardActivityModel}>
                    {asset.model} · {asset.manufacturer}
                  </span>
                </div>
              </div>
              <div className={styles.dashboardActivityRight}>
                <span className={`${styles.dashboardActivityStatus} ${getStatusClassName(asset.status)}`}>
                  <Icon iconName={statusIcons[asset.status] || "CircleFill"}/>
                  {asset.status}
                </span>
                <span className={styles.dashboardActivityUser}>
                  {asset.assignedToUser?.displayName ? (<>
                      <Icon iconName="Contact"/>
                      {asset.assignedToUser.displayName}
                    </>) : (<>
                      <Icon iconName="Remove"/>
                      Unassigned
                    </>)}
                </span>
              </div>
            </div>))}
          {summary.recentActivity.length === 0 && (<div className={styles.dashboardEmptyState}>
              <Icon iconName="Clock"/>
              <span>No recent activity</span>
            </div>)}
        </div>
      </div>
    </div>);
};
export default ITAMDashboard;
