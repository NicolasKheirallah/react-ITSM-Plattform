import * as React from "react";
import { Stack, Text, Icon, Spinner, SpinnerSize, MessageBar, MessageBarType, PrimaryButton, Panel, PanelType, Link, SearchBox, } from "@fluentui/react";
import { useDataProvider, useCurrentUser, useWebPartContext, useSettings, } from "../../state/AppContext";
import { UserRole, IGroupReference } from "../../data/models";
import { IKBSettings, IKBItem, IKBAutoSource, DEFAULT_KB_SETTINGS, } from "../../data/models/ISettings";
import { DateUtils } from "../../utils/DateUtils";
import { getSafeIconName } from "../../components/common";
import { KBSearchService, IKBSearchResult, } from "../../services/KBSearchService";
import { MSGraphClientV3 } from "@microsoft/sp-http";
import DOMPurify from "dompurify";
import styles from "./KnowledgeHome.module.scss";
import * as strings from "SupportHubWebPartStrings";
export interface IKnowledgeHomeProps {
    searchQuery?: string;
}
interface IDisplayItem {
    id: string;
    title: string;
    description: string;
    category: string;
    modifiedDate?: Date;
    viewCount?: number;
    author?: string;
    iconName?: string;
    imageUrl?: string;
    sourceType: "simple" | "sharepoint-page" | "external" | "auto";
    url?: string;
    content?: string;
    accessGroups?: IGroupReference[];
    featured?: boolean;
}
function useDebouncedValue<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = React.useState<T>(value);
    React.useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);
        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);
    return debouncedValue;
}
interface ISectionHeaderProps {
    title: string;
    count?: number;
    onSeeAll?: () => void;
}
const SectionHeader: React.FC<ISectionHeaderProps> = ({ title, count, onSeeAll, }) => (<div className={styles.sectionHeader}>
    <div className={styles.sectionTitleRow}>
      <Text variant="large" className={styles.sectionTitle}>
        {title}
      </Text>
      {count !== undefined && (<span className={styles.sectionCount}>{count}</span>)}
    </div>
    {onSeeAll && (<Link className={styles.seeAllLink} onClick={onSeeAll}>
        See all <Icon iconName="ChevronRight" className={styles.seeAllIcon}/>
      </Link>)}
  </div>);
