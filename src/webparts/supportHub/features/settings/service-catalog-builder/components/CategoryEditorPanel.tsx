import * as React from "react";
import { Stack, Text, PrimaryButton, DefaultButton, Panel, PanelType, TextField, Dropdown, IDropdownOption, Toggle, IconButton, } from "@fluentui/react";
import { IServiceCatalogCategory, IServiceCatalogCategoryInput, } from "../../../../data/models";
import { ColorPickerField, IconPickerDialog, } from "../../../../components/common";
import styles from "../ServiceCatalogBuilder.module.scss";
import * as strings from "SupportHubWebPartStrings";
interface ILocalizedDescription {
    locale: string;
    text: string;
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
export interface ICategoryEditorPanelProps {
    isOpen: boolean;
    onDismiss: () => void;
    onSave: (input: IServiceCatalogCategoryInput, isEdit: boolean, existingId?: string) => Promise<void>;
    editingCategory?: IServiceCatalogCategory | null;
    existingCategories: IServiceCatalogCategory[];
    isSaving: boolean;
}
const createEmptyCategoryDraft = (existingCount: number): ICategoryDraft => ({
    name: "",
    description: "",
    descriptions: [],
    iconName: "Tag",
    color: "#0078d4",
    sortOrder: existingCount + 1,
    parentCategoryId: "",
    isActive: true,
});
export const CategoryEditorPanel: React.FC<ICategoryEditorPanelProps> = ({ isOpen, onDismiss, onSave, editingCategory, existingCategories, isSaving, }) => {
    const [categoryDraft, setCategoryDraft] = React.useState<ICategoryDraft>(createEmptyCategoryDraft(existingCategories.length));
    const isEditing = Boolean(editingCategory);
    React.useEffect(() => {
        if (isOpen) {
            if (editingCategory) {
                setCategoryDraft({
                    name: editingCategory.name,
                    description: editingCategory.description || "",
                    descriptions: mapDescriptionsToArray(editingCategory.descriptions),
                    iconName: editingCategory.iconName || "Tag",
                    color: editingCategory.color || "#0078d4",
                    sortOrder: editingCategory.sortOrder || 1,
                    parentCategoryId: editingCategory.parentCategoryId || "",
                    isActive: editingCategory.isActive !== false,
                });
            }
            else {
                setCategoryDraft(createEmptyCategoryDraft(existingCategories.length));
            }
        }
    }, [isOpen, editingCategory, existingCategories.length]);
    const mapDescriptionsToArray = (descriptions?: Record<string, string>): ILocalizedDescription[] => {
        if (!descriptions)
            return [];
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
    const handleSave = async () => {
        const descriptions = mapDescriptionsToRecord(categoryDraft.descriptions);
        const config = {
            accentColor: categoryDraft.color,
            iconName: categoryDraft.iconName,
            displayOrder: categoryDraft.sortOrder,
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
        await onSave(input, isEditing, editingCategory?.id);
    };
    const parentCategoryOptions: IDropdownOption[] = [
        { key: "", text: strings.NoneLabel },
        ...existingCategories
            .filter((cat) => cat.id !== editingCategory?.id)
            .map((cat) => ({ key: cat.id, text: cat.name })),
    ];
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText={isEditing
            ? strings.CategoryEditorEditTitle
            : strings.CategoryEditorNewTitle} closeButtonAriaLabel={strings.Close}>
      <Stack tokens={{ childrenGap: 12 }}>
        <TextField label={strings.Title} value={categoryDraft.name} onChange={(_, v) => setCategoryDraft((prev: ICategoryDraft) => ({
            ...prev,
            name: v || "",
        }))} required/>

        <TextField label={strings.Description} value={categoryDraft.description} onChange={(_, v) => setCategoryDraft((prev: ICategoryDraft) => ({
            ...prev,
            description: v || "",
        }))} multiline rows={3}/>

        <IconPickerDialog label={strings.SCBIconLabel} value={categoryDraft.iconName} onChange={(iconName) => setCategoryDraft((prev: ICategoryDraft) => ({ ...prev, iconName }))}/>

        <ColorPickerField label={strings.SCBAccentColorLabel} value={categoryDraft.color} onChange={(color) => setCategoryDraft((prev: ICategoryDraft) => ({ ...prev, color }))}/>

        <TextField label={strings.CategoryEditorSortOrder} type="number" value={String(categoryDraft.sortOrder)} onChange={(_, v) => setCategoryDraft((prev: ICategoryDraft) => ({
            ...prev,
            sortOrder: v ? Number(v) : 0,
        }))}/>

        <Dropdown label={strings.CategoryEditorParentCategory} selectedKey={categoryDraft.parentCategoryId} options={parentCategoryOptions} onChange={(_, opt) => setCategoryDraft((prev: ICategoryDraft) => ({
            ...prev,
            parentCategoryId: (opt?.key as string) || "",
        }))}/>

        <Toggle label={strings.Active} checked={categoryDraft.isActive} onChange={(_, checked) => setCategoryDraft((prev: ICategoryDraft) => ({
            ...prev,
            isActive: Boolean(checked),
        }))}/>

        <Text variant="mediumPlus">{strings.SCBWizardStepLocalization}</Text>
        {categoryDraft.descriptions.map((entry, index) => (<Stack key={`${entry.locale}-${index}`} horizontal tokens={{ childrenGap: 8 }} verticalAlign="end">
            <TextField label={strings.CategoryEditorLocale} value={entry.locale} onChange={(_, v) => {
                const next = [...categoryDraft.descriptions];
                next[index] = { ...entry, locale: v || "" };
                setCategoryDraft((prev: ICategoryDraft) => ({
                    ...prev,
                    descriptions: next,
                }));
            }}/>
            <TextField label={strings.Description} value={entry.text} onChange={(_, v) => {
                const next = [...categoryDraft.descriptions];
                next[index] = { ...entry, text: v || "" };
                setCategoryDraft((prev: ICategoryDraft) => ({
                    ...prev,
                    descriptions: next,
                }));
            }} className={styles.descriptionField}/>
            <IconButton iconProps={{ iconName: "Delete" }} title={strings.RemoveLabel} onClick={() => {
                const next = categoryDraft.descriptions.filter((_, idx) => idx !== index);
                setCategoryDraft((prev: ICategoryDraft) => ({
                    ...prev,
                    descriptions: next,
                }));
            }}/>
          </Stack>))}
        <DefaultButton text={strings.CategoryEditorAddLanguage} iconProps={{ iconName: "Add" }} onClick={() => setCategoryDraft((prev: ICategoryDraft) => ({
            ...prev,
            descriptions: [...prev.descriptions, { locale: "", text: "" }],
        }))}/>

        <Stack horizontal tokens={{ childrenGap: 10 }} className={styles.panelFooter}>
          <PrimaryButton text={isEditing ? strings.Save : strings.Create} onClick={handleSave} disabled={isSaving}/>
          <DefaultButton text={strings.Cancel} onClick={onDismiss}/>
        </Stack>
      </Stack>
    </Panel>);
};
export default CategoryEditorPanel;
