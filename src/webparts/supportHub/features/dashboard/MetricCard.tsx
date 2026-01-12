import * as React from "react";
import { Stack, Text, Icon } from "@fluentui/react";
import styles from "./MetricCard.module.scss";
export interface IMetricCardProps {
    title: string;
    value: number | string;
    iconName: string;
    color?: string;
    trend?: "up" | "down" | "neutral";
    trendValue?: string;
    onClick?: () => void;
}
export const MetricCard: React.FC<IMetricCardProps> = (props) => {
    const { title, value, iconName, color = "#0078d4", trend, trendValue, onClick, } = props;
    const toneClass = React.useMemo(() => {
        const key = color?.toLowerCase();
        switch (key) {
            case "#ff8c00":
                return styles.toneWarning;
            case "#d13438":
                return styles.toneDanger;
            case "#107c10":
                return styles.toneSuccess;
            case "#605e5c":
                return styles.toneNeutral;
            case "#0078d4":
            default:
                return styles.tonePrimary;
        }
    }, [color]);
    const trendClass = trend === "up"
        ? styles.trendUp
        : trend === "down"
            ? styles.trendDown
            : styles.trendNeutral;
    return (<div className={`${styles.card} ${toneClass} ${onClick ? styles.clickable : ""}`} onClick={onClick}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="start">
        <Stack tokens={{ childrenGap: 8 }}>
          <Text variant="medium" className={styles.title}>
            {title}
          </Text>
          <Text variant="xxLarge" className={styles.value}>
            {value}
          </Text>

          {trend && (<Stack horizontal verticalAlign="center" className={styles.trendRow}>
              <Icon iconName={trend === "up"
                ? "StockUp"
                : trend === "down"
                    ? "StockDown"
                    : "Remove"} className={trendClass}/>
              <Text variant="small" className={styles.trendValue}>
                {trendValue}
              </Text>
            </Stack>)}
        </Stack>
        <span className={styles.iconBubble}>
          <Icon iconName={iconName}/>
        </span>
      </Stack>
    </div>);
};
