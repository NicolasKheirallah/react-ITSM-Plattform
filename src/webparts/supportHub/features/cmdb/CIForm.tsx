import * as React from "react";
import { Stack, TextField, Dropdown, PrimaryButton, DefaultButton, IDropdownOption, Label, IconButton, Icon, MessageBar, MessageBarType, } from "@fluentui/react";
import { IConfigurationItem, CIType, CILifecycleState, } from "../../data/models";
import { CITypeFields } from "../../data/models/cmdb_schemas";
import { ISelectedCITypeInfo } from "./CITypeSelector";
import * as strings from "SupportHubWebPartStrings";
import styles from "./CIForm.module.scss";
export interface ICIFormProps {
    ci?: IConfigurationItem;
    onSave: (ci: Partial<IConfigurationItem>) => void;
    onCancel: () => void;
    isSaving?: boolean;
    selectedTypeInfo?: ISelectedCITypeInfo | null;
    onChangeType?: () => void;
    isCreateMode?: boolean;
}
interface IAttributePair {
    key: string;
    value: string;
}
const getCITypeIcon = (type: CIType): string => {
    const icons: Record<CIType, string> = {
        [CIType.Device]: "Devices2",
        [CIType.Server]: "Server",
        [CIType.Application]: "AppIconDefault",
        [CIType.Service]: "CloudImportExport",
    };
    return icons[type] || "Settings";
};
const getCITypeColor = (type: CIType): string => {
    const colors: Record<CIType, string> = {
        [CIType.Device]: "#0078d4",
        [CIType.Server]: "#5c2d91",
        [CIType.Application]: "#107c10",
        [CIType.Service]: "#ff8c00",
    };
    return colors[type] || "#605e5c";
};
export const CIForm: React.FC<ICIFormProps> = ({ ci, onSave, onCancel, isSaving, selectedTypeInfo, onChangeType, isCreateMode, }) => {
    const [name, setName] = React.useState(ci?.name || "");
    const [description, setDescription] = React.useState(ci?.description || "");
    const [type, setType] = React.useState<CIType>(ci?.type || selectedTypeInfo?.type || CIType.Device);
    const [lifecycleState, setLifecycleState] = React.useState<CILifecycleState>(ci?.lifecycleState || CILifecycleState.Production);
    const [environment, setEnvironment] = React.useState(ci?.environment || "");
    const [location, setLocation] = React.useState(ci?.location || "");
    const [errors, setErrors] = React.useState<Record<string, string>>({});
    const [specs, setSpecs] = React.useState<Record<string, string>>(() => {
        if (ci?.attributes) {
            return { ...ci.attributes };
        }
        return {};
    });
    const [customAttributes, setCustomAttributes] = React.useState<IAttributePair[]>(() => {
        if (ci?.attributes) {
            const definedKeys = new Set(CITypeFields[ci.type]?.map((f) => f.key) || []);
            return Object.entries(ci.attributes)
                .filter(([key]) => !definedKeys.has(key))
                .map(([key, value]) => ({ key, value }));
        }
        return [];
    });
    React.useEffect(() => {
        if (selectedTypeInfo?.type && !ci) {
            setType(selectedTypeInfo.type);
        }
    }, [selectedTypeInfo, ci]);
    const lifecycleConfig: Record<CILifecycleState, {
        color: string;
        bg: string;
        icon: string;
    }> = {
        [CILifecycleState.Production]: {
            color: "#107c10",
            bg: "#e8f5e9",
            icon: "StatusCircleCheckmark",
        },
        [CILifecycleState.Development]: {
            color: "#0078d4",
            bg: "#e8f4fd",
            icon: "TestBeaker",
        },
        [CILifecycleState.Planning]: {
            color: "#8764b8",
            bg: "#f3e8ff",
            icon: "TimelineProgress",
        },
        [CILifecycleState.Retiring]: {
            color: "#ff8c00",
            bg: "#fff4e5",
            icon: "Warning",
        },
        [CILifecycleState.Retired]: {
            color: "#605e5c",
            bg: "#f3f2f1",
            icon: "Archive",
        },
    };
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!name.trim())
            newErrors.name = strings.RequiredFieldMessage || "This field is required";
        const currentSchema = CITypeFields[type] || [];
        currentSchema.forEach((field) => {
            if (field.required && !specs[field.key]) {
                newErrors[field.key] = strings.RequiredFieldMessage || "This field is required";
            }
        });
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleSave = () => {
        if (!validate())
            return;
        const attrRecord: Record<string, string> = {};
        customAttributes.forEach((a) => {
            if (a.key.trim()) {
                attrRecord[a.key.trim()] = a.value;
            }
        });
        const currentFields = CITypeFields[type] || [];
        currentFields.forEach((field) => {
            if (specs[field.key]) {
                attrRecord[field.key] = specs[field.key];
            }
        });
        onSave({
            ciNumber: ci?.ciNumber,
            name,
            description,
            type,
            lifecycleState,
            environment,
            location,
            attributes: attrRecord,
        });
    };
    const handleSpecChange = (key: string, value: string) => {
        setSpecs((prev) => ({ ...prev, [key]: value }));
        if (errors[key]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[key];
                return newErrors;
            });
        }
    };
    const currentSchema = CITypeFields[type] || [];
    return (<div className={styles.formContainer}>
      {Object.keys(errors).length > 0 && (<MessageBar messageBarType={MessageBarType.error} className={styles.errorBanner}>
          Please fix the errors below.
        </MessageBar>)}

      
      {isCreateMode && (<div className={styles.typeIndicator}>
          <div className={styles.typeIndicatorIcon} style={{
                backgroundColor: selectedTypeInfo?.color || getCITypeColor(type),
            }}>
            <Icon iconName={selectedTypeInfo?.iconName || getCITypeIcon(type)}/>
          </div>
          <div className={styles.typeIndicatorContent}>
            <div className={styles.typeIndicatorLabel}>Configuration Item Type</div>
            <div className={styles.typeIndicatorName}>
              {(selectedTypeInfo?.type || type).charAt(0).toUpperCase() +
                (selectedTypeInfo?.type || type).slice(1)}
            </div>
            {selectedTypeInfo?.description && (<div className={styles.typeIndicatorDescription}>
                {selectedTypeInfo.description}
              </div>)}
          </div>
          {onChangeType && (<button className={styles.typeChangeBtn} onClick={onChangeType} type="button">
              <Icon iconName="Edit"/>
              Change
            </button>)}
        </div>)}

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.identification}`}>
            <Icon iconName="Info"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Basic Information</div>
            <div className={styles.formSectionSubtitle}>
              Name and description of the configuration item
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <TextField label={strings.CIFormNameLabel} value={name} onChange={(_, v) => {
            setName(v || "");
            if (errors.name) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors.name;
                    return newErrors;
                });
            }
        }} required errorMessage={errors.name} placeholder="e.g., PROD-WEB-01" styles={{ fieldGroup: { borderRadius: 8 } }}/>

          <div className={styles.descriptionWrapper}>
            <TextField label={strings.Description} multiline rows={3} value={description} onChange={(_, v) => setDescription(v || "")} placeholder="Describe this configuration item..." styles={{ fieldGroup: { borderRadius: 8 } }}/>
            <span className={styles.characterCount}>
              {description.length} characters
            </span>
          </div>
        </Stack>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.lifecycle}`}>
            <Icon iconName="Lifecycle"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Lifecycle State</div>
            <div className={styles.formSectionSubtitle}>
              Current lifecycle status of this CI
            </div>
          </div>
        </div>

        <div className={styles.lifecycleSelector}>
          {Object.values(CILifecycleState).map((state) => {
            const config = lifecycleConfig[state];
            const isSelected = lifecycleState === state;
            return (<div key={state} className={`${styles.lifecycleOption} ${isSelected ? styles.lifecycleSelected : ""}`} style={{
                    "--lifecycle-color": config.color,
                    "--lifecycle-bg": config.bg,
                } as React.CSSProperties} onClick={() => setLifecycleState(state)}>
                <Icon iconName={config.icon} className={styles.lifecycleIcon}/>
                <span className={styles.lifecycleLabel}>
                  {state.replace(/_/g, " ")}
                </span>
              </div>);
        })}
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.location}`}>
            <Icon iconName="POI"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Location & Environment</div>
            <div className={styles.formSectionSubtitle}>
              Physical or logical location details
            </div>
          </div>
        </div>

        <div className={styles.formGrid}>
          <Dropdown label={strings.CIFormEnvironmentLabel} selectedKey={environment} options={[
            { key: "", text: "Select environment..." },
            { key: "Production", text: "Production" },
            { key: "Staging", text: "Staging" },
            { key: "Development", text: "Development" },
            { key: "Test", text: "Test" },
            { key: "DR", text: "Disaster Recovery" },
        ]} onChange={(_, o) => setEnvironment((o?.key as string) || "")} styles={{ dropdown: { borderRadius: 8 } }}/>
          <TextField label={strings.CIFormLocationLabel} value={location} onChange={(_, v) => setLocation(v || "")} placeholder="e.g., Data Center A, Azure East US" styles={{ fieldGroup: { borderRadius: 8 } }}/>
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.technical}`}>
            <Icon iconName="Settings"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Technical Specifications</div>
            <div className={styles.formSectionSubtitle}>
              Type-specific configuration details
            </div>
          </div>
        </div>

        {currentSchema.length === 0 ? (<div className={styles.emptySpecs}>
            <Icon iconName="Info"/>
            <span>No specific fields for this type. Add custom attributes below.</span>
          </div>) : (<div className={styles.specsGrid}>
            {currentSchema.map((field) => {
                if (field.type === "dropdown" && field.options) {
                    return (<Dropdown key={field.key} label={field.label} options={[
                            { key: "", text: `Select ${field.label.toLowerCase()}...` },
                            ...field.options.map((o) => ({ key: o, text: o })),
                        ]} selectedKey={specs[field.key] || ""} onChange={(_, o) => handleSpecChange(field.key, (o?.key as string) || "")} required={field.required} errorMessage={errors[field.key]} styles={{ dropdown: { borderRadius: 8 } }}/>);
                }
                return (<TextField key={field.key} label={field.label} type={field.type === "number" ? "number" : "text"} value={specs[field.key] || ""} onChange={(_, v) => handleSpecChange(field.key, v || "")} required={field.required} errorMessage={errors[field.key]} placeholder={field.placeholder} styles={{ fieldGroup: { borderRadius: 8 } }}/>);
            })}
          </div>)}
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.attributes}`}>
            <Icon iconName="Tag"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Custom Attributes</div>
            <div className={styles.formSectionSubtitle}>
              Add additional key-value pairs
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 8 }}>
          {customAttributes.map((attr, index) => (<div key={index} className={styles.attributeRow}>
              <TextField placeholder="Key" value={attr.key} onChange={(_, v) => {
                const newAttrs = [...customAttributes];
                newAttrs[index].key = v || "";
                setCustomAttributes(newAttrs);
            }} styles={{
                root: { width: 150 },
                fieldGroup: { borderRadius: 8 }
            }}/>
              <TextField placeholder="Value" value={attr.value} onChange={(_, v) => {
                const newAttrs = [...customAttributes];
                newAttrs[index].value = v || "";
                setCustomAttributes(newAttrs);
            }} styles={{
                root: { flex: 1 },
                fieldGroup: { borderRadius: 8 }
            }}/>
              <IconButton iconProps={{ iconName: "Delete" }} title={strings.CIFormRemoveAttribute} className={styles.deleteAttrBtn} onClick={() => {
                const newAttrs = customAttributes.filter((_, i) => i !== index);
                setCustomAttributes(newAttrs);
            }}/>
            </div>))}

          <button type="button" className={styles.addAttributeBtn} onClick={() => setCustomAttributes([...customAttributes, { key: "", value: "" }])}>
            <Icon iconName="Add"/>
            {strings.CIFormAddAttribute}
          </button>
        </Stack>
      </div>

      
      <div className={styles.actionRow}>
        <DefaultButton text={strings.Cancel} onClick={onCancel} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
        <PrimaryButton text={isSaving
            ? "Saving..."
            : ci
                ? strings.CIFormSaveLabel
                : strings.CIFormCreateLabel} onClick={handleSave} disabled={isSaving || !name} styles={{ root: { borderRadius: 8 } }}/>
      </div>
    </div>);
};
export default CIForm;
