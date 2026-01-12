import * as React from "react";
import { Stack, Pivot, PivotItem, Text, MessageBar, MessageBarType, Spinner, SpinnerSize, PrimaryButton, DefaultButton, Icon, getTheme, } from "@fluentui/react";
import { WebPartContext } from "@microsoft/sp-webpart-base";
import { IAppSettings, DEFAULT_APP_SETTINGS, IModuleAccessConfig, } from "../../data/models";
import { SettingsService } from "../../services/SettingsService";
import { useAppContext } from "../../state/AppContext";
import { PermissionsSettings } from "./permissions/PermissionsSettings";
import { GeneralSettings } from "./general/GeneralSettings";
import { AutomationSettings } from "./automation/AutomationSettings";
import { TemplateSettings } from "./templates/TemplateSettings";
import { ProvisioningSettings } from "./provisioning/ProvisioningSettings";
import { ServiceCatalogBuilder } from "./service-catalog-builder/ServiceCatalogBuilder";
import { KBSettings } from "./kb/KBSettings";
import { ITAMSettings } from "./itam/ITAMSettings";
import { Logger } from "../../utils/Logger";
import * as strings from "SupportHubWebPartStrings";
import styles from "./SettingsPage.module.scss";
const theme = getTheme();
export interface ISettingsPageProps {
    onClose?: () => void;
}
export const SettingsPage: React.FC<ISettingsPageProps> = ({ onClose }) => {
    const { state, canAccessSettings } = useAppContext();
    const webPartContext = state.webPartContext as WebPartContext | null;
    const [settings, setSettings] = React.useState<IAppSettings>({
        ...DEFAULT_APP_SETTINGS,
    });
    const [originalSettings, setOriginalSettings] = React.useState<IAppSettings>({
        ...DEFAULT_APP_SETTINGS,
    });
    const [isLoading, setIsLoading] = React.useState(true);
    const [isSaving, setIsSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
    const [hasChanges, setHasChanges] = React.useState(false);
    React.useEffect(() => {
        loadSettings();
    }, []);
    React.useEffect(() => {
        const changed = JSON.stringify(settings) !== JSON.stringify(originalSettings);
        setHasChanges(changed);
    }, [settings, originalSettings]);
    React.useEffect(() => {
        console.log("[SettingsPage] webPartContext:", webPartContext);
        if (webPartContext) {
            console.log("[SettingsPage] webPartContext.pageContext:", webPartContext.pageContext);
        }
    }, [webPartContext]);
    const loadSettings = async (): Promise<void> => {
        setIsLoading(true);
        setError(null);
        try {
            const loadedSettings = await SettingsService.getInstance().getSettings();
            setSettings(loadedSettings);
            setOriginalSettings(loadedSettings);
        }
        catch (err) {
            Logger.error("Failed to load settings", err);
            setError(strings.SettingsLoadError);
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleSave = async (): Promise<void> => {
        setIsSaving(true);
        setError(null);
        setSuccessMessage(null);
        try {
            if (!canAccessSettings()) {
                throw new Error("Access denied");
            }
            await SettingsService.getInstance().saveSettings(settings);
            setOriginalSettings(settings);
            setSuccessMessage(strings.SettingsSaveSuccess);
            setTimeout(() => setSuccessMessage(null), 3000);
        }
        catch (err) {
            Logger.error("Failed to save settings", err);
            setError(strings.SettingsSaveError);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleCancel = (): void => {
        if (hasChanges) {
            if (confirm(strings.SettingsDiscardConfirm)) {
                setSettings(originalSettings);
                setHasChanges(false);
                onClose?.();
            }
        }
        else {
            onClose?.();
        }
    };
    const handleReset = (): void => {
        setSettings(originalSettings);
        setHasChanges(false);
    };
    const updateSettings = (updates: Partial<IAppSettings>): void => {
        setSettings((prev) => ({ ...prev, ...updates }));
    };
    if (!canAccessSettings()) {
        return (<Stack className={styles.container} horizontalAlign="center" verticalAlign="center" styles={{ root: { minHeight: 400 } }}>
        <MessageBar messageBarType={MessageBarType.blocked}>
          {strings.SettingsPermissionDenied}
        </MessageBar>
      </Stack>);
    }
    if (isLoading) {
        return (<Stack className={styles.container} horizontalAlign="center" verticalAlign="center" styles={{ root: { minHeight: 400 } }}>
        <Spinner size={SpinnerSize.large} label={strings.SettingsLoadingLabel}/>
      </Stack>);
    }
    return (<Stack className={styles.container}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.header}>
        <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 12 }}>
          <Icon iconName="Settings" styles={{
            root: { fontSize: 28, color: theme.palette.themePrimary },
        }}/>
          <Stack>
            <Text variant="xLarge" styles={{ root: { fontWeight: 600 } }}>
              {strings.SettingsTitle}
            </Text>
            <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
              {strings.SettingsSubtitle}
            </Text>
          </Stack>
        </Stack>

        {onClose && (<DefaultButton iconProps={{ iconName: "Cancel" }} text={strings.Close} onClick={handleCancel}/>)}
      </Stack>

      {error && (<MessageBar messageBarType={MessageBarType.error} onDismiss={() => setError(null)} styles={{ root: { marginBottom: 16 } }}>
          {error}
        </MessageBar>)}

      {successMessage && (<MessageBar messageBarType={MessageBarType.success} onDismiss={() => setSuccessMessage(null)} styles={{ root: { marginBottom: 16 } }}>
          {successMessage}
        </MessageBar>)}

      <div className={styles.card}>
        <Pivot aria-label={strings.FeatureSettings}>
          <PivotItem headerText={strings.SettingsTabGeneral} itemIcon="Settings">
            <Stack styles={{ root: { paddingTop: 20 } }}>
              <GeneralSettings settings={settings.generalSettings} onChange={(generalSettings) => updateSettings({ generalSettings })} context={webPartContext || undefined}/>
            </Stack>
          </PivotItem>

          <PivotItem headerText={strings.SettingsTabPermissions || "Permissions"} itemIcon="Shield">
            <Stack styles={{ root: { paddingTop: 20 } }}>
              <PermissionsSettings adminGroups={settings.settingsAdminGroups} adminUsers={settings.settingsAdminUsers} moduleAccess={settings.moduleAccess} onAdminGroupsChange={(settingsAdminGroups) => updateSettings({ settingsAdminGroups })} onAdminUsersChange={(settingsAdminUsers) => updateSettings({ settingsAdminUsers })} onModuleAccessChange={(moduleAccess) => updateSettings({ moduleAccess })} context={webPartContext || undefined} webAbsoluteUrl={state.config.siteUrl ||
            webPartContext?.pageContext.web.absoluteUrl}/>
            </Stack>
          </PivotItem>

          <PivotItem headerText={strings.SettingsTabServiceCatalog} itemIcon="BulletedList">
            <Stack styles={{ root: { paddingTop: 20 } }}>
              <ServiceCatalogBuilder />
            </Stack>
          </PivotItem>

          <PivotItem headerText={strings.SettingsTabTemplates} itemIcon="PageList">
            <Stack styles={{ root: { paddingTop: 20 } }}>
              <TemplateSettings />
            </Stack>
          </PivotItem>

          <PivotItem headerText={strings.SettingsTabKnowledgeBase} itemIcon="Library">
            <Stack styles={{ root: { paddingTop: 20 } }}>
              <KBSettings settings={settings.generalSettings?.kbConfig} onChange={(kbConfig) => updateSettings({
            generalSettings: {
                ...settings.generalSettings,
                kbConfig,
            },
        })}/>
            </Stack>
          </PivotItem>

          <PivotItem headerText="ITAM" itemIcon="Devices3">
            <Stack styles={{ root: { paddingTop: 20 } }}>
              <ITAMSettings settings={settings.generalSettings} onUpdate={(updates) => updateSettings({
            generalSettings: {
                ...settings.generalSettings,
                ...updates,
            },
        })}/>
            </Stack>
          </PivotItem>

          <PivotItem headerText={strings.SettingsTabAutomation} itemIcon="Flow">
            <Stack styles={{ root: { paddingTop: 20 } }}>
              <AutomationSettings rules={settings.automationRules} onChange={(automationRules) => updateSettings({ automationRules })}/>
            </Stack>
          </PivotItem>

          <PivotItem headerText={strings.SettingsTabProvisioning} itemKey="provisioning" itemIcon="DatabaseSync">
            <Stack styles={{ root: { paddingTop: 20 } }}>
              <ProvisioningSettings />
            </Stack>
          </PivotItem>
        </Pivot>

        <Stack horizontal horizontalAlign="end" tokens={{ childrenGap: 12 }} className={styles.footer}>
          {hasChanges && (<Text variant="small" styles={{
                root: {
                    color: theme.palette.neutralSecondary,
                    alignSelf: "center",
                },
            }}>
              {strings.SettingsUnsavedChanges}
            </Text>)}
          <DefaultButton text={strings.SettingsResetLabel} onClick={handleReset} disabled={!hasChanges || isSaving}/>
          <PrimaryButton text={isSaving
            ? strings.SettingsSavingLabel
            : strings.SettingsSaveChangesLabel} onClick={handleSave} disabled={!hasChanges || isSaving} iconProps={isSaving ? undefined : { iconName: "Save" }}/>
        </Stack>
      </div>
    </Stack>);
};
export default SettingsPage;
