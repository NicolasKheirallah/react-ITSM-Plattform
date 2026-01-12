import * as React from "react";
import { Stack, Text, SearchBox, MessageBar, MessageBarType, Spinner, SpinnerSize, Icon, Link, } from "@fluentui/react";
import { useAppContext } from "../../state/AppContext";
import { IServiceCatalogItem, IServiceCatalogCategory, TicketStatus, TicketType, } from "../../data/models";
import { CategoryNavigation } from "./components/CategoryNavigation";
import { CatalogItemCard } from "./components/CatalogItemCard";
import { CatalogItemCardSkeleton } from "./components/CatalogItemCardSkeleton";
import { RequestPanel } from "./components/RequestPanel";
import { CartPanel, ICartEntry } from "./components/CartPanel";
import strings from "SupportHubWebPartStrings";
import styles from "./ServiceCatalog.module.scss";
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
interface IServiceCatalogProps {
    onNavigate?: (tab: string) => void;
}
export const ServiceCatalog: React.FC<IServiceCatalogProps> = ({ onNavigate, }) => {
    const { state } = useAppContext();
    const { dataProvider, serviceCatalogItems, currentUser } = state;
    const FAVORITES_KEY = "supporthub.catalog.favorites";
    const RECENT_KEY = "supporthub.catalog.recent";
    const CART_LIMIT = 20;
    const [categories, setCategories] = React.useState<IServiceCatalogCategory[]>([]);
    const [items, setItems] = React.useState<IServiceCatalogItem[]>([]);
    const [loading, setLoading] = React.useState<boolean>(true);
    const [error, setError] = React.useState<string | null>(null);
    const [selectedCategoryId, setSelectedCategoryId] = React.useState<string>("all");
    const [searchQuery, setSearchQuery] = React.useState<string>("");
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    const [selectedItem, setSelectedItem] = React.useState<IServiceCatalogItem | null>(null);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [submitSuccess, setSubmitSuccess] = React.useState(false);
    const [panelMode, setPanelMode] = React.useState<"request" | "cart">("request");
    const [editingCartIndex, setEditingCartIndex] = React.useState<number | null>(null);
    const [cartItems, setCartItems] = React.useState<ICartEntry[]>([]);
    const [isCartOpen, setIsCartOpen] = React.useState(false);
    const [cartNotice, setCartNotice] = React.useState<string | null>(null);
    const [favoriteIds, setFavoriteIds] = React.useState<string[]>([]);
    const [recentIds, setRecentIds] = React.useState<string[]>([]);
    const [cartLoaded, setCartLoaded] = React.useState(false);
    React.useEffect(() => {
        loadData();
    }, [dataProvider, serviceCatalogItems]);
    React.useEffect(() => { }, [items]);
    React.useEffect(() => {
        try {
            const storedFavorites = localStorage.getItem(FAVORITES_KEY);
            const storedRecent = localStorage.getItem(RECENT_KEY);
            setFavoriteIds(storedFavorites ? JSON.parse(storedFavorites) : []);
            setRecentIds(storedRecent ? JSON.parse(storedRecent) : []);
        }
        catch {
            setFavoriteIds([]);
            setRecentIds([]);
        }
    }, []);
    React.useEffect(() => {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds));
    }, [favoriteIds]);
    React.useEffect(() => {
        localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds));
    }, [recentIds]);
    const loadData = async () => {
        if (!dataProvider)
            return;
        setLoading(true);
        try {
            const [catsResult, itemsResult] = await Promise.all([
                dataProvider.getServiceCatalogCategories(),
                serviceCatalogItems.length > 0
                    ? Promise.resolve({ success: true, data: serviceCatalogItems })
                    : dataProvider.getServiceCatalogItems(),
            ]);
            if (catsResult.success && catsResult.data) {
                setCategories(catsResult.data.sort((a, b) => a.sortOrder - b.sortOrder));
            }
            if (itemsResult.success && itemsResult.data) {
                setItems(itemsResult.data);
            }
        }
        catch (e) {
            setError(strings.ServiceCatalogLoadError);
        }
        finally {
            setLoading(false);
        }
    };
    const CART_STORAGE_KEY = "supporthub.cart";
    React.useEffect(() => {
        try {
            const storedCart = localStorage.getItem(CART_STORAGE_KEY);
            if (storedCart) {
                const parsedCart = JSON.parse(storedCart);
                const validatedCart = parsedCart
                    .map((storageItem: any) => {
                    const catalogItem = items.find((i) => i.id === storageItem.catalogItemId);
                    if (!catalogItem)
                        return undefined;
                    return {
                        ...storageItem,
                        item: catalogItem,
                        attachments: [],
                        attachmentNames: [],
                    };
                })
                    .filter(Boolean) as ICartEntry[];
                setCartItems(validatedCart);
            }
        }
        catch (e) {
            console.error("Failed to load cart from storage", e);
        }
        finally {
            setCartLoaded(true);
        }
    }, [items]);
    React.useEffect(() => {
        if (!cartLoaded)
            return;
        const storageCart = cartItems.map((entry) => ({
            catalogItemId: entry.item.id,
            formData: entry.formData,
            isReady: entry.isReady,
            createdOn: entry.createdOn,
            modifiedOn: entry.modifiedOn,
        }));
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(storageCart));
    }, [cartItems, cartLoaded]);
    React.useEffect(() => {
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === CART_STORAGE_KEY && e.newValue) {
                try {
                    const parsedCart = JSON.parse(e.newValue);
                    const validatedCart = parsedCart
                        .map((storageItem: any) => {
                        const catalogItem = items.find((i) => i.id === storageItem.catalogItemId);
                        if (!catalogItem)
                            return undefined;
                        return {
                            ...storageItem,
                            item: catalogItem,
                        };
                    })
                        .filter(Boolean) as ICartEntry[];
                    setCartItems(validatedCart);
                    setCartLoaded(true);
                }
                catch (err) {
                    console.error("Failed to sync cart from other tab", err);
                }
            }
        };
        window.addEventListener("storage", handleStorageChange);
        return () => window.removeEventListener("storage", handleStorageChange);
    }, [items]);
    const handleItemClick = (item: IServiceCatalogItem) => {
        setSelectedItem(item);
        setSubmitSuccess(false);
        setPanelMode("request");
        setEditingCartIndex(null);
        setIsPanelOpen(true);
        setRecentIds((prev) => {
            const next = [item.id, ...prev.filter((id) => id !== item.id)];
            return next.slice(0, 6);
        });
    };
    const toggleFavorite = (item: IServiceCatalogItem) => {
        setFavoriteIds((prev) => prev.includes(item.id)
            ? prev.filter((id) => id !== item.id)
            : [item.id, ...prev]);
    };
    const addToCart = async (item: IServiceCatalogItem) => {
        setCartNotice(null);
        if (cartItems.length >= CART_LIMIT) {
            setCartNotice(strings.CartLimitReached);
            return;
        }
        const existingIndex = cartItems.findIndex((entry) => entry.item.id === item.id);
        if (existingIndex >= 0 && item.allowMultiple === false) {
            setCartNotice(strings.CartItemAlreadyAdded);
            return;
        }
        const newEntry: ICartEntry = {
            item,
            cartItemId: `local-${Date.now()}-${Math.random()
                .toString(36)
                .substr(2, 9)}`,
            isReady: false,
            createdOn: new Date().toISOString(),
            modifiedOn: new Date().toISOString(),
        };
        setCartItems((prev) => [...prev, newEntry]);
        setIsCartOpen(true);
    };
    const configureCartItem = (index: number) => {
        const entry = cartItems[index];
        if (!entry)
            return;
        setSelectedItem(entry.item);
        setEditingCartIndex(index);
        setPanelMode("cart");
        setSubmitSuccess(false);
        setIsPanelOpen(true);
    };
    const removeCartItem = async (index: number) => {
        setCartItems((prev) => prev.filter((_, i) => i !== index));
    };
    const saveCartEntry = async (index: number, data: Record<string, unknown>) => {
        setCartItems((prev) => prev.map((item, idx) => idx === index
            ? {
                ...item,
                formData: data,
                isReady: true,
                modifiedOn: new Date().toISOString(),
            }
            : item));
    };
    const invokeApprovalFlow = async (item: IServiceCatalogItem, ticketId: string, requestVariables: Record<string, unknown>, attachments: File[]) => {
        if (!dataProvider)
            return;
        const urls = item.approvalFlowUrls && item.approvalFlowUrls.length > 0
            ? item.approvalFlowUrls
            : item.approvalFlowUrl
                ? [item.approvalFlowUrl]
                : [];
        if (urls.length === 0)
            return;
        const payload = {
            ticketId,
            catalogItemId: item.id,
            catalogItemName: item.name,
            approvalMode: item.approvalFlowMode || "single",
            approvalRequired: item.requiresApproval || false,
            requester: currentUser
                ? {
                    id: currentUser.id,
                    displayName: currentUser.displayName,
                    email: currentUser.email,
                }
                : undefined,
            formData: requestVariables,
            attachments: attachments.map((file) => ({
                name: file.name,
                size: file.size,
                type: file.type,
            })),
            submittedOn: new Date().toISOString(),
        };
        const mode = item.approvalFlowMode || "single";
        const targets = mode === "multi" ? urls : [urls[0]];
        for (const url of targets) {
            let requestId: string | null = null;
            try {
                const createResult = await dataProvider.createServiceCatalogApprovalRequest({
                    ticketId,
                    catalogItemId: item.id,
                    catalogItemName: item.name,
                    flowUrl: url,
                    flowMode: mode,
                    status: "pending",
                    requestedBy: currentUser?.email || currentUser?.id || "",
                    requestedOn: new Date().toISOString(),
                });
                if (createResult.success && createResult.data?.id) {
                    requestId = createResult.data.id;
                }
            }
            catch (e) {
                console.warn("Failed to create approval request record", e);
            }
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            if (!response.ok) {
                const errorText = await response.text();
                if (requestId) {
                    try {
                        await dataProvider.updateServiceCatalogApprovalRequest({
                            id: requestId,
                            ticketId,
                            catalogItemId: item.id,
                            catalogItemName: item.name,
                            flowUrl: url,
                            flowMode: mode,
                            status: "failed",
                            responseCode: response.status,
                            errorMessage: errorText || strings.UnknownError,
                            requestedBy: currentUser?.email || currentUser?.id || "",
                            requestedOn: new Date().toISOString(),
                            createdOn: new Date().toISOString(),
                            modifiedOn: new Date().toISOString(),
                        });
                    }
                    catch (updateErr) {
                        console.error("Failed to update approval request status to failed", updateErr);
                    }
                }
                throw new Error(strings.ApprovalFlowFailedMessage.replace("{0}", response.status.toString()).replace("{1}", errorText || strings.UnknownError));
            }
            if (requestId) {
                try {
                    await dataProvider.updateServiceCatalogApprovalRequest({
                        id: requestId,
                        ticketId,
                        catalogItemId: item.id,
                        catalogItemName: item.name,
                        flowUrl: url,
                        flowMode: mode,
                        status: "sent",
                        responseCode: response.status,
                        requestedBy: currentUser?.email || currentUser?.id || "",
                        requestedOn: new Date().toISOString(),
                        createdOn: new Date().toISOString(),
                        modifiedOn: new Date().toISOString(),
                    });
                }
                catch (updateErr) {
                    console.error("Failed to update approval request status to sent", updateErr);
                }
            }
        }
    };
    const handleCheckout = async () => {
        if (!dataProvider)
            return;
        const incomplete = cartItems.filter((entry) => !entry.isReady);
        if (incomplete.length > 0) {
            setCartNotice(strings.CartConfigureAllItems);
            return;
        }
        setCartNotice(null);
        setIsSubmitting(true);
        const errors: string[] = [];
        let successCount = 0;
        const itemsToProcess = [...cartItems];
        for (const entry of itemsToProcess) {
            try {
                const requestVariables = {
                    ...(entry.formData || {}),
                    approvalRequired: entry.item.requiresApproval || false,
                    approvalGroupId: entry.item.approvalGroupId || undefined,
                    approvalProfileId: entry.item.approvalProfileId || undefined,
                    approvalFlowMode: entry.item.approvalFlowMode || "single",
                    approvalFlowUrls: entry.item.approvalFlowUrls || undefined,
                    catalogItemVersion: entry.item.version || 1,
                };
                const result = await dataProvider.createTicket({
                    type: TicketType.Request,
                    subject: `Request: ${entry.item.name}`,
                    description: `Service Request for ${entry.item.name}. See variables for details.`,
                    category: entry.item.category,
                    subcategory: entry.item.subcategory,
                    priority: entry.item.defaultPriority,
                    assignmentGroupId: entry.item.defaultAssignmentGroupId,
                    serviceCatalogItemId: entry.item.id,
                    requestVariables,
                    status: entry.item.requiresApproval ? TicketStatus.OnHold : undefined,
                });
                if (!result.success || !result.data?.id) {
                    throw new Error(result.error?.message || strings.ServiceCatalogSubmitError);
                }
                if (entry.item.requiresApproval && entry.item.approvalFlowUrl) {
                    await invokeApprovalFlow(entry.item, result.data.id, requestVariables, []);
                }
                successCount++;
                setCartItems((prev) => prev.filter((i) => i !== entry));
            }
            catch (e) {
                const msg = (e as Error).message;
                console.error(`Failed to checkout item ${entry.item.name}: ${msg}`);
                errors.push(`${entry.item.name}: ${msg}`);
            }
        }
        setIsSubmitting(false);
        if (errors.length > 0) {
            if (successCount > 0) {
                setCartNotice(`${successCount} items submitted successfully. ${errors.length} failed. \n${errors.join("\n")}`);
            }
            else {
                setCartNotice(`Submission failed. \n${errors.join("\n")}`);
            }
        }
        else {
            setCartNotice(null);
            setSubmitSuccess(true);
        }
    };
    const handleAddToCartFromPanel = (formData: Record<string, unknown>) => {
        if (!selectedItem)
            return;
        if (cartItems.length >= CART_LIMIT) {
            alert(strings.CartLimitReached);
            return;
        }
        const existingIndex = cartItems.findIndex((entry) => entry.item.id === selectedItem.id);
        if (existingIndex >= 0 && selectedItem.allowMultiple === false) {
            alert(strings.CartItemAlreadyAdded);
            return;
        }
        const newEntry: ICartEntry = {
            item: selectedItem,
            cartItemId: `local-${Date.now()}-${Math.random()
                .toString(36)
                .substr(2, 9)}`,
            formData: formData,
            isReady: true,
            createdOn: new Date().toISOString(),
            modifiedOn: new Date().toISOString(),
        };
        setCartItems((prev) => [...prev, newEntry]);
        setIsPanelOpen(false);
    };
    const handleSubmit = async (formData: Record<string, unknown>, attachments: File[]) => {
        if (!dataProvider || !selectedItem)
            return;
        setIsSubmitting(true);
        try {
            const requestVariables = {
                ...formData,
                approvalRequired: selectedItem.requiresApproval || false,
                approvalGroupId: selectedItem.approvalGroupId || undefined,
                approvalProfileId: selectedItem.approvalProfileId || undefined,
                approvalFlowMode: selectedItem.approvalFlowMode || "single",
                approvalFlowUrls: selectedItem.approvalFlowUrls || undefined,
                catalogItemVersion: selectedItem.version || 1,
            };
            const result = await dataProvider.createTicket({
                type: TicketType.Request,
                subject: `Request: ${selectedItem.name}`,
                description: `Service Request for ${selectedItem.name}. See variables for details.`,
                category: selectedItem.category,
                subcategory: selectedItem.subcategory,
                priority: selectedItem.defaultPriority,
                assignmentGroupId: selectedItem.defaultAssignmentGroupId,
                serviceCatalogItemId: selectedItem.id,
                requestVariables: requestVariables,
                status: selectedItem.requiresApproval ? TicketStatus.OnHold : undefined,
            });
            if (result.success && result.data?.id) {
                if (attachments.length > 0 && selectedItem.allowAttachments !== false) {
                    for (const file of attachments) {
                        const uploadResult = await dataProvider.uploadTicketAttachment(result.data.id, file);
                        if (!uploadResult.success) {
                            throw new Error(uploadResult.error?.message || strings.AttachmentUploadError);
                        }
                    }
                }
                if (selectedItem.requiresApproval && selectedItem.approvalFlowUrl) {
                    await invokeApprovalFlow(selectedItem, result.data.id, requestVariables, attachments);
                }
                setSubmitSuccess(true);
            }
            else {
                throw new Error(result.error?.message);
            }
        }
        catch (e) {
            alert(strings.SubmitRequestErrorAlert.replace("{0}", (e as Error).message));
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const filteredItems = React.useMemo(() => {
        let result = items.filter((i) => i.isActive && (i.status || "published") === "published" && !i.isTemplate);
        if (selectedCategoryId !== "all") {
            result = result.filter((i) => i.category === selectedCategoryId);
        }
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter((i) => i.name.toLowerCase().includes(q) ||
                i.description.toLowerCase().includes(q) ||
                (i.shortDescription || "").toLowerCase().includes(q) ||
                (i.tags || []).some((tag) => tag.toLowerCase().includes(q)));
        }
        return result;
    }, [items, selectedCategoryId, searchQuery]);
    const favoriteItems = React.useMemo(() => items.filter((item) => favoriteIds.includes(item.id)), [items, favoriteIds]);
    const recentItems = React.useMemo(() => items.filter((item) => recentIds.includes(item.id)), [items, recentIds]);
    const featuredItems = React.useMemo(() => items.filter((i) => i.featured &&
        i.isActive &&
        (i.status || "published") === "published" &&
        !i.isTemplate), [items]);
    const popularItems = React.useMemo(() => {
        const sorted = [...items]
            .filter((i) => i.isActive &&
            (i.status || "published") === "published" &&
            !i.isTemplate)
            .sort((a, b) => (b.requestCount || 0) - (a.requestCount || 0));
        return sorted.slice(0, 6);
    }, [items]);
    if (error)
        return (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>);
    return (<Stack className={styles.root}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.header}>
        <Text variant="xLarge" className={styles.catalogTitle}>
          {strings.ServiceCatalogTitle}
        </Text>
        <Stack horizontal tokens={{ childrenGap: 12 }} verticalAlign="center">
          <div className={styles.searchWrapper}>
            <Icon iconName="Search" className={styles.searchIcon}/>
            <SearchBox placeholder={strings.ServiceCatalogSearchPlaceholder} className={styles.searchBox} onChange={(_, val) => setSearchQuery(val || "")}/>
          </div>
        </Stack>
      </Stack>

      <Stack horizontal className={styles.main}>
        <Stack.Item className={styles.navPane}>
          <CategoryNavigation categories={categories} selectedCategoryId={selectedCategoryId} onSelectCategory={setSelectedCategoryId}/>
        </Stack.Item>

        <Stack.Item grow className={styles.contentPane}>
          {loading ? (<Stack tokens={{ childrenGap: 24 }}>
              <div className={styles.sectionHeader}>
                <div className={styles.skeletonTitle}/>
              </div>
              <div className={styles.grid}>
                {[1, 2, 3, 4, 5, 6].map((i) => (<CatalogItemCardSkeleton key={i}/>))}
              </div>
            </Stack>) : (<Stack tokens={{ childrenGap: 32 }}>
              {selectedCategoryId === "all" &&
                !searchQuery &&
                favoriteItems.length > 0 && (<Stack tokens={{ childrenGap: 12 }}>
                    <SectionHeader title={strings.ServiceCatalogFavorites} count={favoriteItems.length}/>
                    <div className={styles.grid}>
                      {favoriteItems.slice(0, 4).map((item) => (<CatalogItemCard key={`fav-${item.id}`} item={item} onClick={handleItemClick} onAddToCart={addToCart} isFavorite={favoriteIds.includes(item.id)} onToggleFavorite={toggleFavorite}/>))}
                    </div>
                  </Stack>)}

              {selectedCategoryId === "all" &&
                !searchQuery &&
                recentItems.length > 0 && (<Stack tokens={{ childrenGap: 12 }}>
                    <SectionHeader title={strings.ServiceCatalogRecentlyViewed}/>
                    <div className={styles.grid}>
                      {recentItems.map((item) => (<CatalogItemCard key={`recent-${item.id}`} item={item} onClick={handleItemClick} onAddToCart={addToCart} isFavorite={favoriteIds.includes(item.id)} onToggleFavorite={toggleFavorite}/>))}
                    </div>
                  </Stack>)}

              {selectedCategoryId === "all" &&
                !searchQuery &&
                featuredItems.length > 0 && (<Stack tokens={{ childrenGap: 12 }}>
                    <SectionHeader title={strings.ServiceCatalogFeatured}/>
                    <div className={styles.grid}>
                      {featuredItems.map((item) => (<CatalogItemCard key={`featured-${item.id}`} item={item} onClick={handleItemClick} onAddToCart={addToCart} isFavorite={favoriteIds.includes(item.id)} onToggleFavorite={toggleFavorite}/>))}
                    </div>
                  </Stack>)}

              {selectedCategoryId === "all" &&
                !searchQuery &&
                popularItems.length > 0 && (<Stack tokens={{ childrenGap: 12 }}>
                    <SectionHeader title={strings.ServiceCatalogMostRequested}/>
                    <div className={styles.grid}>
                      {popularItems.map((item) => (<CatalogItemCard key={`popular-${item.id}`} item={item} onClick={handleItemClick} onAddToCart={addToCart} isFavorite={favoriteIds.includes(item.id)} onToggleFavorite={toggleFavorite}/>))}
                    </div>
                  </Stack>)}

              <Stack tokens={{ childrenGap: 12 }}>
                <SectionHeader title={strings.ServiceCatalogAllServices} count={filteredItems.length}/>
                {filteredItems.length === 0 ? (<div className={styles.emptyState}>
                    <Icon iconName="SearchIssue" className={styles.emptyIcon}/>
                    <Text className={styles.emptyText}>
                      {strings.ServiceCatalogNoServicesInCategory}
                    </Text>
                  </div>) : (<div className={styles.grid}>
                    {filteredItems.map((item) => (<CatalogItemCard key={item.id} item={item} onClick={handleItemClick} onAddToCart={addToCart} isFavorite={favoriteIds.includes(item.id)} onToggleFavorite={toggleFavorite}/>))}
                  </div>)}
              </Stack>
            </Stack>)}
        </Stack.Item>
      </Stack>

      <button className={styles.floatingCart} onClick={() => setIsCartOpen(true)} aria-label={strings.CartButtonLabel.replace("{0}", cartItems.length.toString())}>
        <Icon iconName="ShoppingCart"/>
        {cartItems.length > 0 && (<span className={styles.cartBadge}>{cartItems.length}</span>)}
      </button>

      <RequestPanel isOpen={isPanelOpen} item={selectedItem
            ? {
                ...selectedItem,
                allowAttachments: panelMode === "cart" ? false : selectedItem.allowAttachments,
            }
            : null} onDismiss={() => {
            setIsPanelOpen(false);
            setPanelMode("request");
            setEditingCartIndex(null);
        }} onAddToCart={handleAddToCartFromPanel} onSubmit={async (data, files) => {
            if (panelMode === "cart" && editingCartIndex !== null) {
                try {
                    await saveCartEntry(editingCartIndex, data);
                    setIsPanelOpen(false);
                    setPanelMode("request");
                    setEditingCartIndex(null);
                    setIsCartOpen(true);
                }
                catch (e) {
                    setCartNotice((e as Error).message);
                    throw e;
                }
                return;
            }
            handleSubmit(data, files);
        }} isSubmitting={isSubmitting} submitSuccess={submitSuccess} mode={panelMode} initialData={panelMode === "cart" && editingCartIndex !== null
            ? cartItems[editingCartIndex]?.formData
            : undefined} initialAttachments={undefined} submitLabel={panelMode === "cart" ? strings.CartSaveLabel : undefined}/>

      <CartPanel isOpen={isCartOpen} cartItems={cartItems} onDismiss={() => {
            setIsCartOpen(false);
            setSubmitSuccess(false);
        }} onConfigure={configureCartItem} onRemove={removeCartItem} onCheckout={handleCheckout} isSubmitting={isSubmitting} cartNotice={cartNotice} maxItems={CART_LIMIT} submitSuccess={submitSuccess} onViewRequests={() => {
            setIsCartOpen(false);
            setSubmitSuccess(false);
            if (onNavigate)
                onNavigate("requests");
        }}/>
    </Stack>);
};
