import * as React from "react";
import { Stack, Text, SearchBox, Icon, PrimaryButton } from "@fluentui/react";
import {
  useAppContext,
  useCurrentUser,
  useDataProvider,
} from "../../state/AppContext";
import { IAsset, TicketType } from "../../data/models";
import { ServiceCatalog } from "../service-catalog";
import { KnowledgeHome } from "../knowledge/KnowledgeHome";
import { TicketList } from "../tickets/TicketList";
import { RequestList } from "../tickets/RequestList";
import { AssetList } from "../itam/AssetList";
import { FeatureErrorBoundary } from "../../components/common";
import styles from "./EmployeePortal.module.scss";
import * as strings from "SupportHubWebPartStrings";
const getTimeBasedGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good evening";
};
interface ITabConfig {
  key: string;
  label: string;
  icon: string;
  requiresPermission?: string;
}
const TABS: ITabConfig[] = [
  { key: "catalog", label: "Service Catalog", icon: "GridViewMedium" },
  {
    key: "tickets",
    label: "My Tickets",
    icon: "Ticket",
    requiresPermission: "tickets",
  },
  { key: "requests", label: "My Requests", icon: "TaskManager" },
  { key: "assets", label: "Assets", icon: "AssetLibrary" },
  { key: "knowledge", label: "Knowledge Base", icon: "BookAnswers" },
];
export interface IEmployeePortalProps {
  onSwitchToAgent?: () => void;
}
export const EmployeePortal: React.FC<IEmployeePortalProps> = (props) => {
  const { onSwitchToAgent } = props;
  const { state, dispatch, canAccessModule } = useAppContext();
  const currentUser = useCurrentUser();
  const dataProvider = useDataProvider();
  const generalSettings = state.settings?.generalSettings;
  const [activeTab, setActiveTab] = React.useState("catalog");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [myAssets, setMyAssets] = React.useState<IAsset[]>([]);
  const [isLoadingAssets, setIsLoadingAssets] = React.useState(false);
  const [isSearchFocused, setIsSearchFocused] = React.useState(false);
  const canViewTickets = canAccessModule("tickets");
  const brandPrimary = generalSettings?.brandPrimaryColor || "#0078d4";
  const brandSecondary = generalSettings?.brandSecondaryColor || "#106ebe";
  const brandStyle = React.useMemo(
    () =>
      `.${styles.header}{--brand-primary:${brandPrimary};--brand-secondary:${brandSecondary};}`,
    [brandPrimary, brandSecondary]
  );
  const firstName = React.useMemo(() => {
    if (!currentUser?.displayName) return "";
    const name = currentUser.displayName.split(" ")[0];
    return name;
  }, [currentUser?.displayName]);
  const greeting = getTimeBasedGreeting();
  const visibleTabs = React.useMemo(() => {
    return TABS.filter((tab) => {
      if (tab.requiresPermission === "tickets") return canViewTickets;
      return true;
    });
  }, [canViewTickets]);
  const loadMyAssets = React.useCallback(async () => {
    if (!dataProvider || !currentUser) return;
    setIsLoadingAssets(true);
    try {
      const result = await dataProvider.getAssets();
      if (result.success && result.data) {
        const userEmail = currentUser.email?.toLowerCase();
        const filtered = result.data.items.filter(
          (a) => a.assignedToUser?.email?.toLowerCase() === userEmail
        );
        setMyAssets(filtered);
      }
    } catch (err) {
      console.error("Error loading my assets:", err);
    } finally {
      setIsLoadingAssets(false);
    }
  }, [dataProvider, currentUser]);
  React.useEffect(() => {
    if (activeTab === "assets") {
      loadMyAssets();
    }
  }, [activeTab, loadMyAssets]);
  const handleSearch = (newValue?: string): void => {
    setSearchQuery(newValue || "");
    if (newValue && newValue.length > 2) {
      setActiveTab("search");
    }
  };
  const handleTabClick = (tabKey: string): void => {
    setActiveTab(tabKey);
  };
  const handleCreateTicket = React.useCallback((): void => {
    dispatch({ type: "SELECT_TICKET", ticketId: null });
    dispatch({ type: "OPEN_PANEL", mode: "create" });
  }, [dispatch]);
  return (
    <Stack className={styles.container}>
      <style>{brandStyle}</style>
      <div className={styles.header}>
        {onSwitchToAgent && (
          <div className={styles.switchButton}>
            <Icon
              iconName="Admin"
              className={styles.switchIcon}
              onClick={onSwitchToAgent}
              title={strings.PortalSwitchToAgentTitle}
            />
          </div>
        )}
        <Stack className={styles.welcome} tokens={{ childrenGap: 4 }}>
          <Text variant="xxLarge" className={styles.welcomeTitle}>
            {greeting}
            {firstName ? `, ${firstName}` : ""}
          </Text>
          <Text variant="large" className={styles.welcomeSubtitle}>
            How can we help you today?
          </Text>
        </Stack>

        <div
          className={`${styles.searchContainer} ${
            isSearchFocused ? styles.searchFocused : ""
          }`}
        >
          <div className={styles.searchWrapper}>
            <Icon iconName="Search" className={styles.searchIcon} />
            <SearchBox
              placeholder={strings.PortalSearchPlaceholder}
              value={searchQuery}
              onChange={(_, newValue) => handleSearch(newValue)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              className={styles.searchBox}
            />
          </div>
        </div>

        <div className={styles.quickActions}>
          <button
            className={styles.quickActionBtn}
            onClick={handleCreateTicket}
          >
            <Icon iconName="Add" />
            <span>New ticket</span>
          </button>
          <button
            className={styles.quickActionBtn}
            onClick={() => setActiveTab("requests")}
          >
            <Icon iconName="Search" />
            <span>Track request</span>
          </button>
          <button
            className={styles.quickActionBtn}
            onClick={() => setActiveTab("knowledge")}
          >
            <Icon iconName="Help" />
            <span>Get help</span>
          </button>
        </div>
      </div>

      <div className={styles.tabBar}>
        <nav
          className={styles.tabNav}
          role="tablist"
          aria-label={strings.PortalSectionsLabel}
        >
          {visibleTabs.map((tab) => (
            <button
              key={tab.key}
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`${styles.tabItem} ${
                activeTab === tab.key ? styles.tabItemActive : ""
              }`}
              onClick={() => handleTabClick(tab.key)}
            >
              <Icon iconName={tab.icon} className={styles.tabIcon} />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className={styles.content}>
        {activeTab === "catalog" && (
          <FeatureErrorBoundary featureName="Service Catalog">
            <ServiceCatalog onNavigate={setActiveTab} />
          </FeatureErrorBoundary>
        )}

        {activeTab === "tickets" && canViewTickets && (
          <FeatureErrorBoundary featureName="My Tickets">
            <Stack tokens={{ childrenGap: 12 }}>
              <Stack
                horizontal
                horizontalAlign="space-between"
                verticalAlign="center"
              >
                <Stack>
                  <Text variant="large" className={styles.ticketsTitle}>
                    {strings.MyTicketsTab}
                  </Text>
                  <Text variant="small" className={styles.ticketsSubtitle}>
                    {strings.PortalMyTicketsSubtitle}
                  </Text>
                </Stack>
                <PrimaryButton
                  text={strings.NewTicket}
                  iconProps={{ iconName: "Add" }}
                  onClick={handleCreateTicket}
                />
              </Stack>
              <TicketList viewMode="my" ticketType={TicketType.Incident} />
            </Stack>
          </FeatureErrorBoundary>
        )}

        {activeTab === "requests" && (
          <FeatureErrorBoundary featureName="My Requests">
            <Stack tokens={{ childrenGap: 12 }}>
              <Stack
                horizontal
                horizontalAlign="space-between"
                verticalAlign="center"
              >
                <Stack>
                  <Text variant="large" className={styles.ticketsTitle}>
                    {strings.MyRequestsTab}
                  </Text>
                  <Text variant="small" className={styles.ticketsSubtitle}>
                    {strings.PortalMyRequestsSubtitle}
                  </Text>
                </Stack>
                <PrimaryButton
                  text="New request"
                  iconProps={{ iconName: "Add" }}
                  onClick={() => setActiveTab("catalog")}
                />
              </Stack>
              <RequestList viewMode="my" />
            </Stack>
          </FeatureErrorBoundary>
        )}

        {activeTab === "assets" && (
          <FeatureErrorBoundary featureName="My Assets">
            <Stack tokens={{ childrenGap: 12 }}>
              <Stack>
                <Text variant="large" className={styles.ticketsTitle}>
                  {strings.AssetsTab}
                </Text>
                <Text variant="small" className={styles.ticketsSubtitle}>
                  {strings.PortalMyAssetsSubtitle}
                </Text>
              </Stack>
              <AssetList
                assets={myAssets}
                isLoading={isLoadingAssets}
                onRefresh={loadMyAssets}
                readOnly={true}
              />
            </Stack>
          </FeatureErrorBoundary>
        )}

        {activeTab === "knowledge" && (
          <FeatureErrorBoundary featureName="Knowledge Base">
            <KnowledgeHome searchQuery={searchQuery} />
          </FeatureErrorBoundary>
        )}
      </div>
    </Stack>
  );
};
export default EmployeePortal;
