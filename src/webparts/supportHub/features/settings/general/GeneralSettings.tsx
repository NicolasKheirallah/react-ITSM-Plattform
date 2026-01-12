import * as React from "react";
import { Stack, Text, TextField, Toggle, Slider, Dropdown, IDropdownOption, Checkbox, Label, getTheme, Icon, Image, } from "@fluentui/react";
import { FilePicker, IFilePickerResult, } from "@pnp/spfx-controls-react/lib/FilePicker";
import { WebPartContext } from "@microsoft/sp-webpart-base";
import { IGeneralSettings } from "../../../data/models";
import { ColorPickerField } from "../../../components/common";
import * as strings from "SupportHubWebPartStrings";
import styles from "./GeneralSettings.module.scss";
const theme = getTheme();
export interface IGeneralSettingsProps {
    settings: IGeneralSettings;
    onChange: (settings: IGeneralSettings) => void;
    context?: WebPartContext;
}
const dayOptions: IDropdownOption[] = [
    { key: 0, text: strings.SettingsDaySunday },
    { key: 1, text: strings.SettingsDayMonday },
    { key: 2, text: strings.SettingsDayTuesday },
    { key: 3, text: strings.SettingsDayWednesday },
    { key: 4, text: strings.SettingsDayThursday },
    { key: 5, text: strings.SettingsDayFriday },
    { key: 6, text: strings.SettingsDaySaturday },
];
export const GeneralSettings: React.FC<IGeneralSettingsProps> = ({ settings, onChange, context, }) => {
    const updateSetting = <K extends keyof IGeneralSettings>(key: K, value: IGeneralSettings[K]): void => {
        onChange({ ...settings, [key]: value });
    };
    const handleDayToggle = (day: number, checked: boolean): void => {
        const newDays = checked
            ? [...settings.businessDays, day].sort()
            : settings.businessDays.filter((d) => d !== day);
        updateSetting("businessDays", newDays);
    };
    const handleLogoSelected = (files: IFilePickerResult[]): void => {
        if (!files || files.length === 0) {
            return;
        }
        const file = files[0];
        const url = file.fileAbsoluteUrl || file.spItemUrl || "";
        if (url) {
            updateSetting("brandLogoUrl", url);
        }
    };
    const handleBannerLinkSelected = (files: IFilePickerResult[]): void => {
        if (!files || files.length === 0) {
            return;
        }
        const file = files[0];
        const url = file.fileAbsoluteUrl || file.spItemUrl || "";
        if (url) {
            updateSetting("bannerLinkUrl", url);
        }
    };
    return (<div className={styles.container}>

      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={`${styles.sectionIcon} ${styles.hours}`}>
            <Icon iconName="Clock"/>
          </div>
          <div className={styles.sectionTitle}>
            <span className={styles.titleText}>
              {strings.SettingsBusinessHoursTitle}
            </span>
            <span className={styles.descriptionText}>
              Configure operating hours and working days
            </span>
          </div>
        </div>
        <div className={styles.sectionContent}>
          <Stack tokens={{ childrenGap: 24 }}>
            <div className={styles.formGrid}>
              <TextField label={strings.SettingsStartTimeLabel} type="time" value={settings.businessHoursStart} onChange={(_, value) => updateSetting("businessHoursStart", value || "09:00")} className={styles.timeField} styles={{ fieldGroup: { borderRadius: 8 } }}/>
              <TextField label={strings.SettingsEndTimeLabel} type="time" value={settings.businessHoursEnd} onChange={(_, value) => updateSetting("businessHoursEnd", value || "17:00")} className={styles.timeField} styles={{ fieldGroup: { borderRadius: 8 } }}/>
            </div>
            <div>
              <Label>{strings.SettingsBusinessDaysLabel}</Label>
              <div className={styles.daysSelector}>
                {dayOptions.map((day) => {
            const isSelected = settings.businessDays.includes(day.key as number);
            return (<div key={day.key} className={`${styles.dayOption} ${isSelected ? styles.daySelected : ""}`} onClick={() => handleDayToggle(day.key as number, !isSelected)}>
                    {day.text}
                  </div>);
        })}
              </div>
            </div>
          </Stack>
        </div>
      </div>



      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={`${styles.sectionIcon} ${styles.branding}`}>
            <Icon iconName="Color"/>
          </div>
          <div className={styles.sectionTitle}>
            <span className={styles.titleText}>
              {strings.SettingsBrandingTitle}
            </span>
            <span className={styles.descriptionText}>
              Customize the look and feel of the Service Hub
            </span>
          </div>
        </div>
        <div className={styles.sectionContent}>
          <div className={styles.formGrid}>
            <TextField label={strings.SettingsBrandNameLabel} value={settings.brandName || ""} onChange={(_, value) => updateSetting("brandName", value || "")} className={styles.brandNameField} placeholder="e.g., IT Support Hub" styles={{ fieldGroup: { borderRadius: 8 } }}/>
            <Stack tokens={{ childrenGap: 6 }} className={styles.fullWidth}>
              <div className={styles.urlFieldContainer}>
                <TextField label={strings.SettingsLogoUrlLabel} value={settings.brandLogoUrl || ""} readOnly placeholder={strings.SettingsChooseLogo} styles={{
            root: { flex: 1 },
            fieldGroup: { borderRadius: 8 }
        }}/>
                {context && (<FilePicker context={context as unknown as any} buttonLabel="Select" accepts={[".png", ".jpg", ".jpeg", ".svg"]} onSave={handleLogoSelected} onChange={handleLogoSelected} hideOneDriveTab hideLocalUploadTab hideRecentTab hideStockImages hideWebSearchTab/>)}
              </div>
              {!context && (<Text variant="small" styles={{
                root: { color: theme.palette.neutralSecondary },
            }}>
                  {strings.SettingsContextNotAvailable}
                </Text>)}
            </Stack>

            {settings.brandLogoUrl && (<div className={styles.fullWidth}>
                <Label>Logo Preview</Label>
                <div className={styles.logoPreviewCard}>
                  <Image src={settings.brandLogoUrl} alt="Brand logo" width={120} height={40} className={styles.logoPreview}/>
                  <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
                    Displayed in the application header
                  </Text>
                </div>
              </div>)}

            <ColorPickerField label={strings.SettingsPrimaryColorLabel} value={settings.brandPrimaryColor} onChange={(color) => updateSetting("brandPrimaryColor", color)}/>
            <ColorPickerField label={strings.SettingsSecondaryColorLabel} value={settings.brandSecondaryColor} onChange={(color) => updateSetting("brandSecondaryColor", color)}/>
          </div>

          <div className={styles.colorPreviewGrid}>
            <div className={styles.colorPreviewBox}>
              <div className={styles.colorPreviewLabel}>Primary Color</div>
              <div className={styles.colorPreviewSwatch} style={{ backgroundColor: settings.brandPrimaryColor }}>
                {settings.brandPrimaryColor}
              </div>
            </div>
            <div className={styles.colorPreviewBox}>
              <div className={styles.colorPreviewLabel}>Secondary Color</div>
              <div className={styles.colorPreviewSwatch} style={{ backgroundColor: settings.brandSecondaryColor }}>
                {settings.brandSecondaryColor}
              </div>
            </div>
          </div>
        </div>



        <div className={styles.sectionContent} style={{ paddingTop: 0 }}>
          <Label className={styles.titleText} style={{ marginBottom: 16 }}>
            Announcements Banner
          </Label>

          <Stack tokens={{ childrenGap: 16 }}>
            <Toggle label={strings.SettingsBannerEnabledLabel} checked={settings.bannerEnabled} onChange={(_, checked) => updateSetting("bannerEnabled", checked || false)} onText={strings.ToggleEnabled} offText={strings.ToggleDisabled} inlineLabel styles={{ pill: { borderRadius: 12 } }}/>

            {settings.bannerEnabled && (<div className={styles.formGrid}>
                <TextField label={strings.SettingsBannerMessageLabel} value={settings.bannerMessage || ""} onChange={(_, value) => updateSetting("bannerMessage", value || "")} multiline rows={2} className={styles.fullWidth} placeholder="Enter announcement message..." styles={{ fieldGroup: { borderRadius: 8 } }}/>
                <Dropdown label={strings.SettingsBannerStyleLabel} selectedKey={settings.bannerType || "info"} onChange={(_, option) => updateSetting("bannerType", (option?.key as IGeneralSettings["bannerType"]) || "info")} options={[
                { key: "info", text: strings.SettingsBannerStyleInfo },
                {
                    key: "success",
                    text: strings.SettingsBannerStyleSuccess,
                },
                {
                    key: "warning",
                    text: strings.SettingsBannerStyleWarning,
                },
                { key: "error", text: strings.SettingsBannerStyleError },
            ]} className={styles.bannerStyle} styles={{ dropdown: { borderRadius: 8 } }}/>

                <div className={styles.fullWidth}>
                  <div className={styles.formGrid} style={{ gap: 16, marginTop: 0 }}>
                    <TextField label={strings.SettingsBannerLinkTextLabel} value={settings.bannerLinkText || ""} onChange={(_, value) => updateSetting("bannerLinkText", value || "")} placeholder="e.g., Learn More" styles={{ fieldGroup: { borderRadius: 8 } }}/>
                    <div className={styles.urlFieldContainer}>
                      <TextField label={strings.SettingsBannerLinkUrlLabel} value={settings.bannerLinkUrl || ""} onChange={(_, value) => updateSetting("bannerLinkUrl", value || "")} placeholder="https://..." styles={{
                root: { flex: 1 },
                fieldGroup: { borderRadius: 8 }
            }}/>
                      {context && (<FilePicker context={context as unknown as any} buttonLabel="Pick Link" accepts={[
                    ".aspx",
                    ".html",
                    ".pdf",
                    ".docx",
                    ".pptx",
                    ".xlsx",
                ]} onSave={handleBannerLinkSelected} onChange={handleBannerLinkSelected} hideOneDriveTab hideLocalUploadTab hideRecentTab hideStockImages hideWebSearchTab/>)}
                    </div>
                  </div>
                </div>

                <Toggle label={strings.SettingsBannerAllowDismiss} checked={settings.bannerDismissible !== false} onChange={(_, checked) => updateSetting("bannerDismissible", checked ?? true)} inlineLabel styles={{ pill: { borderRadius: 12 } }}/>

                {settings.bannerMessage && (<div className={styles.fullWidth}>
                    <Label>Banner Preview</Label>
                    <div className={styles.bannerPreview}>
                      <div className={`${styles.bannerPreviewContent} ${settings.bannerType === "error" ? styles.bannerError : settings.bannerType === "warning" ? styles.bannerWarning : settings.bannerType === "success" ? styles.bannerSuccess : styles.bannerInfo}`}>
                        <Icon iconName={settings.bannerType === "error" ? "ErrorBadge" : settings.bannerType === "warning" ? "Warning" : settings.bannerType === "success" ? "Completed" : "Info"}/>
                        <span>{settings.bannerMessage || "Preview message"}</span>
                        {settings.bannerLinkText && (<strong style={{ marginLeft: 8 }}>{settings.bannerLinkText} →</strong>)}
                      </div>
                    </div>
                  </div>)}
              </div>)}
          </Stack>
        </div>
      </div>



      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={`${styles.sectionIcon} ${styles.sla}`}>
            <Icon iconName="Timer"/>
          </div>
          <div className={styles.sectionTitle}>
            <span className={styles.titleText}>
              {strings.SettingsSlaConfigTitle}
            </span>
            <span className={styles.descriptionText}>
              Manage Service Level Agreement thresholds
            </span>
          </div>
        </div>
        <div className={styles.sectionContent}>
          <div className={styles.slaThresholdControl}>
            <div className={styles.slaThresholdHeader}>
              <Label>{strings.SettingsSlaWarningThreshold}</Label>
              <div className={styles.slaThresholdValue}>{settings.slaWarningThreshold}%</div>
            </div>
            <Text variant="small" styles={{
            root: {
                color: theme.palette.neutralSecondary,
                marginBottom: 16,
            },
        }}>
              {strings.SettingsSlaWarningDescription}
            </Text>
            <Slider min={50} max={95} step={5} value={settings.slaWarningThreshold} onChange={(value) => updateSetting("slaWarningThreshold", value)} showValue={false} styles={{
            root: { width: "100%" },
            slideBox: { borderRadius: 8 }
        }}/>
            <div className={styles.slaVisualBar} style={{ "--threshold-position": `${settings.slaWarningThreshold}%` } as React.CSSProperties}></div>
            <div className={styles.slaLabels}>
              <span>50% (Low Risk)</span>
              <span>Warning Zone</span>
              <span>95% (High Risk)</span>
            </div>
          </div>

          <TextField label={strings.SettingsDefaultAssignmentGroupLabel} value={settings.defaultAssignmentGroup} onChange={(_, value) => updateSetting("defaultAssignmentGroup", value || "")} placeholder="e.g., IT Support Team" description={strings.SettingsDefaultAssignmentGroupDescription} className={styles.fullWidth} styles={{
            fieldGroup: { borderRadius: 8 },
            root: { marginTop: 16 }
        }}/>
        </div>
      </div>



      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={`${styles.sectionIcon} ${styles.portal}`}>
            <Icon iconName="Contact"/>
          </div>
          <div className={styles.sectionTitle}>
            <span className={styles.titleText}>
              {strings.SettingsPortalDefaultsTitle}
            </span>
            <span className={styles.descriptionText}>
              Default portal mode for new users
            </span>
          </div>
        </div>
        <div className={styles.sectionContent}>
          <Dropdown label={strings.SettingsDefaultPortalModeLabel} selectedKey={settings.defaultPortalMode} onChange={(_, option) => updateSetting("defaultPortalMode", (option?.key as "agent" | "employee") || "employee")} options={[
            { key: "employee", text: strings.SettingsPortalModeEmployee },
            { key: "agent", text: strings.SettingsPortalModeAgent },
        ]} styles={{
            root: { maxWidth: 300 },
            dropdown: { borderRadius: 8 }
        }}/>
        </div>
      </div>
    </div>);
};
export default GeneralSettings;
