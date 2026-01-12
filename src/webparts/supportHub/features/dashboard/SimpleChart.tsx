import * as React from "react";
import { Text } from "@fluentui/react";
import styles from "./SimpleChart.module.scss";
export interface ISimpleChartProps {
    data: {
        label: string;
        value: number;
    }[];
    title?: string;
    height?: number;
    color?: string;
    type: "bar";
}
export const SimpleChart: React.FC<ISimpleChartProps> = (props) => {
    const { data, title, height = 200, color = "#0078d4" } = props;
    const maxValue = Math.max(...data.map((d) => d.value), 1);
    const heightClass = height >= 300
        ? styles.height300
        : height >= 250
            ? styles.height250
            : styles.height200;
    const toneClass = React.useMemo(() => {
        const key = color?.toLowerCase();
        switch (key) {
            case "#107c10":
                return styles.toneSuccess;
            case "#ff8c00":
                return styles.toneWarning;
            case "#d13438":
                return styles.toneDanger;
            case "#605e5c":
                return styles.toneNeutral;
            case "#0078d4":
            default:
                return styles.tonePrimary;
        }
    }, [color]);
    return (<div className={`${styles.chartCard} ${heightClass} ${toneClass}`}>
      {title && (<Text variant="large" className={styles.title}>
          {title}
        </Text>)}

      <div className={styles.chartRow}>
        {data.map((item, index) => (<div key={index} className={styles.chartItem}>
            <Text variant="small" className={styles.valueLabel}>
              {item.value}
            </Text>

            <svg className={styles.svg} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-label={`${item.label}: ${item.value}`} role="img">
              <rect className={styles.barRect} x={12} width={76} y={height - Math.max(4, (item.value / maxValue) * height)} height={Math.max(4, (item.value / maxValue) * height)} rx={4} ry={4}/>
            </svg>

            <Text variant="small" className={styles.label}>
              {item.label}
            </Text>
          </div>))}
      </div>
    </div>);
};
