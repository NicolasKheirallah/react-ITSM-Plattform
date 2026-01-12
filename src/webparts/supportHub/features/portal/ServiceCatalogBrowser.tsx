import * as React from "react";
import { Stack, Text, DocumentCard, DocumentCardTitle, Icon, Spinner, SpinnerSize, Dropdown, IDropdownOption, PrimaryButton, Panel, PanelType, TextField, MessageBar, MessageBarType, } from "@fluentui/react";
import { useDataProvider } from "../../state/AppContext";
import { IServiceCatalogItem } from "../../data/models";
import { getSafeIconName } from "../../components/common";
import strings from "SupportHubWebPartStrings";
import styles from "./ServiceCatalogBrowser.module.scss";
export interface IServiceCatalogBrowserProps {
    searchQuery?: string;
}
interface ICatalogItemCardProps {
    item: IServiceCatalogItem;
    onClick: () => void;
}
export const ServiceCatalogBrowser: React.FC<IServiceCatalogBrowserProps> = (props) => {
    const { searchQuery } = props;
    const dataProvider = useDataProvider();
    const [items, setItems] = React.useState<IServiceCatalogItem[]>([]);
    const [categories, setCategories] = React.useState<string[]>([]);
    const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    const [selectedItem, setSelectedItem] = React.useState<IServiceCatalogItem | null>(null);
    const [formData, setFormData] = React.useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [submitSuccess, setSubmitSuccess] = React.useState(false);
    React.useEffect(() => {
        loadCatalogItems();
    }, [dataProvider]);
    const loadCatalogItems = async (): Promise<void> => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        setError(null);
        try {
            const result = await dataProvider.getServiceCatalogItems();
            if (result.success && result.data) {
                setItems(result.data);
                const uniqueCategories = Array.from(new Set(result.data.map((item) => item.category)));
                setCategories(uniqueCategories.sort());
            }
            else {
                throw new Error(result.error?.message || strings.ServiceCatalogLoadError);
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.ServiceCatalogGenericError);
        }
        finally {
            setIsLoading(false);
        }
    };
    const filteredItems = React.useMemo(() => {
        let filtered = items.filter((item) => item.isActive);
        if (selectedCategory !== "all") {
            filtered = filtered.filter((item) => item.category === selectedCategory);
        }
        if (searchQuery && searchQuery.length > 2) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter((item) => item.name.toLowerCase().includes(query) ||
                item.description.toLowerCase().includes(query));
        }
        return filtered;
    }, [items, selectedCategory, searchQuery]);
    const handleItemClick = (item: IServiceCatalogItem): void => {
        setSelectedItem(item);
        setFormData({});
        setSubmitSuccess(false);
        setIsPanelOpen(true);
    };
    const handleFieldChange = (fieldName: string, value: string): void => {
        setFormData((prev) => ({ ...prev, [fieldName]: value }));
    };
    const handleSubmitRequest = async (): Promise<void> => {
        if (!selectedItem || !dataProvider)
            return;
        setIsSubmitting(true);
        try {
            const result = await dataProvider.createTicket({
                type: "request" as any,
                subject: strings.ServiceCatalogRequestSubjectPrefix.replace("{0}", selectedItem.name),
                description: Object.entries(formData)
                    .map(([key, value]) => `${key}: ${value}`)
                    .join("\n"),
                priority: selectedItem.defaultPriority,
                category: selectedItem.category,
                subcategory: selectedItem.subcategory,
                assignmentGroupId: selectedItem.defaultAssignmentGroupId,
                serviceCatalogItemId: selectedItem.id,
            });
            if (result.success) {
                setSubmitSuccess(true);
            }
            else {
                throw new Error(result.error?.message || strings.ServiceCatalogSubmitError);
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.ServiceCatalogSubmitError);
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const categoryOptions: IDropdownOption[] = [
        { key: "all", text: strings.ServiceCatalogAllCategories },
        ...categories.map((cat) => ({ key: cat, text: cat })),
    ];
    const getCategoryColor = (category: string): string => {
        const colors = [
            "#0078d4",
            "#107c10",
            "#5c2d91",
            "#d13438",
            "#ff8c00",
            "#008272",
        ];
        const index = category.charCodeAt(0) % colors.length;
        return colors[index];
    };
    if (isLoading) {
        return (<Stack horizontalAlign="center" className={styles.loadingState}>
        <Spinner size={SpinnerSize.large} label={strings.ServiceCatalogLoadingLabel}/>
      </Stack>);
    }
    if (error) {
        return (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>);
    }
    return (<Stack className={styles.container} tokens={{ childrenGap: 16 }}>
      <Stack horizontal className={styles.filterBar} tokens={{ childrenGap: 16 }} verticalAlign="center">
        <Dropdown label={strings.Category} selectedKey={selectedCategory} options={categoryOptions} onChange={(_, option) => setSelectedCategory((option?.key as string) || "all")} className={styles.categoryDropdown}/>
        <Stack.Item grow>
          <Text variant="medium" className={styles.countText}>
            {filteredItems.length === 1
            ? strings.ServiceCatalogCountSingle.replace("{0}", filteredItems.length.toString())
            : strings.ServiceCatalogCountPlural.replace("{0}", filteredItems.length.toString())}
          </Text>
        </Stack.Item>
      </Stack>

      {filteredItems.length === 0 ? (<Stack horizontalAlign="center" className={styles.emptyState}>
          <Icon iconName="SearchIssue" className={styles.emptyIcon}/>
          <Text variant="large" className={styles.emptyText}>
            {strings.ServiceCatalogNoServices}
          </Text>
        </Stack>) : (<div className={styles.grid}>
          {filteredItems.map((item) => (<DocumentCard key={item.id} className={styles.card} onClick={() => handleItemClick(item)}>
              <Stack horizontalAlign="center" className={styles.cardContent}>
                {(() => {
                    const iconColor = item.color || getCategoryColor(item.category);
                    const iconVars = {
                        ["--scb-icon-bg" as string]: `${iconColor}20`,
                        ["--scb-icon-color" as string]: iconColor,
                    } as React.CSSProperties;
                    return (<div className={styles.iconContainer} style={iconVars}>
                      <Icon iconName={getSafeIconName(item.iconName, "CubeShape")} className={styles.icon}/>
                    </div>);
                })()}
                <DocumentCardTitle title={item.name} className={styles.cardTitle}/>
                <Text variant="small" className={styles.cardDescription}>
                  {item.description}
                </Text>
                {item.estimatedDeliveryDays && (<Text variant="small" className={styles.deliveryText}>
                    {strings.ServiceCatalogDeliveryEstimateShort.replace("{0}", item.estimatedDeliveryDays.toString())}
                  </Text>)}
              </Stack>
            </DocumentCard>))}
        </div>)}

      <Panel isOpen={isPanelOpen} onDismiss={() => setIsPanelOpen(false)} type={PanelType.medium} headerText={selectedItem?.name || strings.ServiceCatalogRequestServiceTitle} isFooterAtBottom onRenderFooterContent={() => (<Stack horizontal tokens={{ childrenGap: 8 }}>
            {!submitSuccess && (<PrimaryButton text={strings.ServiceCatalogSubmitRequest} onClick={handleSubmitRequest} disabled={isSubmitting}/>)}
          </Stack>)}>
        {submitSuccess ? (<Stack tokens={{ childrenGap: 16 }} className={styles.panelContent}>
            <MessageBar messageBarType={MessageBarType.success}>
              {strings.ServiceCatalogSubmitSuccess}
            </MessageBar>
            <Text>{strings.ServiceCatalogTrackRequestNote}</Text>
            <PrimaryButton text={strings.ServiceCatalogViewMyRequests} onClick={() => {
                setIsPanelOpen(false);
            }}/>
          </Stack>) : (selectedItem && (<Stack tokens={{ childrenGap: 16 }} className={styles.panelContent}>
              <Text>{selectedItem.description}</Text>

              {selectedItem.estimatedDeliveryDays && (<MessageBar>
                  {strings.ServiceCatalogEstimatedDelivery.replace("{0}", selectedItem.estimatedDeliveryDays.toString())}
                </MessageBar>)}

              {selectedItem.formFields && selectedItem.formFields.length > 0 ? (selectedItem.formFields.map((field) => (<TextField key={field.name} label={field.label} required={field.required} multiline={field.type === "textarea"} value={formData[field.name] || ""} onChange={(_, value) => handleFieldChange(field.name, value || "")}/>))) : (<TextField label={strings.ServiceCatalogAdditionalDetailsLabel} multiline rows={4} placeholder={strings.ServiceCatalogAdditionalDetailsPlaceholder} value={formData["details"] || ""} onChange={(_, value) => handleFieldChange("details", value || "")}/>)}
            </Stack>))}
      </Panel>
    </Stack>);
};
export default ServiceCatalogBrowser;
