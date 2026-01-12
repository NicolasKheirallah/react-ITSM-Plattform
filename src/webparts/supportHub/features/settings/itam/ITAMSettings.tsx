import * as React from "react";
import { Stack, Text, TextField, Dropdown, IDropdownOption, Toggle, SpinButton, Icon, PrimaryButton, DefaultButton, MessageBar, MessageBarType, } from "@fluentui/react";
import { IGeneralSettings } from "../../../data/models";
import styles from "./ITAMSettings.module.scss";
export interface IITAMSettingsProps {
    settings: IGeneralSettings;
    onUpdate: (updates: Partial<IGeneralSettings>) => void;
    onSave?: () => void;
    onReset?: () => void;
    hasUnsavedChanges?: boolean;
}
const currencyOptions: IDropdownOption[] = [
    { key: "USD", text: "USD - US Dollar ($)" },
    { key: "EUR", text: "EUR - Euro (€)" },
    { key: "GBP", text: "GBP - British Pound (£)" },
    { key: "SEK", text: "SEK - Swedish Krona (kr)" },
    { key: "NOK", text: "NOK - Norwegian Krone (kr)" },
    { key: "DKK", text: "DKK - Danish Krone (kr)" },
    { key: "CHF", text: "CHF - Swiss Franc (Fr)" },
    { key: "CAD", text: "CAD - Canadian Dollar ($)" },
    { key: "AUD", text: "AUD - Australian Dollar ($)" },
    { key: "JPY", text: "JPY - Japanese Yen (¥)" },
    { key: "CNY", text: "CNY - Chinese Yuan (¥)" },
    { key: "INR", text: "INR - Indian Rupee (₹)" },
];
const currencySymbols: Record<string, string> = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    SEK: "kr",
    NOK: "kr",
    DKK: "kr",
    CHF: "Fr",
    CAD: "$",
    AUD: "$",
    JPY: "¥",
    CNY: "¥",
    INR: "₹",
};
const depreciationOptions: IDropdownOption[] = [
    { key: "straight-line", text: "Straight Line" },
    { key: "declining-balance", text: "Declining Balance" },
    { key: "none", text: "None (No Depreciation)" },
];
export const ITAMSettings: React.FC<IITAMSettingsProps> = ({ settings, onUpdate, onSave, onReset, hasUnsavedChanges, }) => {
    const [intuneConnected, setIntuneConnected] = React.useState(false);
    const [m365Connected, setM365Connected] = React.useState(false);
    React.useEffect(() => {
        setIntuneConnected(settings.itamEnableIntuneSync !== false);
        setM365Connected(settings.itamEnableLicenseManagement !== false);
    }, [settings]);
    const handleCurrencyChange = (_: React.FormEvent<HTMLDivElement>, option?: IDropdownOption) => {
        if (option) {
            onUpdate({
                itamCurrency: option.key as string,
                itamCurrencySymbol: currencySymbols[option.key as string] || "$",
            });
        }
    };
    const getThresholdColor = (days: number): string => {
        if (days <= 14)
            return "#d13438";
        if (days <= 30)
            return "#ffaa44";
        return "#107c10";
    };
    const getStockColor = (quantity: number): string => {
        if (quantity <= 3)
            return "#d13438";
        if (quantity <= 10)
            return "#ffaa44";
        return "#107c10";
    };
    return (<div className={styles.container}>
      <div className={styles.contentWrapper}>

        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={`${styles.sectionIcon} ${styles.currency}`}>
              <Icon iconName="Money"/>
            </div>
            <div className={styles.sectionTitle}>
              <span className={styles.titleText}>Currency & Valuation</span>
              <span className={styles.descriptionText}>
                Configure base currency and asset lifecycle parameters
              </span>
            </div>
          </div>
          <div className={styles.sectionContent}>
            <div className={styles.formGrid}>
              <Dropdown label="Currency" selectedKey={settings.itamCurrency || "USD"} options={currencyOptions} onChange={handleCurrencyChange} styles={{
            dropdown: { borderRadius: 8 },
            root: { minWidth: 200 }
        }}/>
              <TextField label="Currency Symbol" value={settings.itamCurrencySymbol || "$"} onChange={(_, v) => onUpdate({ itamCurrencySymbol: v || "$" })} styles={{
            fieldGroup: { borderRadius: 8 },
            root: { width: 120 }
        }}/>
            </div>

            <div className={styles.formGrid} style={{ marginTop: 16 }}>
              <Dropdown label="Depreciation Method" selectedKey={settings.itamDepreciationMethod || "straight-line"} options={depreciationOptions} onChange={(_, option) => {
            if (option) {
                onUpdate({
                    itamDepreciationMethod: option.key as "straight-line" | "declining-balance" | "none",
                });
            }
        }} styles={{ dropdown: { borderRadius: 8 } }}/>
              <SpinButton label="Default Asset Lifecycle (Years)" value={String(settings.itamAssetLifecycleYears || 5)} min={1} max={20} step={1} onIncrement={(value) => {
            const num = parseInt(value) + 1;
            onUpdate({ itamAssetLifecycleYears: Math.min(num, 20) });
            return String(Math.min(num, 20));
        }} onDecrement={(value) => {
            const num = parseInt(value) - 1;
            onUpdate({ itamAssetLifecycleYears: Math.max(num, 1) });
            return String(Math.max(num, 1));
        }} onValidate={(value) => {
            const num = parseInt(value);
            if (!isNaN(num) && num >= 1 && num <= 20) {
                onUpdate({ itamAssetLifecycleYears: num });
                return String(num);
            }
            return String(settings.itamAssetLifecycleYears || 5);
        }} styles={{
            spinButtonWrapper: { borderRadius: 8 }
        }}/>
            </div>

            <div className={styles.previewCard} style={{ marginTop: 16 }}>
              <Icon iconName="Info"/>
              <Text>
                Assets will depreciate using the {settings.itamDepreciationMethod || "straight-line"} method over {settings.itamAssetLifecycleYears || 5} years, with values displayed in {settings.itamCurrency || "USD"} ({settings.itamCurrencySymbol || "$"}).
              </Text>
            </div>
          </div>
        </div>


        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={`${styles.sectionIcon} ${styles.alerts}`}>
              <Icon iconName="Ringer"/>
            </div>
            <div className={styles.sectionTitle}>
              <span className={styles.titleText}>Alerts & Thresholds</span>
              <span className={styles.descriptionText}>
                Manage notifications for inventory levels and warranty expiration
              </span>
            </div>
          </div>
          <div className={styles.sectionContent}>
            <div className={styles.thresholdControl}>
              <div className={styles.controlHeader}>
                <div className={styles.controlLabel}>
                  <Icon iconName="DateTime" style={{ color: getThresholdColor(settings.itamWarrantyAlertDays || 30) }}/>
                  <span>Warranty Expiration Alert</span>
                </div>
                <div className={styles.controlValue} style={{ color: getThresholdColor(settings.itamWarrantyAlertDays || 30) }}>
                  {settings.itamWarrantyAlertDays || 30} days
                </div>
              </div>
              <div className={styles.sliderWrapper}>
                <SpinButton value={String(settings.itamWarrantyAlertDays || 30)} min={7} max={365} step={7} onIncrement={(value) => {
            const num = parseInt(value) + 7;
            onUpdate({ itamWarrantyAlertDays: Math.min(num, 365) });
            return String(Math.min(num, 365));
        }} onDecrement={(value) => {
            const num = parseInt(value) - 7;
            onUpdate({ itamWarrantyAlertDays: Math.max(num, 7) });
            return String(Math.max(num, 7));
        }} onValidate={(value) => {
            const num = parseInt(value);
            if (!isNaN(num) && num >= 7 && num <= 365) {
                onUpdate({ itamWarrantyAlertDays: num });
                return String(num);
            }
            return String(settings.itamWarrantyAlertDays || 30);
        }} styles={{
            spinButtonWrapper: { borderRadius: 8, width: 120 }
        }}/>
              </div>
              <div className={styles.thresholdBar}>
                <div className={styles.thresholdProgress} style={{
            width: `${((settings.itamWarrantyAlertDays || 30) / 365) * 100}%`,
            backgroundColor: getThresholdColor(settings.itamWarrantyAlertDays || 30)
        }}/>
              </div>
              <div className={styles.helperText}>
                Alert will appear {settings.itamWarrantyAlertDays || 30} days before warranty expires
              </div>
            </div>

            <div className={styles.thresholdControl} style={{ marginTop: 24 }}>
              <div className={styles.controlHeader}>
                <div className={styles.controlLabel}>
                  <Icon iconName="Package" style={{ color: getStockColor(settings.itamLowStockThreshold || 5) }}/>
                  <span>Low Stock Threshold</span>
                </div>
                <div className={styles.controlValue} style={{ color: getStockColor(settings.itamLowStockThreshold || 5) }}>
                  {settings.itamLowStockThreshold || 5} units
                </div>
              </div>
              <div className={styles.sliderWrapper}>
                <SpinButton value={String(settings.itamLowStockThreshold || 5)} min={1} max={100} step={1} onIncrement={(value) => {
            const num = parseInt(value) + 1;
            onUpdate({ itamLowStockThreshold: Math.min(num, 100) });
            return String(Math.min(num, 100));
        }} onDecrement={(value) => {
            const num = parseInt(value) - 1;
            onUpdate({ itamLowStockThreshold: Math.max(num, 1) });
            return String(Math.max(num, 1));
        }} onValidate={(value) => {
            const num = parseInt(value);
            if (!isNaN(num) && num >= 1 && num <= 100) {
                onUpdate({ itamLowStockThreshold: num });
                return String(num);
            }
            return String(settings.itamLowStockThreshold || 5);
        }} styles={{
            spinButtonWrapper: { borderRadius: 8, width: 120 }
        }}/>
              </div>
              <div className={styles.thresholdBar}>
                <div className={styles.thresholdProgress} style={{
            width: `${((settings.itamLowStockThreshold || 5) / 100) * 100}%`,
            backgroundColor: getStockColor(settings.itamLowStockThreshold || 5)
        }}/>
              </div>
              <div className={styles.helperText}>
                Alert when inventory drops below {settings.itamLowStockThreshold || 5} units
              </div>
            </div>
          </div>
        </div>


        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={`${styles.sectionIcon} ${styles.integrations}`}>
              <Icon iconName="PlugConnected"/>
            </div>
            <div className={styles.sectionTitle}>
              <span className={styles.titleText}>Integrations</span>
              <span className={styles.descriptionText}>
                Connect with external services like Intune and M365
              </span>
            </div>
          </div>
          <div className={styles.sectionContent}>

            <div className={styles.integrationCard}>
              <div className={styles.integrationHeader}>
                <div className={styles.integrationIcon} style={{ backgroundColor: "#0078d4" }}>
                  <Icon iconName="AzureLogo" style={{ color: "#ffffff" }}/>
                </div>
                <div className={styles.integrationInfo}>
                  <div className={styles.integrationName}>Microsoft Intune</div>
                  <div className={styles.integrationDescription}>
                    Sync managed devices automatically
                  </div>
                </div>
                <div className={styles.statusBadge} style={{
            backgroundColor: intuneConnected ? "#e8f5e9" : "#f3f2f1",
            color: intuneConnected ? "#107c10" : "#605e5c"
        }}>
                  <Icon iconName={intuneConnected ? "SkypeCircleCheck" : "SkypeCircleMinus"} style={{ fontSize: 12 }}/>
                  <span>{intuneConnected ? "Connected" : "Not Configured"}</span>
                </div>
              </div>

              <div className={styles.integrationControl}>
                <Toggle checked={settings.itamEnableIntuneSync !== false} onChange={(_, checked) => {
            onUpdate({ itamEnableIntuneSync: checked });
            setIntuneConnected(checked || false);
        }} onText="Enabled" offText="Disabled" styles={{
            root: { marginBottom: 0 }
        }}/>
              </div>

              <div className={styles.permissionInfo}>
                <Icon iconName="Permissions" style={{ fontSize: 14, color: "#605e5c" }}/>
                <Text className={styles.permissionText}>
                  Requires <strong>DeviceManagementManagedDevices.Read.All</strong> permission
                </Text>
              </div>

              {intuneConnected && (<MessageBar messageBarType={MessageBarType.success} isMultiline={false} className={styles.integrationMessage}>
                  Intune integration is active. Devices will sync automatically.
                </MessageBar>)}
            </div>


            <div className={styles.integrationCard} style={{ marginTop: 20 }}>
              <div className={styles.integrationHeader}>
                <div className={styles.integrationIcon} style={{ backgroundColor: "#ff8c00" }}>
                  <Icon iconName="OfficeLogo" style={{ color: "#ffffff" }}/>
                </div>
                <div className={styles.integrationInfo}>
                  <div className={styles.integrationName}>Microsoft 365</div>
                  <div className={styles.integrationDescription}>
                    License management and reporting
                  </div>
                </div>
                <div className={styles.statusBadge} style={{
            backgroundColor: m365Connected ? "#e8f5e9" : "#f3f2f1",
            color: m365Connected ? "#107c10" : "#605e5c"
        }}>
                  <Icon iconName={m365Connected ? "SkypeCircleCheck" : "SkypeCircleMinus"} style={{ fontSize: 12 }}/>
                  <span>{m365Connected ? "Connected" : "Not Configured"}</span>
                </div>
              </div>

              <div className={styles.integrationControl}>
                <Toggle checked={settings.itamEnableLicenseManagement !== false} onChange={(_, checked) => {
            onUpdate({ itamEnableLicenseManagement: checked });
            setM365Connected(checked || false);
        }} onText="Enabled" offText="Disabled" styles={{
            root: { marginBottom: 0 }
        }}/>
              </div>

              <div className={styles.permissionInfo}>
                <Icon iconName="Permissions" style={{ fontSize: 14, color: "#605e5c" }}/>
                <Text className={styles.permissionText}>
                  Requires <strong>Organization.Read.All</strong> permission
                </Text>
              </div>

              {m365Connected && (<MessageBar messageBarType={MessageBarType.success} isMultiline={false} className={styles.integrationMessage}>
                  M365 integration is active. License data will be available.
                </MessageBar>)}
            </div>
          </div>
        </div>
      </div>


      {(onSave || onReset) && (<div className={styles.stickyFooter}>
          <div className={styles.footerContent}>
            {hasUnsavedChanges && (<MessageBar messageBarType={MessageBarType.warning} isMultiline={false} className={styles.unsavedMessage}>
                You have unsaved changes
              </MessageBar>)}
            <div className={styles.footerActions}>
              {onReset && (<DefaultButton text="Reset to Defaults" iconProps={{ iconName: "Undo" }} onClick={onReset} disabled={!hasUnsavedChanges} styles={{ root: { borderRadius: 8 } }}/>)}
              {onSave && (<PrimaryButton text="Save Settings" iconProps={{ iconName: "Save" }} onClick={onSave} disabled={!hasUnsavedChanges} styles={{ root: { borderRadius: 8 } }}/>)}
            </div>
          </div>
        </div>)}
    </div>);
};
export default ITAMSettings;
