import * as React from "react";
import { Icon, TooltipHost } from "@fluentui/react";
import { TicketPriority, RiskLevel } from "../../data/models";
import strings from "SupportHubWebPartStrings";
import styles from "./PriorityBadge.module.scss";
export interface IPriorityBadgeProps {
    priority: TicketPriority | RiskLevel;
    showLabel?: boolean;
    size?: "small" | "medium" | "large";
}
export const PriorityBadge: React.FC<IPriorityBadgeProps> = (props) => {
    const { priority, showLabel = true, size = "medium" } = props;
    const config = getPriorityConfig(priority);
    const badgeSizeClass = size === "small"
        ? styles.badgeSmall
        : size === "large"
            ? styles.badgeLarge
            : styles.badgeMedium;
    const iconSizeClass = size === "small"
        ? styles.badgeIconSmall
        : size === "large"
            ? styles.badgeIconLarge
            : styles.badgeIconMedium;
    const tooltipLabel = strings.PriorityTooltip.replace("{0}", config.label);
    return (<TooltipHost content={tooltipLabel} className={styles.tooltipHost}>
      <span className={`${styles.badge} ${badgeSizeClass} ${config.className}`} role="status" aria-label={tooltipLabel}>
        <Icon iconName={config.icon} className={`${styles.badgeIcon} ${iconSizeClass}`} aria-hidden="true"/>
        {showLabel && size !== "small" && (<span className={styles.badgeLabel}>{config.label}</span>)}
      </span>
    </TooltipHost>);
};
interface IPriorityConfig {
    label: string;
    icon: string;
    className: string;
}
function getPriorityConfig(priority: TicketPriority | RiskLevel): IPriorityConfig {
    switch (priority) {
        case TicketPriority.Critical:
            return {
                label: strings.PriorityCritical,
                icon: "AlertSolid",
                className: styles.priorityCritical,
            };
        case TicketPriority.High:
        case RiskLevel.High:
            return {
                label: strings.PriorityHigh,
                icon: "Important",
                className: styles.priorityHigh,
            };
        case TicketPriority.Medium:
        case RiskLevel.Medium:
            return {
                label: strings.PriorityMedium,
                icon: "Warning",
                className: styles.priorityMedium,
            };
        case TicketPriority.Low:
        case RiskLevel.Low:
            return {
                label: strings.PriorityLow,
                icon: "ChevronDownSmall",
                className: styles.priorityLow,
            };
        default:
            return {
                label: strings.PriorityUnknown,
                icon: "Help",
                className: styles.priorityUnknown,
            };
    }
}
export interface IStatusBadgeProps {
    status: string;
    statusType?: "ticket" | "change" | "problem";
    size?: "small" | "medium" | "large";
}
export const StatusBadge: React.FC<IStatusBadgeProps> = (props) => {
    const { status, statusType = "ticket", size = "medium" } = props;
    const config = getStatusConfig(status, statusType);
    const sizeClass = size === "small"
        ? styles.statusSmall
        : size === "large"
            ? styles.statusLarge
            : styles.statusMedium;
    return (<span className={`${styles.statusBadge} ${sizeClass} ${config.className}`} role="status" aria-label={strings.StatusTooltip.replace("{0}", config.label)}>
      {config.label}
    </span>);
};
interface IStatusConfig {
    label: string;
    className: string;
}
function getStatusConfig(status: string, type: "ticket" | "change" | "problem"): IStatusConfig {
    const normalizedStatus = status.toLowerCase().replace(/_/g, "");
    if (type === "ticket") {
        switch (normalizedStatus) {
            case "new":
                return { label: strings.StatusNew, className: styles.statusNew };
            case "inprogress":
                return {
                    label: strings.StatusInProgress,
                    className: styles.statusInProgress,
                };
            case "onhold":
                return { label: strings.StatusOnHold, className: styles.statusOnHold };
            case "waitingforcustomer":
                return {
                    label: strings.StatusWaitingForCustomer,
                    className: styles.statusWaitingForCustomer,
                };
            case "resolved":
                return {
                    label: strings.StatusResolved,
                    className: styles.statusResolved,
                };
            case "closed":
                return { label: strings.StatusClosed, className: styles.statusClosed };
            case "cancelled":
                return {
                    label: strings.StatusCancelled,
                    className: styles.statusCancelled,
                };
            default:
                return { label: status, className: styles.statusDefault };
        }
    }
    if (type === "change") {
        switch (normalizedStatus) {
            case "draft":
                return {
                    label: strings.ChangeStatusDraft,
                    className: styles.changeDraft,
                };
            case "pendingapproval":
                return {
                    label: strings.ChangeStatusPendingApproval,
                    className: styles.changePendingApproval,
                };
            case "approved":
                return {
                    label: strings.ChangeStatusApproved,
                    className: styles.changeApproved,
                };
            case "rejected":
                return {
                    label: strings.ChangeStatusRejected,
                    className: styles.changeRejected,
                };
            case "scheduled":
                return {
                    label: strings.ChangeStatusScheduled,
                    className: styles.changeScheduled,
                };
            case "inprogress":
                return {
                    label: strings.ChangeStatusInProgress,
                    className: styles.changeInProgress,
                };
            case "completed":
                return {
                    label: strings.ChangeStatusCompleted,
                    className: styles.changeCompleted,
                };
            case "failed":
                return {
                    label: strings.ChangeStatusFailed,
                    className: styles.changeFailed,
                };
            case "cancelled":
                return {
                    label: strings.ChangeStatusCancelled,
                    className: styles.changeCancelled,
                };
            default:
                return { label: status, className: styles.statusDefault };
        }
    }
    if (type === "problem") {
        switch (normalizedStatus) {
            case "new":
                return { label: strings.StatusNew, className: styles.statusNew };
            case "inprogress":
            case "rcainprogress":
            case "fixinprogress":
                return {
                    label: strings.StatusInProgress,
                    className: styles.statusInProgress,
                };
            case "rcacompleted":
                return {
                    label: "RCA Completed",
                    className: styles.statusInProgress,
                };
            case "resolved":
                return {
                    label: strings.StatusResolved,
                    className: styles.statusResolved,
                };
            case "closed":
                return { label: strings.StatusClosed, className: styles.statusClosed };
            default:
                return { label: status, className: styles.statusDefault };
        }
    }
    return { label: status, className: styles.statusDefault };
}