import { KBCategoryNavigation } from "./components/KBCategoryNavigation";
import { KBArticleCard, IKBArticleItem } from "./components/KBArticleCard";
export const KnowledgeHome: React.FC<IKnowledgeHomeProps> = (props) => {
    const { searchQuery: externalSearchQuery } = props;
    const dataProvider = useDataProvider();
    const currentUser = useCurrentUser();
    const context = useWebPartContext();
    const settings = useSettings();
    const isAgent = currentUser?.roles?.includes(UserRole.Agent) ||
        currentUser?.roles?.includes(UserRole.Admin);
    const kbConfig: IKBSettings = settings?.generalSettings?.kbConfig || DEFAULT_KB_SETTINGS;
    const [displayItems, setDisplayItems] = React.useState<IDisplayItem[]>([]);
    const [categories, setCategories] = React.useState<Array<{
        name: string;
        count: number;
    }>>([]);
    const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
    const [searchQuery, setSearchQuery] = React.useState(externalSearchQuery || "");
    React.useEffect(() => {
        if (externalSearchQuery !== undefined) {
            setSearchQuery(externalSearchQuery);
        }
    }, [externalSearchQuery]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isLoadingMore, setIsLoadingMore] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [selectedItem, setSelectedItem] = React.useState<IDisplayItem | null>(null);
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    const [userGroupIds, setUserGroupIds] = React.useState<string[]>([]);
    const [currentPage, setCurrentPage] = React.useState(0);
    const PAGE_SIZE = 24;
    const debouncedSearchQuery = useDebouncedValue(searchQuery, 300);
    const kbSearchService = React.useMemo(() => {
        const service = new KBSearchService();
        if (context) {
            service.initialize(context);
        }
        return service;
    }, [context]);
    React.useEffect(() => {
        let isCancelled = false;
        const fetchUserGroups = async (): Promise<void> => {
            if (!context)
                return;
            try {
                const graphClient = (await context.msGraphClientFactory.getClient("3")) as MSGraphClientV3;
                const response = await graphClient
                    .api("/me/memberOf")
                    .select("id,displayName")
                    .top(500)
                    .get();
                if (!isCancelled) {
                    const groupIds = (response.value || [])
                        .filter((m: {
                        "@odata.type"?: string;
                    }) => m["@odata.type"] === "#microsoft.graph.group")
                        .map((g: {
                        id: string;
                    }) => g.id);
                    setUserGroupIds(groupIds);
                }
            }
            catch (err) {
                if (!isCancelled) {
                    console.warn("Could not fetch user groups from Graph:", err);
                    setUserGroupIds([]);
                }
            }
        };
        fetchUserGroups();
        return () => {
            isCancelled = true;
        };
    }, [context]);
    const loadKBData = React.useCallback(async (signal?: AbortSignal): Promise<void> => {
        setIsLoading(true);
        setError(null);
        try {
            const items: IDisplayItem[] = [];
            for (const item of kbConfig.items || []) {
                items.push({
                    id: item.id,
                    title: item.title,
                    description: item.description || "",
                    category: item.category || "General",
                    iconName: item.iconName,
                    imageUrl: item.imageUrl,
                    sourceType: item.type,
                    url: item.type === "sharepoint-page"
                        ? item.pageUrl
                        : item.type === "external"
                            ? item.externalUrl
                            : undefined,
                    content: item.content,
                    accessGroups: item.accessGroups,
                    featured: (item.sortOrder || 999) <= 3,
                });
            }
            if (signal?.aborted)
                return;
            const enabledSources = (kbConfig.autoSources || []).filter((s) => s.enabled !== false);
            if (enabledSources.length > 0 && context) {
                try {
                    const searchResults = await kbSearchService.searchAutoSources(enabledSources, "", { rowLimit: 200 });
                    if (signal?.aborted)
                        return;
                    for (const result of searchResults.results) {
                        items.push({
                            id: result.id,
                            title: result.title,
                            description: result.summary,
                            category: result.category || "General",
                            modifiedDate: result.modifiedDate,
                            viewCount: result.viewsRecent,
                            author: result.author,
                            sourceType: "auto",
                            url: result.url,
                            accessGroups: result.accessGroups,
                        });
                    }
                }
                catch (err) {
                    if (!signal?.aborted) {
                        console.error("Failed to load auto sources", err);
                    }
                }
            }
            if (signal?.aborted)
                return;
            setDisplayItems(items);
            const categoryMap = new Map<string, number>();
            items.forEach((item) => {
                const cat = item.category || "General";
                categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
            });
            setCategories(Array.from(categoryMap.entries())
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count));
        }
        catch (err) {
            if (!signal?.aborted) {
                setError(err instanceof Error ? err.message : strings.ErrorLoadingData);
            }
        }
        finally {
            if (!signal?.aborted) {
                setIsLoading(false);
            }
        }
    }, [kbConfig, context, kbSearchService]);
    React.useEffect(() => {
        const abortController = new AbortController();
        loadKBData(abortController.signal);
        return () => {
            abortController.abort();
        };
    }, [loadKBData]);
    React.useEffect(() => {
        setCurrentPage(0);
    }, [debouncedSearchQuery, selectedCategory]);
    const canUserAccess = React.useCallback((item: IDisplayItem, groups: string[]): boolean => {
        if (!item.accessGroups || item.accessGroups.length === 0)
            return true;
        return item.accessGroups.some((g) => groups.includes(g.id));
    }, []);
    const filteredItems = React.useMemo(() => {
        let result = displayItems.filter((item) => canUserAccess(item, userGroupIds));
        if (selectedCategory) {
            result = result.filter((item) => item.category === selectedCategory);
        }
        if (debouncedSearchQuery.trim()) {
            const q = debouncedSearchQuery.toLowerCase();
            result = result.filter((item) => item.title.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q));
        }
        return result;
    }, [
        displayItems,
        selectedCategory,
        debouncedSearchQuery,
        userGroupIds,
        canUserAccess,
    ]);
    const paginatedItems = React.useMemo(() => {
        const start = 0;
        const end = (currentPage + 1) * PAGE_SIZE;
        return filteredItems.slice(start, end);
    }, [filteredItems, currentPage]);
    const hasMore = paginatedItems.length < filteredItems.length;
    const handleLoadMore = React.useCallback(() => {
        setIsLoadingMore(true);
        setTimeout(() => {
            setCurrentPage((prev) => prev + 1);
            setIsLoadingMore(false);
        }, 100);
    }, []);
    const handleItemClick = (item: IDisplayItem): void => {
        if (item.sourceType === "simple") {
            setSelectedItem(item);
            setIsPanelOpen(true);
        }
        else if (item.url) {
            window.open(item.url, "_blank");
        }
    };
    const getCreateUrl = (): string | null => {
        const enabledSources = (kbConfig.autoSources || []).filter((s) => s.enabled !== false);
        return enabledSources.length > 0
            ? kbSearchService.getCreateArticleUrl(enabledSources[0])
            : null;
    };
    const featuredItems = filteredItems.filter((i) => i.featured);
    const accessibleCount = displayItems.filter((i) => canUserAccess(i, userGroupIds)).length;
    if (error)
        return (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>);
    return (<Stack className={styles.root}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.header}>
        <Text variant="xLarge" className={styles.knowledgeTitle}>
          {strings.KBKnowledgeBase}
        </Text>
        <Stack horizontal tokens={{ childrenGap: 12 }} verticalAlign="center">
          <div className={styles.searchWrapper}>
            <Icon iconName="Search" className={styles.searchIcon}/>
            <SearchBox placeholder={strings.ServiceCatalogSearchPlaceholder} className={styles.searchBox} value={searchQuery} onChange={(_, val) => setSearchQuery(val || "")}/>
          </div>
        </Stack>
      </Stack>

      <Stack horizontal className={styles.main}>
        <Stack.Item className={styles.navPane}>
          <KBCategoryNavigation categories={categories} selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} totalCount={accessibleCount} showCreateButton={isAgent && kbConfig.showCreateButton} createUrl={getCreateUrl()}/>
        </Stack.Item>

        <Stack.Item grow className={styles.contentPane}>
          {isLoading ? (<Stack className={styles.loadingContainer} horizontalAlign="center" verticalAlign="center">
              <Spinner size={SpinnerSize.large} label={strings.KBLoadingLabel}/>
            </Stack>) : (<Stack tokens={{ childrenGap: 32 }}>
              {featuredItems.length > 0 &&
                !selectedCategory &&
                !searchQuery && (<Stack tokens={{ childrenGap: 12 }}>
                    <SectionHeader title={strings.KBFeaturedArticles}/>
                    <div className={styles.grid}>
                      {featuredItems.slice(0, 4).map((item) => (<KBArticleCard key={`feat-${item.id}`} item={item as IKBArticleItem} onClick={() => handleItemClick(item)}/>))}
                    </div>
                  </Stack>)}

              <Stack tokens={{ childrenGap: 12 }}>
                <SectionHeader title={selectedCategory ||
                (searchQuery
                    ? strings.KBSearchResults
                    : strings.KBAllArticles)} count={filteredItems.length}/>

                {filteredItems.length === 0 ? (<div className={styles.emptyState}>
                    <Icon iconName="SearchIssue" className={styles.emptyIcon}/>
                    <Text className={styles.emptyText}>
                      {strings.KBNoResultsFound}
                    </Text>
                  </div>) : (<>
                    <div className={styles.grid}>
                      {paginatedItems.map((item) => (<KBArticleCard key={item.id} item={item as IKBArticleItem} onClick={() => handleItemClick(item)}/>))}
                    </div>
                    {hasMore && (<Stack horizontalAlign="center" className={styles.loadMoreRow}>
                        <PrimaryButton text={isLoadingMore
                        ? strings.Loading
                        : strings.KBLoadMoreRemaining.replace("{0}", (filteredItems.length - paginatedItems.length).toString())} onClick={handleLoadMore} disabled={isLoadingMore} iconProps={{
                        iconName: isLoadingMore ? "Sync" : "ChevronDown",
                    }}/>
                      </Stack>)}
                  </>)}
              </Stack>
            </Stack>)}
        </Stack.Item>
      </Stack>

      <Panel isOpen={isPanelOpen} onDismiss={() => setIsPanelOpen(false)} type={PanelType.medium} headerText={selectedItem?.title} closeButtonAriaLabel={strings.Close} className={styles.panelShell}>
        {selectedItem && (<Stack tokens={{ childrenGap: 16 }}>
            {selectedItem.category && (<Text variant="small" className={styles.panelCategory}>
                {selectedItem.category}
              </Text>)}
            {selectedItem.description && (<Text className={styles.panelDescription}>
                {selectedItem.description}
              </Text>)}
            {selectedItem.content && (<div className={styles.panelContent} dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(selectedItem.content),
                }}/>)}
          </Stack>)}
      </Panel>
    </Stack>);
};
export default KnowledgeHome;
