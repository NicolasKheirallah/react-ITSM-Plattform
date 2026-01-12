import * as React from "react";
import { Stack, Text, Toggle, Icon, MessageBar, MessageBarType, getTheme, Label, } from "@fluentui/react";
import { PeoplePicker, PrincipalType, IPeoplePickerContext, } from "@pnp/spfx-controls-react/lib/PeoplePicker";
import { WebPartContext } from "@microsoft/sp-webpart-base";
import { IModuleAccessConfig, IGroupReference, IUserReference, APP_MODULES, } from "../../../data/models";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ModuleAccessSettings.module.scss";
const theme = getTheme();
export interface IModuleAccessSettingsProps {
    moduleAccess: IModuleAccessConfig[];
    onChange: (moduleAccess: IModuleAccessConfig[]) => void;
    context?: WebPartContext;
}
export const ModuleAccessSettings: React.FC<IModuleAccessSettingsProps> = ({ moduleAccess, onChange, context, }) => {
    const peoplePickerContext: IPeoplePickerContext | undefined = React.useMemo(() => {
        if (!context)
            return undefined;
        return {
            absoluteUrl: context.pageContext.web.absoluteUrl,
            msGraphClientFactory: context.msGraphClientFactory,
            spHttpClient: context.spHttpClient,
        } as unknown as IPeoplePickerContext;
    }, [context]);
    const handleModuleToggle = (moduleId: string, enabled: boolean): void => {
        const updated = moduleAccess.map((m) => m.moduleId === moduleId ? { ...m, enabled } : m);
        onChange(updated);
    };
    const handleGroupsChange = (moduleId: string, items: Array<{
        id?: string;
        text?: string;
        loginName?: string;
    }>): void => {
        const groups: IGroupReference[] = items.map((item) => ({
            id: item.id || item.loginName || "",
            displayName: item.text || "",
        }));
        const updated = moduleAccess.map((m) => m.moduleId === moduleId ? { ...m, accessGroups: groups } : m);
        onChange(updated);
    };
    const handleUsersChange = (moduleId: string, items: Array<{
        id?: string;
        text?: string;
        loginName?: string;
        secondaryText?: string;
    }>): void => {
        const users: IUserReference[] = items.map((item) => ({
            id: item.id || item.loginName || "",
            displayName: item.text || "",
            email: item.secondaryText || "",
        }));
        const updated = moduleAccess.map((m) => m.moduleId === moduleId ? { ...m, accessUsers: users } : m);
        onChange(updated);
    };
    const getModuleInfo = (moduleId: string): {
        icon: string;
        description: string;
    } => {
        const module = APP_MODULES.find((m) => m.id === moduleId);
        return module || { icon: "Settings", description: "" };
    };
    return (<div className={styles.container}>
      <Stack tokens={{ childrenGap: 8 }} style={{ marginBottom: 24 }}>
        <Text variant="large" className={styles.title}>
          {strings.SettingsModuleAccessTitle}
        </Text>
        <Text variant="small" className={styles.description}>
          {strings.SettingsModuleAccessDescription}
        </Text>
        <MessageBar messageBarType={MessageBarType.info}>
          <strong>{strings.SettingsModuleAccessTip.split(":")[0]}:</strong>
          {strings.SettingsModuleAccessTip.split(":").slice(1).join(":")}
        </MessageBar>
      </Stack>

      <div className={styles.moduleList}>
        {moduleAccess.map((module) => {
            const moduleInfo = getModuleInfo(module.moduleId);
            const hasRestrictions = module.accessGroups.length > 0 || module.accessUsers.length > 0;
            return (<div key={module.moduleId} className={`${styles.moduleRow} ${!module.enabled ? styles.disabledRow : ""}`}>
              <div className={styles.moduleHeader}>
                <div className={styles.moduleIcon}>
                  <Icon iconName={moduleInfo.icon}/>
                </div>
                <div className={styles.moduleContent}>
                  <div className={styles.moduleName}>{module.moduleName}</div>
                  <div className={styles.moduleDescription}>
                    {moduleInfo.description}
                  </div>
                </div>
                <Toggle checked={module.enabled} onChange={(_, checked) => handleModuleToggle(module.moduleId, checked || false)} onText={strings.ToggleEnabled} offText={strings.ToggleDisabled}/>
              </div>

              {module.enabled && (<div className={styles.configSection}>
                  <div className={styles.configGrid}>
                    <div>
                      <Label>{strings.SettingsAccessGroupsLabel}</Label>
                      {peoplePickerContext ? (<PeoplePicker context={peoplePickerContext} titleText="" personSelectionLimit={10} showHiddenInUI={false} principalTypes={[PrincipalType.SecurityGroup]} resolveDelay={500} defaultSelectedUsers={module.accessGroups.map((g) => g.displayName)} onChange={(items) => {
                            const mapped = (items || []).map((item) => ({
                                id: (item as {
                                    id?: string;
                                }).id,
                                text: item.text,
                                loginName: (item as {
                                    loginName?: string;
                                })
                                    .loginName,
                            }));
                            handleGroupsChange(module.moduleId, mapped);
                        }} placeholder={module.accessGroups.length === 0
                            ? strings.SettingsAccessGroupsPlaceholder
                            : strings.SettingsAccessGroupsRestrictedPlaceholder}/>) : (<Text variant="small" className={`${styles.italic} ${styles.description}`}>
                          {strings.SettingsPickerContextRequired}
                        </Text>)}
                    </div>

                    <div>
                      <Label>{strings.SettingsAccessUsersLabel}</Label>
                      {peoplePickerContext ? (<PeoplePicker context={peoplePickerContext} titleText="" personSelectionLimit={20} showHiddenInUI={false} principalTypes={[PrincipalType.User]} resolveDelay={500} defaultSelectedUsers={module.accessUsers.map((u) => u.email)} onChange={(items) => {
                            const mapped = (items || []).map((item) => ({
                                id: (item as {
                                    id?: string;
                                }).id,
                                text: item.text,
                                loginName: (item as {
                                    loginName?: string;
                                })
                                    .loginName,
                                secondaryText: item.secondaryText,
                            }));
                            handleUsersChange(module.moduleId, mapped);
                        }} placeholder={strings.SettingsAdminUsersPlaceholder}/>) : (<Text variant="small" className={`${styles.italic} ${styles.description}`}>
                          {strings.SettingsPickerContextRequired}
                        </Text>)}
                    </div>
                  </div>

                  <div className={styles.statusContainer}>
                    <Icon iconName={hasRestrictions ? "Lock" : "Unlock"} className={hasRestrictions
                        ? styles.statusIconLocked
                        : styles.statusIconUnlocked}/>
                    <span className={styles.statusText}>
                      {hasRestrictions
                        ? strings.SettingsAccessRestrictedStatus.replace("{0}", module.accessGroups.length.toString()).replace("{1}", module.accessUsers.length.toString())
                        : strings.SettingsAccessOpenStatus}
                    </span>
                  </div>
                </div>)}
            </div>);
        })}
      </div>
    </div>);
};
export default ModuleAccessSettings;
