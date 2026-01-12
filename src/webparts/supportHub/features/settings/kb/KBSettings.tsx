import * as React from "react";
import { Stack, Text, TextField, Dropdown, IDropdownOption, Toggle, IconButton, PrimaryButton, DefaultButton, getTheme, MessageBar, MessageBarType, Panel, PanelType, Dialog, DialogType, DialogFooter, Pivot, PivotItem, Icon, ActionButton, Separator, } from "@fluentui/react";
import { RichText } from "@pnp/spfx-controls-react/lib/RichText";
import { PeoplePicker, PrincipalType, } from "@pnp/spfx-controls-react/lib/PeoplePicker";
import { FilePicker, IFilePickerResult, } from "@pnp/spfx-controls-react/lib/FilePicker";
import { IconPickerDialog } from "../../../components/common";
import styles from "./KBSettings.module.scss";
import * as strings from "SupportHubWebPartStrings";
import { IKBSettings, IKBItem, IKBAutoSource, KBItemType, IGroupReference, DEFAULT_KB_SETTINGS, } from "../../../data/models/ISettings";
import { useWebPartContext } from "../../../state/AppContext";
const theme = getTheme();
export interface IKBSettingsProps {
    settings?: IKBSettings;
    onChange: (settings: IKBSettings) => void;
}
const itemTypeOptions: IDropdownOption[] = [
    {
        key: "simple",
        text: strings.KBSimpleArticleType,
        data: {
            icon: "KnowledgeArticle",
            desc: strings.KBSimpleArticleDesc,
        },
    },
    {
        key: "sharepoint-page",
        text: strings.KBSharePointPageType,
        data: { icon: "Page", desc: strings.KBSharePointPageDesc },
    },
    {
        key: "external",
        text: strings.KBExternalLinkType,
        data: { icon: "Globe", desc: strings.KBExternalLinkDesc },
    },
];
const getTypeIcon = (type: KBItemType): string => {
    switch (type) {
        case "simple":
            return "KnowledgeArticle";
        case "sharepoint-page":
            return "Page";
        case "external":
            return "Globe";
        default:
            return "Document";
    }
};
const getTypeColor = (type: KBItemType): string => {
    switch (type) {
        case "simple":
            return theme.palette.themePrimary;
        case "sharepoint-page":
            return theme.palette.blue;
        case "external":
            return theme.palette.green;
        default:
            return theme.palette.neutralSecondary;
    }
};
const getTypeBgClass = (type: KBItemType): string => {
    switch (type) {
        case "simple":
            return styles.itemTypeSimple;
        case "sharepoint-page":
            return styles.itemTypeSharepointPage;
        case "external":
            return styles.itemTypeExternal;
        default:
            return styles.itemTypeDefault;
    }
};
export const KBSettings: React.FC<IKBSettingsProps> = ({ settings, onChange, }) => {
    const context = useWebPartContext();
    const kbConfig = settings || DEFAULT_KB_SETTINGS;
    const [isItemDialogOpen, setIsItemDialogOpen] = React.useState(false);
    const [showTemplateSelector, setShowTemplateSelector] = React.useState(false);
    const [editingItem, setEditingItem] = React.useState<IKBItem | null>(null);
    const [itemForm, setItemForm] = React.useState<Partial<IKBItem>>({});
    const [isSourceDialogOpen, setIsSourceDialogOpen] = React.useState(false);
    const [editingSource, setEditingSource] = React.useState<IKBAutoSource | null>(null);
    const [sourceForm, setSourceForm] = React.useState<Partial<IKBAutoSource>>({});
    const [deleteConfirmation, setDeleteConfirmation] = React.useState<{
        isOpen: boolean;
        type: "item" | "source";
        id: string;
        name: string;
    } | null>(null);
    const updateSetting = <K extends keyof IKBSettings>(key: K, value: IKBSettings[K]): void => {
        onChange({ ...kbConfig, [key]: value });
    };
    const handleAddItem = (): void => {
        setEditingItem(null);
        setShowTemplateSelector(true);
    };
    const handleTemplateSelect = (type: KBItemType): void => {
        setItemForm({ type });
        setShowTemplateSelector(false);
        setIsItemDialogOpen(true);
    };
    const handleEditItem = (item: IKBItem): void => {
        setEditingItem(item);
        setItemForm({ ...item });
        setIsItemDialogOpen(true);
    };
    const handleDeleteItem = (itemId: string, itemTitle: string): void => {
        setDeleteConfirmation({
            isOpen: true,
            type: "item",
            id: itemId,
            name: itemTitle,
        });
    };
    const handleSaveItem = (): void => {
        if (!itemForm.title || !itemForm.type)
            return;
        const newItem: IKBItem = {
            id: editingItem?.id || `kb-${Date.now()}`,
            type: itemForm.type as KBItemType,
            title: itemForm.title || "",
            description: itemForm.description,
            category: itemForm.category,
            iconName: itemForm.iconName,
            imageUrl: itemForm.imageUrl,
            sortOrder: itemForm.sortOrder,
            accessGroups: itemForm.accessGroups,
            content: itemForm.content,
            pageUrl: itemForm.pageUrl,
            externalUrl: itemForm.externalUrl,
        };
        if (editingItem) {
            updateSetting("items", kbConfig.items.map((i) => (i.id === editingItem.id ? newItem : i)));
        }
        else {
            updateSetting("items", [...kbConfig.items, newItem]);
        }
        setIsItemDialogOpen(false);
        setItemForm({});
        setEditingItem(null);
    };
    const handleMoveItem = (itemId: string, direction: "up" | "down"): void => {
        const items = [...kbConfig.items];
        const index = items.findIndex((i) => i.id === itemId);
        if (index < 0)
            return;
        const newIndex = direction === "up" ? index - 1 : index + 1;
        if (newIndex < 0 || newIndex >= items.length)
            return;
        [items[index], items[newIndex]] = [items[newIndex], items[index]];
        items.forEach((item, i) => (item.sortOrder = i));
        updateSetting("items", items);
    };
    const handleAddSource = (): void => {
        setEditingSource(null);
        setSourceForm({ enabled: true });
        setIsSourceDialogOpen(true);
    };
    const handleEditSource = (source: IKBAutoSource): void => {
        setEditingSource(source);
        setSourceForm({ ...source });
        setIsSourceDialogOpen(true);
    };
    const handleDeleteSource = (sourceId: string, sourceName: string): void => {
        setDeleteConfirmation({
            isOpen: true,
            type: "source",
            id: sourceId,
            name: sourceName,
        });
    };
    const confirmDelete = (): void => {
        if (!deleteConfirmation)
            return;
        if (deleteConfirmation.type === "item") {
            updateSetting("items", kbConfig.items.filter((i) => i.id !== deleteConfirmation.id));
        }
        else {
            updateSetting("autoSources", kbConfig.autoSources.filter((s) => s.id !== deleteConfirmation.id));
        }
        setDeleteConfirmation(null);
    };
    const handleSaveSource = (): void => {
        if (!sourceForm.name || !sourceForm.siteUrl)
            return;
        const newSource: IKBAutoSource = {
            id: editingSource?.id || `source-${Date.now()}`,
            name: sourceForm.name || "",
            siteUrl: sourceForm.siteUrl || "",
            categoryManagedProperty: sourceForm.categoryManagedProperty,
            additionalFilter: sourceForm.additionalFilter,
            accessGroups: sourceForm.accessGroups,
            enabled: sourceForm.enabled !== false,
        };
        if (editingSource) {
            updateSetting("autoSources", kbConfig.autoSources.map((s) => s.id === editingSource.id ? newSource : s));
        }
        else {
            updateSetting("autoSources", [...kbConfig.autoSources, newSource]);
        }
        setIsSourceDialogOpen(false);
        setSourceForm({});
        setEditingSource(null);
    };
    const handleGroupsChange = (setter: React.Dispatch<React.SetStateAction<Partial<IKBItem | IKBAutoSource>>>, selected: any[]): void => {
        const groups: IGroupReference[] = selected.map((p) => ({
            id: p.id || p.loginName,
            displayName: p.text || p.displayName,
        }));
        setter((prev) => ({ ...prev, accessGroups: groups }));
    };
    const handleRichTextChange = (text: string): string => {
        setItemForm((prev) => ({ ...prev, content: text }));
        return text;
    };
    return (<div className={styles.container}>
      <Pivot styles={{
            root: { marginBottom: 20 },
            link: { borderRadius: 8 },
            linkIsSelected: { borderRadius: 8 }
        }}>
        <PivotItem headerText={strings.MyTicketsTab} itemIcon="Library">
          <div className={styles.tabContent}>
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.header}>
              <Stack>
                <Text variant="large" className={styles.bold}>
                  {strings.KBKnowledgeBase}
                </Text>
                <Text variant="small" className={styles.secondaryText}>
                  {strings.KBSimpleArticleDesc}
                </Text>
              </Stack>
              <PrimaryButton iconProps={{ iconName: "Add" }} text={strings.KBAddItem} onClick={handleAddItem} styles={{ root: { borderRadius: 8 } }}/>
            </Stack>

            {kbConfig.items.length === 0 ? (<div className={styles.emptyState}>
                <Icon iconName="Library" className={styles.emptyStateIcon}/>
                <div className={styles.emptyStateTitle}>No articles yet</div>
                <div className={styles.emptyStateMessage}>
                  Add your first KB article to get started
                </div>
                <PrimaryButton iconProps={{ iconName: "Add" }} text="Add Article" onClick={handleAddItem} styles={{ root: { borderRadius: 8 } }}/>
              </div>) : (<div className={styles.templateList}>
                {kbConfig.items.map((item, index) => (<div key={item.id} className={styles.templateRow} onClick={() => handleEditItem(item)}>
                    <div className={styles.templateIcon} style={{
                    color: getTypeColor(item.type),
                    backgroundColor: `${getTypeColor(item.type)}1a`,
                }}>
                      <Icon iconName={item.iconName || getTypeIcon(item.type)}/>
                    </div>

                    <div className={styles.templateContent}>
                      <div className={styles.templateName}>
                        {item.title}
                        <span className={styles.badge} style={{
                    background: item.type === "external"
                        ? "#dff6dd"
                        : item.type === "sharepoint-page"
                            ? "#deecf9"
                            : "#f3f2f1",
                    color: item.type === "external"
                        ? "#107c10"
                        : item.type === "sharepoint-page"
                            ? "#0078d4"
                            : "#605e5c",
                }}>
                          {item.type === "sharepoint-page"
                    ? "Page"
                    : item.type === "external"
                        ? "Link"
                        : "Article"}
                        </span>
                      </div>
                      <div className={styles.templateMeta}>
                        {item.category && (<span className={styles.metaItem}>
                            <Icon iconName="Tag"/>
                            {item.category}
                          </span>)}
                        {item.accessGroups && item.accessGroups.length > 0 && (<span className={styles.metaItem}>
                            <Icon iconName="Lock"/>
                            {item.accessGroups.length} group(s)
                          </span>)}
                      </div>
                    </div>

                    <div className={styles.hoverActions}>
                      <button className={styles.actionBtn} onClick={(e) => {
                    e.stopPropagation();
                    handleMoveItem(item.id, "up");
                }} disabled={index === 0} title={strings.MoveUp || "Move Up"}>
                        <Icon iconName="Up"/>
                      </button>
                      <button className={styles.actionBtn} onClick={(e) => {
                    e.stopPropagation();
                    handleMoveItem(item.id, "down");
                }} disabled={index === kbConfig.items.length - 1} title={strings.MoveDown || "Move Down"}>
                        <Icon iconName="Down"/>
                      </button>
                      <button className={styles.actionBtn} onClick={(e) => {
                    e.stopPropagation();
                    handleEditItem(item);
                }} title={strings.Edit}>
                        <Icon iconName="Edit"/>
                      </button>
                      <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteItem(item.id, item.title);
                }} title={strings.Delete}>
                        <Icon iconName="Delete"/>
                      </button>
                    </div>
                  </div>))}
              </div>)}
          </div>
        </PivotItem>

        <PivotItem headerText={strings.KBAutoSourcesTab} itemIcon="Search">
          <div className={styles.tabContent}>
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.header}>
              <Stack>
                <Text variant="large" className={styles.bold}>
                  {strings.KBSharePointSources}
                </Text>
                <Text variant="small" className={styles.secondaryText}>
                  {strings.KBSharePointSourcesDesc}
                </Text>
              </Stack>
              <PrimaryButton iconProps={{ iconName: "Add" }} text={strings.Add} onClick={handleAddSource} styles={{ root: { borderRadius: 8 } }}/>
            </Stack>

            {kbConfig.autoSources.length === 0 ? (<div className={styles.emptyState}>
                <Icon iconName="Search" className={styles.emptyStateIcon}/>
                <div className={styles.emptyStateTitle}>
                  {strings.KBNoSourcesTitle}
                </div>
                <div className={styles.emptyStateMessage}>
                  {strings.KBNoSourcesDesc}
                </div>
                <PrimaryButton iconProps={{ iconName: "Add" }} text={strings.Add} onClick={handleAddSource} styles={{ root: { borderRadius: 8 } }}/>
              </div>) : (<div className={styles.templateList}>
                {kbConfig.autoSources.map((source) => (<div key={source.id} className={styles.templateRow} onClick={() => handleEditSource(source)}>
                    <div className={styles.templateIcon} style={{
                    color: theme.palette.themePrimary,
                    backgroundColor: `${theme.palette.themePrimary}1a`,
                }}>
                      <Icon iconName="SharepointLogoInverse"/>
                    </div>

                    <div className={styles.templateContent}>
                      <div className={styles.templateName}>
                        {source.name}
                        {!source.enabled && (<span className={`${styles.badge} ${styles.inactive}`}>
                            Disabled
                          </span>)}
                      </div>
                      <div className={styles.templateMeta}>
                        <span className={styles.metaItem}>
                          <Icon iconName="Globe"/>
                          {source.siteUrl}
                        </span>
                      </div>
                    </div>

                    <div className={styles.hoverActions}>
                      <button className={styles.actionBtn} onClick={(e) => {
                    e.stopPropagation();
                    handleEditSource(source);
                }} title="Edit">
                        <Icon iconName="Edit"/>
                      </button>
                      <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSource(source.id, source.name);
                }} title="Delete">
                        <Icon iconName="Delete"/>
                      </button>
                    </div>
                  </div>))}
              </div>)}
          </div>
        </PivotItem>

        <PivotItem headerText="Options" itemIcon="Settings">
          <div className={styles.tabContent}>
            <div className={styles.optionCard}>
              <Text variant="large" className={`${styles.bold} ${styles.marginBottom16}`} block>
                Display Options
              </Text>
              <Stack tokens={{ childrenGap: 16 }}>
                <Toggle label="Show 'New Article' button" checked={kbConfig.showCreateButton !== false} onChange={(_, checked) => updateSetting("showCreateButton", checked)} inlineLabel styles={{ root: { marginBottom: 0 }, pill: { borderRadius: 12 } }}/>
                <Toggle label="Show 'Manage in SharePoint' link" checked={kbConfig.showManageLink !== false} onChange={(_, checked) => updateSetting("showManageLink", checked)} inlineLabel styles={{ root: { marginBottom: 0 }, pill: { borderRadius: 12 } }}/>
              </Stack>
            </div>

            <div className={styles.optionCard}>
              <Text variant="large" className={`${styles.bold} ${styles.marginBottom16}`} block>
                Defaults
              </Text>
              <TextField label="Default Category" value={kbConfig.defaultCategory || ""} onChange={(_, v) => updateSetting("defaultCategory", v)} styles={{ root: { maxWidth: 300 }, fieldGroup: { borderRadius: 8 } }} placeholder="General"/>
            </div>
          </div>
        </PivotItem>
      </Pivot>

      <Panel isOpen={showTemplateSelector} onDismiss={() => setShowTemplateSelector(false)} headerText="Select Article Type" type={PanelType.large} isBlocking={false}>
        <div className={styles.templateSelector}>
          <Text variant="medium" styles={{ root: { color: theme.palette.neutralSecondary, marginBottom: 8 } }}>
            Choose the type of knowledge base article you want to create
          </Text>
          <div className={styles.templateGrid}>
            <div className={styles.templateCard} onClick={() => handleTemplateSelect("simple")}>
              <div className={styles.templateCardIcon}>
                <Icon iconName="KnowledgeArticle"/>
              </div>
              <div className={styles.templateCardTitle}>Simple Article</div>
              <div className={styles.templateCardDescription}>
                Create a rich text article directly in the knowledge base. Perfect for FAQs and quick guides.
              </div>
            </div>

            <div className={styles.templateCard} onClick={() => handleTemplateSelect("sharepoint-page")}>
              <div className={styles.templateCardIcon} style={{ background: "linear-gradient(135deg, rgba(0, 120, 212, 0.1), rgba(0, 120, 212, 0.15))", color: "#0078d4" }}>
                <Icon iconName="Page"/>
              </div>
              <div className={styles.templateCardTitle}>SharePoint Page</div>
              <div className={styles.templateCardDescription}>
                Link to an existing SharePoint page. Ideal for comprehensive documentation and collaborative content.
              </div>
            </div>

            <div className={styles.templateCard} onClick={() => handleTemplateSelect("external")}>
              <div className={styles.templateCardIcon} style={{ background: "linear-gradient(135deg, rgba(16, 124, 16, 0.1), rgba(16, 124, 16, 0.15))", color: "#107c10" }}>
                <Icon iconName="Globe"/>
              </div>
              <div className={styles.templateCardTitle}>External Link</div>
              <div className={styles.templateCardDescription}>
                Link to external documentation or resources. Perfect for third-party guides and vendor documentation.
              </div>
            </div>
          </div>
        </div>
      </Panel>

      <Panel isOpen={isItemDialogOpen} onDismiss={() => setIsItemDialogOpen(false)} headerText={editingItem ? strings.KBEditItem : strings.KBAddItem} type={PanelType.large} isBlocking={true} onRenderFooterContent={() => (<Stack horizontal tokens={{ childrenGap: 12 }} styles={{ root: { paddingTop: 20 } }}>
              <PrimaryButton text="Save" onClick={handleSaveItem} disabled={!itemForm.title || !itemForm.type} styles={{ root: { borderRadius: 8 } }}/>
              <DefaultButton text="Cancel" onClick={() => setIsItemDialogOpen(false)} styles={{ root: { borderRadius: 8 } }}/>
            </Stack>)} isFooterAtBottom={true}>
        <div className={styles.panelContent}>

          <div className={styles.panelSection}>
            <div className={styles.panelSectionHeader}>
              <div className={`${styles.panelSectionIcon} ${styles.info}`}>
                <Icon iconName="Info"/>
              </div>
              <div className={styles.panelSectionTitle}>
                <div className={styles.panelTitleText}>Basic Information</div>
                <div className={styles.panelDescriptionText}>
                  Article type, title, and description
                </div>
              </div>
            </div>

            <Stack tokens={{ childrenGap: 16 }}>
              {editingItem && (<Dropdown label="Article Type" required selectedKey={itemForm.type} options={itemTypeOptions} onChange={(_, opt) => setItemForm((p) => ({ ...p, type: opt?.key as KBItemType }))} onRenderOption={(option) => (<Stack horizontal verticalAlign="center" tokens={{ childrenGap: 12 }}>
                      <Icon iconName={option?.data?.icon} styles={{ root: { color: theme.palette.themePrimary } }}/>
                      <Stack>
                        <Text>{option?.text}</Text>
                        <Text variant="tiny" styles={{ root: { color: theme.palette.neutralSecondary } }}>
                          {option?.data?.desc}
                        </Text>
                      </Stack>
                    </Stack>)} styles={{ dropdown: { borderRadius: 8 } }}/>)}

              {!editingItem && (<div className={styles.typeBadge}>
                  <Icon iconName={getTypeIcon(itemForm.type as KBItemType)} styles={{ root: { fontSize: 20, color: getTypeColor(itemForm.type as KBItemType) } }}/>
                  <Text variant="medium" styles={{ root: { fontWeight: 600 } }}>
                    {itemForm.type === "simple" ? "Simple Article" : itemForm.type === "sharepoint-page" ? "SharePoint Page" : "External Link"}
                  </Text>
                </div>)}

              <TextField label="Title" required value={itemForm.title || ""} onChange={(_, v) => setItemForm((p) => ({ ...p, title: v }))} placeholder="Enter a descriptive title" styles={{ fieldGroup: { borderRadius: 8 } }}/>

              <TextField label="Description" multiline rows={2} value={itemForm.description || ""} onChange={(_, v) => setItemForm((p) => ({ ...p, description: v }))} placeholder="Brief summary of the article" styles={{ fieldGroup: { borderRadius: 8 } }}/>

              <Stack horizontal tokens={{ childrenGap: 16 }}>
                <TextField label="Category" value={itemForm.category || ""} onChange={(_, v) => setItemForm((p) => ({ ...p, category: v }))} placeholder="General" styles={{ root: { flex: 1 }, fieldGroup: { borderRadius: 8 } }}/>
                <div className={styles.iconPickerContainer}>
                  <IconPickerDialog label="Icon Name" value={itemForm.iconName || ""} onChange={(v) => setItemForm((p) => ({ ...p, iconName: v }))}/>
                </div>
              </Stack>
            </Stack>
          </div>


          <div className={styles.panelSection}>
            <div className={styles.panelSectionHeader}>
              <div className={`${styles.panelSectionIcon} ${styles.appearance}`}>
                <Icon iconName="Picture"/>
              </div>
              <div className={styles.panelSectionTitle}>
                <div className={styles.panelTitleText}>Appearance</div>
                <div className={styles.panelDescriptionText}>
                  Visual elements and branding
                </div>
              </div>
            </div>

            <Stack horizontal tokens={{ childrenGap: 16 }} verticalAlign="end">
              <TextField label="Image URL" value={itemForm.imageUrl || ""} onChange={(_, v) => setItemForm((p) => ({ ...p, imageUrl: v }))} placeholder="https://..." styles={{ root: { flex: 1 }, fieldGroup: { borderRadius: 8 } }}/>
              {context && (<div className={styles.filePickerContainer}>
                  <FilePicker buttonIcon="FileImage" buttonLabel="Pick Image" accepts={[
                ".gif",
                ".jpg",
                ".jpeg",
                ".bmp",
                ".dib",
                ".tif",
                ".tiff",
                ".ico",
                ".png",
                ".svg",
            ]} onSave={(filePickerResult: IFilePickerResult[]) => {
                if (filePickerResult && filePickerResult.length > 0) {
                    setItemForm((p) => ({
                        ...p,
                        imageUrl: filePickerResult[0].fileAbsoluteUrl,
                    }));
                }
            }} context={context as any}/>
                </div>)}
            </Stack>
          </div>


          {itemForm.type === "simple" && (<div className={styles.panelSection}>
              <div className={styles.panelSectionHeader}>
                <div className={`${styles.panelSectionIcon} ${styles.content}`}>
                  <Icon iconName="Page"/>
                </div>
                <div className={styles.panelSectionTitle}>
                  <div className={styles.panelTitleText}>Article Content</div>
                  <div className={styles.panelDescriptionText}>
                    Rich text content for the article
                  </div>
                </div>
              </div>

              <div className={(styles as any).richTextContainer}>
                <RichText value={itemForm.content || ""} onChange={handleRichTextChange} isEditMode={true}/>
              </div>
            </div>)}

          {itemForm.type === "sharepoint-page" && (<div className={styles.panelSection}>
              <div className={styles.panelSectionHeader}>
                <div className={`${styles.panelSectionIcon} ${styles.sharepoint}`}>
                  <Icon iconName="SharepointLogo"/>
                </div>
                <div className={styles.panelSectionTitle}>
                  <div className={styles.panelTitleText}>SharePoint Page</div>
                  <div className={styles.panelDescriptionText}>
                    Link to an existing SharePoint page
                  </div>
                </div>
              </div>

              <TextField label="Page URL" required value={itemForm.pageUrl || ""} onChange={(_, v) => setItemForm((p) => ({ ...p, pageUrl: v }))} placeholder="/sites/MySite/SitePages/MyPage.aspx" description="Relative or absolute URL to the SharePoint page" styles={{ fieldGroup: { borderRadius: 8 } }}/>
            </div>)}

          {itemForm.type === "external" && (<div className={styles.panelSection}>
              <div className={styles.panelSectionHeader}>
                <div className={`${styles.panelSectionIcon} ${styles.content}`}>
                  <Icon iconName="Globe"/>
                </div>
                <div className={styles.panelSectionTitle}>
                  <div className={styles.panelTitleText}>External Link</div>
                  <div className={styles.panelDescriptionText}>
                    Link to external documentation
                  </div>
                </div>
              </div>

              <TextField label="External URL" required value={itemForm.externalUrl || ""} onChange={(_, v) => setItemForm((p) => ({ ...p, externalUrl: v }))} placeholder="https://docs.company.com/article" styles={{ fieldGroup: { borderRadius: 8 } }}/>
            </div>)}


          <div className={styles.panelSection}>
            <div className={styles.panelSectionHeader}>
              <div className={`${styles.panelSectionIcon} ${styles.security}`}>
                <Icon iconName="Lock"/>
              </div>
              <div className={styles.panelSectionTitle}>
                <div className={styles.panelTitleText}>Access Control</div>
                <div className={styles.panelDescriptionText}>
                  Manage who can view this article
                </div>
              </div>
            </div>

            <Stack tokens={{ childrenGap: 8 }}>
              <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
                Leave empty to allow everyone. Add groups to restrict access.
              </Text>
              {context && (<PeoplePicker context={context as any} personSelectionLimit={10} principalTypes={[PrincipalType.SecurityGroup]} defaultSelectedUsers={itemForm.accessGroups?.map((g) => g.displayName) || []} onChange={(items) => handleGroupsChange(setItemForm, items)} resolveDelay={300}/>)}
            </Stack>
          </div>
        </div>
      </Panel>

      <Panel isOpen={isSourceDialogOpen} onDismiss={() => setIsSourceDialogOpen(false)} headerText={editingSource ? "Edit Source" : "Add Source"} type={PanelType.large} isBlocking={true} onRenderFooterContent={() => (<Stack horizontal tokens={{ childrenGap: 12 }} styles={{ root: { paddingTop: 20 } }}>
              <PrimaryButton text="Save" onClick={handleSaveSource} disabled={!sourceForm.name || !sourceForm.siteUrl} styles={{ root: { borderRadius: 8 } }}/>
              <DefaultButton text="Cancel" onClick={() => setIsSourceDialogOpen(false)} styles={{ root: { borderRadius: 8 } }}/>
            </Stack>)} isFooterAtBottom={true}>
        <Stack tokens={{ childrenGap: 20 }} styles={{ root: { paddingTop: 8 } }}>
          <TextField label="Source Name" required value={sourceForm.name || ""} onChange={(_, v) => setSourceForm((p) => ({ ...p, name: v }))} placeholder="Corporate Knowledge Base" styles={{ fieldGroup: { borderRadius: 8 } }}/>

          <TextField label="Site URL" required value={sourceForm.siteUrl || ""} onChange={(_, v) => setSourceForm((p) => ({ ...p, siteUrl: v }))} placeholder="/sites/KnowledgeBase" description="Relative or absolute URL to the SharePoint site" styles={{ fieldGroup: { borderRadius: 8 } }}/>

          <TextField label="Category Managed Property" value={sourceForm.categoryManagedProperty || ""} onChange={(_, v) => setSourceForm((p) => ({ ...p, categoryManagedProperty: v }))} placeholder="RefinableString00" styles={{ fieldGroup: { borderRadius: 8 } }}/>

          <TextField label="Additional KQL Filter" value={sourceForm.additionalFilter || ""} onChange={(_, v) => setSourceForm((p) => ({ ...p, additionalFilter: v }))} placeholder="ContentType:Article" styles={{ fieldGroup: { borderRadius: 8 } }}/>

          <Toggle label="Enabled" checked={sourceForm.enabled !== false} onChange={(_, c) => setSourceForm((p) => ({ ...p, enabled: c }))} inlineLabel styles={{ pill: { borderRadius: 12 } }}/>

          <Separator />

          <Stack tokens={{ childrenGap: 8 }}>
            <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
              <Icon iconName="Lock" styles={{ root: { color: theme.palette.neutralSecondary } }}/>
              <Text variant="medium" styles={{ root: { fontWeight: 600 } }}>
                Access Control
              </Text>
            </Stack>
            <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
              Restrict who can see articles from this source.
            </Text>
            {context && (<PeoplePicker context={context as any} personSelectionLimit={10} principalTypes={[PrincipalType.SecurityGroup]} defaultSelectedUsers={sourceForm.accessGroups?.map((g) => g.displayName) || []} onChange={(items) => handleGroupsChange(setSourceForm, items)} resolveDelay={300}/>)}
          </Stack>
        </Stack>
      </Panel>

      <Dialog hidden={!deleteConfirmation?.isOpen} onDismiss={() => setDeleteConfirmation(null)} dialogContentProps={{
            type: DialogType.normal,
            title: "Confirm Deletion",
            subText: `Are you sure you want to delete the ${deleteConfirmation?.type === "item" ? "item" : "source"} "${deleteConfirmation?.name}"?`,
        }} modalProps={{
            isBlocking: true,
            containerClassName: styles.dialogContent,
            styles: { main: { borderRadius: 12 } },
        }}>
        <DialogFooter>
          <PrimaryButton text="Delete" onClick={confirmDelete} styles={{
            root: { borderRadius: 8, backgroundColor: "#d13438", borderColor: "#d13438" },
            rootHovered: { backgroundColor: "#a62d30", borderColor: "#a62d30" },
        }}/>
          <DefaultButton text="Cancel" onClick={() => setDeleteConfirmation(null)} styles={{ root: { borderRadius: 8 } }}/>
        </DialogFooter>
      </Dialog>
    </div>);
};
export default KBSettings;
