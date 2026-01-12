import * as React from "react";
import { Stack, Pivot, PivotItem, CommandBar, ICommandBarItemProps, IContextualMenuItem, MessageBar, MessageBarType, ThemeProvider, createTheme, ITheme, getColorFromString, getShade, Shade, isDark, } from "@fluentui/react";
import { useAppContext, useCurrentUser, useConfig } from "../state/AppContext";
import { UserRole, PortalMode, TicketStatus } from "../data/models";
import { AutomationService } from "../services/AutomationService";
import { LoadingSpinner, ErrorState, FeatureErrorBoundary } from "./common";
import { NotificationContainer } from "./common/NotificationContainer";
import { NotificationCenter } from "./common/NotificationCenter";
import { EmployeePortal } from "../features/portal";
import { TicketList } from "../features/tickets/TicketList";
import { TicketPanel } from "../features/tickets/TicketPanel";
import { ChangeList } from "../features/changes/ChangeList";
import { ChangePanel } from "../features/changes/ChangePanel";
import { CmdbView, CIPanel } from "../features/cmdb";
import { Dashboard } from "../features/dashboard";
import { ProblemHome } from "../features/problem/ProblemHome";
import { AssetManagement } from "../features/itam/AssetManagement";
import { SettingsPage } from "../features/settings";
import { Logger } from "../utils/Logger";
import { SLA_CHECK_INTERVAL_MS } from "../utils/Constants";
import * as strings from "SupportHubWebPartStrings";
import styles from "./SupportHub.module.scss";
export const SupportHub: React.FC = () => {
    const { state, dispatch, canViewTeamQueue, canManageChanges, canViewCMDB, hasRole, canAccessModule, canAccessSettings, } = useAppContext();
    const currentUser = useCurrentUser();
    const config = useConfig();
    const enableSlaMonitor = false;
    const generalSettings = state.settings?.generalSettings;
    const { activeTab, isPanelOpen, panelMode, isInitialized, isInitializing, initError, } = state;
    const [portalMode, setPortalMode] = React.useState<PortalMode>(PortalMode.Employee);
    const [portalModeInitialized, setPortalModeInitialized] = React.useState(false);
    React.useEffect(() => {
        if (!portalModeInitialized && currentUser && isInitialized) {
            const isAgent = hasRole(UserRole.Agent) || hasRole(UserRole.Admin);
            let initialMode = PortalMode.Employee;
            if (generalSettings?.defaultPortalMode === "agent" && isAgent) {
                initialMode = PortalMode.Agent;
            }
            else if (generalSettings?.defaultPortalMode === "employee") {
                initialMode = PortalMode.Employee;
            }
            else {
                initialMode = isAgent ? PortalMode.Agent : PortalMode.Employee;
            }
            setPortalMode(initialMode);
            setPortalModeInitialized(true);
        }
    }, [
        portalModeInitialized,
        currentUser,
        hasRole,
        isInitialized,
        generalSettings,
    ]);
    const canAgentView = hasRole(UserRole.Agent) || hasRole(UserRole.Admin);
    const canAdminView = canAccessSettings();
    const setPortalModeSafe = React.useCallback((mode: PortalMode): void => {
        if (mode === PortalMode.Employee) {
            setPortalMode(PortalMode.Employee);
            return;
        }
        if (mode === PortalMode.Agent && canAgentView) {
            setPortalMode(PortalMode.Agent);
            return;
        }
        if (mode === PortalMode.Admin && canAdminView) {
            setPortalMode(PortalMode.Admin);
            return;
        }
    }, [canAgentView, canAdminView]);
    React.useEffect(() => {
        if (!enableSlaMonitor)
            return;
        if (!state.dataProvider)
            return;
        let isCancelled = false;
        let isChecking = false;
        const checkSLA = async (): Promise<void> => {
            if (isChecking || isCancelled)
                return;
            isChecking = true;
            try {
                const result = await state.dataProvider?.getTickets({
                    status: [
                        TicketStatus.New,
                        TicketStatus.InProgress,
                        TicketStatus.WaitingForCustomer,
                        TicketStatus.OnHold,
                    ],
                });
                if (isCancelled)
                    return;
                if (result?.success && result.data) {
                    const now = new Date();
                    result.data.items.forEach((t) => {
                        if (t.slaResolutionDue &&
                            new Date(t.slaResolutionDue) < now &&
                            !t.slaResolutionMet) {
                            Logger.warn(`SLA breach detected for ${t.ticketNumber}`);
                            AutomationService.getInstance().onSlaBreached(t);
                        }
                    });
                }
            }
            catch (error) {
                if (!isCancelled) {
                    Logger.error("SLA check failed", error);
                }
            }
            finally {
                isChecking = false;
            }
        };
        checkSLA();
        const interval = setInterval(checkSLA, SLA_CHECK_INTERVAL_MS);
        return () => {
            isCancelled = true;
            clearInterval(interval);
        };
    }, [state.dataProvider, enableSlaMonitor]);
    const [isNotificationOpen, setIsNotificationOpen] = React.useState(false);
    const [notificationTargetEl, setNotificationTargetEl] = React.useState<HTMLElement | null>(null);
    const [isBannerDismissed, setIsBannerDismissed] = React.useState(false);
    const bannerMessage = generalSettings?.bannerMessage || "";
    const bannerEnabled = generalSettings?.bannerEnabled === true;
    const bannerType = generalSettings?.bannerType || "info";
    const bannerLinkUrl = generalSettings?.bannerLinkUrl || "";
    const bannerLinkText = generalSettings?.bannerLinkText || "";
    const bannerDismissible = generalSettings?.bannerDismissible !== false;
    React.useEffect(() => {
        setIsBannerDismissed(false);
    }, [bannerMessage, bannerEnabled]);
    const brandPrimaryColor = generalSettings?.brandPrimaryColor || "#0078d4";
    const brandSecondaryColor = generalSettings?.brandSecondaryColor || "#2b88d8";
    const brandTextColor = getColorFromString(brandPrimaryColor) &&
        isDark(getColorFromString(brandPrimaryColor)!)
        ? "#ffffff"
        : "#1b1a19";
    const brandStyle = React.useMemo(() => `.${styles.brandBar}{--brand-primary:${brandPrimaryColor};--brand-secondary:${brandSecondaryColor};--brand-text:${brandTextColor};}`, [brandPrimaryColor, brandSecondaryColor, brandTextColor]);
    const toggleNotifications = React.useCallback((ev?: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
        if (ev) {
            setNotificationTargetEl(ev.currentTarget as HTMLElement);
        }
        setIsNotificationOpen((prev) => !prev);
    }, []);
    const theme: ITheme = React.useMemo(() => {
        const primary = generalSettings?.brandPrimaryColor || "#0078d4";
        const secondary = generalSettings?.brandSecondaryColor || "";
        const primaryColor = getColorFromString(primary) || getColorFromString("#0078d4");
        const fallbackPalette = {
            themePrimary: "#0078d4",
            themeLighterAlt: "#eff6fc",
            themeLighter: "#deecf9",
            themeLight: "#c7e0f4",
            themeTertiary: "#71afe5",
            themeSecondary: "#2b88d8",
            themeDarkAlt: "#106ebe",
            themeDark: "#005a9e",
            themeDarker: "#004578",
        };
        if (!primaryColor) {
            return createTheme({ palette: fallbackPalette });
        }
        const shade = (value: Shade, fallback: string): string => getShade(primaryColor, value)?.str || fallback;
        return createTheme({
            palette: {
                themePrimary: primaryColor.str,
                themeLighterAlt: shade(Shade.Shade1, fallbackPalette.themeLighterAlt),
                themeLighter: shade(Shade.Shade2, fallbackPalette.themeLighter),
                themeLight: shade(Shade.Shade3, fallbackPalette.themeLight),
                themeTertiary: shade(Shade.Shade5, fallbackPalette.themeTertiary),
                themeSecondary: secondary || shade(Shade.Shade6, fallbackPalette.themeSecondary),
                themeDarkAlt: shade(Shade.Shade7, fallbackPalette.themeDarkAlt),
                themeDark: shade(Shade.Shade8, fallbackPalette.themeDark),
                themeDarker: shade(Shade.Shade8, fallbackPalette.themeDarker),
            },
        });
    }, [
        generalSettings?.brandPrimaryColor,
        generalSettings?.brandSecondaryColor,
    ]);
    const handleTabChange = React.useCallback((item?: PivotItem): void => {
        if (item?.props.itemKey) {
            dispatch({ type: "SET_ACTIVE_TAB", tab: item.props.itemKey });
        }
    }, [dispatch]);
    const handlePanelClose = React.useCallback((): void => {
        dispatch({ type: "CLOSE_PANEL" });
    }, [dispatch]);
    const handleCreateTicket = React.useCallback((): void => {
        dispatch({ type: "SELECT_TICKET", ticketId: null });
        dispatch({ type: "OPEN_PANEL", mode: "create" });
    }, [dispatch]);
    const handleCreateChange = React.useCallback((): void => {
        dispatch({ type: "SELECT_CHANGE", changeId: null });
        dispatch({ type: "OPEN_PANEL", mode: "create" });
    }, [dispatch]);
    const commandBarItems = React.useMemo((): ICommandBarItemProps[] => {
        const items: ICommandBarItemProps[] = [];
        if (canAccessModule("tickets") &&
            (activeTab === "myTickets" || activeTab === "teamQueue")) {
            items.push({
                key: "newTicket",
                text: strings.NewTicket,
                iconProps: { iconName: "Add" },
                onClick: handleCreateTicket,
            });
        }
        return items;
    }, [
        activeTab,
        canAccessModule,
        canManageChanges,
        handleCreateTicket,
        handleCreateChange,
    ]);
    const commandBarFarItems = React.useMemo((): ICommandBarItemProps[] => {
        const items: ICommandBarItemProps[] = [];
        const viewMenuItems: IContextualMenuItem[] = [
            {
                key: "view-employee",
                text: strings.EmployeeViewLabel,
                iconProps: { iconName: "Contact" },
                onClick: () => setPortalModeSafe(PortalMode.Employee),
            },
        ];
        if (canAgentView) {
            viewMenuItems.push({
                key: "view-agent",
                text: strings.AgentViewLabel,
                iconProps: { iconName: "Headset" },
                onClick: () => setPortalModeSafe(PortalMode.Agent),
            });
        }
        if (canAdminView) {
            viewMenuItems.push({
                key: "view-admin",
                text: strings.AdminViewLabel,
                iconProps: { iconName: "Admin" },
                onClick: () => setPortalModeSafe(PortalMode.Admin),
            });
        }
        items.push({
            key: "viewMode",
            text: portalMode === PortalMode.Employee
                ? strings.EmployeeViewLabel
                : portalMode === PortalMode.Admin
                    ? strings.AdminViewLabel
                    : strings.AgentViewLabel,
            iconProps: {
                iconName: portalMode === PortalMode.Employee
                    ? "Contact"
                    : portalMode === PortalMode.Admin
                        ? "Admin"
                        : "Headset",
            },
            subMenuProps: {
                items: viewMenuItems,
            },
        });
        if (portalMode === PortalMode.Admin && canAccessSettings()) {
            items.push({
                key: "settings",
                iconProps: { iconName: "Settings" },
                ariaLabel: strings.SettingsTab,
                onClick: () => dispatch({ type: "SET_ACTIVE_TAB", tab: "settings" }),
            });
        }
        items.push({
            key: "notifications",
            iconProps: { iconName: "Ringer" },
            ariaLabel: strings.NotificationsLabel,
            onClick: toggleNotifications,
        });
        items.push({
            key: "refresh",
            iconProps: { iconName: "Refresh" },
            ariaLabel: strings.Refresh,
            onClick: () => {
                window.dispatchEvent(new CustomEvent("supporthub:refresh"));
            },
        });
        return items;
    }, [
        canAgentView,
        canAdminView,
        portalMode,
        setPortalModeSafe,
        toggleNotifications,
        dispatch,
        canAccessSettings,
    ]);
    const allowedTabs = React.useMemo(() => {
        const tabs: string[] = [];
        if (portalMode === PortalMode.Admin) {
            if (canAccessSettings()) {
                tabs.push("settings");
            }
            return tabs;
        }
        if (canAccessModule("dashboard") &&
            (hasRole(UserRole.Agent) || hasRole(UserRole.Admin))) {
            tabs.push("dashboard");
        }
        if (canAccessModule("tickets")) {
            tabs.push("myTickets");
            if (canViewTeamQueue()) {
                tabs.push("teamQueue");
            }
        }
        if (config.enableChangeModule && canAccessModule("changes")) {
            tabs.push("changes");
        }
        if (canAccessModule("problems") &&
            (hasRole(UserRole.Agent) || hasRole(UserRole.Admin))) {
            tabs.push("problems");
        }
        if (canViewCMDB()) {
            tabs.push("cmdb");
            tabs.push("assets");
        }
        return tabs;
    }, [
        canAccessModule,
        canAccessSettings,
        canViewCMDB,
        canViewTeamQueue,
        config.enableChangeModule,
        hasRole,
        portalMode,
    ]);
    React.useEffect(() => {
        if (allowedTabs.length > 0 && !allowedTabs.includes(activeTab)) {
            dispatch({ type: "SET_ACTIVE_TAB", tab: allowedTabs[0] });
        }
    }, [allowedTabs, activeTab, dispatch]);
    const bannerMessageTypeMap: Record<string, MessageBarType> = {
        info: MessageBarType.info,
        success: MessageBarType.success,
        warning: MessageBarType.warning,
        error: MessageBarType.error,
    };
    const showBanner = bannerEnabled && bannerMessage.length > 0 && !isBannerDismissed;
    if (isInitializing) {
        return (<ThemeProvider theme={theme}>
        <div className={styles.container}>
          <LoadingSpinner label={strings.InitLoadingLabel}/>
        </div>
      </ThemeProvider>);
    }
    if (initError) {
        return (<ThemeProvider theme={theme}>
        <div className={styles.container}>
          <ErrorState title={strings.InitFailedTitle} message={initError} onRetry={() => window.location.reload()}/>
        </div>
      </ThemeProvider>);
    }
    if (!isInitialized || !currentUser) {
        return (<ThemeProvider theme={theme}>
        <div className={styles.container}>
          <MessageBar messageBarType={MessageBarType.warning}>
            {strings.PortalNotInitialized}
          </MessageBar>
        </div>
      </ThemeProvider>);
    }
    return (<ThemeProvider theme={theme}>
      <style>{brandStyle}</style>
      <NotificationContainer />
      <NotificationCenter isOpen={isNotificationOpen} target={notificationTargetEl} onDismiss={() => setIsNotificationOpen(false)}/>

      {showBanner && (<MessageBar messageBarType={bannerMessageTypeMap[bannerType] || MessageBarType.info} isMultiline={true} onDismiss={bannerDismissible ? () => setIsBannerDismissed(true) : undefined} className={styles.banner}>
          <span>
            {bannerMessage}
            {bannerLinkUrl && bannerLinkText && (<>
                {" "}
                <a href={bannerLinkUrl} target="_blank" rel="noopener noreferrer" className={styles.bannerLink}>
                  {bannerLinkText}
                </a>
              </>)}
          </span>
        </MessageBar>)}

      {portalMode === PortalMode.Employee ? (canAccessModule("portal") ? (<EmployeePortal onSwitchToAgent={() => setPortalModeSafe(PortalMode.Agent)}/>) : (<MessageBar messageBarType={MessageBarType.error}>
            {strings.PortalAccessDenied}
          </MessageBar>)) : (<Stack className={styles.container}>
          <CommandBar items={commandBarItems} farItems={commandBarFarItems} className={styles.commandBar} ariaLabel={strings.AgentShellActionsLabel}/>

          <Pivot selectedKey={activeTab} onLinkClick={handleTabChange} className={styles.tabs} aria-label={strings.AgentShellSectionsLabel}>
            {portalMode !== PortalMode.Admin &&
                canAccessModule("dashboard") &&
                (hasRole(UserRole.Agent) || hasRole(UserRole.Admin)) && (<PivotItem headerText={strings.DashboardTab} itemKey="dashboard" itemIcon="ViewDashboard"/>)}
            {portalMode !== PortalMode.Admin &&
                canAccessModule("tickets") &&
                (hasRole(UserRole.Agent) || hasRole(UserRole.Admin)) && (<PivotItem headerText={strings.MyAssignedTab} itemKey="myTickets" itemIcon="Ticket"/>)}
            {portalMode !== PortalMode.Admin &&
                canAccessModule("tickets") &&
                canViewTeamQueue() && (<PivotItem headerText={strings.TeamQueueTab} itemKey="teamQueue" itemIcon="Group"/>)}

            {portalMode !== PortalMode.Admin &&
                config.enableChangeModule &&
                canAccessModule("changes") && (<PivotItem headerText={strings.ChangesTab} itemKey="changes" itemIcon="Switch"/>)}
            {portalMode !== PortalMode.Admin &&
                canAccessModule("problems") &&
                (hasRole(UserRole.Agent) || hasRole(UserRole.Admin)) && (<PivotItem headerText={strings.ProblemsTab} itemKey="problems" itemIcon="Warning"/>)}
            {portalMode !== PortalMode.Admin && canViewCMDB() && (<PivotItem headerText={strings.CmdbTab} itemKey="cmdb" itemIcon="ServerEnviroment"/>)}
            {portalMode !== PortalMode.Admin && canViewCMDB() && (<PivotItem headerText={strings.AssetsTab} itemKey="assets" itemIcon="AssetLibrary"/>)}
            {portalMode === PortalMode.Admin && canAccessSettings() && (<PivotItem headerText={strings.SettingsTab} itemKey="settings" itemIcon="Settings"/>)}
          </Pivot>

          <div className={styles.content} role="main" aria-label={`${activeTab} content`}>
            {activeTab === "dashboard" &&
                canAccessModule("dashboard") &&
                (hasRole(UserRole.Agent) || hasRole(UserRole.Admin)) && (<FeatureErrorBoundary featureName={strings.FeatureDashboard}>
                  <Dashboard />
                </FeatureErrorBoundary>)}

            {activeTab === "myTickets" && canAccessModule("tickets") && (<FeatureErrorBoundary featureName={strings.FeatureMyAssignedTickets}>
                <TicketList viewMode="assigned"/>
              </FeatureErrorBoundary>)}

            {activeTab === "teamQueue" &&
                canAccessModule("tickets") &&
                canViewTeamQueue() && <TicketList viewMode="team"/>}

            {activeTab === "changes" &&
                config.enableChangeModule &&
                canAccessModule("changes") && (<FeatureErrorBoundary featureName={strings.FeatureChanges}>
                  <ChangeList />
                </FeatureErrorBoundary>)}

            {activeTab === "problems" &&
                canAccessModule("problems") &&
                (hasRole(UserRole.Agent) || hasRole(UserRole.Admin)) && (<FeatureErrorBoundary featureName={strings.FeatureProblems}>
                  <ProblemHome />
                </FeatureErrorBoundary>)}

            {activeTab === "cmdb" && canViewCMDB() && (<FeatureErrorBoundary featureName={strings.FeatureCmdb}>
                <CmdbView />
              </FeatureErrorBoundary>)}

            {activeTab === "assets" && canViewCMDB() && (<FeatureErrorBoundary featureName={strings.FeatureAssets}>
                <AssetManagement />
              </FeatureErrorBoundary>)}

            {activeTab === "settings" && canAccessSettings() && (<FeatureErrorBoundary featureName={strings.FeatureSettings}>
                <SettingsPage />
              </FeatureErrorBoundary>)}
          </div>

          {isPanelOpen && activeTab === "changes" && canManageChanges() && (<ChangePanel isOpen={isPanelOpen} mode={panelMode} changeId={state.selectedChangeId} onDismiss={handlePanelClose}/>)}

          {isPanelOpen && activeTab === "cmdb" && canViewCMDB() && (<CIPanel isOpen={isPanelOpen} ciId={state.selectedCIId} onDismiss={handlePanelClose}/>)}
        </Stack>)}

      {isPanelOpen &&
            canAccessModule("tickets") &&
            (portalMode === PortalMode.Employee ||
                activeTab === "myTickets" ||
                activeTab === "teamQueue") && (<TicketPanel isOpen={isPanelOpen} mode={panelMode} ticketId={state.selectedTicketId} onDismiss={handlePanelClose} isAgent={hasRole(UserRole.Agent) && portalMode !== PortalMode.Employee}/>)}
    </ThemeProvider>);
};
export default SupportHub;
