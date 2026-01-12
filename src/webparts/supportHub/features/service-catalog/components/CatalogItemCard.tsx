import * as React from "react";
import { Icon } from "@fluentui/react";
import { IServiceCatalogItem } from "../../../data/models";
import { getSafeIconName } from "../../../components/common";
import strings from "SupportHubWebPartStrings";
import styles from "./CatalogItemCard.module.scss";
export interface ICatalogItemCardProps {
    item: IServiceCatalogItem;
    onClick: (item: IServiceCatalogItem) => void;
    onAddToCart?: (item: IServiceCatalogItem) => void;
    onQuickAdd?: (item: IServiceCatalogItem) => void;
    isFavorite?: boolean;
    onToggleFavorite?: (item: IServiceCatalogItem) => void;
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
    default: { bg: "#f3f2f1", text: "#605e5c" },
};
export const CatalogItemCard: React.FC<ICatalogItemCardProps> = ({ item, onClick, onAddToCart, onQuickAdd, isFavorite, onToggleFavorite, }) => {
    const [isHovered, setIsHovered] = React.useState(false);
    const [showActions, setShowActions] = React.useState(false);
    const [quickAddSuccess, setQuickAddSuccess] = React.useState(false);
    const actionsRef = React.useRef<HTMLDivElement>(null);
    const getPriceLabel = (): {
        text: string;
        isFree: boolean;
    } => {
        if (item.price === 0 || !item.price) {
            return { text: strings.PriceFreeLabel, isFree: true };
        }
        return {
            text: `${item.currency || "SEK"} ${item.price.toFixed(2)}`,
            isFree: false,
        };
    };
    const price = getPriceLabel();
    const canQuickAdd = React.useMemo(() => {
        if (!item.formSchema)
            return true;
        try {
            const schema = JSON.parse(item.formSchema);
            const required = schema.required || [];
            return required.length === 0;
        }
        catch {
            return true;
        }
    }, [item.formSchema]);
    const handleQuickAdd = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onQuickAdd) {
            onQuickAdd(item);
            setQuickAddSuccess(true);
            setTimeout(() => setQuickAddSuccess(false), 400);
        }
        else if (onAddToCart) {
            onAddToCart(item);
            setQuickAddSuccess(true);
            setTimeout(() => setQuickAddSuccess(false), 400);
        }
    };
    const handleToggleFavorite = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onToggleFavorite)
            onToggleFavorite(item);
        setShowActions(false);
    };
    const handleMoreClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setShowActions(!showActions);
    };
    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (actionsRef.current &&
                !actionsRef.current.contains(event.target as Node)) {
                setShowActions(false);
            }
        };
        if (showActions) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [showActions]);
    const color = item.color || "#0078d4";
    const categoryColor = categoryColors[item.category] || categoryColors.default;
    const cardVars = {
        ["--card-accent" as string]: color,
        ["--card-accent-bg" as string]: `${color}25`,
        ["--card-accent-bg-hover" as string]: `${color}35`,
        ["--category-bg" as string]: categoryColor.bg,
        ["--category-text" as string]: categoryColor.text,
    } as React.CSSProperties;
    return (<div className={`${styles.card} ${quickAddSuccess ? styles.quickAddSuccess : ""}`} onClick={() => onClick(item)} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)} style={cardVars} role="button" tabIndex={0} onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick(item);
            }
        }}>
      
      <div className={styles.hero}>
        <Icon iconName={getSafeIconName(item.iconName, "CubeShape")} className={styles.heroIcon}/>

        
        {onToggleFavorite && (<button className={`${styles.favoriteBtn} ${isFavorite ? styles.favoriteBtnActive : ""}`} onClick={handleToggleFavorite} title={isFavorite
                ? strings.FavoriteRemoveLabel
                : strings.FavoriteAddLabel}>
            <Icon iconName={isFavorite ? "FavoriteStarFill" : "FavoriteStar"}/>
          </button>)}

        
        {canQuickAdd &&
            !item.requiresApproval &&
            (onQuickAdd || onAddToCart) && (<button className={styles.quickAddBtn} onClick={handleQuickAdd}>
              <Icon iconName="Add" className={styles.quickAddIcon}/>
              {strings.AddToCartLabel}
            </button>)}
      </div>

      
      <div className={styles.content}>
        <div className={styles.category}>
          {item.category}
          {item.subcategory && ` › ${item.subcategory}`}
        </div>

        <div className={styles.title}>{item.name}</div>

        <div className={styles.description}>
          {item.shortDescription || item.description}
        </div>

        <div className={styles.badges}>
          {item.requiresApproval && (<span className={`${styles.badge} ${styles.badgeApproval}`}>
              <Icon iconName="Shield" className={styles.badgeIcon}/>
              {strings.ApprovalLabel}
            </span>)}
          {item.deliveryTime && (<span className={styles.badge}>
              <Icon iconName="Clock" className={styles.badgeIcon}/>
              {item.deliveryTime}
            </span>)}
        </div>

        <div className={styles.footer}>
          <span className={`${styles.price} ${!price.isFree ? styles.priceNotFree : ""}`}>
            {price.text}
          </span>
          {onAddToCart && (<button className={styles.cartBtn} onClick={(e) => {
                e.stopPropagation();
                onAddToCart(item);
            }} title={strings.AddToCartLabel}>
              <Icon iconName="ShoppingCart" className={styles.cartIcon}/>
            </button>)}
        </div>
      </div>
    </div>);
};
export default CatalogItemCard;
