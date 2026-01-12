import * as React from "react";
import { Stack, TextField, PrimaryButton, DefaultButton, Toggle, Icon, MessageBar, MessageBarType, } from "@fluentui/react";
import { IconPicker, ColorPickerField } from "../../../components/common";
import { IIncidentTemplate, TicketPriority } from "../../../data/models";
import * as strings from "SupportHubWebPartStrings";
import styles from "./TemplateForm.module.scss";
export interface ITemplateFormProps {
    template?: IIncidentTemplate | null;
    onSave: (template: Partial<IIncidentTemplate>) => Promise<void>;
    onCancel: () => void;
    isSaving?: boolean;
}
export const TemplateForm: React.FC<ITemplateFormProps> = ({ template, onSave, onCancel, isSaving, }) => {
    const [name, setName] = React.useState(template?.name || "");
    const [description, setDescription] = React.useState(template?.description || "");
    const [category, setCategory] = React.useState(template?.category || "");
    const [subcategory, setSubcategory] = React.useState(template?.subcategory || "");
    const [priority, setPriority] = React.useState<TicketPriority>(template?.priority || TicketPriority.Medium);
    const [iconName, setIconName] = React.useState(template?.iconName || "QuickNote");
    const [color, setColor] = React.useState(template?.color || "#0078d4");
    const [subjectTemplate, setSubjectTemplate] = React.useState(template?.subjectTemplate || "");
    const [descriptionTemplate, setDescriptionTemplate] = React.useState(template?.descriptionTemplate || "");
    const [isActive, setIsActive] = React.useState(template?.isActive ?? true);
    const [errors, setErrors] = React.useState<Record<string, string>>({});
    const priorityConfig: Record<TicketPriority, {
        color: string;
        bg: string;
        icon: string;
    }> = {
        [TicketPriority.Critical]: {
            color: "#d13438",
            bg: "#fde7e9",
            icon: "Important",
        },
        [TicketPriority.High]: {
            color: "#ff8c00",
            bg: "#fff4e5",
            icon: "AlertSolid",
        },
        [TicketPriority.Medium]: {
            color: "#ca5010",
            bg: "#fff4e5",
            icon: "InfoSolid",
        },
        [TicketPriority.Low]: {
            color: "#107c10",
            bg: "#e8f5e9",
            icon: "ChevronDown",
        },
    };
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!name.trim())
            newErrors.name = strings.RequiredFieldMessage || "Required";
        if (!category.trim())
            newErrors.category = strings.RequiredFieldMessage || "Required";
        if (!subjectTemplate.trim())
            newErrors.subjectTemplate = strings.RequiredFieldMessage || "Required";
        if (!descriptionTemplate.trim())
            newErrors.descriptionTemplate = strings.RequiredFieldMessage || "Required";
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleSave = async () => {
        if (!validate())
            return;
        await onSave({
            ...(template?.id && { id: template.id }),
            name,
            description,
            category,
            subcategory,
            priority,
            iconName,
            color,
            subjectTemplate,
            descriptionTemplate,
            isActive,
        });
    };
    return (<div className={styles.formContainer}>
      {Object.keys(errors).length > 0 && (<MessageBar messageBarType={MessageBarType.error} className={styles.errorBanner}>
          Please fix the errors below.
        </MessageBar>)}

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.basics}`}>
            <Icon iconName="Info"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Basic Information</div>
            <div className={styles.formSectionSubtitle}>
              Name and description of the template
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <TextField label={strings.Name} value={name} onChange={(_, v) => {
            setName(v || "");
            if (errors.name) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors.name;
                    return newErrors;
                });
            }
        }} required errorMessage={errors.name} placeholder="e.g., Network Connectivity Issue" styles={{ fieldGroup: { borderRadius: 8 } }}/>

          <div className={styles.descriptionWrapper}>
            <TextField label={strings.Description} value={description} onChange={(_, v) => setDescription(v || "")} multiline rows={2} placeholder="Brief description of what this template is for" styles={{ fieldGroup: { borderRadius: 8 } }}/>
            <span className={styles.characterCount}>{description.length} characters</span>
          </div>
        </Stack>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.categorization}`}>
            <Icon iconName="Tag"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Categorization</div>
            <div className={styles.formSectionSubtitle}>
              Organize this template by category
            </div>
          </div>
        </div>

        <div className={styles.formGrid}>
          <TextField label={strings.Category} value={category} onChange={(_, v) => {
            setCategory(v || "");
            if (errors.category) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors.category;
                    return newErrors;
                });
            }
        }} required errorMessage={errors.category} placeholder="e.g., Network" styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <TextField label={strings.Subcategory} value={subcategory} onChange={(_, v) => setSubcategory(v || "")} placeholder="e.g., Wi-Fi" styles={{ fieldGroup: { borderRadius: 8 } }}/>
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.priority}`}>
            <Icon iconName="FavoriteStar"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Default Priority</div>
            <div className={styles.formSectionSubtitle}>
              Priority level for tickets created from this template
            </div>
          </div>
        </div>

        <div className={styles.prioritySelector}>
          {Object.values(TicketPriority).map((p) => {
            const config = priorityConfig[p];
            const isSelected = priority === p;
            return (<div key={p} className={`${styles.priorityOption} ${isSelected ? styles.prioritySelected : ""}`} style={{
                    "--priority-color": config.color,
                    "--priority-bg": config.bg,
                } as React.CSSProperties} onClick={() => setPriority(p)}>
                <Icon iconName={config.icon} className={styles.priorityIcon}/>
                <span className={styles.priorityLabel}>{p}</span>
              </div>);
        })}
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.appearance}`}>
            <Icon iconName="Color"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Appearance</div>
            <div className={styles.formSectionSubtitle}>
              Visual customization for this template
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <div className={styles.appearancePreview}>
            <div className={styles.previewCard} style={{
            backgroundColor: `${color}1a`,
            borderColor: color,
        }}>
              <div className={styles.previewIcon} style={{ color }}>
                <Icon iconName={iconName}/>
              </div>
              <div className={styles.previewContent}>
                <div className={styles.previewTitle}>{name || "Template Name"}</div>
                <div className={styles.previewCategory}>
                  {category || "Category"}
                  {subcategory && ` / ${subcategory}`}
                </div>
              </div>
            </div>
          </div>

          <IconPicker label={strings.TemplateSettingsIcon} value={iconName} onChange={setIconName}/>

          <ColorPickerField label={strings.TemplateSettingsAccentColor} value={color} onChange={setColor}/>
        </Stack>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.content}`}>
            <Icon iconName="Page"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Template Content</div>
            <div className={styles.formSectionSubtitle}>
              Default subject and description for new tickets
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <div className={styles.descriptionWrapper}>
            <TextField label={strings.TemplateSettingsSubjectTemplate} value={subjectTemplate} onChange={(_, v) => {
            setSubjectTemplate(v || "");
            if (errors.subjectTemplate) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors.subjectTemplate;
                    return newErrors;
                });
            }
        }} required errorMessage={errors.subjectTemplate} placeholder="e.g., [Network] Issue - " styles={{ fieldGroup: { borderRadius: 8 } }}/>
            <span className={styles.characterCount}>
              {subjectTemplate.length} characters
            </span>
          </div>

          <div className={styles.descriptionWrapper}>
            <TextField label={strings.TemplateSettingsDescriptionTemplate} value={descriptionTemplate} onChange={(_, v) => {
            setDescriptionTemplate(v || "");
            if (errors.descriptionTemplate) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors.descriptionTemplate;
                    return newErrors;
                });
            }
        }} multiline rows={8} required errorMessage={errors.descriptionTemplate} placeholder="Default description text..." styles={{ fieldGroup: { borderRadius: 8 } }}/>
            <span className={styles.characterCount}>
              {descriptionTemplate.length} characters
            </span>
          </div>
        </Stack>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.status}`}>
            <Icon iconName="ToggleRight"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Template Status</div>
            <div className={styles.formSectionSubtitle}>
              Control template availability
            </div>
          </div>
        </div>

        <div className={styles.toggleWrapper}>
          <Toggle label="Active" checked={isActive} onChange={(_, checked) => setIsActive(!!checked)} inlineLabel onText="Enabled" offText="Disabled" styles={{
            pill: { borderRadius: 12 },
        }}/>
          <div className={styles.toggleDescription}>
            {isActive
            ? "This template is available for users to select"
            : "This template is hidden from users"}
          </div>
        </div>
      </div>

      
      <div className={styles.actionRow}>
        <DefaultButton text={strings.Cancel} onClick={onCancel} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
        <PrimaryButton text={isSaving ? "Saving..." : strings.Save} onClick={handleSave} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
      </div>
    </div>);
};
export default TemplateForm;
