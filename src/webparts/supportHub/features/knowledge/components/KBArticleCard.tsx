import * as React from "react";
import { Icon } from "@fluentui/react";
import { getSafeIconName } from "../../../components/common";
import { DateUtils } from "../../../utils/DateUtils";
import styles from "./KBArticleCard.module.scss";
export interface IKBArticleItem {
    id: string;
    title: string;
    description: string;
    category: string;
    iconName?: string;
    sourceType: "simple" | "sharepoint-page" | "external" | "auto";
    viewCount?: number;
    modifiedDate?: Date;
    url?: string;
}
export interface IKBArticleCardProps {
    item: IKBArticleItem;
    onClick: (item: IKBArticleItem) => void;
}
const categoryColors: Record<string, {
    bg: string;
    text: string;
}> = {
    Hardware: { bg: "#e1dfdd", text: "#424242" },
    Software: { bg: "#deecf9", text: "#0078d4" },
    Access: { bg: "#e8f5e9", text: "#107c10" },
    Security: { bg: "#fde7e9", text: "#c50f1f" },
    Collaboration: { bg: "#f3e5f5", text: "#8764b8" },
    Network: { bg: "#fff3e0", text: "#ca5010" },
    HR: { bg: "#fff4ce", text: "#433519" },
    Facilities: { bg: "#e0f7fa", text: "#006064" },
    default: { bg: "#f3f2f1", text: "#605e5c" },
};
export const KBArticleCard: React.FC<IKBArticleCardProps> = ({ item, onClick, }) => {
    const [isHovered, setIsHovered] = React.useState(false);
    const categoryColor = categoryColors[item.category] || categoryColors.default;
    const color = categoryColor.text === "#605e5c" ? "#0078d4" : categoryColor.text;
    const cardVars = {
        ["--card-accent" as string]: color,
        ["--card-accent-bg" as string]: `${color}25`,
        ["--category-bg" as string]: categoryColor.bg,
        ["--category-text" as string]: categoryColor.text,
    } as React.CSSProperties;
    const getSourceLabel = (type: string) => {
        switch (type) {
            case "external":
                return "External";
            case "sharepoint-page":
                return "Page";
            case "auto":
                return "Auto";
            default:
                return "Article";
        }
    };
    const formattedDate = item.modifiedDate
        ? DateUtils.formatDate(item.modifiedDate.toISOString(), { relative: true })
        : "";
    return (<div className={styles.card} onClick={() => onClick(item)} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)} style={cardVars} role="button" tabIndex={0} onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick(item);
            }
        }}>
      <div className={styles.hero}>
        <Icon iconName={getSafeIconName(item.iconName, "KnowledgeArticle")} className={styles.heroIcon}/>
      </div>

      <div className={styles.content}>
        <div className={styles.category}>
          <span style={{ color: categoryColor.text }}>{item.category}</span>
          {item.sourceType !== "simple" && (<span className={`${styles.sourceBadge} ${item.sourceType === "external"
                ? styles.sourceExternal
                : styles.sourcePage}`}>
              {getSourceLabel(item.sourceType)}
            </span>)}
        </div>

        <div className={styles.title} title={item.title}>
          {item.title}
        </div>

        <div className={styles.description}>{item.description}</div>

        <div className={styles.metaRow}>
          {item.viewCount !== undefined && (<div className={styles.metaItem} title={`${item.viewCount} views`}>
              <Icon iconName="RedEye"/>
              <span>{item.viewCount}</span>
            </div>)}

          {formattedDate && (<div className={styles.metaItem}>
              <Icon iconName="Clock"/>
              <span>{formattedDate}</span>
            </div>)}
        </div>
      </div>
    </div>);
};
