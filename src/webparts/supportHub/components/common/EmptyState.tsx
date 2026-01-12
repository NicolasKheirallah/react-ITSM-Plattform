import * as React from "react";
import { Stack, Text, Icon, PrimaryButton } from "@fluentui/react";
import { getSafeIconName } from "./IconUtils";
import strings from "SupportHubWebPartStrings";
import styles from "./EmptyState.module.scss";
export interface IEmptyStateProps {
    iconName: string;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
    compact?: boolean;
}
export const EmptyState: React.FC<IEmptyStateProps> = (props) => {
    const { iconName, title, description, actionLabel, onAction, compact = false, } = props;
    return (<Stack className={`${styles.container} ${compact ? styles.containerCompact : ""}`} horizontalAlign="center" tokens={{ childrenGap: compact ? 8 : 12 }} role="status" aria-label={title}>
      <Icon iconName={getSafeIconName(iconName)} className={`${styles.icon} ${compact ? styles.iconCompact : ""}`} aria-hidden="true"/>
      <Text variant={compact ? "mediumPlus" : "large"} className={styles.title}>
        {title}
      </Text>
      {description && (<Text variant={compact ? "small" : "medium"} className={styles.description}>
          {description}
        </Text>)}
      {actionLabel && onAction && (<PrimaryButton text={actionLabel} onClick={onAction} className={compact ? styles.actionCompact : styles.action}/>)}
    </Stack>);
};
export interface INoResultsStateProps {
    searchText?: string;
    onClearFilters?: () => void;
}
export const NoResultsState: React.FC<INoResultsStateProps> = (props) => {
    const { searchText, onClearFilters } = props;
    const title = searchText
        ? strings.NoResultsFoundFor.replace("{0}", searchText)
        : strings.NoResultsFound;
    const description = searchText
        ? strings.NoResultsAdjustSearch
        : strings.NoResultsAdjustFilters;
    return (<EmptyState iconName="SearchIssue" title={title} description={description} actionLabel={onClearFilters ? strings.ClearFiltersLabel : undefined} onAction={onClearFilters} compact/>);
};
export interface IErrorStateProps {
    title?: string;
    message: string;
    onRetry?: () => void;
}
export const ErrorState: React.FC<IErrorStateProps> = (props) => {
    const { title = strings.ErrorStateDefaultTitle, message, onRetry } = props;
    return (<Stack className={styles.errorContainer} horizontalAlign="center" tokens={{ childrenGap: 8 }} role="alert">
      <Icon iconName="ErrorBadge" className={styles.errorIcon} aria-hidden="true"/>
      <Text variant="mediumPlus" className={styles.errorTitle}>
        {title}
      </Text>
      <Text variant="small" className={styles.errorMessage}>
        {message}
      </Text>
      {onRetry && (<PrimaryButton text={strings.ErrorStateRetryLabel} onClick={onRetry} className={styles.errorAction}/>)}
    </Stack>);
};
