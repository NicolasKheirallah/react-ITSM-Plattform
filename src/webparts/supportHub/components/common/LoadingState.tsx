import * as React from "react";
import { Shimmer, ShimmerElementType, Spinner, SpinnerSize, Stack, Text, IShimmerElement, } from "@fluentui/react";
import strings from "SupportHubWebPartStrings";
import styles from "./LoadingState.module.scss";
export interface ILoadingStateProps {
    label?: string;
    size?: SpinnerSize;
}
export const LoadingSpinner: React.FC<ILoadingStateProps> = (props) => {
    const { label = strings.Loading, size = SpinnerSize.large } = props;
    return (<Stack className={styles.spinnerContainer} horizontalAlign="center" verticalAlign="center" tokens={{ childrenGap: 16 }} role="status" aria-live="polite" aria-busy="true">
      <Spinner size={size} label={label} ariaLive="assertive"/>
    </Stack>);
};
export const InlineLoading: React.FC<{
    text?: string;
}> = ({ text = strings.Loading, }) => {
    return (<Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }} role="status" aria-live="polite">
      <Spinner size={SpinnerSize.small}/>
      <Text variant="small" className={styles.inlineText}>
        {text}
      </Text>
    </Stack>);
};
export interface IListShimmerProps {
    rowCount?: number;
    columns?: number;
}
export const ListShimmer: React.FC<IListShimmerProps> = (props) => {
    const { rowCount = 5, columns = 4 } = props;
    const getShimmerElements = (): IShimmerElement[] => {
        const elements: IShimmerElement[] = [];
        for (let i = 0; i < columns; i++) {
            elements.push({
                type: ShimmerElementType.line,
                width: `${100 / columns - 5}%`,
                height: 16,
            }, { type: ShimmerElementType.gap, width: "5%" });
        }
        return elements;
    };
    return (<Stack tokens={{ childrenGap: 16 }} role="status" aria-label={strings.LoadingContentLabel}>
      {Array.from({ length: rowCount }).map((_, index) => (<Shimmer key={index} shimmerElements={getShimmerElements()} className={styles.shimmerRow}/>))}
    </Stack>);
};
export const CardShimmer: React.FC = () => {
    return (<Stack className={styles.cardShimmer} tokens={{ childrenGap: 12 }} role="status" aria-label={strings.LoadingContentLabel}>
      <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: "60%", height: 20 },
        ]}/>
      <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: "100%", height: 12 },
            { type: ShimmerElementType.gap, height: 4 },
            { type: ShimmerElementType.line, width: "80%", height: 12 },
        ]}/>
      <Stack horizontal tokens={{ childrenGap: 8 }}>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.circle, height: 32 },
            { type: ShimmerElementType.gap, width: 8 },
            { type: ShimmerElementType.line, width: 100, height: 12 },
        ]}/>
      </Stack>
    </Stack>);
};
export const DetailPanelShimmer: React.FC = () => {
    return (<Stack tokens={{ childrenGap: 24 }} role="status" aria-label={strings.LoadingDetailsLabel}>
      <Stack tokens={{ childrenGap: 8 }}>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: "30%", height: 12 },
        ]}/>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: "80%", height: 24 },
        ]}/>
      </Stack>

      <Stack horizontal tokens={{ childrenGap: 12 }}>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: 80, height: 24 },
        ]}/>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: 80, height: 24 },
        ]}/>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: 100, height: 24 },
        ]}/>
      </Stack>

      {Array.from({ length: 5 }).map((_, index) => (<Stack key={index} tokens={{ childrenGap: 4 }}>
          <Shimmer shimmerElements={[
                { type: ShimmerElementType.line, width: "20%", height: 12 },
            ]}/>
          <Shimmer shimmerElements={[
                { type: ShimmerElementType.line, width: "60%", height: 16 },
            ]}/>
        </Stack>))}

      <Stack tokens={{ childrenGap: 4 }}>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: "15%", height: 12 },
        ]}/>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: "100%", height: 12 },
        ]}/>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: "100%", height: 12 },
        ]}/>
        <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: "70%", height: 12 },
        ]}/>
      </Stack>
    </Stack>);
};
export const FieldShimmer: React.FC<{
    labelWidth?: string;
    valueWidth?: string;
}> = ({ labelWidth = "20%", valueWidth = "60%" }) => {
    return (<Stack tokens={{ childrenGap: 4 }}>
      <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: labelWidth, height: 12 },
        ]}/>
      <Shimmer shimmerElements={[
            { type: ShimmerElementType.line, width: valueWidth, height: 16 },
        ]}/>
    </Stack>);
};
export interface ISaveIndicatorProps {
    isSaving: boolean;
    lastSaved?: Date;
}
export const SaveIndicator: React.FC<ISaveIndicatorProps> = (props) => {
    const { isSaving, lastSaved } = props;
    if (isSaving) {
        return <InlineLoading text={strings.SavingLabel}/>;
    }
    if (lastSaved) {
        return (<Text variant="small" className={styles.savedLabel} role="status" aria-live="polite">
        {strings.SavedLabel}
      </Text>);
    }
    return null;
};
