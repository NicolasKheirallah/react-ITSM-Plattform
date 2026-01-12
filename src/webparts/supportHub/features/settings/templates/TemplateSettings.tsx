import * as React from "react";
import { Stack, Text, PrimaryButton, DefaultButton, Dialog, DialogType, DialogFooter, Spinner, SpinnerSize, MessageBar, MessageBarType, Panel, PanelType, Icon, } from "@fluentui/react";
import { TemplateForm } from "./TemplateForm";
import { IncidentTemplateService } from "../../../services/IncidentTemplateService";
import { IIncidentTemplate, TicketPriority, ICreateTemplateRequest, } from "../../../data/models";
import { Logger } from "../../../utils/Logger";
import styles from "./TemplateSettings.module.scss";
import * as strings from "SupportHubWebPartStrings";
export const TemplateSettings: React.FC = () => {
    const [templates, setTemplates] = React.useState<IIncidentTemplate[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [isDeleteDialogVisible, setIsDeleteDialogVisible] = React.useState(false);
    const [templateToDelete, setTemplateToDelete] = React.useState<IIncidentTemplate | null>(null);
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    const [editingTemplate, setEditingTemplate] = React.useState<IIncidentTemplate | null>(null);
    const [activeTab, setActiveTab] = React.useState<"all" | "active">("all");
    const templateService = IncidentTemplateService.getInstance();
    const loadTemplates = async () => {
        setIsLoading(true);
        try {
            const data = await templateService.getAllTemplates();
            setTemplates(data);
        }
        catch (err) {
            Logger.error("Failed to load templates", err);
            setError("Could not load templates.");
        }
        finally {
            setIsLoading(false);
        }
    };
    React.useEffect(() => {
        loadTemplates();
    }, []);
    const filteredTemplates = React.useMemo(() => {
        if (activeTab === "all")
            return templates;
        return templates.filter((t) => t.isActive);
    }, [templates, activeTab]);
    const openEditor = (template?: IIncidentTemplate) => {
        if (template) {
            setEditingTemplate(template);
        }
        else {
            setEditingTemplate({
                id: "",
                name: "",
                description: "",
                category: "",
                subcategory: "",
                priority: TicketPriority.Medium,
                subjectTemplate: "",
                descriptionTemplate: "",
                iconName: "QuickNote",
                color: "#0078d4",
                tags: [],
                usageCount: 0,
                isActive: true,
                sortOrder: 0,
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            });
        }
        setIsPanelOpen(true);
    };
    const confirmDelete = (template: IIncidentTemplate) => {
        setTemplateToDelete(template);
        setIsDeleteDialogVisible(true);
    };
    const confirmDeleteAction = async () => {
        if (!templateToDelete)
            return;
        try {
            await templateService.deleteTemplate(templateToDelete.id);
            setTemplates((prev) => prev.filter((t) => t.id !== templateToDelete.id));
            setIsDeleteDialogVisible(false);
            setTemplateToDelete(null);
        }
        catch (err) {
            Logger.error("Failed to delete template", err as Error);
            setError(strings.TemplateSettingsDeleteError);
        }
    };
    const handleSave = async (templateData: Partial<IIncidentTemplate>) => {
        try {
            const payload: ICreateTemplateRequest = {
                name: templateData.name || "",
                description: templateData.description || "",
                category: templateData.category || "",
                subcategory: templateData.subcategory || "",
                iconName: templateData.iconName || "Page",
                color: templateData.color || "#0078d4",
                priority: templateData.priority || TicketPriority.Medium,
                subjectTemplate: templateData.subjectTemplate || "",
                descriptionTemplate: templateData.descriptionTemplate || "",
            };
            if (templateData.id) {
                const updated = await IncidentTemplateService.getInstance().updateTemplate(templateData.id, payload);
                if (updated) {
                    setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
                }
            }
            else {
                const created = await IncidentTemplateService.getInstance().createTemplate(payload);
                if (created) {
                    setTemplates((prev) => [...prev, created]);
                }
            }
            setIsPanelOpen(false);
            setEditingTemplate(null);
        }
        catch (err) {
            Logger.error("Failed to save template", err as Error);
            setError(strings.TemplateSettingsSaveError);
        }
    };
    const getPriorityColor = (priority: TicketPriority): string => {
        switch (priority) {
            case TicketPriority.Critical:
                return "#d13438";
            case TicketPriority.High:
                return "#ff8c00";
            case TicketPriority.Medium:
                return "#ffb900";
            case TicketPriority.Low:
                return "#8a8886";
            default:
                return "#605e5c";
        }
    };
    return (<Stack tokens={{ childrenGap: 20 }}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.header}>
        <Text variant="large" className={styles.boldText}>
          {strings.TemplateSettingsTitle}
        </Text>
        <PrimaryButton iconProps={{ iconName: "Add" }} text={strings.TemplateSettingsNewTemplate} onClick={() => openEditor()}/>
      </Stack>

      {error && (<MessageBar messageBarType={MessageBarType.error} onDismiss={() => setError(null)} styles={{ root: { marginBottom: 16 } }}>
          {error}
        </MessageBar>)}

      {isLoading ? (<Spinner size={SpinnerSize.large} label={strings.InitLoadingLabel}/>) : (<div className={styles.templateSettings}>
          <div className={styles.filterTabs}>
            <button className={`${styles.filterTab} ${activeTab === "all" ? styles.filterTabActive : ""}`} onClick={() => setActiveTab("all")}>
              All
              <span className={styles.filterCount}>{templates.length}</span>
            </button>
            <button className={`${styles.filterTab} ${activeTab === "active" ? styles.filterTabActive : ""}`} onClick={() => setActiveTab("active")}>
              Active
              <span className={styles.filterCount}>
                {templates.filter((t) => t.isActive).length}
              </span>
            </button>
          </div>

          <div className={styles.templateList}>
            {filteredTemplates.length === 0 ? (<div className={styles.emptyState}>
                <Icon iconName="PageList" className={styles.emptyStateIcon}/>
                <div className={styles.emptyStateTitle}>No templates found</div>
                <div className={styles.emptyStateMessage}>
                  Create a new template to get started.
                </div>
                <PrimaryButton text={strings.TemplateSettingsNewTemplate} iconProps={{ iconName: "Add" }} onClick={() => openEditor()}/>
              </div>) : (filteredTemplates.map((template) => (<div key={template.id} className={styles.templateRow} onClick={() => openEditor(template)}>
                  <div className={styles.templateIcon} style={{
                    color: template.color || "#0078d4",
                    backgroundColor: `${template.color || "#0078d4"}1a`,
                }}>
                    <Icon iconName={template.iconName || "Page"}/>
                  </div>

                  <div className={styles.templateContent}>
                    <div className={styles.templateName}>
                      {template.name}
                      {!template.isActive && (<span className={`${styles.badge} ${styles.inactive}`}>
                          Inactive
                        </span>)}
                    </div>
                    <div className={styles.templateMeta}>
                      <span className={styles.metaItem}>
                        <Icon iconName="Tag"/>
                        {template.category}
                        {template.subcategory
                    ? ` / ${template.subcategory}`
                    : ""}
                      </span>
                      <span className={`${styles.badge} ${styles.priority}`}>
                        <span style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    backgroundColor: getPriorityColor(template.priority),
                }}/>
                        {template.priority}
                      </span>
                      {template.usageCount > 0 && (<span className={styles.metaItem} title="Times used">
                          <Icon iconName="BarChartVertical"/>
                          {template.usageCount}
                        </span>)}
                    </div>
                  </div>

                  <div className={styles.hoverActions}>
                    <button className={styles.actionBtn} onClick={(e) => {
                    e.stopPropagation();
                    openEditor(template);
                }} title={strings.Edit}>
                      <Icon iconName="Edit"/>
                    </button>
                    <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={(e) => {
                    e.stopPropagation();
                    confirmDelete(template);
                }} title={strings.Delete}>
                      <Icon iconName="Delete"/>
                    </button>
                  </div>
                </div>)))}
          </div>
        </div>)}

      <Panel isOpen={isPanelOpen} onDismiss={() => {
            setIsPanelOpen(false);
            setEditingTemplate(null);
        }} headerText={editingTemplate?.id
            ? strings.TemplateSettingsEditTemplate
            : strings.TemplateSettingsNewTemplate} type={PanelType.medium} closeButtonAriaLabel={strings.Close} styles={{
            main: { borderTopLeftRadius: 12 },
            headerText: {
                fontSize: 20,
                fontWeight: 600,
            },
            header: {
                borderBottom: "1px solid #e0e0e0",
                paddingBottom: 16,
                marginBottom: 0,
            },
            content: { paddingTop: 20 },
        }}>
        <TemplateForm template={editingTemplate} onSave={handleSave} onCancel={() => {
            setIsPanelOpen(false);
            setEditingTemplate(null);
        }}/>
      </Panel>

      <Dialog hidden={!isDeleteDialogVisible} onDismiss={() => setIsDeleteDialogVisible(false)} dialogContentProps={{
            type: DialogType.normal,
            title: strings.TemplateSettingsDeleteTitle,
            subText: strings.TemplateSettingsDeleteMessage.replace("{0}", templateToDelete?.name || ""),
        }}>
        <DialogFooter>
          <PrimaryButton onClick={confirmDeleteAction} text={strings.Delete} styles={{
            root: { backgroundColor: "#d13438", borderColor: "#d13438" },
        }}/>
          <DefaultButton onClick={() => setIsDeleteDialogVisible(false)} text={strings.Cancel}/>
        </DialogFooter>
      </Dialog>
    </Stack>);
};
