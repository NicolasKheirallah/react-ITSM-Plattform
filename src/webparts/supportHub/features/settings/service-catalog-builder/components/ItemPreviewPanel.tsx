import * as React from "react";
import { Stack, Text, Panel, PanelType, Icon, Separator, MessageBar, MessageBarType, } from "@fluentui/react";
import { IServiceCatalogItem } from "../../../../data/models";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ItemPreviewPanel.module.scss";
const safeIconName = (name?: string): string => {
    if (!name)
        return "Box";
    return name.replace(/[^a-zA-Z0-9]/g, "");
};
const getIconPreviewStyle = (color?: string): React.CSSProperties => ({
    backgroundColor: color ? `${color}20` : "#f3f2f1",
    color: color || "#0078d4",
});
const getFieldTypeLabels = (): Record<string, string> => ({
    text: strings.FieldTypeText,
    textarea: strings.FieldTypeTextArea,
    dropdown: strings.FieldTypeDropdown,
    checkbox: strings.FieldTypeCheckbox,
    date: strings.FieldTypeDate,
    number: strings.FieldTypeNumber,
    user: strings.FieldTypeUser,
});
export interface IItemPreviewPanelProps {
    isOpen: boolean;
    onDismiss: () => void;
    previewItem: IServiceCatalogItem | null;
    assignmentGroupMap: Map<string, string>;
}
export const ItemPreviewPanel: React.FC<IItemPreviewPanelProps> = ({ isOpen, onDismiss, previewItem, assignmentGroupMap, }) => {
    const previewSchema = React.useMemo(() => {
        if (!previewItem || !previewItem.formSchema) {
            return { fields: [], isValid: true };
        }
        try {
            const parsed = JSON.parse(previewItem.formSchema);
            return {
                fields: Array.isArray(parsed) ? parsed : [],
                isValid: true,
            };
        }
        catch {
            return { fields: [], isValid: false };
        }
    }, [previewItem]);
    const validationIssues = React.useMemo(() => {
        if (!previewItem)
            return [];
        const issues: string[] = [];
        if (!previewItem.name?.trim()) {
            issues.push(strings.NameRequired);
        }
        if (!previewItem.category?.trim()) {
            issues.push(strings.SCBCategoryLabel + " " + strings.Required);
        }
        if (previewItem.requiresApproval) {
            const hasFlows = (previewItem.approvalFlowUrls &&
                previewItem.approvalFlowUrls.length > 0) ||
                Boolean(previewItem.approvalFlowUrl) ||
                Boolean(previewItem.approvalProfileId);
            if (!hasFlows) {
                issues.push(strings.ApprovalRequiredLabel);
            }
            if (previewItem.approvalFlowMode === "multi" &&
                (!previewItem.approvalFlowUrls ||
                    previewItem.approvalFlowUrls.length === 0)) {
                issues.push(strings.SCBPreviewReqApproval);
            }
        }
        if (!previewSchema.isValid) {
            issues.push(strings.SCBPreviewReadiness);
        }
        return issues;
    }, [previewItem, previewSchema]);
    if (!previewItem) {
        return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText={strings.ServiceCatalogPreviewDefaultTitle} closeButtonAriaLabel={strings.Close}>
        <Text>{strings.SCBPreviewNoItem}</Text>
      </Panel>);
    }
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText={strings.ServiceCatalogPreviewTitle.replace("{0}", previewItem.name)} closeButtonAriaLabel={strings.Close}>
      <Stack tokens={{ childrenGap: 16 }}>
        {validationIssues.length > 0 && (<MessageBar messageBarType={MessageBarType.warning}>
            <Stack tokens={{ childrenGap: 6 }}>
              <Text variant="small" className={styles.bold}>
                {strings.SCBPreviewReadiness}
              </Text>
              <Stack>
                {validationIssues.map((issue, idx) => (<Text key={idx} variant="small">
                    • {issue}
                  </Text>))}
              </Stack>
            </Stack>
          </MessageBar>)}

        <Stack horizontal tokens={{ childrenGap: 16 }} verticalAlign="center">
          <div className={styles.iconPreview} style={getIconPreviewStyle(previewItem.color)}>
            <Icon iconName={safeIconName(previewItem.iconName)}/>
          </div>
          <Stack>
            <Text variant="large" className={styles.bold}>
              {previewItem.name}
            </Text>
            <Text className={styles.subtleText}>
              {previewItem.shortDescription ||
            previewItem.description ||
            strings.NoDescriptionProvided}
            </Text>
          </Stack>
        </Stack>

        <Separator />

        <Stack tokens={{ childrenGap: 8 }}>
          <Text variant="mediumPlus" className={styles.sectionTitle}>
            {strings.SCBBasicsTitle}
          </Text>
          <Text>
            {strings.Category}: {previewItem.category || "—"}
          </Text>
          <Text>
            {strings.Status}: {previewItem.status || "draft"}
          </Text>
          <Text>
            {strings.Active}:{" "}
            {previewItem.isActive ? strings.YesLabel : strings.NoLabel}
          </Text>
          <Text>
            {strings.TemplateLabel}:{" "}
            {previewItem.isTemplate ? strings.YesLabel : strings.NoLabel}
          </Text>
          <Text>
            {strings.VersionLabel}: {previewItem.version || 1}
          </Text>
        </Stack>

        <Separator />

        <Stack tokens={{ childrenGap: 8 }}>
          <Text variant="mediumPlus" className={styles.sectionTitle}>
            {strings.SCBFormPreviewTitle}
          </Text>
          {!previewSchema.isValid && (<Text className={styles.subtleText}>
              {strings.SCBPreviewReadiness}
            </Text>)}
          {previewSchema.isValid && previewSchema.fields.length === 0 && (<Text className={styles.subtleText}>
              {strings.SCBPreviewNoItem}
            </Text>)}
          {previewSchema.isValid &&
            previewSchema.fields.length > 0 &&
            previewSchema.fields.map((field: any) => (<Stack key={field.name} horizontal tokens={{ childrenGap: 8 }}>
                <Text className={styles.fieldLabel}>{field.label}</Text>
                <Text className={styles.subtleText}>
                  ({getFieldTypeLabels()[field.type] || field.type}
                  {field.required ? ", " + strings.Required : ""})
                </Text>
              </Stack>))}
        </Stack>

        <Separator />

        <Stack tokens={{ childrenGap: 8 }}>
          <Text variant="mediumPlus" className={styles.sectionTitle}>
            {strings.SCBGovernanceTitle}
          </Text>
          <Text>
            {strings.SCBRequiresApprovalLabel}:{" "}
            {previewItem.requiresApproval ? strings.YesLabel : strings.NoLabel}
          </Text>
          <Text>
            {strings.SCBPreviewFlowMode}:{" "}
            {previewItem.approvalFlowMode || "single"}
          </Text>
          <Text>
            {strings.SCBApprovalProfileLabel}:{" "}
            {previewItem.approvalProfileId || "—"}
          </Text>
          <Text>
            {strings.SCBPreviewFlowURLs}:{" "}
            {previewItem.approvalFlowUrls?.length
            ? previewItem.approvalFlowUrls.join(", ")
            : previewItem.approvalFlowUrl || "—"}
          </Text>
        </Stack>

        <Separator />

        <Stack tokens={{ childrenGap: 8 }}>
          <Text variant="mediumPlus" className={styles.sectionTitle}>
            {strings.SCBRoutingTitle}
          </Text>
          <Text>
            {strings.SCBPreviewDelivery}: {previewItem.defaultPriority || "—"}
          </Text>
          <Text>
            {strings.SCBApprovalGroupLabel}:{" "}
            {previewItem.defaultAssignmentGroupId
            ? assignmentGroupMap.get(previewItem.defaultAssignmentGroupId) ||
                previewItem.defaultAssignmentGroupId
            : "—"}
          </Text>
          <Text>
            {strings.SCBDeliveryTimeLabel}:{" "}
            {previewItem.deliveryTime ||
            `${previewItem.estimatedDeliveryDays} ${strings.Days}`}
          </Text>
          <Text>
            {strings.SCBPreviewPrice}: {previewItem.price || 0}
          </Text>
          <Text>
            {strings.CostLabel}: {previewItem.cost || 0}
          </Text>
          <Text>
            {strings.CurrencyLabel}: {previewItem.currency || "SEK"}
          </Text>
        </Stack>
      </Stack>
    </Panel>);
};
