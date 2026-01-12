import * as React from "react";
import { Stack, TextField, Checkbox, Dropdown, IDropdownOption, Text, PrimaryButton, DefaultButton, MessageBar, MessageBarType, Icon, } from "@fluentui/react";
import { IServiceCatalogItem } from "../../../data/models";
import { PeoplePicker, PrincipalType, IPeoplePickerContext, } from "@pnp/spfx-controls-react/lib/PeoplePicker";
import { useAppContext } from "../../../state/AppContext";
import strings from "SupportHubWebPartStrings";
import styles from "./CatalogItemForm.module.scss";
export interface ICatalogItemFormProps {
    item: IServiceCatalogItem;
    onSubmit: (formData: Record<string, unknown>, attachments: File[]) => Promise<void>;
    onCancel: () => void;
    isSubmitting?: boolean;
    initialData?: Record<string, unknown>;
    initialAttachments?: File[];
    submitLabel?: string;
    onAddToCart?: (formData: Record<string, unknown>) => void;
    showAddToCart?: boolean;
}
export const CatalogItemForm: React.FC<ICatalogItemFormProps> = ({ item, onSubmit, onCancel, isSubmitting, initialData, initialAttachments, submitLabel, onAddToCart, showAddToCart, }) => {
    const { state } = useAppContext();
    const [formData, setFormData] = React.useState<Record<string, unknown>>({});
    const [schema, setSchema] = React.useState<any>(null);
    const [errors, setErrors] = React.useState<Record<string, string>>({});
    const [step, setStep] = React.useState<"form" | "review">("form");
    const [attachments, setAttachments] = React.useState<File[]>([]);
    const peoplePickerContext: IPeoplePickerContext | undefined = React.useMemo(() => {
        if (!state.webPartContext)
            return undefined;
        return {
            absoluteUrl: state.webPartContext.pageContext.web.absoluteUrl,
            msGraphClientFactory: state.webPartContext.msGraphClientFactory,
            spHttpClient: state.webPartContext.spHttpClient,
        } as unknown as IPeoplePickerContext;
    }, [state.webPartContext]);
    React.useEffect(() => {
        if (item.formSchema) {
            try {
                const parsedSchema = JSON.parse(item.formSchema);
                setSchema(parsedSchema);
                const defaults: Record<string, unknown> = {};
                Object.entries(parsedSchema.properties || {}).forEach(([key, property]: [
                    string,
                    any
                ]) => {
                    if (property.default !== undefined) {
                        defaults[key] = property.default;
                    }
                });
                setFormData({ ...defaults, ...(initialData || {}) });
            }
            catch (e) {
                console.error("Invalid form schema", e);
            }
        }
        else {
            setSchema(null);
            setFormData(initialData || {});
        }
        setErrors({});
        setStep("form");
        setAttachments(initialAttachments || []);
    }, [item, initialData, initialAttachments]);
    const handleStringChange = (key: string, value: string) => {
        setFormData((prev: any) => ({ ...prev, [key]: value }));
    };
    const handleBooleanChange = (key: string, checked: boolean) => {
        setFormData((prev: any) => ({ ...prev, [key]: checked }));
    };
    const handleDropdownChange = (key: string, option?: IDropdownOption) => {
        if (option) {
            setFormData((prev: any) => ({ ...prev, [key]: option.key }));
        }
    };
    const handleUserChange = (key: string, items: Array<{
        id?: string;
        loginName?: string;
        text?: string;
        secondaryText?: string;
    }>) => {
        const selected = items[0];
        if (!selected) {
            setFormData((prev) => ({ ...prev, [key]: undefined }));
            return;
        }
        setFormData((prev) => ({
            ...prev,
            [key]: {
                id: selected.id || selected.loginName || "",
                displayName: selected.text || "",
                email: selected.secondaryText || "",
            },
        }));
    };
    const validate = (): boolean => {
        const nextErrors: Record<string, string> = {};
        if (!schema || !schema.properties) {
            if (!String(formData["details"] || "").trim()) {
                nextErrors["details"] = strings.RequiredFieldMessage;
            }
            setErrors(nextErrors);
            return Object.keys(nextErrors).length === 0;
        }
        const requiredFields: string[] = schema.required || [];
        requiredFields.forEach((key: string) => {
            const property = schema.properties?.[key];
            const visibleWhen = property?.["x-visibleWhen"] as {
                field?: string;
                equals?: string;
            } | undefined;
            if (visibleWhen?.field) {
                const actual = formData[visibleWhen.field];
                const expected = visibleWhen.equals ?? "";
                const actualValue = typeof actual === "boolean"
                    ? actual
                        ? "true"
                        : "false"
                    : typeof actual === "number"
                        ? String(actual)
                        : typeof actual === "object"
                            ? (actual as {
                                displayName?: string;
                                email?: string;
                            }).displayName ||
                                (actual as {
                                    displayName?: string;
                                    email?: string;
                                }).email ||
                                ""
                            : String(actual ?? "");
                if (actualValue.toLowerCase() !== expected.toLowerCase()) {
                    return;
                }
            }
            const value = formData[key];
            if (value === undefined || value === null || value === "") {
                nextErrors[key] = strings.RequiredFieldMessage;
                return;
            }
            if (typeof value === "string" && !value.trim()) {
                nextErrors[key] = strings.RequiredFieldMessage;
                return;
            }
            if (typeof value === "object" &&
                Object.keys(value as object).length === 0) {
                nextErrors[key] = strings.RequiredFieldMessage;
            }
            if (schema.properties[key]?.type === "boolean" &&
                value !== true &&
                value !== false) {
                nextErrors[key] = strings.RequiredFieldMessage;
            }
        });
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };
    const shouldShowField = (key: string, property: any): boolean => {
        const visibleWhen = property?.["x-visibleWhen"] as {
            field?: string;
            equals?: string;
        } | undefined;
        if (!visibleWhen?.field) {
            return true;
        }
        const actual = formData[visibleWhen.field];
        const expected = visibleWhen.equals ?? "";
        const actualValue = typeof actual === "boolean"
            ? actual
                ? "true"
                : "false"
            : typeof actual === "number"
                ? String(actual)
                : typeof actual === "object"
                    ? (actual as {
                        displayName?: string;
                        email?: string;
                    }).displayName ||
                        (actual as {
                            displayName?: string;
                            email?: string;
                        }).email ||
                        ""
                    : String(actual ?? "");
        return actualValue.toLowerCase() === expected.toLowerCase();
    };
    const formatValue = (value: unknown): string => {
        if (value === undefined || value === null)
            return "";
        if (typeof value === "string" || typeof value === "number")
            return String(value);
        if (typeof value === "boolean")
            return value ? strings.YesLabel : strings.NoLabel;
        if (typeof value === "object") {
            const obj = value as {
                displayName?: string;
                email?: string;
            };
            return obj.displayName || obj.email || JSON.stringify(value);
        }
        return String(value);
    };
    const handleAttachmentChange = (files: FileList | null) => {
        if (!files)
            return;
        const next = Array.from(files);
        setAttachments((prev) => [...prev, ...next]);
    };
    const removeAttachment = (index: number) => {
        setAttachments((prev) => prev.filter((_, i) => i !== index));
    };
    const renderField = (key: string, property: any, required: boolean) => {
        const description = property.description as string | undefined;
        const placeholder = property["x-placeholder"] as string | undefined;
        const defaultValue = property.default as string | undefined;
        if (property.enum) {
            const options = property.enum.map((opt: string) => ({
                key: opt,
                text: opt,
            }));
            return (<Dropdown key={key} label={property.title || key} options={options} required={required} placeholder={placeholder} selectedKey={(formData[key] as string | undefined) ??
                    (defaultValue as string | undefined)} onChange={(_, opt) => handleDropdownChange(key, opt)} errorMessage={errors[key]}/>);
        }
        switch (property.type) {
            case "boolean":
                return (<Checkbox key={key} label={property.title || key} checked={(formData[key] as boolean | undefined) ?? defaultValue === "true"} onChange={(_, checked) => handleBooleanChange(key, !!checked)} className={styles.checkboxSpacing}/>);
            case "number":
                return (<TextField key={key} label={property.title || key} required={required} type="number" value={(formData[key] as string | undefined) ?? defaultValue ?? ""} onChange={(_, val) => handleStringChange(key, val || "")} description={description} placeholder={placeholder} errorMessage={errors[key]}/>);
            case "string":
            default:
                if (property.format === "user") {
                    return (<Stack key={key} tokens={{ childrenGap: 4 }}>
              <Text>{property.title || key}</Text>
              {peoplePickerContext ? (<PeoplePicker context={peoplePickerContext} personSelectionLimit={1} principalTypes={[PrincipalType.User]} onChange={(items) => handleUserChange(key, items)} showHiddenInUI={false}/>) : (<TextField placeholder={strings.EnterUserPlaceholder} value={String(formData[key] || "")} onChange={(_, val) => handleStringChange(key, val || "")}/>)}
              {description && (<Text variant="small" className={styles.fieldDescription}>
                  {description}
                </Text>)}
              {errors[key] && (<Text variant="small" className={styles.fieldError}>
                  {errors[key]}
                </Text>)}
            </Stack>);
                }
                return (<TextField key={key} label={property.title || key} required={required} type={property.format === "date" ? "date" : "text"} value={String(formData[key] ?? defaultValue ?? "")} onChange={(_, val) => handleStringChange(key, val || "")} multiline={property.format === "textarea"} description={description} placeholder={placeholder} errorMessage={errors[key]}/>);
        }
    };
    if (!schema || !schema.properties) {
        return (<Stack tokens={{ childrenGap: 15 }}>
        <Text>{strings.RequestDetailsPrompt}</Text>
        <TextField label={strings.ServiceCatalogAdditionalDetailsLabel} multiline rows={4} required value={String(formData["details"] || "")} onChange={(_, val) => handleStringChange("details", val || "")} errorMessage={errors["details"]}/>
        {errors["global"] && (<MessageBar messageBarType={MessageBarType.error}>
            {errors["global"]}
          </MessageBar>)}
        {item.allowAttachments !== false && (<Stack tokens={{ childrenGap: 8 }}>
            <Text variant="mediumPlus">{strings.Attachments}</Text>
            <input type="file" multiple onChange={(e) => handleAttachmentChange(e.target.files)}/>
            {attachments.length > 0 && (<Stack tokens={{ childrenGap: 6 }}>
                {attachments.map((file, index) => (<Stack key={`${file.name}-${index}`} horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.attachmentRow}>
                    <Stack>
                      <Text>{file.name}</Text>
                      <Text variant="small">
                        {(file.size / 1024).toFixed(1)} KB
                      </Text>
                    </Stack>
                    <DefaultButton text={strings.RemoveLabel} onClick={() => removeAttachment(index)}/>
                  </Stack>))}
              </Stack>)}
          </Stack>)}
        <Stack horizontal tokens={{ childrenGap: 10 }}>
          <PrimaryButton text={strings.ServiceCatalogSubmitRequest} onClick={async () => {
                if (!validate())
                    return;
                try {
                    await onSubmit(formData, attachments);
                }
                catch (e) {
                    setErrors((prev) => ({
                        ...prev,
                        global: (e as Error).message,
                    }));
                }
            }} disabled={isSubmitting}/>
          <DefaultButton text={strings.Cancel} onClick={onCancel} disabled={isSubmitting}/>
        </Stack>
      </Stack>);
    }
    const { properties, required = [] } = schema;
    return (<Stack tokens={{ childrenGap: 15 }}>
      {step === "form" && (<>
          {Object.keys(properties).map((key) => shouldShowField(key, properties[key])
                ? renderField(key, properties[key], required.includes(key))
                : null)}

          {item.allowAttachments !== false && (<Stack tokens={{ childrenGap: 8 }}>
              <Text variant="mediumPlus">{strings.Attachments}</Text>
              <input type="file" multiple onChange={(e) => handleAttachmentChange(e.target.files)}/>
              {attachments.length > 0 && (<Stack tokens={{ childrenGap: 6 }}>
                  {attachments.map((file, index) => (<Stack key={`${file.name}-${index}`} horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.attachmentRow}>
                      <Stack>
                        <Text>{file.name}</Text>
                        <Text variant="small">
                          {(file.size / 1024).toFixed(1)} KB
                        </Text>
                      </Stack>
                      <DefaultButton text={strings.RemoveLabel} onClick={() => removeAttachment(index)}/>
                    </Stack>))}
                </Stack>)}
            </Stack>)}

          {Object.keys(errors).length > 0 && (<MessageBar messageBarType={MessageBarType.error}>
              {errors["global"] || strings.RequiredFieldsMessage}
            </MessageBar>)}

          <Stack horizontal tokens={{ childrenGap: 10 }} className={styles.actionsRow}>
            <PrimaryButton text={strings.ReviewRequestLabel} onClick={() => {
                if (!validate())
                    return;
                setStep("review");
            }} disabled={isSubmitting}/>
            {showAddToCart && onAddToCart && (<DefaultButton text={strings.AddToCartLabel || "Save to Cart"} onClick={() => {
                    if (!validate())
                        return;
                    onAddToCart(formData);
                }} disabled={isSubmitting}/>)}
            <DefaultButton text={strings.Cancel} onClick={onCancel} disabled={isSubmitting}/>
          </Stack>
        </>)}

      {step === "review" && (<>
          <MessageBar messageBarType={MessageBarType.info}>
            {strings.ReviewRequestMessage}
          </MessageBar>
          <Stack tokens={{ childrenGap: 8 }}>
            {Object.keys(properties)
                .filter((key) => shouldShowField(key, properties[key]))
                .map((key) => (<Stack key={key} tokens={{ childrenGap: 2 }}>
                  <Text variant="small" className={styles.reviewLabel}>
                    {properties[key].title || key}
                  </Text>
                  <Text>{formatValue(formData[key]) || "-"}</Text>
                </Stack>))}
          </Stack>

          {attachments.length > 0 && (<Stack tokens={{ childrenGap: 6 }}>
              <Text variant="mediumPlus">{strings.Attachments}</Text>
              {attachments.map((file) => (<Stack key={file.name} horizontal tokens={{ childrenGap: 8 }}>
                  <Icon iconName="Attach"/>
                  <Text>
                    {file.name} ({(file.size / 1024).toFixed(1)} KB)
                  </Text>
                </Stack>))}
            </Stack>)}

          <Stack tokens={{ childrenGap: 6 }}>
            <Text variant="mediumPlus">{strings.RequestSummaryLabel}</Text>
            {item.deliveryTime && (<Text>
                <Icon iconName="DeliveryTruck"/> {item.deliveryTime}
              </Text>)}
            {item.slaLabel && (<Text>
                <Icon iconName="Timer"/> {item.slaLabel}
              </Text>)}
            {item.requiresApproval && (<Text>
                <Icon iconName="Shield"/> {strings.ApprovalRequiredLabel}
              </Text>)}
            {item.price !== undefined && (<Text>
                <Icon iconName="Money"/>{" "}
                {item.price === 0
                    ? strings.PriceFreeLabel
                    : `${item.currency || "USD"} ${item.price.toFixed(2)}`}
              </Text>)}
          </Stack>
          {errors["global"] && (<MessageBar messageBarType={MessageBarType.error}>
              {errors["global"]}
            </MessageBar>)}

          <Stack horizontal tokens={{ childrenGap: 10 }} className={styles.actionsRow}>
            <DefaultButton text={strings.BackLabel} onClick={() => setStep("form")} disabled={isSubmitting}/>
            <PrimaryButton text={submitLabel || strings.ServiceCatalogSubmitRequest} onClick={async () => {
                try {
                    await onSubmit(formData, attachments);
                }
                catch (e) {
                    setErrors((prev) => ({
                        ...prev,
                        global: (e as Error).message,
                    }));
                    setStep("form");
                }
            }} disabled={isSubmitting}/>
          </Stack>
        </>)}
    </Stack>);
};
