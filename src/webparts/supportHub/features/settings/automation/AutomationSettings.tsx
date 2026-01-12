import * as React from "react";
import { Stack, Text, Toggle, Icon, MessageBar, MessageBarType, getTheme, } from "@fluentui/react";
import { IAutomationRuleConfig, AUTOMATION_TRIGGERS, } from "../../../data/models";
import * as strings from "SupportHubWebPartStrings";
import styles from "./AutomationSettings.module.scss";
const theme = getTheme();
export interface IAutomationSettingsProps {
    rules: IAutomationRuleConfig[];
    onChange: (rules: IAutomationRuleConfig[]) => void;
}
export const AutomationSettings: React.FC<IAutomationSettingsProps> = ({ rules, onChange, }) => {
    const handleRuleToggle = (ruleId: string, enabled: boolean): void => {
        const updated = rules.map((r) => r.ruleId === ruleId ? { ...r, enabled } : r);
        onChange(updated);
    };
    const getTriggerInfo = (triggerId: string): {
        name: string;
        description: string;
    } => {
        const trigger = AUTOMATION_TRIGGERS.find((t) => t.id === triggerId);
        return trigger || { name: triggerId, description: "" };
    };
    const getTriggerIcon = (trigger: string): string => {
        switch (trigger) {
            case "ticket_created":
                return "Add";
            case "ticket_updated":
                return "Edit";
            case "ticket_assigned":
                return "ContactCard";
            case "sla_warning":
                return "Warning";
            case "sla_breached":
                return "ErrorBadge";
            case "change_submitted":
                return "Send";
            case "change_approved":
                return "CheckMark";
            case "change_rejected":
                return "Cancel";
            default:
                return "Flow";
        }
    };
    return (<div className={styles.container}>
      <Stack styles={{ root: { marginBottom: 20 } }}>
        <Text variant="large" className={styles.bold}>
          {strings.SettingsAutomationTitle}
        </Text>
        <Text variant="small" className={styles.secondaryText}>
          {strings.SettingsAutomationDescription}
        </Text>
      </Stack>

      {rules.length === 0 ? (<div className={styles.emptyState}>
          <Icon iconName="Flow" className={styles.emptyStateIcon}/>
          <div className={styles.emptyStateTitle}>
            {strings.SettingsAutomationEmptyTitle}
          </div>
          <div className={styles.emptyStateMessage}>
            {strings.SettingsAutomationEmptyDescription}
          </div>
        </div>) : (<div className={styles.templateList}>
          {rules.map((rule) => {
                const triggerInfo = getTriggerInfo(rule.trigger);
                const iconName = getTriggerIcon(rule.trigger);
                return (<div key={rule.ruleId} className={`${styles.templateRow} ${!rule.enabled ? styles.disabledRow : ""}`}>
                <div className={styles.templateIcon} style={{
                        color: rule.enabled
                            ? theme.palette.themePrimary
                            : theme.palette.neutralSecondary,
                        backgroundColor: rule.enabled
                            ? `${theme.palette.themePrimary}1a`
                            : theme.palette.neutralLighter,
                    }}>
                  <Icon iconName={iconName}/>
                </div>

                <div className={styles.templateContent}>
                  <div className={styles.templateName}>{rule.ruleName}</div>
                  <div className={styles.templateMeta}>
                    <span className={styles.metaItem}>
                      <Icon iconName="TriggerAuto"/>
                      Trigger: {triggerInfo.name}
                    </span>
                    <span className={styles.metaItem}>
                      <Icon iconName="Info"/>
                      {rule.description}
                    </span>
                  </div>
                </div>

                <Toggle checked={rule.enabled} onChange={(_, checked) => handleRuleToggle(rule.ruleId, checked || false)} onText={strings.SettingsAutomationActiveLabel} offText={strings.SettingsAutomationInactiveLabel} styles={{ root: { marginBottom: 0 } }}/>
              </div>);
            })}
        </div>)}

      <div style={{ marginTop: 24 }}>
        <MessageBar messageBarType={MessageBarType.info}>
          <strong>{strings.SettingsAutomationNote.split(":")[0]}:</strong>{" "}
          {strings.SettingsAutomationNote.split(":").slice(1).join(":")}
        </MessageBar>
      </div>
    </div>);
};
export default AutomationSettings;
