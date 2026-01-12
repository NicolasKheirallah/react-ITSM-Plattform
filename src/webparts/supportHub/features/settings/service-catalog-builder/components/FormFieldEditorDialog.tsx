import * as React from "react";
import { Stack, Text, PrimaryButton, DefaultButton, Panel, PanelType, TextField, Dropdown, IDropdownOption, Toggle, } from "@fluentui/react";
import { IFormFieldDefinition } from "../../../../data/models";
import styles from "../ServiceCatalogBuilder.module.scss";
import * as strings from "SupportHubWebPartStrings";
export interface IFormFieldEditorDialogProps {
    isOpen: boolean;
    onDismiss: () => void;
    onSave: (field: IFormFieldDefinition) => void;
    editingField?: IFormFieldDefinition | null;
    existingFieldNames: string[];
}
const fieldTypeOptions: IDropdownOption[] = [
    { key: "text", text: strings.FieldTypeText },
    { key: "textarea", text: strings.FieldTypeTextArea },
    { key: "dropdown", text: strings.FieldTypeDropdown },
    { key: "checkbox", text: strings.FieldTypeCheckbox },
    { key: "date", text: strings.FieldTypeDate },
    { key: "user", text: strings.FieldTypeUser },
];
const createEmptyFieldDraft = (): IFormFieldDefinition => ({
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
export const FormFieldEditorDialog: React.FC<IFormFieldEditorDialogProps> = ({ isOpen, onDismiss, onSave, editingField, existingFieldNames, }) => {
    const [fieldDraft, setFieldDraft] = React.useState<IFormFieldDefinition>(createEmptyFieldDraft());
    const [error, setError] = React.useState<string | null>(null);
    const isEditing = Boolean(editingField);
    React.useEffect(() => {
        if (isOpen) {
            if (editingField) {
                setFieldDraft({
                    ...editingField,
                    options: editingField.options ?? [],
                    defaultValue: editingField.defaultValue ?? "",
                    helpText: editingField.helpText ?? "",
                    placeholder: editingField.placeholder ?? "",
                    showWhenField: editingField.showWhenField ?? "",
                    showWhenValue: editingField.showWhenValue ?? "",
                });
            }
            else {
                setFieldDraft(createEmptyFieldDraft());
            }
            setError(null);
        }
    }, [isOpen, editingField]);
    const handleSave = () => {
        if (!fieldDraft.name.trim()) {
            setError(strings.NameRequired);
            return;
        }
        const normalizedName = fieldDraft.name.trim();
        const normalizedLabel = fieldDraft.label.trim() || normalizedName;
        if (!isEditing &&
            existingFieldNames &&
            existingFieldNames.includes(fieldDraft.name)) {
            setError(strings.NameUnique);
            return;
        }
        const savedField: IFormFieldDefinition = {
            ...fieldDraft,
            name: normalizedName,
            label: normalizedLabel,
            options: fieldDraft.type === "dropdown"
                ? (fieldDraft.options || []).map((opt) => opt.trim()).filter(Boolean)
                : undefined,
            showWhenField: fieldDraft.showWhenField || undefined,
            showWhenValue: fieldDraft.showWhenValue || undefined,
        };
        setError(null);
        onSave(savedField);
    };
    const showWhenOptions: IDropdownOption[] = [
        { key: "", text: strings.All },
        ...existingFieldNames
            .filter((name) => name !== fieldDraft.name)
            .map((name) => ({ key: name, text: name })),
    ];
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText={isEditing
            ? strings.FormFieldEditorEditTitle
            : strings.FormFieldEditorNewTitle} closeButtonAriaLabel={strings.Close} isBlocking={true} isLightDismiss={false}>
      <Stack tokens={{ childrenGap: 12 }}>
        {error && <Text className={styles.errorText}>{error}</Text>}

        <TextField label={strings.FormFieldEditorName} value={fieldDraft.name} onChange={(_, v) => setFieldDraft((prev: IFormFieldDefinition) => ({
            ...prev,
            name: v || "",
        }))} required description={strings.FormFieldEditorNameDesc}/>

        <TextField label={strings.FormFieldEditorLabel} value={fieldDraft.label} onChange={(_, v) => setFieldDraft((prev: IFormFieldDefinition) => ({
            ...prev,
            label: v || "",
        }))} description={strings.FormFieldEditorLabelDesc}/>

        <Dropdown label={strings.FormFieldEditorType} selectedKey={fieldDraft.type} options={fieldTypeOptions} onChange={(_, opt) => {
            const nextType = opt?.key as IFormFieldDefinition["type"];
            setFieldDraft((prev: IFormFieldDefinition) => ({
                ...prev,
                type: nextType,
                options: nextType === "dropdown" ? prev.options || [] : undefined,
                defaultValue: nextType === "checkbox"
                    ? prev.defaultValue || "false"
                    : prev.defaultValue,
            }));
        }}/>

        <Toggle label={strings.FormFieldEditorRequired} checked={fieldDraft.required} onChange={(_, checked) => setFieldDraft((prev: IFormFieldDefinition) => ({
            ...prev,
            required: Boolean(checked),
        }))}/>

        <Dropdown label={strings.FormFieldEditorShowWhenField} selectedKey={fieldDraft.showWhenField || ""} options={showWhenOptions} onChange={(_, opt) => setFieldDraft((prev: IFormFieldDefinition) => ({
            ...prev,
            showWhenField: (opt?.key as string) || "",
        }))}/>

        {fieldDraft.showWhenField && (<TextField label={strings.FormFieldEditorShowWhenValue} value={fieldDraft.showWhenValue || ""} onChange={(_, v) => setFieldDraft((prev: IFormFieldDefinition) => ({
                ...prev,
                showWhenValue: v || "",
            }))}/>)}

        <TextField label={strings.FormFieldEditorPlaceholder} value={fieldDraft.placeholder} onChange={(_, v) => setFieldDraft((prev: IFormFieldDefinition) => ({
            ...prev,
            placeholder: v || "",
        }))}/>

        <TextField label={strings.FormFieldEditorHelpText} value={fieldDraft.helpText} onChange={(_, v) => setFieldDraft((prev: IFormFieldDefinition) => ({
            ...prev,
            helpText: v || "",
        }))} multiline rows={2}/>

        {fieldDraft.type === "dropdown" && (<TextField label={strings.FormFieldEditorOptions} value={(fieldDraft.options || []).join(", ")} onChange={(_, v) => setFieldDraft((prev: IFormFieldDefinition) => ({
                ...prev,
                options: (v || "")
                    .split(",")
                    .map((opt) => opt.trim())
                    .filter(Boolean),
            }))}/>)}

        {fieldDraft.type === "dropdown" &&
            (fieldDraft.options || []).length > 0 && (<Dropdown label={strings.FormFieldEditorDefaultOption} selectedKey={fieldDraft.defaultValue || undefined} options={(fieldDraft.options || []).map((opt) => ({
                key: opt,
                text: opt,
            }))} onChange={(_, opt) => setFieldDraft((prev: IFormFieldDefinition) => ({
                ...prev,
                defaultValue: (opt?.key as string) || "",
            }))} placeholder={strings.NoneLabel}/>)}

        {fieldDraft.type === "checkbox" && (<Toggle label={strings.FormFieldEditorDefaultChecked} checked={fieldDraft.defaultValue === "true"} onChange={(_, checked) => setFieldDraft((prev: IFormFieldDefinition) => ({
                ...prev,
                defaultValue: checked ? "true" : "false",
            }))}/>)}

        {fieldDraft.type !== "checkbox" && fieldDraft.type !== "dropdown" && (<TextField label={strings.FormFieldEditorDefaultValue} value={fieldDraft.defaultValue || ""} onChange={(_, v) => setFieldDraft((prev: IFormFieldDefinition) => ({
                ...prev,
                defaultValue: v || "",
            }))}/>)}

        {fieldDraft.type === "user" && (<Text variant="small">{strings.PersonHelp}</Text>)}

        <Stack horizontal tokens={{ childrenGap: 10 }} className={styles.panelFooter}>
          <PrimaryButton text={isEditing ? strings.Save : strings.Create} onClick={handleSave}/>
          <DefaultButton text={strings.Cancel} onClick={onDismiss}/>
        </Stack>
      </Stack>
    </Panel>);
};
export default FormFieldEditorDialog;
