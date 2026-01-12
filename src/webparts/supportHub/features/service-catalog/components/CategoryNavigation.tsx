import * as React from "react";
import { Stack, Text, Icon, FocusZone, FocusZoneDirection, SearchBox, } from "@fluentui/react";
import { IServiceCatalogCategory } from "../../../data/models";
import { getSafeIconName } from "../../../components/common";
import strings from "SupportHubWebPartStrings";
import styles from "./CategoryNavigation.module.scss";
export interface ICategoryNavigationProps {
    categories: IServiceCatalogCategory[];
    selectedCategoryId: string;
    onSelectCategory: (categoryId: string) => void;
    itemCounts?: Record<string, number>;
}
export const CategoryNavigation: React.FC<ICategoryNavigationProps> = ({ categories, selectedCategoryId, onSelectCategory, itemCounts, }) => {
    const allCategoriesId = "all";
    const [filterQuery, setFilterQuery] = React.useState("");
    const filteredCategories = React.useMemo(() => {
        if (!filterQuery)
            return categories;
        const q = filterQuery.toLowerCase();
        return categories.filter((c) => c.name.toLowerCase().includes(q));
    }, [categories, filterQuery]);
    const totalItems = React.useMemo(() => {
        if (!itemCounts)
            return undefined;
        return Object.values(itemCounts).reduce((sum, count) => sum + count, 0);
    }, [itemCounts]);
    return (<Stack className={styles.nav}>
      <Text variant="mediumPlus" className={styles.title}>
        {strings.ServiceCatalogCategoriesHeading}
      </Text>

      {categories.length > 6 && (<div className={styles.filterWrapper}>
          <SearchBox placeholder="Filter categories..." className={styles.filterBox} onChange={(_, val) => setFilterQuery(val || "")} onClear={() => setFilterQuery("")}/>
        </div>)}

      <FocusZone direction={FocusZoneDirection.vertical}>
        <Stack tokens={{ childrenGap: 2 }}>
          <button className={`${styles.item} ${selectedCategoryId === allCategoriesId ? styles.itemSelected : ""}`} onClick={() => onSelectCategory(allCategoriesId)} type="button">
            <div className={styles.itemContent}>
              <Icon iconName="GridViewMedium" className={styles.itemIcon}/>
              <span className={styles.itemLabel}>{strings.ServiceCatalogAllCategories}</span>
            </div>
            {totalItems !== undefined && (<span className={styles.itemCount}>{totalItems}</span>)}
          </button>

          {filteredCategories.map((category) => {
            const count = itemCounts?.[category.name];
            return (<button key={category.id} className={`${styles.item} ${selectedCategoryId === category.name ? styles.itemSelected : ""}`} onClick={() => onSelectCategory(category.name)} type="button">
                <div className={styles.itemContent}>
                  <Icon iconName={getSafeIconName(category.iconName, "Tag")} className={styles.itemIcon} style={{
                    ["--category-color" as string]: category.color || "#0078d4",
                } as React.CSSProperties}/>
                  <span className={styles.itemLabel}>{category.name}</span>
                </div>
                {count !== undefined && (<span className={styles.itemCount}>{count}</span>)}
              </button>);
        })}

          {filteredCategories.length === 0 && filterQuery && (<div className={styles.noResults}>
              <Text variant="small">No categories match "{filterQuery}"</Text>
            </div>)}
        </Stack>
      </FocusZone>
    </Stack>);
};
