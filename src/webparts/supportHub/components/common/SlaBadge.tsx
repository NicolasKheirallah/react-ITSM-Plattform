import * as React from "react";
import { Icon, TooltipHost, Stack, Text } from "@fluentui/react";
import { SlaStatus } from "../../data/models";
import { SlaCalculator } from "../../utils/SlaCalculator";
import strings from "SupportHubWebPartStrings";
import styles from "./SlaBadge.module.scss";
export interface ISlaBadgeProps {
    status: SlaStatus;
    timeRemaining?: number;
    showTimeRemaining?: boolean;
    size?: "small" | "medium" | "large";
    ariaLabel?: string;
}
export const SlaBadge: React.FC<ISlaBadgeProps> = (props) => {
    const { status, timeRemaining, showTimeRemaining = true, size = "medium", ariaLabel, } = props;
    const icon = SlaCalculator.getSlaStatusIcon(status);
    const statusText = getStatusText(status);
    const formattedTime = timeRemaining !== undefined
        ? SlaCalculator.formatTimeRemaining(timeRemaining)
        : undefined;
    const tooltipContent = getTooltipContent(status, formattedTime);
    const defaultAriaLabel = ariaLabel ||
        (formattedTime
            ? timeRemaining! > 0
                ? strings.SlaStatusTimeRemainingLabel.replace("{0}", statusText).replace("{1}", formattedTime)
                : strings.SlaStatusTimeOverdueLabel.replace("{0}", statusText).replace("{1}", formattedTime.replace("-", ""))
            : strings.SlaStatusLabel.replace("{0}", statusText));
    const statusClass = getStatusClass(status);
    const badgeSizeClass = size === "small"
        ? styles.badgeSmall
        : size === "large"
            ? styles.badgeLarge
            : styles.badgeMedium;
    const iconSizeClass = size === "small"
        ? styles.iconSmall
        : size === "large"
            ? styles.iconLarge
            : styles.iconMedium;
    return (<TooltipHost content={tooltipContent} className={styles.tooltipHost}>
      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 4 }} className={`${styles.badge} ${badgeSizeClass} ${statusClass}`} role="status" aria-label={defaultAriaLabel} tabIndex={0}>
        <Icon iconName={icon} className={`${styles.icon} ${iconSizeClass}`} aria-hidden="true"/>
        {showTimeRemaining && formattedTime && (<Text variant={size === "small" ? "small" : "medium"} className={styles.badgeText}>
            {formattedTime}
          </Text>)}
        {!showTimeRemaining && size !== "small" && (<Text variant="small" className={styles.badgeText}>
            {statusText}
          </Text>)}
      </Stack>
    </TooltipHost>);
};
function getStatusClass(status: SlaStatus): string {
    switch (status) {
        case SlaStatus.OnTrack:
            return styles.slaOnTrack;
        case SlaStatus.AtRisk:
            return styles.slaAtRisk;
        case SlaStatus.Breached:
            return styles.slaBreached;
        default:
            return styles.slaUnknown;
    }
}
function getStatusText(status: SlaStatus): string {
    switch (status) {
        case SlaStatus.OnTrack:
            return strings.SlaOnTrack;
        case SlaStatus.AtRisk:
            return strings.SlaAtRisk;
        case SlaStatus.Breached:
            return strings.SlaBreached;
        default:
            return strings.SlaUnknown;
    }
}
function getTooltipContent(status: SlaStatus, formattedTime?: string): string {
    const statusText = getStatusText(status);
    if (!formattedTime) {
        return strings.SlaTooltipStatus.replace("{0}", statusText);
    }
    if (status === SlaStatus.Breached) {
        return strings.SlaTooltipOverdue.replace("{0}", statusText).replace("{1}", formattedTime.replace("-", ""));
    }
    return strings.SlaTooltipRemaining.replace("{0}", statusText).replace("{1}", formattedTime);
}
export interface ISlaSummaryProps {
    responseStatus?: SlaStatus;
    resolutionStatus?: SlaStatus;
    responseTimeRemaining?: number;
    resolutionTimeRemaining?: number;
    isResponseMet?: boolean;
    isResolutionMet?: boolean;
}
export const SlaSummary: React.FC<ISlaSummaryProps> = (props) => {
    const { responseStatus, resolutionStatus, responseTimeRemaining, resolutionTimeRemaining, isResponseMet, isResolutionMet, } = props;
    const showResponse = responseStatus && !isResponseMet;
    const showResolution = resolutionStatus && !isResolutionMet;
    const primaryStatus = getMoreCriticalStatus(showResponse ? responseStatus : undefined, showResolution ? resolutionStatus : undefined);
    if (!primaryStatus) {
        return (<SlaBadge status={SlaStatus.OnTrack} showTimeRemaining={false} ariaLabel="All SLAs met"/>);
    }
    const primaryTimeRemaining = primaryStatus === responseStatus
        ? responseTimeRemaining
        : resolutionTimeRemaining;
    return (<Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
      <SlaBadge status={primaryStatus} timeRemaining={primaryTimeRemaining} showTimeRemaining={true} size="medium"/>
      {showResponse &&
            showResolution &&
            responseStatus !== resolutionStatus && (<SlaBadge status={responseStatus === primaryStatus
                ? resolutionStatus!
                : responseStatus!} timeRemaining={responseStatus === primaryStatus
                ? resolutionTimeRemaining
                : responseTimeRemaining} showTimeRemaining={false} size="small"/>)}
    </Stack>);
};
function getMoreCriticalStatus(status1?: SlaStatus, status2?: SlaStatus): SlaStatus | undefined {
    if (!status1 && !status2)
        return undefined;
    if (!status1)
        return status2;
    if (!status2)
        return status1;
    const severity = {
        [SlaStatus.Breached]: 3,
        [SlaStatus.AtRisk]: 2,
        [SlaStatus.OnTrack]: 1,
    };
    return severity[status1] >= severity[status2] ? status1 : status2;
}
