import * as React from "react";
import { Stack, Text, PrimaryButton, DefaultButton, DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, Panel, PanelType, TextField, Dropdown, IDropdownOption, Toggle, IconButton, Icon, MessageBar, MessageBarType, Spinner, SpinnerSize, ProgressIndicator, Separator, } from "@fluentui/react";
import styles from "./ServiceCatalogBuilder.module.scss";
import { IServiceCatalogItem, IServiceCatalogCategory, IServiceCatalogItemInput, IServiceCatalogCategoryInput, IFormFieldDefinition, TicketPriority, IServiceCatalogItemConfig, IServiceCatalogCategoryConfig, IServiceCatalogApprovalProfile, IServiceCatalogApprovalProfileInput, SupportedCurrencies, } from "../../../data/models";
import { useAppContext } from "../../../state/AppContext";
import { ColorPickerField, IconPickerDialog, getSafeIconName, } from "../../../components/common";
import { FormFieldEditorDialog } from "./components/FormFieldEditorDialog";
import { CategoryEditorPanel } from "./components/CategoryEditorPanel";
import { ApprovalProfilePanel } from "./components/ApprovalProfilePanel";
import * as strings from "SupportHubWebPartStrings";
import { ItemPreviewPanel } from "./components/ItemPreviewPanel";
interface ILocalizedDescription {
    locale: string;
    text: string;
}
interface IItemDraft {
    name: string;
    shortDescription?: string;
    category: string;
    subcategory?: string;
    description: string;
    descriptions: ILocalizedDescription[];
    iconName?: string;
    color?: string;
    defaultPriority: TicketPriority;
    defaultAssignmentGroupId?: string;
    estimatedDeliveryDays?: number;
    isActive: boolean;
    status?: "draft" | "published" | "archived";
    version?: number;
    featured?: boolean;
    tags?: string[];
    requiresApproval?: boolean;
    approvalGroupId?: string;
    approvalProfileId?: string;
    approvalFlowUrl?: string;
    approvalFlowMode?: "single" | "multi";
    approvalFlowUrls?: string[];
    allowAttachments?: boolean;
    allowMultiple?: boolean;
    slaLabel?: string;
    isTemplate?: boolean;
    templateCategory?: string;
    price?: number;
    cost?: number;
    currency?: string;
    isBundle?: boolean;
    bundledItems?: string[];
    deliveryTime?: string;
    formFields: IFormFieldDefinition[];
}
interface IApprovalProfileDraft {
    name: string;
    description?: string;
    isActive: boolean;
    approvalGroupId?: string;
    approvalFlowMode?: "single" | "multi";
    approvalFlowUrls?: string[];
}
interface ICategoryDraft {
    name: string;
    description: string;
    descriptions: ILocalizedDescription[];
    iconName?: string;
    color?: string;
    sortOrder: number;
    parentCategoryId?: string;
    isActive: boolean;
}
const getIconPreviewStyle = (color?: string): React.CSSProperties => ({
    backgroundColor: color ? `${color}22` : "#f3f2f1",
    color: color || "#0078d4",
});
export const ServiceCatalogBuilder: React.FC = () => {
    const safeIconName = React.useCallback((iconName?: string) => getSafeIconName(iconName, "CubeShape"), []);
    const { state } = useAppContext();
    const { dataProvider, assignmentGroups } = state;
    const [items, setItems] = React.useState<IServiceCatalogItem[]>([]);
    const [categories, setCategories] = React.useState<IServiceCatalogCategory[]>([]);
    const [approvalProfiles, setApprovalProfiles] = React.useState<IServiceCatalogApprovalProfile[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [isItemPanelOpen, setIsItemPanelOpen] = React.useState(false);
    const [editingItem, setEditingItem] = React.useState<IServiceCatalogItem | null>(null);
    const [itemStep, setItemStep] = React.useState(0);
    const [isSavingItem, setIsSavingItem] = React.useState(false);
    const [isFieldDialogOpen, setIsFieldDialogOpen] = React.useState(false);
    const [editingFieldIndex, setEditingFieldIndex] = React.useState<number | null>(null);
    const [fieldDraft, setFieldDraft] = React.useState<IFormFieldDefinition>({
        name: "",
        label: "",
        type: "text",
        required: false,
        options: [],
        defaultValue: "",
        helpText: "",
        placeholder: "",
        showWhenField: "",
        showWhenValue: "",
    });
    const [isCategoryPanelOpen, setIsCategoryPanelOpen] = React.useState(false);
    const [editingCategory, setEditingCategory] = React.useState<IServiceCatalogCategory | null>(null);
    const [isSavingCategory, setIsSavingCategory] = React.useState(false);
    const [isProfilePanelOpen, setIsProfilePanelOpen] = React.useState(false);
    const [editingProfile, setEditingProfile] = React.useState<IServiceCatalogApprovalProfile | null>(null);
    const [isSavingProfile, setIsSavingProfile] = React.useState(false);
    const [isPreviewPanelOpen, setIsPreviewPanelOpen] = React.useState(false);
    const [previewItem, setPreviewItem] = React.useState<IServiceCatalogItem | null>(null);
    const [isTestingFlow, setIsTestingFlow] = React.useState(false);
    const [flowTestMessage, setFlowTestMessage] = React.useState<{
        type: MessageBarType;
        text: React.ReactNode;
    } | null>(null);
    const [itemDraft, setItemDraft] = React.useState<IItemDraft>({
        name: "",
        shortDescription: "",
        category: "",
        subcategory: "",
        description: "",
        descriptions: [],
        iconName: "CubeShape",
        color: "#0078d4",
        defaultPriority: TicketPriority.Medium,
        defaultAssignmentGroupId: "",
        estimatedDeliveryDays: 3,
        isActive: true,
        status: "draft",
        version: 1,
        featured: false,
        tags: [],
        requiresApproval: false,
        approvalGroupId: "",
        approvalProfileId: "",
        approvalFlowUrl: "",
        approvalFlowMode: "single",
        approvalFlowUrls: [],
        allowAttachments: true,
        allowMultiple: false,
        slaLabel: "",
        isTemplate: false,
        templateCategory: "",
        price: 0,
        cost: 0,
        currency: "SEK",
        isBundle: false,
        bundledItems: [],
        deliveryTime: "",
        formFields: [],
    });
    const [profileDraft, setProfileDraft] = React.useState<IApprovalProfileDraft>({
        name: "",
        description: "",
        isActive: true,
        approvalGroupId: "",
        approvalFlowMode: "single",
        approvalFlowUrls: [],
    });
    const [categoryDraft, setCategoryDraft] = React.useState<ICategoryDraft>({
        name: "",
        description: "",
        descriptions: [],
        iconName: "Tag",
        color: "#0078d4",
        sortOrder: 1,
        parentCategoryId: "",
        isActive: true,
    });
    React.useEffect(() => {
        loadData();
    }, [dataProvider]);
    const loadData = async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        setError(null);
        try {
            const [itemsResult, categoriesResult, profilesResult] = await Promise.all([
                dataProvider.getServiceCatalogItems(),
                dataProvider.getServiceCatalogCategories(),
                dataProvider.getServiceCatalogApprovalProfiles(),
            ]);
            if (itemsResult.success && itemsResult.data) {
                setItems(itemsResult.data);
            }
            if (categoriesResult.success && categoriesResult.data) {
                setCategories(categoriesResult.data);
            }
            if (profilesResult.success && profilesResult.data) {
                setApprovalProfiles(profilesResult.data);
            }
        }
        catch (err) {
            setError(strings.ServiceCatalogLoadError);
        }
        finally {
            setIsLoading(false);
        }
    };
    const resetItemDraft = () => {
        setItemDraft({
            name: "",
            shortDescription: "",
            category: "",
            subcategory: "",
            description: "",
            descriptions: [],
            iconName: "CubeShape",
            color: "#0078d4",
            defaultPriority: TicketPriority.Medium,
            defaultAssignmentGroupId: "",
            estimatedDeliveryDays: 3,
            isActive: true,
            status: "draft",
            version: 1,
            featured: false,
            tags: [],
            requiresApproval: false,
            approvalGroupId: "",
            approvalProfileId: "",
            approvalFlowUrl: "",
            approvalFlowMode: "single",
            approvalFlowUrls: [],
            allowAttachments: true,
            allowMultiple: false,
            slaLabel: "",
            isTemplate: false,
            templateCategory: "",
            price: 0,
            cost: 0,
            currency: "SEK",
            isBundle: false,
            bundledItems: [],
            deliveryTime: "",
            formFields: [],
        });
    };
    const resetCategoryDraft = () => {
        setCategoryDraft({
            name: "",
            description: "",
            descriptions: [],
            iconName: "Tag",
            color: "#0078d4",
            sortOrder: categories.length + 1,
            parentCategoryId: "",
            isActive: true,
        });
    };
    const openNewItem = () => {
        setEditingItem(null);
        setItemStep(0);
        resetItemDraft();
        setIsItemPanelOpen(true);
    };
    const openEditItem = (item: IServiceCatalogItem) => {
        setEditingItem(item);
        setItemStep(0);
        setItemDraft({
            name: item.name,
            shortDescription: item.shortDescription || "",
            category: item.category || "",
            subcategory: item.subcategory || "",
            description: item.description || "",
            descriptions: mapDescriptionsToArray(item.descriptions),
            iconName: item.iconName || "CubeShape",
            color: item.color || "#0078d4",
            defaultPriority: item.defaultPriority || TicketPriority.Medium,
            defaultAssignmentGroupId: item.defaultAssignmentGroupId || "",
            estimatedDeliveryDays: item.estimatedDeliveryDays || 0,
            isActive: item.isActive !== false,
            status: item.status || "draft",
            version: item.version || 1,
            featured: item.featured || false,
            tags: item.tags || [],
            requiresApproval: item.requiresApproval || false,
            approvalGroupId: item.approvalGroupId || "",
            approvalProfileId: item.approvalProfileId || "",
            approvalFlowUrl: item.approvalFlowUrl || "",
            approvalFlowMode: item.approvalFlowMode || "single",
            approvalFlowUrls: item.approvalFlowUrls ||
                (item.approvalFlowUrl ? [item.approvalFlowUrl] : []),
            allowAttachments: item.allowAttachments ?? true,
            allowMultiple: item.allowMultiple ?? false,
            slaLabel: item.slaLabel || "",
            isTemplate: item.isTemplate || false,
            templateCategory: item.templateCategory || "",
            price: item.price || 0,
            cost: item.cost || 0,
            currency: item.currency || "SEK",
            isBundle: item.isBundle || false,
            bundledItems: item.bundledItems || [],
            deliveryTime: item.deliveryTime || "",
            formFields: deriveFormFields(item.formSchema),
        });
        setIsItemPanelOpen(true);
    };
    const openPreviewItem = (item: IServiceCatalogItem) => {
        setPreviewItem(item);
        setIsPreviewPanelOpen(true);
    };
    const applyTemplate = (templateId: string) => {
        if (!templateId) {
            resetItemDraft();
            return;
        }
        const template = items.find((item) => item.id === templateId);
        if (!template)
            return;
        setEditingItem(null);
        setItemDraft({
            name: `${template.name} (New)`,
            shortDescription: template.shortDescription || "",
            category: template.category || "",
            subcategory: template.subcategory || "",
            description: template.description || "",
            descriptions: mapDescriptionsToArray(template.descriptions),
            iconName: template.iconName || "CubeShape",
            color: template.color || "#0078d4",
            defaultPriority: template.defaultPriority || TicketPriority.Medium,
            defaultAssignmentGroupId: template.defaultAssignmentGroupId || "",
            estimatedDeliveryDays: template.estimatedDeliveryDays || 0,
            isActive: true,
            status: "draft",
            version: 1,
            featured: template.featured || false,
            tags: template.tags || [],
            requiresApproval: template.requiresApproval || false,
            approvalGroupId: template.approvalGroupId || "",
            approvalProfileId: template.approvalProfileId || "",
            approvalFlowUrl: template.approvalFlowUrl || "",
            approvalFlowMode: template.approvalFlowMode || "single",
            approvalFlowUrls: template.approvalFlowUrls ||
                (template.approvalFlowUrl ? [template.approvalFlowUrl] : []),
            allowAttachments: template.allowAttachments ?? true,
            allowMultiple: template.allowMultiple ?? false,
            slaLabel: template.slaLabel || "",
            isTemplate: false,
            templateCategory: template.templateCategory || "",
            price: template.price || 0,
            cost: template.cost || 0,
            currency: template.currency || "SEK",
            isBundle: template.isBundle || false,
            bundledItems: template.bundledItems || [],
            deliveryTime: template.deliveryTime || "",
            formFields: deriveFormFields(template.formSchema),
        });
    };
    const resetProfileDraft = (overrides?: Partial<IApprovalProfileDraft>) => {
        setProfileDraft({
            name: "",
            description: "",
            isActive: true,
            approvalGroupId: "",
            approvalFlowMode: "single",
            approvalFlowUrls: [],
            ...overrides,
        });
    };
    const openNewProfile = (prefillFromItem?: boolean) => {
        setEditingProfile(null);
        if (prefillFromItem) {
            resetProfileDraft({
                name: itemDraft.name ? `${itemDraft.name} Approval` : "",
                description: itemDraft.shortDescription || itemDraft.description || "",
                approvalGroupId: itemDraft.approvalGroupId || "",
                approvalFlowMode: itemDraft.approvalFlowMode || "single",
                approvalFlowUrls: normalizeApprovalUrls(itemDraft),
            });
        }
        else {
            resetProfileDraft();
        }
        setIsProfilePanelOpen(true);
    };
    const openEditProfile = (profile: IServiceCatalogApprovalProfile) => {
        setEditingProfile(profile);
        resetProfileDraft({
            name: profile.name,
            description: profile.description || "",
            isActive: profile.isActive !== false,
            approvalGroupId: profile.approvalGroupId || "",
            approvalFlowMode: profile.approvalFlowMode || "single",
            approvalFlowUrls: profile.approvalFlowUrls || [],
        });
        setIsProfilePanelOpen(true);
    };
    const handleSaveProfile = async () => {
        if (!dataProvider)
            return;
        if (!profileDraft.name) {
            setError("Profile name is required.");
            return;
        }
        const urls = normalizeApprovalUrls(profileDraft);
        const invalidUrls = urls.filter((url) => !isValidFlowUrl(url));
        if (urls.length === 0) {
            setError("Add at least one approval flow URL for the profile.");
            return;
        }
        if (invalidUrls.length > 0) {
            setError("One or more approval flow URLs are invalid.");
            return;
        }
        setIsSavingProfile(true);
        setError(null);
        const input: IServiceCatalogApprovalProfileInput = {
            name: profileDraft.name,
            description: profileDraft.description,
            isActive: profileDraft.isActive,
            approvalGroupId: profileDraft.approvalGroupId || undefined,
            approvalFlowMode: profileDraft.approvalFlowMode || "single",
            approvalFlowUrls: urls,
        };
        try {
            const result = editingProfile
                ? await dataProvider.updateServiceCatalogApprovalProfile({
                    ...editingProfile,
                    ...input,
                })
                : await dataProvider.createServiceCatalogApprovalProfile(input);
            if (!result.success) {
                throw new Error(result.error?.message || "Failed to save profile.");
            }
            setIsProfilePanelOpen(false);
            await loadData();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save profile.");
        }
        finally {
            setIsSavingProfile(false);
        }
    };
    const handleDeleteProfile = async (id: string) => {
        if (!dataProvider)
            return;
        if (!confirm("Delete this approval profile?")) {
            return;
        }
        const result = await dataProvider.deleteServiceCatalogApprovalProfile(id);
        if (!result.success) {
            setError(result.error?.message || "Failed to delete profile.");
            return;
        }
        await loadData();
    };
    const applyApprovalProfile = (profileId: string) => {
        if (!profileId) {
            setItemDraft((prev) => ({
                ...prev,
                approvalProfileId: "",
            }));
            return;
        }
        const profile = approvalProfiles.find((item) => item.id === profileId);
        if (!profile)
            return;
        const urls = profile.approvalFlowUrls || [];
        setItemDraft((prev) => ({
            ...prev,
            approvalProfileId: profile.id,
            requiresApproval: true,
            approvalGroupId: profile.approvalGroupId || prev.approvalGroupId || "",
            approvalFlowMode: profile.approvalFlowMode || "single",
            approvalFlowUrls: urls,
            approvalFlowUrl: urls[0] || prev.approvalFlowUrl || "",
        }));
    };
    const openFieldEditor = (index?: number) => {
        setError(null);
        if (index === undefined) {
            setEditingFieldIndex(null);
            setFieldDraft({
                name: "",
                label: "",
                type: "text",
                required: false,
                options: [],
                defaultValue: "",
                helpText: "",
                placeholder: "",
                showWhenField: "",
                showWhenValue: "",
            });
        }
        else {
            const field = itemDraft.formFields[index];
            setEditingFieldIndex(index);
            setFieldDraft({
                ...field,
                options: field.options ?? [],
                defaultValue: field.defaultValue ?? "",
                helpText: field.helpText ?? "",
                placeholder: field.placeholder ?? "",
                showWhenField: field.showWhenField ?? "",
                showWhenValue: field.showWhenValue ?? "",
            });
        }
        setIsFieldDialogOpen(true);
    };
    const saveFieldDraft = () => {
        if (!fieldDraft.name.trim()) {
            setError("Field name is required.");
            return;
        }
        const normalizedName = fieldDraft.name.trim();
        const normalizedLabel = fieldDraft.label.trim() || normalizedName;
        const exists = itemDraft.formFields.some((f, idx) => f.name.toLowerCase() === normalizedName.toLowerCase() &&
            idx !== editingFieldIndex);
        if (exists) {
            setError("Field name must be unique.");
            return;
        }
        setError(null);
        const nextFields = [...itemDraft.formFields];
        const newField: IFormFieldDefinition = {
            ...fieldDraft,
            name: normalizedName,
            label: normalizedLabel,
            options: fieldDraft.type === "dropdown"
                ? (fieldDraft.options || []).map((opt) => opt.trim()).filter(Boolean)
                : undefined,
            showWhenField: fieldDraft.showWhenField || undefined,
            showWhenValue: fieldDraft.showWhenValue || undefined,
        };
        if (editingFieldIndex === null || editingFieldIndex === undefined) {
            nextFields.push(newField);
        }
        else {
            nextFields[editingFieldIndex] = newField;
        }
        setItemDraft((prev) => ({ ...prev, formFields: nextFields }));
        setIsFieldDialogOpen(false);
    };
    const moveField = (index: number, direction: "up" | "down") => {
        const nextFields = [...itemDraft.formFields];
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= nextFields.length) {
            return;
        }
        const temp = nextFields[index];
        nextFields[index] = nextFields[targetIndex];
        nextFields[targetIndex] = temp;
        setItemDraft((prev) => ({ ...prev, formFields: nextFields }));
    };
    const duplicateField = (index: number) => {
        const source = itemDraft.formFields[index];
        const baseName = source.name ? `${source.name}Copy` : "fieldCopy";
        let candidate = baseName;
        let suffix = 1;
        while (itemDraft.formFields.some((field) => field.name.toLowerCase() === candidate.toLowerCase())) {
            candidate = `${baseName}${suffix}`;
            suffix += 1;
        }
        const copy: IFormFieldDefinition = {
            ...source,
            name: candidate,
            label: source.label ? `${source.label} (Copy)` : candidate,
        };
        const nextFields = [...itemDraft.formFields];
        nextFields.splice(index + 1, 0, copy);
        setItemDraft((prev) => ({ ...prev, formFields: nextFields }));
    };
    const openNewCategory = () => {
        setEditingCategory(null);
        resetCategoryDraft();
        setIsCategoryPanelOpen(true);
    };
    const openEditCategory = (category: IServiceCatalogCategory) => {
        setEditingCategory(category);
        setCategoryDraft({
            name: category.name,
            description: category.description || "",
            descriptions: mapDescriptionsToArray(category.descriptions),
            iconName: category.iconName || "Tag",
            color: category.color || "#0078d4",
            sortOrder: category.sortOrder || 1,
            parentCategoryId: category.parentCategoryId || "",
            isActive: category.isActive !== false,
        });
        setIsCategoryPanelOpen(true);
    };
    const mapDescriptionsToArray = (descriptions?: Record<string, string>): ILocalizedDescription[] => {
        if (!descriptions) {
            return [];
        }
        return Object.entries(descriptions).map(([locale, text]) => ({
            locale,
            text,
        }));
    };
    const mapDescriptionsToRecord = (descriptions: ILocalizedDescription[]): Record<string, string> | undefined => {
        const record: Record<string, string> = {};
        descriptions.forEach((entry) => {
            if (entry.locale && entry.text) {
                record[entry.locale] = entry.text;
            }
        });
        return Object.keys(record).length > 0 ? record : undefined;
    };
    const deriveFormFields = (formSchema?: string): IFormFieldDefinition[] => {
        if (!formSchema) {
            return [];
        }
        try {
            const schema = JSON.parse(formSchema) as {
                properties?: Record<string, {
                    title?: string;
                    type?: string;
                    enum?: string[];
                    format?: string;
                    description?: string;
                    default?: string;
                    ["x-placeholder"]?: string;
                    ["x-visibleWhen"]?: {
                        field?: string;
                        equals?: string;
                    };
                }>;
                required?: string[];
            };
            const required = new Set(schema.required || []);
            return Object.entries(schema.properties || {}).map(([name, def]) => {
                const type = def.format === "user"
                    ? "user"
                    : def.enum
                        ? "dropdown"
                        : def.type === "boolean"
                            ? "checkbox"
                            : def.type === "number"
                                ? "number"
                                : def.format === "date"
                                    ? "date"
                                    : def.format === "textarea"
                                        ? "textarea"
                                        : "text";
                return {
                    name,
                    label: def.title || name,
                    type,
                    required: required.has(name),
                    options: def.enum,
                    defaultValue: def.default,
                    helpText: def.description,
                    placeholder: def["x-placeholder"],
                    showWhenField: def["x-visibleWhen"]?.field,
                    showWhenValue: def["x-visibleWhen"]?.equals,
                } as IFormFieldDefinition;
            });
        }
        catch {
            return [];
        }
    };
    const buildFormSchema = (fields: IFormFieldDefinition[]): Record<string, unknown> => {
        const properties: Record<string, unknown> = {};
        const required: string[] = [];
        fields.forEach((field) => {
            if (!field.name) {
                return;
            }
            const title = field.label || field.name;
            if (field.required) {
                required.push(field.name);
            }
            if (field.type === "dropdown") {
                properties[field.name] = {
                    type: "string",
                    title,
                    enum: field.options || [],
                    description: field.helpText || undefined,
                    default: field.defaultValue || undefined,
                    "x-placeholder": field.placeholder || undefined,
                    "x-visibleWhen": field.showWhenField
                        ? { field: field.showWhenField, equals: field.showWhenValue }
                        : undefined,
                };
            }
            else if (field.type === "number") {
                properties[field.name] = {
                    type: "number",
                    title,
                    description: field.helpText || undefined,
                    default: field.defaultValue || undefined,
                    "x-placeholder": field.placeholder || undefined,
                    "x-visibleWhen": field.showWhenField
                        ? { field: field.showWhenField, equals: field.showWhenValue }
                        : undefined,
                };
            }
            else if (field.type === "user") {
                properties[field.name] = {
                    type: "string",
                    title,
                    format: "user",
                    description: field.helpText || undefined,
                    default: field.defaultValue || undefined,
                    "x-placeholder": field.placeholder || undefined,
                    "x-visibleWhen": field.showWhenField
                        ? { field: field.showWhenField, equals: field.showWhenValue }
                        : undefined,
                };
            }
            else if (field.type === "checkbox") {
                properties[field.name] = {
                    type: "boolean",
                    title,
                    description: field.helpText || undefined,
                    default: field.defaultValue || undefined,
                    "x-placeholder": field.placeholder || undefined,
                    "x-visibleWhen": field.showWhenField
                        ? { field: field.showWhenField, equals: field.showWhenValue }
                        : undefined,
                };
            }
            else if (field.type === "date") {
                properties[field.name] = {
                    type: "string",
                    title,
                    format: "date",
                    description: field.helpText || undefined,
                    default: field.defaultValue || undefined,
                    "x-placeholder": field.placeholder || undefined,
                    "x-visibleWhen": field.showWhenField
                        ? { field: field.showWhenField, equals: field.showWhenValue }
                        : undefined,
                };
            }
            else if (field.type === "textarea") {
                properties[field.name] = {
                    type: "string",
                    title,
                    format: "textarea",
                    description: field.helpText || undefined,
                    default: field.defaultValue || undefined,
                    "x-placeholder": field.placeholder || undefined,
                    "x-visibleWhen": field.showWhenField
                        ? { field: field.showWhenField, equals: field.showWhenValue }
                        : undefined,
                };
            }
            else {
                properties[field.name] = {
                    type: "string",
                    title,
                    description: field.helpText || undefined,
                    default: field.defaultValue || undefined,
                    "x-placeholder": field.placeholder || undefined,
                    "x-visibleWhen": field.showWhenField
                        ? { field: field.showWhenField, equals: field.showWhenValue }
                        : undefined,
                };
            }
        });
        return {
            type: "object",
            properties,
            required: required.length > 0 ? required : undefined,
        };
    };
    const normalizeApprovalUrls = (draft: {
        approvalFlowUrls?: string[];
        approvalFlowUrl?: string;
    }): string[] => {
        const urls = (draft.approvalFlowUrls || [])
            .map((url) => url.trim())
            .filter(Boolean);
        if (urls.length > 0) {
            return Array.from(new Set(urls));
        }
        return draft.approvalFlowUrl ? [draft.approvalFlowUrl.trim()] : [];
    };
    const isValidFlowUrl = (value: string): boolean => {
        try {
            const parsed = new URL(value);
            return parsed.protocol === "https:";
        }
        catch {
            return false;
        }
    };
    const handleSaveItem = async () => {
        if (!dataProvider)
            return;
        if (!itemDraft.name || !itemDraft.category) {
            setError("Item name and category are required.");
            return;
        }
        const approvalUrls = normalizeApprovalUrls(itemDraft);
        const invalidUrls = approvalUrls.filter((url) => !isValidFlowUrl(url));
        if (itemDraft.requiresApproval) {
            if (approvalUrls.length === 0) {
                setError("Approval is enabled but no flow URL is configured.");
                return;
            }
            if (invalidUrls.length > 0) {
                setError("One or more approval flow URLs are invalid.");
                return;
            }
        }
        setIsSavingItem(true);
        setError(null);
        const descriptions = mapDescriptionsToRecord(itemDraft.descriptions);
        const formSchemaObj = buildFormSchema(itemDraft.formFields);
        const formSchema = JSON.stringify(formSchemaObj);
        const config: IServiceCatalogItemConfig = {
            description: itemDraft.description,
            shortDescription: itemDraft.shortDescription,
            descriptions,
            category: itemDraft.category,
            subcategory: itemDraft.subcategory,
            iconName: itemDraft.iconName,
            color: itemDraft.color,
            defaultPriority: itemDraft.defaultPriority,
            defaultAssignmentGroupId: itemDraft.defaultAssignmentGroupId,
            estimatedDeliveryDays: itemDraft.estimatedDeliveryDays,
            isActive: itemDraft.isActive,
            status: itemDraft.status,
            version: itemDraft.version,
            featured: itemDraft.featured,
            tags: itemDraft.tags,
            requiresApproval: itemDraft.requiresApproval,
            approvalGroupId: itemDraft.approvalGroupId,
            approvalProfileId: itemDraft.approvalProfileId,
            approvalFlowUrl: itemDraft.approvalFlowUrl,
            approvalFlowMode: itemDraft.approvalFlowMode,
            approvalFlowUrls: itemDraft.approvalFlowUrls,
            allowAttachments: itemDraft.allowAttachments,
            allowMultiple: itemDraft.allowMultiple,
            slaLabel: itemDraft.slaLabel,
            isTemplate: itemDraft.isTemplate,
            templateCategory: itemDraft.templateCategory,
            price: itemDraft.price,
            cost: itemDraft.cost,
            currency: itemDraft.currency,
            isBundle: itemDraft.isBundle,
            bundledItems: itemDraft.bundledItems,
            deliveryTime: itemDraft.deliveryTime,
            formSchema: formSchemaObj,
        };
        const input: IServiceCatalogItemInput = {
            name: itemDraft.name,
            description: itemDraft.description,
            shortDescription: itemDraft.shortDescription,
            descriptions,
            category: itemDraft.category,
            subcategory: itemDraft.subcategory,
            iconName: itemDraft.iconName,
            color: itemDraft.color,
            defaultPriority: itemDraft.defaultPriority,
            defaultAssignmentGroupId: itemDraft.defaultAssignmentGroupId,
            estimatedDeliveryDays: itemDraft.estimatedDeliveryDays,
            isActive: itemDraft.isActive,
            status: itemDraft.status,
            version: itemDraft.version,
            featured: itemDraft.featured,
            tags: itemDraft.tags,
            requiresApproval: itemDraft.requiresApproval,
            approvalGroupId: itemDraft.approvalGroupId,
            approvalProfileId: itemDraft.approvalProfileId,
            approvalFlowUrl: itemDraft.approvalFlowUrl,
            approvalFlowMode: itemDraft.approvalFlowMode,
            approvalFlowUrls: itemDraft.approvalFlowUrls,
            allowAttachments: itemDraft.allowAttachments,
            allowMultiple: itemDraft.allowMultiple,
            slaLabel: itemDraft.slaLabel,
            isTemplate: itemDraft.isTemplate,
            templateCategory: itemDraft.templateCategory,
            price: itemDraft.price,
            cost: itemDraft.cost,
            currency: itemDraft.currency,
            isBundle: itemDraft.isBundle,
            bundledItems: itemDraft.bundledItems,
            requestCount: editingItem?.requestCount || 0,
            formSchema,
            deliveryTime: itemDraft.deliveryTime,
            config,
        };
        try {
            const result = editingItem
                ? await dataProvider.updateServiceCatalogItem({
                    ...input,
                    id: editingItem.id,
                    createdOn: editingItem.createdOn || new Date().toISOString(),
                    modifiedOn: new Date().toISOString(),
                })
                : await dataProvider.createServiceCatalogItem(input);
            if (!result.success) {
                throw new Error(result.error?.message || "Failed to save item.");
            }
            setIsItemPanelOpen(false);
            await loadData();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save item.");
        }
        finally {
            setIsSavingItem(false);
        }
    };
    const handleDeleteItem = async (id: string) => {
        if (!dataProvider)
            return;
        if (!confirm("Delete this catalog item?")) {
            return;
        }
        const result = await dataProvider.deleteServiceCatalogItem(id);
        if (!result.success) {
            setError(result.error?.message || "Failed to delete item.");
            return;
        }
        await loadData();
    };
    const handleQuickStatus = async (item: IServiceCatalogItem, status: "draft" | "published" | "archived") => {
        if (!dataProvider)
            return;
        const result = await dataProvider.updateServiceCatalogItem({
            ...item,
            status,
            isActive: status === "published",
            modifiedOn: new Date().toISOString(),
        });
        if (!result.success) {
            setError(result.error?.message || "Failed to update status.");
            return;
        }
        await loadData();
    };
    const handleSaveCategory = async () => {
        if (!dataProvider)
            return;
        if (!categoryDraft.name) {
            setError("Category name is required.");
            return;
        }
        setIsSavingCategory(true);
        setError(null);
        const descriptions = mapDescriptionsToRecord(categoryDraft.descriptions);
        const config: IServiceCatalogCategoryConfig = {
            description: categoryDraft.description,
            descriptions,
            iconName: categoryDraft.iconName,
            color: categoryDraft.color,
            sortOrder: categoryDraft.sortOrder,
            parentCategoryId: categoryDraft.parentCategoryId,
            isActive: categoryDraft.isActive,
        };
        const input: IServiceCatalogCategoryInput = {
            name: categoryDraft.name,
            description: categoryDraft.description,
            descriptions,
            iconName: categoryDraft.iconName,
            color: categoryDraft.color,
            sortOrder: categoryDraft.sortOrder,
            parentCategoryId: categoryDraft.parentCategoryId,
            isActive: categoryDraft.isActive,
            config,
        };
        try {
            const result = editingCategory
                ? await dataProvider.updateServiceCatalogCategory({
                    ...input,
                    id: editingCategory.id,
                    createdOn: editingCategory.createdOn || new Date().toISOString(),
                    modifiedOn: new Date().toISOString(),
                })
                : await dataProvider.createServiceCatalogCategory(input);
            if (!result.success) {
                throw new Error(result.error?.message || "Failed to save category.");
            }
            setIsCategoryPanelOpen(false);
            await loadData();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save category.");
        }
        finally {
            setIsSavingCategory(false);
        }
    };
    const handleDeleteCategory = async (id: string) => {
        if (!dataProvider)
            return;
        if (!confirm("Delete this category?")) {
            return;
        }
        const result = await dataProvider.deleteServiceCatalogCategory(id);
        if (!result.success) {
            setError(result.error?.message || "Failed to delete category.");
            return;
        }
        await loadData();
    };
    const testApprovalFlows = async () => {
        const urls = normalizeApprovalUrls(itemDraft);
        if (urls.length === 0) {
            setFlowTestMessage({
                type: MessageBarType.warning,
                text: "Add at least one approval flow URL to test.",
            });
            return;
        }
        const invalidUrls = urls.filter((url) => !isValidFlowUrl(url));
        if (invalidUrls.length > 0) {
            setFlowTestMessage({
                type: MessageBarType.error,
                text: `Invalid flow URL(s): ${invalidUrls.join(", ")}`,
            });
            return;
        }
        setIsTestingFlow(true);
        setFlowTestMessage(null);
        try {
            const payload = {
                test: true,
                catalogItemName: itemDraft.name || "Sample Catalog Item",
                approvalMode: itemDraft.approvalFlowMode || "single",
                submittedOn: new Date().toISOString(),
            };
            const results = await Promise.all(urls.map(async (url) => {
                try {
                    const response = await fetch(url, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                    });
                    if (!response.ok) {
                        const errorText = await response.text();
                        return {
                            url,
                            success: false,
                            message: `HTTP ${response.status} ${errorText || ""}`.trim(),
                        };
                    }
                    return { url, success: true };
                }
                catch (err) {
                    return {
                        url,
                        success: false,
                        message: err instanceof Error ? err.message : "Unknown error",
                    };
                }
            }));
            const failures = results.filter((result) => !result.success);
            if (failures.length === 0) {
                setFlowTestMessage({
                    type: MessageBarType.success,
                    text: "All approval flows responded successfully.",
                });
            }
            else {
                setFlowTestMessage({
                    type: MessageBarType.error,
                    text: (<Stack tokens={{ childrenGap: 4 }}>
              <Text>Some approval flows failed:</Text>
              {failures.map((failure) => (<Text key={failure.url} className={styles.subtleText}>
                  {failure.url} — {failure.message || "Unknown error"}
                </Text>))}
            </Stack>),
                });
            }
        }
        catch (err) {
            setFlowTestMessage({
                type: MessageBarType.error,
                text: err instanceof Error ? err.message : "Flow test failed.",
            });
        }
        finally {
            setIsTestingFlow(false);
        }
    };
    const itemColumns: IColumn[] = [
        {
            key: "name",
            name: strings.Name,
            fieldName: "name",
            minWidth: 160,
            isResizable: true,
        },
        {
            key: "category",
            name: strings.Category,
            fieldName: "category",
            minWidth: 120,
        },
        {
            key: "status",
            name: strings.Status,
            minWidth: 90,
            onRender: (item: IServiceCatalogItem) => (<Text>{item.status || "draft"}</Text>),
        },
        {
            key: "status",
            name: strings.Active,
            minWidth: 60,
            onRender: (item: IServiceCatalogItem) => (<Text>{item.isActive ? strings.YesLabel : strings.NoLabel}</Text>),
        },
        {
            key: "template",
            name: strings.Template,
            minWidth: 80,
            onRender: (item: IServiceCatalogItem) => (<Text>{item.isTemplate ? strings.YesLabel : strings.NoLabel}</Text>),
        },
        {
            key: "actions",
            name: strings.Actions,
            minWidth: 120,
            onRender: (item: IServiceCatalogItem) => (<Stack horizontal tokens={{ childrenGap: 8 }}>
          <IconButton iconProps={{ iconName: "View" }} title={strings.Preview} onClick={() => openPreviewItem(item)}/>
          <IconButton iconProps={{ iconName: "Edit" }} title={strings.Edit} onClick={() => openEditItem(item)}/>
          {item.status !== "published" && (<IconButton iconProps={{ iconName: "Rocket" }} title={strings.Publish} onClick={() => handleQuickStatus(item, "published")}/>)}
          {item.status !== "archived" && (<IconButton iconProps={{ iconName: "Archive" }} title={strings.Archive} onClick={() => handleQuickStatus(item, "archived")}/>)}
          <IconButton iconProps={{ iconName: "Copy" }} title="Duplicate" onClick={() => {
                    setEditingItem(null);
                    setItemStep(0);
                    setItemDraft({
                        name: `${item.name} (Copy)`,
                        shortDescription: item.shortDescription || "",
                        category: item.category || "",
                        subcategory: item.subcategory || "",
                        description: item.description || "",
                        descriptions: mapDescriptionsToArray(item.descriptions),
                        iconName: item.iconName || "CubeShape",
                        color: item.color || "#0078d4",
                        defaultPriority: item.defaultPriority || TicketPriority.Medium,
                        defaultAssignmentGroupId: item.defaultAssignmentGroupId || "",
                        estimatedDeliveryDays: item.estimatedDeliveryDays || 0,
                        isActive: item.isActive !== false,
                        status: item.status || "draft",
                        version: item.version || 1,
                        featured: item.featured || false,
                        tags: item.tags || [],
                        requiresApproval: item.requiresApproval || false,
                        approvalGroupId: item.approvalGroupId || "",
                        approvalProfileId: item.approvalProfileId || "",
                        approvalFlowUrl: item.approvalFlowUrl || "",
                        approvalFlowMode: item.approvalFlowMode || "single",
                        approvalFlowUrls: item.approvalFlowUrls ||
                            (item.approvalFlowUrl ? [item.approvalFlowUrl] : []),
                        allowAttachments: item.allowAttachments ?? true,
                        allowMultiple: item.allowMultiple ?? false,
                        slaLabel: item.slaLabel || "",
                        isTemplate: item.isTemplate || false,
                        templateCategory: item.templateCategory || "",
                        price: item.price || 0,
                        cost: item.cost || 0,
                        currency: item.currency || "SEK",
                        isBundle: item.isBundle || false,
                        bundledItems: item.bundledItems || [],
                        deliveryTime: item.deliveryTime || "",
                        formFields: deriveFormFields(item.formSchema),
                    });
                    setIsItemPanelOpen(true);
                }}/>
          <IconButton iconProps={{ iconName: "Delete" }} title="Delete" styles={{ root: { color: "#a80000" } }} onClick={() => handleDeleteItem(item.id)}/>
        </Stack>),
        },
    ];
    const categoryColumns: IColumn[] = [
        {
            key: "name",
            name: strings.Name,
            fieldName: "name",
            minWidth: 160,
            isResizable: true,
        },
        {
            key: "sortOrder",
            name: strings.SortOrder,
            minWidth: 50,
            onRender: (item: IServiceCatalogCategory) => (<Text>{item.sortOrder}</Text>),
        },
        {
            key: "active",
            name: strings.Active,
            minWidth: 60,
            onRender: (item: IServiceCatalogCategory) => (<Text>{item.isActive ? strings.YesLabel : strings.NoLabel}</Text>),
        },
        {
            key: "actions",
            name: strings.Actions,
            minWidth: 120,
            onRender: (item: IServiceCatalogCategory) => (<Stack horizontal tokens={{ childrenGap: 8 }}>
          <IconButton iconProps={{ iconName: "Edit" }} title={strings.Edit} onClick={() => openEditCategory(item)}/>
          <IconButton iconProps={{ iconName: "Delete" }} title={strings.Delete} styles={{ root: { color: "#a80000" } }} onClick={() => handleDeleteCategory(item.id)}/>
        </Stack>),
        },
    ];
    const profileColumns: IColumn[] = [
        {
            key: "name",
            name: strings.Name,
            fieldName: "name",
            minWidth: 160,
            isResizable: true,
        },
        {
            key: "flowMode",
            name: strings.SCBPreviewFlowMode,
            minWidth: 120,
            onRender: (item: IServiceCatalogApprovalProfile) => (<Text>{item.approvalFlowMode || "single"}</Text>),
        },
        {
            key: "flows",
            name: strings.SCBPreviewFlowURLs,
            minWidth: 60,
            onRender: (item: IServiceCatalogApprovalProfile) => (<Text>{(item.approvalFlowUrls || []).length}</Text>),
        },
        {
            key: "group",
            name: strings.ApprovalGroup,
            minWidth: 140,
            onRender: (item: IServiceCatalogApprovalProfile) => (<Text>
          {item.approvalGroupId
                    ? assignmentGroupMap.get(item.approvalGroupId) ||
                        item.approvalGroupId
                    : strings.NoneLabel}
        </Text>),
        },
        {
            key: "active",
            name: strings.Active,
            minWidth: 70,
            onRender: (item: IServiceCatalogApprovalProfile) => (<Text>{item.isActive ? strings.YesLabel : strings.NoLabel}</Text>),
        },
        {
            key: "actions",
            name: strings.Actions,
            minWidth: 140,
            onRender: (item: IServiceCatalogApprovalProfile) => (<Stack horizontal tokens={{ childrenGap: 8 }}>
          <IconButton iconProps={{ iconName: "PlugConnected" }} title={strings.UseProfile} onClick={() => applyApprovalProfile(item.id)}/>
          <IconButton iconProps={{ iconName: "Edit" }} title={strings.Edit} onClick={() => openEditProfile(item)}/>
          <IconButton iconProps={{ iconName: "Delete" }} title={strings.Delete} styles={{ root: { color: "#a80000" } }} onClick={() => handleDeleteProfile(item.id)}/>
        </Stack>),
        },
    ];
    const priorityOptions: IDropdownOption[] = [
        { key: TicketPriority.Low, text: strings.PriorityLow },
        { key: TicketPriority.Medium, text: strings.PriorityMedium },
        { key: TicketPriority.High, text: strings.PriorityHigh },
        { key: TicketPriority.Critical, text: strings.PriorityCritical },
    ];
    const statusOptions: IDropdownOption[] = [
        { key: "draft", text: strings.StatusDraft },
        { key: "published", text: strings.StatusPublished },
        { key: "archived", text: strings.StatusArchived },
    ];
    const approvalModeOptions: IDropdownOption[] = [
        { key: "single", text: strings.ApprovalSingle },
        { key: "multi", text: strings.ApprovalMulti },
    ];
    const assignmentGroupOptions: IDropdownOption[] = [
        { key: "", text: strings.NoneLabel },
        ...assignmentGroups.map((group) => ({
            key: group.id,
            text: group.name,
        })),
    ];
    const assignmentGroupMap = React.useMemo(() => {
        const map = new Map<string, string>();
        assignmentGroups.forEach((group) => {
            map.set(group.id, group.name);
        });
        return map;
    }, [assignmentGroups]);
    const approvalProfileOptions: IDropdownOption[] = [
        { key: "", text: strings.NoneLabel },
        ...approvalProfiles
            .filter((profile) => profile.isActive !== false)
            .map((profile) => ({
            key: profile.id,
            text: profile.name,
        })),
    ];
    const fieldTypeOptions: IDropdownOption[] = [
        { key: "text", text: strings.FieldTypeText },
        { key: "textarea", text: strings.FieldTypeTextArea },
        { key: "dropdown", text: strings.FieldTypeDropdown },
        { key: "checkbox", text: strings.FieldTypeCheckbox },
        { key: "date", text: strings.FieldTypeDate },
        { key: "number", text: strings.FieldTypeNumber },
        { key: "user", text: strings.FieldTypeUser },
    ];
    const fieldTypeLabels: Record<IFormFieldDefinition["type"], string> = {
        text: strings.FieldTypeText,
        textarea: strings.FieldTypeTextArea,
        dropdown: strings.FieldTypeDropdown,
        checkbox: strings.FieldTypeCheckbox,
        date: strings.FieldTypeDate,
        number: strings.FieldTypeNumber,
        user: strings.FieldTypeUser,
    };
    const categoryOptions: IDropdownOption[] = categories.map((cat) => ({
        key: cat.name,
        text: cat.name,
    }));
    const templateOptions: IDropdownOption[] = [
        { key: "", text: strings.SCBStartFromScratch },
        ...items
            .filter((item) => item.isTemplate)
            .map((item) => ({
            key: item.id,
            text: item.name,
        })),
    ];
    const wizardSteps = [
        { key: "basics", label: strings.SCBWizardStepBasics, icon: "Edit" },
        {
            key: "localization",
            label: strings.SCBWizardStepLocalization,
            icon: "Globe",
        },
        { key: "form", label: strings.SCBWizardStepForm, icon: "BulletedList" },
        { key: "pricing", label: strings.SCBWizardStepPricing, icon: "Calculator" },
        { key: "review", label: strings.SCBWizardStepReview, icon: "CheckMark" },
    ];
    const schemaPreview = JSON.stringify(buildFormSchema(itemDraft.formFields), null, 2);
    const approvalUrls = normalizeApprovalUrls(itemDraft);
    const invalidApprovalUrls = approvalUrls.filter((url) => !isValidFlowUrl(url));
    const configPreview = JSON.stringify({
        description: itemDraft.description,
        shortDescription: itemDraft.shortDescription,
        descriptions: mapDescriptionsToRecord(itemDraft.descriptions),
        category: itemDraft.category,
        subcategory: itemDraft.subcategory,
        iconName: itemDraft.iconName,
        color: itemDraft.color,
        defaultPriority: itemDraft.defaultPriority,
        defaultAssignmentGroupId: itemDraft.defaultAssignmentGroupId,
        estimatedDeliveryDays: itemDraft.estimatedDeliveryDays,
        isActive: itemDraft.isActive,
        status: itemDraft.status,
        version: itemDraft.version,
        featured: itemDraft.featured,
        tags: itemDraft.tags,
        requiresApproval: itemDraft.requiresApproval,
        approvalGroupId: itemDraft.approvalGroupId,
        approvalProfileId: itemDraft.approvalProfileId,
        approvalFlowUrl: itemDraft.approvalFlowUrl,
        approvalFlowMode: itemDraft.approvalFlowMode,
        approvalFlowUrls: itemDraft.approvalFlowUrls,
        allowAttachments: itemDraft.allowAttachments,
        allowMultiple: itemDraft.allowMultiple,
        slaLabel: itemDraft.slaLabel,
        isTemplate: itemDraft.isTemplate,
        templateCategory: itemDraft.templateCategory,
        price: itemDraft.price,
        cost: itemDraft.cost,
        currency: itemDraft.currency,
        isBundle: itemDraft.isBundle,
        bundledItems: itemDraft.bundledItems,
        deliveryTime: itemDraft.deliveryTime,
        formSchema: JSON.parse(schemaPreview),
    }, null, 2);
    if (isLoading) {
        return (<Stack horizontalAlign="center" styles={{ root: { padding: 24 } }}>
        <Spinner size={SpinnerSize.large} label="Loading service catalog..."/>
      </Stack>);
    }
    return (<Stack tokens={{ childrenGap: 20 }}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
        <Text variant="large">{strings.ServiceCatalogBuilderTitle}</Text>
        <Stack horizontal tokens={{ childrenGap: 8 }}>
          <PrimaryButton text={strings.ServiceCatalogBuilderNewItem} iconProps={{ iconName: "Add" }} onClick={openNewItem}/>
          <DefaultButton text={strings.ServiceCatalogBuilderNewCategory} iconProps={{ iconName: "Tag" }} onClick={openNewCategory}/>
          <DefaultButton text={strings.ServiceCatalogBuilderNewProfile} iconProps={{ iconName: "Shield" }} onClick={() => openNewProfile()}/>
        </Stack>
      </Stack>

      {error && (<MessageBar messageBarType={MessageBarType.error} onDismiss={() => setError(null)}>
          {error}
        </MessageBar>)}

      <Stack tokens={{ childrenGap: 24 }}>
        
        <div className={styles.catalogSection}>
          <div className={styles.catalogSectionHeader}>
            <span className={styles.catalogSectionTitle}>
              {strings.ServiceCatalogBuilderItems}
            </span>
            <span className={styles.catalogSectionCount}>
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          </div>
          {items.length === 0 ? (<div className={styles.catalogEmptyState}>
              <div className={styles.catalogEmptyIcon}>
                <Icon iconName="CubeShape"/>
              </div>
              <div className={styles.catalogEmptyTitle}>No catalog items yet</div>
              <div className={styles.catalogEmptyText}>
                Create your first service catalog item to get started
              </div>
              <PrimaryButton text={strings.ServiceCatalogBuilderNewItem} iconProps={{ iconName: "Add" }} onClick={openNewItem}/>
            </div>) : (items.map((item) => (<div key={item.id} className={styles.itemRow} onClick={() => openEditItem(item)}>
                <div className={styles.itemRowIcon} style={getIconPreviewStyle(item.color)}>
                  <Icon iconName={safeIconName(item.iconName)}/>
                </div>
                <div className={styles.itemRowContent}>
                  <div className={styles.itemRowName}>
                    {item.name}
                    {item.isTemplate && (<span className={`${styles.itemBadge} ${styles.template}`}>
                        <Icon iconName="FileTemplate"/> Template
                      </span>)}
                  </div>
                  <div className={styles.itemRowMeta}>
                    <span className={styles.itemRowCategory}>
                      <Icon iconName="Tag"/>
                      {item.category || "Uncategorized"}
                    </span>
                    <span className={`${styles.itemStatusBadge} ${item.status === "published"
                ? styles.published
                : item.status === "archived"
                    ? styles.archived
                    : styles.draft}`}>
                      <Icon iconName={item.status === "published"
                ? "CheckMark"
                : item.status === "archived"
                    ? "Archive"
                    : "Edit"}/>
                      {item.status || "draft"}
                    </span>
                    <span className={`${styles.itemBadge} ${item.isActive ? styles.active : styles.inactive}`}>
                      {item.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
                <div className={styles.itemRowActions}>
                  <IconButton iconProps={{ iconName: "View" }} title={strings.Preview} className={styles.itemActionBtn} onClick={(e) => {
                e.stopPropagation();
                openPreviewItem(item);
            }}/>
                  <IconButton iconProps={{ iconName: "Edit" }} title={strings.Edit} className={styles.itemActionBtn} onClick={(e) => {
                e.stopPropagation();
                openEditItem(item);
            }}/>
                  {item.status !== "published" && (<IconButton iconProps={{ iconName: "Rocket" }} title={strings.Publish} className={`${styles.itemActionBtn} ${styles.success}`} onClick={(e) => {
                    e.stopPropagation();
                    handleQuickStatus(item, "published");
                }}/>)}
                  <IconButton iconProps={{ iconName: "Copy" }} title="Duplicate" className={styles.itemActionBtn} onClick={(e) => {
                e.stopPropagation();
                setEditingItem(null);
                setItemStep(0);
                setItemDraft({
                    name: `${item.name} (Copy)`,
                    shortDescription: item.shortDescription || "",
                    category: item.category || "",
                    subcategory: item.subcategory || "",
                    description: item.description || "",
                    descriptions: mapDescriptionsToArray(item.descriptions),
                    iconName: item.iconName || "CubeShape",
                    color: item.color || "#0078d4",
                    defaultPriority: item.defaultPriority || TicketPriority.Medium,
                    defaultAssignmentGroupId: item.defaultAssignmentGroupId || "",
                    estimatedDeliveryDays: item.estimatedDeliveryDays || 0,
                    isActive: item.isActive !== false,
                    status: "draft",
                    version: 1,
                    featured: item.featured || false,
                    tags: item.tags || [],
                    requiresApproval: item.requiresApproval || false,
                    approvalGroupId: item.approvalGroupId || "",
                    approvalProfileId: item.approvalProfileId || "",
                    approvalFlowUrl: item.approvalFlowUrl || "",
                    approvalFlowMode: item.approvalFlowMode || "single",
                    approvalFlowUrls: item.approvalFlowUrls ||
                        (item.approvalFlowUrl ? [item.approvalFlowUrl] : []),
                    allowAttachments: item.allowAttachments ?? true,
                    allowMultiple: item.allowMultiple ?? false,
                    slaLabel: item.slaLabel || "",
                    isTemplate: item.isTemplate || false,
                    templateCategory: item.templateCategory || "",
                    price: item.price || 0,
                    cost: item.cost || 0,
                    currency: item.currency || "SEK",
                    isBundle: item.isBundle || false,
                    bundledItems: item.bundledItems || [],
                    deliveryTime: item.deliveryTime || "",
                    formFields: deriveFormFields(item.formSchema),
                });
                setIsItemPanelOpen(true);
            }}/>
                  <IconButton iconProps={{ iconName: "Delete" }} title="Delete" className={`${styles.itemActionBtn} ${styles.danger}`} onClick={(e) => {
                e.stopPropagation();
                handleDeleteItem(item.id);
            }}/>
                </div>
              </div>)))}
        </div>

        
        <div className={styles.catalogSection}>
          <div className={styles.catalogSectionHeader}>
            <span className={styles.catalogSectionTitle}>
              {strings.ServiceCatalogBuilderCategories}
            </span>
            <span className={styles.catalogSectionCount}>
              {categories.length} {categories.length === 1 ? "category" : "categories"}
            </span>
          </div>
          {categories.length === 0 ? (<div className={styles.catalogEmptyState}>
              <div className={styles.catalogEmptyIcon}>
                <Icon iconName="FolderOpen"/>
              </div>
              <div className={styles.catalogEmptyTitle}>No categories yet</div>
              <div className={styles.catalogEmptyText}>
                Create categories to organize your catalog items
              </div>
              <PrimaryButton text={strings.ServiceCatalogBuilderNewCategory} iconProps={{ iconName: "Add" }} onClick={openNewCategory}/>
            </div>) : (categories.map((cat) => (<div key={cat.id} className={styles.categoryRow}>
                <div className={styles.categoryRowIcon} style={{
                backgroundColor: cat.color ? `${cat.color}22` : "#f3f2f1",
                color: cat.color || "#0078d4",
            }}>
                  <Icon iconName={safeIconName(cat.iconName)}/>
                </div>
                <div className={styles.categoryRowContent}>
                  <div className={styles.categoryRowName}>{cat.name}</div>
                  <div className={styles.categoryRowMeta}>
                    <span className={styles.categoryRowSortOrder}>
                      <Icon iconName="Sort"/>
                      Sort order: {cat.sortOrder}
                    </span>
                    <span className={`${styles.itemBadge} ${cat.isActive ? styles.active : styles.inactive}`}>
                      {cat.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
                <div className={styles.categoryRowActions}>
                  <IconButton iconProps={{ iconName: "Edit" }} title={strings.Edit} className={styles.itemActionBtn} onClick={() => openEditCategory(cat)}/>
                  <IconButton iconProps={{ iconName: "Delete" }} title={strings.Delete} className={`${styles.itemActionBtn} ${styles.danger}`} onClick={() => handleDeleteCategory(cat.id)}/>
                </div>
              </div>)))}
        </div>

        
        <div className={styles.catalogSection}>
          <div className={styles.catalogSectionHeader}>
            <span className={styles.catalogSectionTitle}>
              {strings.ServiceCatalogBuilderProfiles}
            </span>
            <span className={styles.catalogSectionCount}>
              {approvalProfiles.length}{" "}
              {approvalProfiles.length === 1 ? "profile" : "profiles"}
            </span>
          </div>
          {approvalProfiles.length === 0 ? (<div className={styles.catalogEmptyState}>
              <div className={styles.catalogEmptyIcon}>
                <Icon iconName="Shield"/>
              </div>
              <div className={styles.catalogEmptyTitle}>No approval profiles yet</div>
              <div className={styles.catalogEmptyText}>
                Create one to reuse flow settings across catalog items
              </div>
              <PrimaryButton text={strings.ServiceCatalogBuilderNewProfile} iconProps={{ iconName: "Add" }} onClick={() => openNewProfile()}/>
            </div>) : (approvalProfiles.map((profile) => (<div key={profile.id} className={styles.profileRow}>
                <div className={styles.profileRowIcon}>
                  <Icon iconName="Shield"/>
                </div>
                <div className={styles.profileRowContent}>
                  <div className={styles.profileRowName}>{profile.name}</div>
                  {profile.description && (<div className={styles.profileRowDescription}>
                      {profile.description}
                    </div>)}
                  <div className={styles.profileRowMeta}>
                    <span className={styles.profileRowBadge}>
                      <Icon iconName="Flow"/>
                      {profile.approvalFlowMode || "single"} flow
                    </span>
                    <span className={styles.profileRowBadge}>
                      <Icon iconName="Link"/>
                      {(profile.approvalFlowUrls || []).length} URL
                      {(profile.approvalFlowUrls || []).length !== 1 ? "s" : ""}
                    </span>
                    <span className={`${styles.itemBadge} ${profile.isActive ? styles.active : styles.inactive}`}>
                      {profile.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
                <div className={styles.profileRowActions}>
                  <IconButton iconProps={{ iconName: "Edit" }} title={strings.Edit} className={styles.itemActionBtn} onClick={() => openEditProfile(profile)}/>
                  <IconButton iconProps={{ iconName: "Delete" }} title={strings.Delete} className={`${styles.itemActionBtn} ${styles.danger}`} onClick={() => handleDeleteProfile(profile.id)}/>
                </div>
              </div>)))}
        </div>
      </Stack>

      <ItemPreviewPanel isOpen={isPreviewPanelOpen} onDismiss={() => setIsPreviewPanelOpen(false)} previewItem={previewItem} assignmentGroupMap={assignmentGroupMap}/>

      <Panel isOpen={isItemPanelOpen} onDismiss={() => setIsItemPanelOpen(false)} type={PanelType.large} headerText={editingItem ? "Edit Catalog Item" : "New Catalog Item"} closeButtonAriaLabel="Close" isLightDismiss={!isFieldDialogOpen}>
        <Stack tokens={{ childrenGap: 16 }}>
          <ProgressIndicator label={`Step ${itemStep + 1} of ${wizardSteps.length}: ${wizardSteps[itemStep].label}`} percentComplete={itemStep / (wizardSteps.length - 1)}/>

          <div className={styles.wizardLayout}>
            <Stack tokens={{ childrenGap: 8 }} className={styles.wizardNav}>
              <Text variant="mediumPlus">Steps</Text>
              {wizardSteps.map((step, index) => (<DefaultButton key={step.key} text={step.label} iconProps={{ iconName: step.icon }} onClick={() => setItemStep(index)} styles={{
                root: {
                    justifyContent: "flex-start",
                    width: "100%",
                    borderRadius: 8,
                    border: index === itemStep
                        ? "1px solid #c8c6c4"
                        : "1px solid transparent",
                    backgroundColor: index === itemStep ? "#ffffff" : "transparent",
                },
                rootHovered: {
                    backgroundColor: "#ffffff",
                },
            }}/>))}
            </Stack>

            <Stack tokens={{ childrenGap: 16 }} className={styles.wizardContent}>
              {itemStep === 0 && (<Stack tokens={{ childrenGap: 16 }}>
                  {!editingItem && templateOptions.length > 1 && (<Stack tokens={{ childrenGap: 8 }} className={styles.sectionCard}>
                      <Text variant="mediumPlus">Start from template</Text>
                      <Dropdown label="Template" selectedKey={undefined} options={templateOptions} onChange={(_, opt) => applyTemplate((opt?.key as string) || "")}/>
                      <Text variant="small" className={styles.subtleText}>
                        Templates let you quickly spin up new services with
                        consistent fields and defaults.
                      </Text>
                    </Stack>)}
                  <Stack horizontal tokens={{ childrenGap: 16 }} styles={{ root: { flexWrap: "wrap" } }}>
                    <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard} styles={{ root: { minWidth: 320, flex: 2 } }}>
                      <Text variant="mediumPlus">Basics</Text>
                      <Text className={styles.subtleText}>
                        Define the catalog item name and where it appears.
                      </Text>
                      <TextField label="Item name" value={itemDraft.name} onChange={(_, v) => setItemDraft((prev) => ({ ...prev, name: v || "" }))} required/>
                      <TextField label="Short description" value={itemDraft.shortDescription} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                shortDescription: v || "",
            }))}/>
                      {categoryOptions.length > 0 ? (<Dropdown label="Category" selectedKey={itemDraft.category} options={categoryOptions} onChange={(_, opt) => setItemDraft((prev) => ({
                    ...prev,
                    category: (opt?.key as string) || "",
                }))} required/>) : (<TextField label="Category" value={itemDraft.category} onChange={(_, v) => setItemDraft((prev) => ({
                    ...prev,
                    category: v || "",
                }))} required/>)}
                      <TextField label="Subcategory" value={itemDraft.subcategory} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                subcategory: v || "",
            }))}/>
                      <TextField label="Tags (comma separated)" value={(itemDraft.tags || []).join(", ")} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                tags: (v || "")
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter(Boolean),
            }))}/>
                    </Stack>

                    <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard} styles={{ root: { minWidth: 280, flex: 1 } }}>
                      <Text variant="mediumPlus">Appearance</Text>
                      <Stack horizontal tokens={{ childrenGap: 16 }} verticalAlign="center">
                        <div className={styles.iconPreview} style={getIconPreviewStyle(itemDraft.color)}>
                          <Icon iconName={safeIconName(itemDraft.iconName)}/>
                        </div>
                        <Stack tokens={{ childrenGap: 8 }}>
                          <IconPickerDialog label="Icon" value={itemDraft.iconName} onChange={(iconName) => setItemDraft((prev) => ({ ...prev, iconName }))}/>
                          <ColorPickerField label="Accent color" value={itemDraft.color} onChange={(color) => setItemDraft((prev) => ({ ...prev, color }))}/>
                        </Stack>
                      </Stack>
                      <Toggle label="Active" checked={itemDraft.isActive} onChange={(_, checked) => setItemDraft((prev) => ({
                ...prev,
                isActive: Boolean(checked),
            }))}/>
                      <Toggle label="Featured in catalog" checked={itemDraft.featured} onChange={(_, checked) => setItemDraft((prev) => ({
                ...prev,
                featured: Boolean(checked),
            }))}/>
                    </Stack>
                  </Stack>

                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Text variant="mediumPlus">Routing & delivery</Text>
                    <Stack horizontal tokens={{ childrenGap: 16 }} styles={{ root: { flexWrap: "wrap" } }}>
                      <Dropdown label="Default priority" selectedKey={itemDraft.defaultPriority} options={priorityOptions} onChange={(_, opt) => setItemDraft((prev) => ({
                ...prev,
                defaultPriority: opt?.key as TicketPriority,
            }))} styles={{ root: { minWidth: 220, flex: 1 } }}/>
                      <Dropdown label="Default assignment group" selectedKey={itemDraft.defaultAssignmentGroupId || ""} options={assignmentGroupOptions} onChange={(_, opt) => setItemDraft((prev) => ({
                ...prev,
                defaultAssignmentGroupId: (opt?.key as string) || "",
            }))} styles={{ root: { minWidth: 220, flex: 1 } }}/>
                      <TextField label="Estimated delivery days" type="number" value={String(itemDraft.estimatedDeliveryDays || 0)} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                estimatedDeliveryDays: v ? Number(v) : 0,
            }))} styles={{ root: { minWidth: 220, flex: 1 } }}/>
                      <TextField label="Delivery time label" value={itemDraft.deliveryTime} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                deliveryTime: v || "",
            }))} styles={{ root: { minWidth: 220, flex: 1 } }}/>
                      <TextField label="SLA label" value={itemDraft.slaLabel} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                slaLabel: v || "",
            }))} styles={{ root: { minWidth: 220, flex: 1 } }}/>
                    </Stack>
                    <Text variant="small" className={styles.subtleText}>
                      Defaults are applied to new requests created from this
                      catalog item.
                    </Text>
                  </Stack>

                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Text variant="mediumPlus">Governance</Text>
                    <Stack horizontal tokens={{ childrenGap: 16 }} styles={{ root: { flexWrap: "wrap" } }}>
                      <Dropdown label="Status" selectedKey={itemDraft.status || "draft"} options={statusOptions} onChange={(_, opt) => setItemDraft((prev) => ({
                ...prev,
                status: (opt?.key as "draft" | "published" | "archived") || "draft",
            }))} styles={{ root: { minWidth: 200, flex: 1 } }}/>
                      <TextField label="Version" type="number" value={String(itemDraft.version ?? 1)} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                version: v ? Number(v) : 1,
            }))} styles={{ root: { minWidth: 120, flex: 1 } }}/>
                      <Toggle label="Requires approval" checked={itemDraft.requiresApproval} onChange={(_, checked) => setItemDraft((prev) => ({
                ...prev,
                requiresApproval: Boolean(checked),
            }))}/>
                      <Dropdown label="Approval profile" selectedKey={itemDraft.approvalProfileId || ""} options={approvalProfileOptions} onChange={(_, opt) => applyApprovalProfile((opt?.key as string) || "")} disabled={!itemDraft.requiresApproval} styles={{ root: { minWidth: 220, flex: 1 } }}/>
                      <Stack horizontal tokens={{ childrenGap: 8 }} styles={{ root: { alignItems: "end" } }}>
                        <DefaultButton text="Manage profiles" onClick={() => openNewProfile()}/>
                        <DefaultButton text="Save as profile" onClick={() => openNewProfile(true)} disabled={!itemDraft.requiresApproval}/>
                      </Stack>
                      <Dropdown label="Approval group" selectedKey={itemDraft.approvalGroupId || ""} options={assignmentGroupOptions} onChange={(_, opt) => setItemDraft((prev) => ({
                ...prev,
                approvalGroupId: (opt?.key as string) || "",
            }))} disabled={!itemDraft.requiresApproval} styles={{ root: { minWidth: 220, flex: 1 } }}/>
                      <Dropdown label="Approval flow type" selectedKey={itemDraft.approvalFlowMode || "single"} options={approvalModeOptions} onChange={(_, opt) => setItemDraft((prev) => ({
                ...prev,
                approvalFlowMode: (opt?.key as "single" | "multi") || "single",
            }))} disabled={!itemDraft.requiresApproval} styles={{ root: { minWidth: 220, flex: 1 } }}/>
                      <TextField label="Approval flow URL (Power Automate HTTP trigger)" value={itemDraft.approvalFlowUrl} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                approvalFlowUrl: v || "",
                approvalProfileId: "",
            }))} disabled={!itemDraft.requiresApproval} placeholder="https://prod-XX.westus.logic.azure.com/..." styles={{ root: { minWidth: 260, flex: 2 } }}/>
                      <TextField label="Approval flow URLs (one per line)" value={(itemDraft.approvalFlowUrls || []).join("\n")} onChange={(_, v) => {
                const urls = (v || "")
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean);
                setItemDraft((prev) => ({
                    ...prev,
                    approvalFlowUrls: urls,
                    approvalFlowUrl: urls[0] || prev.approvalFlowUrl || "",
                    approvalProfileId: "",
                }));
            }} disabled={!itemDraft.requiresApproval} multiline rows={3} placeholder="Paste one URL per line" styles={{ root: { minWidth: 260, flex: 2 } }}/>
                    </Stack>
                    <Stack horizontal tokens={{ childrenGap: 8 }}>
                      <PrimaryButton text={isTestingFlow ? "Testing..." : "Test Flow"} onClick={testApprovalFlows} disabled={!itemDraft.requiresApproval || isTestingFlow}/>
                      {flowTestMessage && (<MessageBar messageBarType={flowTestMessage.type}>
                          {flowTestMessage.text}
                        </MessageBar>)}
                    </Stack>
                    {itemDraft.requiresApproval &&
                approvalUrls.length === 0 && (<MessageBar messageBarType={MessageBarType.warning}>
                          Approval is enabled but no flow URL is configured.
                        </MessageBar>)}
                    {itemDraft.requiresApproval &&
                invalidApprovalUrls.length > 0 && (<MessageBar messageBarType={MessageBarType.error}>
                          Invalid flow URL(s): {invalidApprovalUrls.join(", ")}
                        </MessageBar>)}
                    <Stack horizontal tokens={{ childrenGap: 16 }} styles={{ root: { flexWrap: "wrap" } }}>
                      <Toggle label="Allow attachments" checked={itemDraft.allowAttachments} onChange={(_, checked) => setItemDraft((prev) => ({
                ...prev,
                allowAttachments: Boolean(checked),
            }))}/>
                      <Toggle label="Allow multiple requests per user" checked={itemDraft.allowMultiple} onChange={(_, checked) => setItemDraft((prev) => ({
                ...prev,
                allowMultiple: Boolean(checked),
            }))}/>
                      <Toggle label="Use as template" checked={itemDraft.isTemplate} onChange={(_, checked) => setItemDraft((prev) => ({
                ...prev,
                isTemplate: Boolean(checked),
            }))}/>
                      <TextField label="Template category" value={itemDraft.templateCategory} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                templateCategory: v || "",
            }))} disabled={!itemDraft.isTemplate} styles={{ root: { minWidth: 200, flex: 1 } }}/>
                    </Stack>
                  </Stack>
                </Stack>)}

              {itemStep === 1 && (<Stack tokens={{ childrenGap: 16 }}>
                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Text variant="mediumPlus">Default description</Text>
                    <Text className={styles.subtleText}>
                      This description appears in the catalog and request form.
                    </Text>
                    <TextField label="Description" multiline rows={4} value={itemDraft.description} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                description: v || "",
            }))}/>
                  </Stack>

                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                      <Stack>
                        <Text variant="mediumPlus">Localized descriptions</Text>
                        <Text variant="small" className={styles.subtleText}>
                          Use locale codes like en-US or fr-FR.
                        </Text>
                      </Stack>
                      <DefaultButton text="Add language" iconProps={{ iconName: "Add" }} onClick={() => setItemDraft((prev) => ({
                ...prev,
                descriptions: [
                    ...prev.descriptions,
                    { locale: "", text: "" },
                ],
            }))}/>
                    </Stack>

                    {itemDraft.descriptions.length === 0 ? (<Text className={styles.subtleText}>
                        No localized descriptions yet.
                      </Text>) : (itemDraft.descriptions.map((entry, index) => (<Stack key={`${entry.locale}-${index}`} horizontal tokens={{ childrenGap: 8 }} verticalAlign="end">
                          <TextField label="Locale" value={entry.locale} onChange={(_, v) => {
                    const next = [...itemDraft.descriptions];
                    next[index] = { ...entry, locale: v || "" };
                    setItemDraft((prev) => ({
                        ...prev,
                        descriptions: next,
                    }));
                }} styles={{ root: { width: 140 } }}/>
                          <TextField label="Description" value={entry.text} onChange={(_, v) => {
                    const next = [...itemDraft.descriptions];
                    next[index] = { ...entry, text: v || "" };
                    setItemDraft((prev) => ({
                        ...prev,
                        descriptions: next,
                    }));
                }} styles={{ root: { width: 360 } }}/>
                          <IconButton iconProps={{ iconName: "Delete" }} title="Remove" onClick={() => {
                    const next = itemDraft.descriptions.filter((_, idx) => idx !== index);
                    setItemDraft((prev) => ({
                        ...prev,
                        descriptions: next,
                    }));
                }}/>
                        </Stack>)))}
                  </Stack>
                </Stack>)}

              {itemStep === 2 && (<Stack tokens={{ childrenGap: 16 }}>
                  <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                    <Stack>
                      <Text variant="mediumPlus">Request form builder</Text>
                      <Text className={styles.subtleText}>
                        Design the fields employees fill out when requesting
                        this service.
                      </Text>
                    </Stack>
                    <PrimaryButton text="Add field" iconProps={{ iconName: "Add" }} onClick={() => openFieldEditor()}/>
                  </Stack>

                  {itemDraft.formFields.length === 0 ? (<MessageBar>
                      No request fields yet. Add fields to collect the details
                      you need.
                    </MessageBar>) : (<Stack tokens={{ childrenGap: 12 }}>
                      {itemDraft.formFields.map((field, index) => (<Stack key={`${field.name}-${index}`} className={styles.fieldCard} tokens={{ childrenGap: 8 }}>
                          <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                            <Stack tokens={{ childrenGap: 4 }}>
                              <Text variant="mediumPlus">
                                {field.label || field.name || "Untitled field"}
                              </Text>
                              <Text className={styles.subtleText}>
                                {(field.name || "name").toLowerCase()} ·{" "}
                                {fieldTypeLabels[field.type]}
                                {field.required ? " · Required" : ""}
                              </Text>
                            </Stack>
                            <Stack horizontal tokens={{ childrenGap: 4 }}>
                              <IconButton iconProps={{ iconName: "Edit" }} title="Edit field" onClick={() => openFieldEditor(index)}/>
                              <IconButton iconProps={{ iconName: "Copy" }} title="Duplicate field" onClick={() => duplicateField(index)}/>
                              <IconButton iconProps={{ iconName: "ChevronUp" }} title="Move up" disabled={index === 0} onClick={() => moveField(index, "up")}/>
                              <IconButton iconProps={{ iconName: "ChevronDown" }} title="Move down" disabled={index === itemDraft.formFields.length - 1} onClick={() => moveField(index, "down")}/>
                              <IconButton iconProps={{ iconName: "Delete" }} title="Remove field" styles={{ root: { color: "#a80000" } }} onClick={() => {
                        if (confirm(`Remove field "${field.label || field.name}"?`)) {
                            const next = itemDraft.formFields.filter((_, idx) => idx !== index);
                            setItemDraft((prev) => ({
                                ...prev,
                                formFields: next,
                            }));
                        }
                    }}/>
                            </Stack>
                          </Stack>
                          {field.helpText && (<Text className={styles.subtleText}>
                              {field.helpText}
                            </Text>)}
                          {field.type === "dropdown" &&
                        field.options &&
                        field.options.length > 0 && (<Text className={styles.subtleText}>
                                Options: {field.options.join(", ")}
                              </Text>)}
                          {field.placeholder && (<Text className={styles.subtleText}>
                              Placeholder: {field.placeholder}
                            </Text>)}
                        </Stack>))}
                    </Stack>)}

                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Text variant="mediumPlus">Form preview</Text>
                    <Text className={styles.subtleText}>
                      Preview of how fields will look for requesters.
                    </Text>
                    <Stack tokens={{ childrenGap: 12 }}>
                      {itemDraft.formFields.length === 0 ? (<Text className={styles.subtleText}>
                          Add a few fields to preview the request form.
                        </Text>) : (itemDraft.formFields.map((field) => {
                if (field.type === "dropdown") {
                    return (<Dropdown key={field.name} label={field.label || field.name} options={(field.options || []).map((opt) => ({
                            key: opt,
                            text: opt,
                        }))} selectedKey={field.defaultValue} placeholder={field.placeholder} disabled/>);
                }
                if (field.type === "checkbox") {
                    return (<Toggle key={field.name} label={field.label || field.name} checked={field.defaultValue === "true"} disabled/>);
                }
                if (field.type === "textarea") {
                    return (<TextField key={field.name} label={field.label || field.name} multiline rows={3} placeholder={field.placeholder} defaultValue={field.defaultValue} disabled/>);
                }
                if (field.type === "date") {
                    return (<TextField key={field.name} label={field.label || field.name} type="date" defaultValue={field.defaultValue} disabled/>);
                }
                if (field.type === "number") {
                    return (<TextField key={field.name} label={field.label || field.name} type="number" placeholder={field.placeholder} defaultValue={field.defaultValue} disabled/>);
                }
                if (field.type === "user") {
                    return (<TextField key={field.name} label={field.label || field.name} placeholder={field.placeholder || "Select a person"} defaultValue={field.defaultValue} disabled/>);
                }
                return (<TextField key={field.name} label={field.label || field.name} placeholder={field.placeholder} defaultValue={field.defaultValue} disabled/>);
            }))}
                    </Stack>
                  </Stack>
                </Stack>)}

              {itemStep === 3 && (<Stack tokens={{ childrenGap: 16 }}>
                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Text variant="mediumPlus">Pricing</Text>
                    <Text className={styles.subtleText}>
                      Optional chargeback information for this catalog item.
                    </Text>
                    <Stack horizontal tokens={{ childrenGap: 16 }} styles={{ root: { flexWrap: "wrap" } }}>
                      <TextField label="Price" type="number" value={String(itemDraft.price || 0)} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                price: v ? Number(v) : 0,
            }))} styles={{ root: { minWidth: 200, flex: 1 } }}/>
                      <TextField label="Cost (internal)" type="number" value={String(itemDraft.cost || 0)} onChange={(_, v) => setItemDraft((prev) => ({
                ...prev,
                cost: v ? Number(v) : 0,
            }))} styles={{ root: { minWidth: 200, flex: 1 } }}/>
                      <Dropdown label="Currency" selectedKey={itemDraft.currency} onChange={(_, option) => setItemDraft((prev) => ({
                ...prev,
                currency: (option?.key as string) || "SEK",
            }))} options={SupportedCurrencies.map((c) => ({
                key: c,
                text: c,
            }))} styles={{ root: { minWidth: 140, flex: 1 } }}/>
                    </Stack>
                  </Stack>

                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Text variant="mediumPlus">Bundles</Text>
                    <Toggle label="This item is a bundle" checked={itemDraft.isBundle} onChange={(_, checked) => setItemDraft((prev) => ({
                ...prev,
                isBundle: Boolean(checked),
            }))}/>
                    {itemDraft.isBundle && (<TextField label="Bundled item IDs (comma)" value={(itemDraft.bundledItems || []).join(",")} onChange={(_, v) => setItemDraft((prev) => ({
                    ...prev,
                    bundledItems: (v || "")
                        .split(",")
                        .map((id) => id.trim())
                        .filter(Boolean),
                }))}/>)}
                  </Stack>
                </Stack>)}

              {itemStep === 4 && (<Stack tokens={{ childrenGap: 16 }}>
                  <Stack horizontal tokens={{ childrenGap: 16 }} styles={{ root: { flexWrap: "wrap" } }}>
                    <Stack tokens={{ childrenGap: 8 }} className={styles.sectionCard} styles={{ root: { minWidth: 260, flex: 1 } }}>
                      <Text variant="mediumPlus">Summary</Text>
                      <Stack horizontal tokens={{ childrenGap: 12 }} verticalAlign="center">
                        <div className={styles.iconPreview} style={getIconPreviewStyle(itemDraft.color)}>
                          <Icon iconName={safeIconName(itemDraft.iconName)}/>
                        </div>
                        <Stack tokens={{ childrenGap: 4 }}>
                          <Text>{itemDraft.name || "Untitled item"}</Text>
                          <Text className={styles.subtleText}>
                            {itemDraft.category || "No category"}
                          </Text>
                          {itemDraft.subcategory && (<Text className={styles.subtleText}>
                              {itemDraft.subcategory}
                            </Text>)}
                        </Stack>
                      </Stack>
                      <Text className={styles.subtleText}>
                        {itemDraft.description || "No description provided."}
                      </Text>
                    </Stack>
                    <Stack tokens={{ childrenGap: 8 }} className={styles.sectionCard} styles={{ root: { minWidth: 260, flex: 1 } }}>
                      <Text variant="mediumPlus">Defaults</Text>
                      <Text className={styles.subtleText}>
                        Priority: {itemDraft.defaultPriority}
                      </Text>
                      <Text className={styles.subtleText}>
                        Status: {itemDraft.status || "draft"}
                      </Text>
                      <Text className={styles.subtleText}>
                        Assignment group:{" "}
                        {itemDraft.defaultAssignmentGroupId || "Not set"}
                      </Text>
                      <Text className={styles.subtleText}>
                        Delivery:{" "}
                        {itemDraft.deliveryTime ||
                `${itemDraft.estimatedDeliveryDays} days`}
                      </Text>
                      <Text className={styles.subtleText}>
                        Approval required:{" "}
                        {itemDraft.requiresApproval ? "Yes" : "No"}
                      </Text>
                      {itemDraft.requiresApproval && (<Text className={styles.subtleText}>
                          Approver group:{" "}
                          {itemDraft.approvalGroupId || "Not set"}
                        </Text>)}
                      {itemDraft.requiresApproval &&
                itemDraft.approvalProfileId && (<Text className={styles.subtleText}>
                            Approval profile:{" "}
                            {approvalProfiles.find((profile) => profile.id === itemDraft.approvalProfileId)?.name || itemDraft.approvalProfileId}
                          </Text>)}
                      <Text className={styles.subtleText}>
                        Active: {itemDraft.isActive ? "Yes" : "No"}
                      </Text>
                      <Text className={styles.subtleText}>
                        Featured: {itemDraft.featured ? "Yes" : "No"}
                      </Text>
                      {itemDraft.tags && itemDraft.tags.length > 0 && (<Text className={styles.subtleText}>
                          Tags: {itemDraft.tags.join(", ")}
                        </Text>)}
                      <Text className={styles.subtleText}>
                        Form fields: {itemDraft.formFields.length}
                      </Text>
                    </Stack>
                  </Stack>

                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Text variant="mediumPlus">Config preview</Text>
                    <TextField value={configPreview} multiline rows={10} readOnly/>
                  </Stack>
                  <Stack tokens={{ childrenGap: 12 }} className={styles.sectionCard}>
                    <Text variant="mediumPlus">Form schema</Text>
                    <TextField value={schemaPreview} multiline rows={10} readOnly/>
                  </Stack>
                </Stack>)}
            </Stack>
          </div>

          <Stack horizontal horizontalAlign="space-between" className={styles.panelFooter}>
            <DefaultButton text="Back" disabled={itemStep === 0} onClick={() => setItemStep((prev) => Math.max(prev - 1, 0))}/>
            <Stack horizontal tokens={{ childrenGap: 8 }}>
              {itemStep < wizardSteps.length - 1 ? (<PrimaryButton text="Next" onClick={() => setItemStep((prev) => Math.min(prev + 1, wizardSteps.length - 1))}/>) : (<PrimaryButton text={editingItem ? "Save Item" : "Create Item"} onClick={handleSaveItem} disabled={isSavingItem}/>)}
              <DefaultButton text="Cancel" onClick={() => setIsItemPanelOpen(false)}/>
            </Stack>
          </Stack>
        </Stack>
      </Panel>

      <FormFieldEditorDialog isOpen={isFieldDialogOpen} onDismiss={() => setIsFieldDialogOpen(false)} onSave={(field) => {
            const nextFields = [...itemDraft.formFields];
            if (editingFieldIndex === null || editingFieldIndex === undefined) {
                nextFields.push(field);
            }
            else {
                nextFields[editingFieldIndex] = field;
            }
            setItemDraft((prev) => ({ ...prev, formFields: nextFields }));
            setIsFieldDialogOpen(false);
        }} editingField={editingFieldIndex !== null && editingFieldIndex !== undefined
            ? itemDraft.formFields[editingFieldIndex]
            : null} existingFieldNames={itemDraft.formFields.map((f) => f.name)}/>

      <CategoryEditorPanel isOpen={isCategoryPanelOpen} onDismiss={() => setIsCategoryPanelOpen(false)} onSave={async (input, isEdit, existingId) => {
            setIsSavingCategory(true);
            try {
                const result = isEdit && existingId
                    ? await dataProvider!.updateServiceCatalogCategory({
                        ...input,
                        id: existingId,
                        createdOn: editingCategory?.createdOn || new Date().toISOString(),
                        modifiedOn: new Date().toISOString(),
                    })
                    : await dataProvider!.createServiceCatalogCategory(input);
                if (!result.success) {
                    throw new Error(result.error?.message || "Failed to save category.");
                }
                setIsCategoryPanelOpen(false);
                await loadData();
            }
            catch (err) {
                setError(err instanceof Error ? err.message : "Failed to save category.");
            }
            finally {
                setIsSavingCategory(false);
            }
        }} editingCategory={editingCategory} existingCategories={categories} isSaving={isSavingCategory}/>

      <ApprovalProfilePanel isOpen={isProfilePanelOpen} onDismiss={() => setIsProfilePanelOpen(false)} onSave={async (input, isEdit, existingId) => {
            setIsSavingProfile(true);
            setError(null);
            try {
                const result = isEdit && existingId
                    ? await dataProvider!.updateServiceCatalogApprovalProfile({
                        ...editingProfile!,
                        ...input,
                    })
                    : await dataProvider!.createServiceCatalogApprovalProfile(input);
                if (!result.success) {
                    throw new Error(result.error?.message || "Failed to save profile.");
                }
                setIsProfilePanelOpen(false);
                await loadData();
            }
            catch (err) {
                setError(err instanceof Error ? err.message : "Failed to save profile.");
            }
            finally {
                setIsSavingProfile(false);
            }
        }} editingProfile={editingProfile} assignmentGroupOptions={assignmentGroupOptions} isSaving={isSavingProfile}/>
    </Stack>);
};
export default ServiceCatalogBuilder;
