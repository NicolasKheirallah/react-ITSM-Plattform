import * as React from "react";
import { Stack, Text, MessageBar, MessageBarType, Label, Icon, Separator, getTheme, } from "@fluentui/react";
import { PeoplePicker, PrincipalType, IPeoplePickerContext, } from "@pnp/spfx-controls-react/lib/PeoplePicker";
import { WebPartContext } from "@microsoft/sp-webpart-base";
import { IGroupReference, IUserReference } from "../../../data/models";
import * as strings from "SupportHubWebPartStrings";
import styles from "./SettingsAdminConfig.module.scss";
const theme = getTheme();
export interface ISettingsAdminConfigProps {
    adminGroups: IGroupReference[];
    adminUsers: IUserReference[];
    onGroupsChange: (groups: IGroupReference[]) => void;
    onUsersChange: (users: IUserReference[]) => void;
    context?: WebPartContext;
}
export const SettingsAdminConfig: React.FC<ISettingsAdminConfigProps> = ({ adminGroups, adminUsers, onGroupsChange, onUsersChange, context, }) => {
    const peoplePickerContext: IPeoplePickerContext | undefined = React.useMemo(() => {
        if (!context)
            return undefined;
        return {
            absoluteUrl: context.pageContext.web.absoluteUrl,
            msGraphClientFactory: context.msGraphClientFactory,
            spHttpClient: context.spHttpClient,
        } as unknown as IPeoplePickerContext;
    }, [context]);
    const handleGroupsChange = (items: Array<{
        id?: string;
        loginName?: string;
        text?: string;
    }>): void => {
        const groups: IGroupReference[] = items.map((item) => ({
            id: item.id || item.loginName || "",
            displayName: item.text || "",
        }));
        onGroupsChange(groups);
    };
    const handleUsersChange = (items: Array<{
        id?: string;
        loginName?: string;
        text?: string;
        secondaryText?: string;
    }>): void => {
        const users: IUserReference[] = items.map((item) => ({
            id: item.id || item.loginName || "",
            displayName: item.text || "",
            email: item.secondaryText || "",
        }));
        onUsersChange(users);
    };
    const hasAdmins = adminGroups.length > 0 || adminUsers.length > 0;
    return (<Stack tokens={{ childrenGap: 24 }}>
      <Stack>
        <Text variant="large" className={styles.title}>
          {strings.SettingsAdminTitle}
        </Text>
        <Text variant="small" className={styles.description}>
          {strings.SettingsAdminDescription}
        </Text>
      </Stack>

      {!hasAdmins && (<div className={styles.warningBox}>
          <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
            <Icon iconName="Warning" className={styles.warningIcon}/>
            <Stack>
              <Text variant="medium" className={styles.bold}>
                {strings.SettingsNoAdminsWarningTitle}
              </Text>
              <Text variant="small">
                {strings.SettingsNoAdminsWarningDescription}
              </Text>
            </Stack>
          </Stack>
        </div>)}

      <MessageBar messageBarType={MessageBarType.info}>
        <strong>{strings.SettingsAutomationNote.split(":")[0]}:</strong>{" "}
        {strings.SettingsSiteAdminNote}
      </MessageBar>

      <div className={styles.section}>
        <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }} className={styles.sectionHeaderWrapper}>
          <Icon iconName="Group" className={styles.primaryIcon}/>
          <Text variant="mediumPlus" className={styles.sectionTitle}>
            {strings.SettingsAdminGroupsTitle}
          </Text>
        </Stack>

        <Stack tokens={{ childrenGap: 8 }}>
          <Text variant="small" className={styles.description}>
            {strings.SettingsAdminGroupsDescription}
          </Text>
          {peoplePickerContext ? (<PeoplePicker context={peoplePickerContext} titleText="" personSelectionLimit={10} showHiddenInUI={false} principalTypes={[PrincipalType.SecurityGroup]} resolveDelay={500} defaultSelectedUsers={adminGroups.map((g) => g.displayName)} onChange={(items) => {
                const mapped = (items || []).map((item) => ({
                    id: (item as {
                        id?: string;
                    }).id,
                    loginName: (item as {
                        loginName?: string;
                    }).loginName,
                    text: item.text,
                }));
                handleGroupsChange(mapped);
            }} placeholder={strings.SettingsAdminGroupsPlaceholder}/>) : (<Text variant="small" className={`${styles.description} ${styles.italic}`}>
              {strings.SettingsPickerContextRequired}
            </Text>)}
        </Stack>
      </div>

      <Separator />

      <Separator />

      <div className={styles.section}>
        <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }} className={styles.sectionHeaderWrapper}>
          <Icon iconName="Contact" className={styles.primaryIcon}/>
          <Text variant="mediumPlus" className={styles.sectionTitle}>
            {strings.SettingsAdminUsersTitle}
          </Text>
        </Stack>

        <Stack tokens={{ childrenGap: 8 }}>
          <Text variant="small" className={styles.description}>
            {strings.SettingsAdminUsersDescription}
          </Text>
          {peoplePickerContext ? (<PeoplePicker context={peoplePickerContext} titleText="" personSelectionLimit={20} showHiddenInUI={false} principalTypes={[PrincipalType.User]} resolveDelay={500} defaultSelectedUsers={adminUsers.map((u) => u.email)} onChange={(items) => {
                const mapped = (items || []).map((item) => ({
                    id: (item as {
                        id?: string;
                    }).id,
                    loginName: (item as {
                        loginName?: string;
                    }).loginName,
                    text: item.text,
                    secondaryText: item.secondaryText,
                }));
                handleUsersChange(mapped);
            }} placeholder={strings.SettingsAdminUsersPlaceholder}/>) : (<Text variant="small" className={`${styles.description} ${styles.italic}`}>
              {strings.SettingsPickerContextRequired}
            </Text>)}
        </Stack>
      </div>

      {hasAdmins && (<Stack tokens={{ childrenGap: 8 }} className={styles.summaryBox}>
          <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
            <Icon iconName="Shield" className={styles.summaryIcon}/>
            <Text variant="medium" className={styles.bold}>
              {strings.SettingsAccessSummary}
            </Text>
          </Stack>
          <Stack tokens={{ childrenGap: 4 }} className={styles.summaryList}>
            {adminGroups.length > 0 && (<Text variant="small">
                •{" "}
                {strings.SettingsAdminGroupCount.replace("{0}", adminGroups.length.toString()).replace("{1}", adminGroups.length > 1 ? "s" : "")}
                : {adminGroups.map((g) => g.displayName).join(", ")}
              </Text>)}
            {adminUsers.length > 0 && (<Text variant="small">
                •{" "}
                {strings.SettingsAdminUserCount.replace("{0}", adminUsers.length.toString()).replace("{1}", adminUsers.length > 1 ? "s" : "")}
                : {adminUsers.map((u) => u.displayName).join(", ")}
              </Text>)}
            <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
              • {strings.SettingsSiteCollectionAdmins}
            </Text>
          </Stack>
        </Stack>)}
    </Stack>);
};
export default SettingsAdminConfig;
