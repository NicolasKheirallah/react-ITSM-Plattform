import * as React from "react";
import { Stack, Text, PrimaryButton, DefaultButton, Icon, } from "@fluentui/react";
import strings from "SupportHubWebPartStrings";
import styles from "./ErrorBoundary.module.scss";
export interface IErrorBoundaryProps {
    children: React.ReactNode;
    fallback?: React.ReactNode;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}
interface IErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
    errorInfo: React.ErrorInfo | null;
}
export class ErrorBoundary extends React.Component<IErrorBoundaryProps, IErrorBoundaryState> {
    constructor(props: IErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
        };
    }
    static getDerivedStateFromError(error: Error): Partial<IErrorBoundaryState> {
        return { hasError: true, error };
    }
    componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
        this.setState({ errorInfo });
        console.error("Error Boundary caught an error:", error, errorInfo);
        this.props.onError?.(error, errorInfo);
    }
    handleRetry = (): void => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
        });
    };
    handleReload = (): void => {
        window.location.reload();
    };
    render(): React.ReactNode {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }
            return (<ErrorFallback error={this.state.error} onRetry={this.handleRetry} onReload={this.handleReload}/>);
        }
        return this.props.children;
    }
}
interface IErrorFallbackProps {
    error: Error | null;
    onRetry: () => void;
    onReload: () => void;
}
const ErrorFallback: React.FC<IErrorFallbackProps> = ({ error, onRetry, onReload, }) => {
    const isDevelopment = process.env.NODE_ENV === "development";
    return (<Stack className={styles.errorContainer} horizontalAlign="center" tokens={{ childrenGap: 16 }}>
      <Icon iconName="ErrorBadge" className={styles.errorIcon}/>

      <Text variant="xLarge" className={styles.errorTitle}>
        {strings.ErrorBoundaryTitle}
      </Text>

      <Text className={styles.errorMessage}>
        {strings.ErrorBoundaryMessage}
      </Text>

      {isDevelopment && error && (<Stack className={styles.devStack}>
          <Text variant="small" className={styles.devHeader}>
            {error.name}: {error.message}
          </Text>
          {error.stack && (<Text variant="xSmall" className={styles.devStackTrace}>
              {error.stack.split("\n").slice(0, 5).join("\n")}
            </Text>)}
        </Stack>)}

      <Stack horizontal tokens={{ childrenGap: 12 }}>
        <PrimaryButton text={strings.ErrorBoundaryTryAgain} iconProps={{ iconName: "Refresh" }} onClick={onRetry}/>
        <DefaultButton text={strings.ErrorBoundaryReload} iconProps={{ iconName: "Sync" }} onClick={onReload}/>
      </Stack>
    </Stack>);
};
export interface IFeatureErrorBoundaryProps {
    children: React.ReactNode;
    featureName: string;
}
export const FeatureErrorBoundary: React.FC<IFeatureErrorBoundaryProps> = ({ children, featureName, }) => {
    const handleError = (error: Error): void => {
        console.error(`Error in ${featureName}:`, error);
    };
    const fallback = (<Stack className={styles.featureFallback} horizontalAlign="center" tokens={{ childrenGap: 12 }}>
      <Icon iconName="Warning" className={styles.featureIcon}/>
      <Text variant="large" className={styles.featureTitle}>
        {strings.ErrorBoundaryFeatureUnavailableTitle.replace("{0}", featureName)}
      </Text>
      <Text className={styles.featureMessage}>
        {strings.ErrorBoundaryFeatureUnavailableMessage}
      </Text>
      <DefaultButton text={strings.ErrorBoundaryReload} onClick={() => window.location.reload()}/>
    </Stack>);
    return (<ErrorBoundary fallback={fallback} onError={handleError}>
      {children}
    </ErrorBoundary>);
};
export default ErrorBoundary;
