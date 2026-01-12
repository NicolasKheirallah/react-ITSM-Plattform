import * as React from "react";
import styles from "./PermissionsSettings.module.scss";
import { PeoplePicker, PrincipalType, } from "@pnp/spfx-controls-react/lib/PeoplePicker";
import { WebPartContext } from "@microsoft/sp-webpart-base";
import { Toggle } from "@fluentui/react/lib/Toggle";
import { Icon } from "@fluentui/react/lib/Icon";
import { MessageBar, MessageBarType } from "@fluentui/react/lib/MessageBar";
import { IModuleAccessConfig } from "../../../data/models";
import * as strings from "SupportHubWebPartStrings";
export interface IPermissionsSettingsProps {
    context: WebPartContext | undefined;
    webAbsoluteUrl?: string;
    adminGroups: any[];
    adminUsers: any[];
    moduleAccess: IModuleAccessConfig[];
    onAdminGroupsChange: (groups: any[]) => void;
    onAdminUsersChange: (users: any[]) => void;
    onModuleAccessChange: (moduleAccess: IModuleAccessConfig[]) => void;
}
export const PermissionsSettings: React.FC<IPermissionsSettingsProps> = (props) => {
    const { context, webAbsoluteUrl, adminGroups, adminUsers, moduleAccess, onAdminGroupsChange, onAdminUsersChange, onModuleAccessChange, } = props;
    React.useEffect(() => {
        if (context) {
            console.log("[PermissionsSettings] Context:", context);
            console.log("[PermissionsSettings] PageContext:", context.pageContext);
            console.log("[PermissionsSettings] Web AbsoluteUrl:", context.pageContext.web.absoluteUrl);
            if (webAbsoluteUrl) {
                console.log("[PermissionsSettings] using explicit webAbsoluteUrl:", webAbsoluteUrl);
            }
        }
        else {
            console.error("[PermissionsSettings] Context is undefined");
        }
    }, [context, webAbsoluteUrl]);
    const handleModuleToggle = (moduleId: string, checked: boolean) => {
        const updatedAccess = moduleAccess.map((m) => m.moduleId === moduleId ? { ...m, enabled: checked } : m);
        onModuleAccessChange(updatedAccess);
    };
    const handleModuleGroupsChange = (moduleId: string, groups: any[]) => {
        const updatedAccess = moduleAccess.map((m) => m.moduleId === moduleId ? { ...m, accessGroups: groups } : m);
        onModuleAccessChange(updatedAccess);
    };
    const hasAdmins = (adminGroups && adminGroups.length > 0) ||
        (adminUsers && adminUsers.length > 0);
    const getModuleStyle = (moduleId: string) => {
        switch (moduleId) {
            case "changes":
                return { icon: "SyncStatus", bg: "#e6f2ff", color: "#0078d4" };
            case "cmdb":
                return { icon: "ServerProcesses", bg: "#f0f6ff", color: "#005a9e" };
            case "tickets":
                return { icon: "Ticket", bg: "#fdf3f4", color: "#c50f1f" };
            case "knowledge":
                return { icon: "Library", bg: "#fff4ce", color: "#797775" };
            default:
                return { icon: "AppIconDefault", bg: "#f3f2f1", color: "#605e5c" };
        }
    };
    const getModuleLabel = (moduleId: string) => {
        switch (moduleId) {
            case "changes":
                return strings.EnableChangeModuleLabel || "Change Management";
            case "cmdb":
                return strings.EnableCmdbModuleLabel || "CMDB";
            case "sla":
                return strings.EnableSlaBadgesLabel || "SLA Badges";
            default:
                return moduleId.charAt(0).toUpperCase() + moduleId.slice(1);
        }
    };
    if (!context) {
        return (<div className={styles.permissionsContainer}>
        <div className={styles.headerContainer}>
          <Icon iconName="ShieldKeyhole"/>
          <div className={styles.headerText}>
            <h2 className={styles.headerTitle}>Permissions & Access</h2>
          </div>
        </div>
        <MessageBar messageBarType={MessageBarType.error}>
          Web server context is missing. Please refresh the page.
        </MessageBar>
      </div>);
    }
    return (<div className={styles.permissionsContainer}>
      <div className={styles.headerContainer}>
        <Icon iconName="ShieldKeyhole"/>
        <div className={styles.headerText}>
          <h2 className={styles.headerTitle}>Permissions & Access</h2>
          <span className={styles.headerDescription}>
            Manage global administrators and module-level access control.
          </span>
        </div>
      </div>

      <section className={styles.adminSection}>
        <div className={styles.sectionHeader}>
          <Icon iconName="Admin"/>
          <h3 className={styles.sectionTitle}>{strings.SettingsAdminTitle}</h3>
        </div>

        {!hasAdmins && (<div className={styles.warningBox}>
            <Icon iconName="Warning"/>
            <div>
              <strong>{strings.SettingsNoAdminsWarningTitle}</strong>
              <span>{strings.SettingsNoAdminsWarningDescription}</span>
            </div>
          </div>)}

        <div className={styles.adminGrid}>
          <div className={styles.adminCard}>
            <div className={styles.cardHeader}>
              <Icon iconName="Group"/>
              <div>
                <div className={styles.cardTitle}>
                  {strings.SettingsAdminGroupsTitle}
                </div>
                <div className={styles.cardDescription}>
                  {strings.SettingsAdminGroupsDescription}
                </div>
              </div>
            </div>
            <div className={styles.pickerContainer}>
              <PeoplePicker context={context as any} webAbsoluteUrl={webAbsoluteUrl} personSelectionLimit={10} groupName={""} showtooltip={true} required={false} disabled={false} onChange={onAdminGroupsChange} showHiddenInUI={false} principalTypes={[
            PrincipalType.SharePointGroup,
            PrincipalType.SecurityGroup,
        ]} resolveDelay={1000} defaultSelectedUsers={adminGroups
            ? adminGroups.map((g) => g.secondaryText || g.text || g.displayName)
            : []} placeholder={strings.SettingsAdminGroupsPlaceholder}/>
            </div>
          </div>

          <div className={styles.adminCard}>
            <div className={styles.cardHeader}>
              <Icon iconName="UserClean"/>
              <div>
                <div className={styles.cardTitle}>
                  {strings.SettingsAdminUsersTitle}
                </div>
                <div className={styles.cardDescription}>
                  {strings.SettingsAdminUsersDescription}
                </div>
              </div>
            </div>
            <div className={styles.pickerContainer}>
              <PeoplePicker context={context as any} webAbsoluteUrl={webAbsoluteUrl} personSelectionLimit={10} groupName={""} showtooltip={true} required={false} disabled={false} onChange={onAdminUsersChange} showHiddenInUI={false} principalTypes={[PrincipalType.User]} resolveDelay={1000} defaultSelectedUsers={adminUsers
            ? adminUsers.map((u) => u.secondaryText || u.text || u.displayName)
            : []} placeholder={strings.SettingsAdminUsersPlaceholder}/>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.adminSection}>
        <div className={styles.sectionHeader}>
          <Icon iconName="AppIconDefault"/>
          <h3 className={styles.sectionTitle}>
            {strings.SettingsModuleAccessTitle}
          </h3>
        </div>

        <div className={styles.moduleGrid}>
          {moduleAccess &&
            moduleAccess.map((module) => {
                const style = getModuleStyle(module.moduleId);
                return (<div key={module.moduleId} className={`${styles.moduleCard} ${!module.enabled ? styles.disabled : ""}`}>
                  <div className={styles.moduleHeaderRow}>
                    <div className={styles.moduleInfo}>
                      <div className={styles.moduleIcon} style={{ background: style.bg, color: style.color }}>
                        <Icon iconName={style.icon}/>
                      </div>
                      <div className={styles.moduleMeta}>
                        <div className={styles.moduleName}>
                          {module.moduleName || getModuleLabel(module.moduleId)}
                        </div>
                        <div className={styles.moduleDescription}>
                          {module.moduleId === "changes"
                        ? "Manage change requests"
                        : module.moduleId === "cmdb"
                            ? "Configuration Management"
                            : "Module access"}
                        </div>
                      </div>
                    </div>
                    <Toggle checked={module.enabled} onChange={(e, checked) => handleModuleToggle(module.moduleId, checked!)}/>
                  </div>

                  {module.enabled && (<div className={styles.accessControl}>
                      <span className={styles.accessLabel}>
                        {strings.SettingsAccessGroupsLabel}
                      </span>
                      <PeoplePicker context={context as any} webAbsoluteUrl={webAbsoluteUrl} personSelectionLimit={5} groupName={""} showtooltip={true} required={false} disabled={false} onChange={(items) => handleModuleGroupsChange(module.moduleId, items)} showHiddenInUI={false} principalTypes={[
                            PrincipalType.SharePointGroup,
                            PrincipalType.SecurityGroup,
                        ]} resolveDelay={1000} defaultSelectedUsers={module.accessGroups
                            ? module.accessGroups.map((g: any) => g.secondaryText || g.text || g.displayName)
                            : []} placeholder={strings.SettingsAccessGroupsRestrictedPlaceholder}/>
                    </div>)}
                </div>);
            })}
        </div>
      </section>
    </div>);
};
