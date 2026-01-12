import * as React from "react";
import { Stack, Text, Icon, FocusZone, FocusZoneDirection, SearchBox, Link, } from "@fluentui/react";
import { getSafeIconName } from "../../../components/common";
import strings from "SupportHubWebPartStrings";
import styles from "./KBCategoryNavigation.module.scss";
export interface IKBCategoryNavigationProps {
    categories: {
        name: string;
        count: number;
    }[];
    selectedCategory: string | null;
    onSelectCategory: (category: string | null) => void;
    totalCount: number;
    showCreateButton?: boolean;
    createUrl?: string | null;
}
export const KBCategoryNavigation: React.FC<IKBCategoryNavigationProps> = ({ categories, selectedCategory, onSelectCategory, totalCount, showCreateButton, createUrl, }) => {
    const [filterQuery, setFilterQuery] = React.useState("");
    const filteredCategories = React.useMemo(() => {
        if (!filterQuery)
            return categories;
        const q = filterQuery.toLowerCase();
        return categories.filter((c) => c.name.toLowerCase().includes(q));
    }, [categories, filterQuery]);
    return (<Stack className={styles.nav}>
      <Text variant="mediumPlus" className={styles.title}>
        {strings.KBCategoriesLabel}
      </Text>

      {categories.length > 6 && (<div className={styles.filterWrapper}>
          <SearchBox placeholder={strings.ServiceCatalogSearchPlaceholder} className={styles.filterBox} onChange={(_, val) => setFilterQuery(val || "")} onClear={() => setFilterQuery("")}/>
        </div>)}

      <FocusZone direction={FocusZoneDirection.vertical}>
        <Stack tokens={{ childrenGap: 2 }}>
          <button className={`${styles.item} ${selectedCategory === null ? styles.itemSelected : ""}`} onClick={() => onSelectCategory(null)} type="button">
            <div className={styles.itemContent}>
              <Icon iconName="ViewAll" className={styles.itemIcon}/>
              <span className={styles.itemLabel}>{strings.KBAllArticles}</span>
            </div>
            <span className={styles.itemCount}>{totalCount}</span>
          </button>

          {filteredCategories.map((category) => (<button key={category.name} className={`${styles.item} ${selectedCategory === category.name ? styles.itemSelected : ""}`} onClick={() => onSelectCategory(category.name)} type="button">
              <div className={styles.itemContent}>
                <Icon iconName="Tag" className={styles.itemIcon}/>
                <span className={styles.itemLabel}>{category.name}</span>
              </div>
              <span className={styles.itemCount}>{category.count}</span>
            </button>))}

          {filteredCategories.length === 0 && filterQuery && (<div className={styles.noResults}>
              <Text variant="small">No categories match "{filterQuery}"</Text>
            </div>)}
        </Stack>
      </FocusZone>

      {showCreateButton && (<div className={styles.quickActions}>
          <div className={styles.quickActionsTitle}>
            {strings.KBQuickActions}
          </div>
          {createUrl && (<Link href={createUrl} target="_blank" className={styles.quickActionLink}>
              <Icon iconName="Add"/>
              {strings.KBNewArticle}
            </Link>)}
        </div>)}
    </Stack>);
};
