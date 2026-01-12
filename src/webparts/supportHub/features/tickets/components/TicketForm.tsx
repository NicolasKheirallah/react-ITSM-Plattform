import * as React from "react";
import { Stack, TextField, Dropdown, IDropdownOption, Icon, MessageBar, MessageBarType, } from "@fluentui/react";
import * as strings from "SupportHubWebPartStrings";
import styles from "../TicketPanel.module.scss";
import { ICreateTicketRequest, TicketPriority, IAssignmentGroup, } from "../../../data/models";
import { ISelectedTemplateInfo } from "../components/IncidentTemplateSelector";
export interface ITicketFormProps {
    mode: "view" | "create" | "edit";
    formData: Partial<ICreateTicketRequest>;
    formErrors: Record<string, string>;
    selectedTemplateInfo: ISelectedTemplateInfo | null;
    isAgent: boolean;
    assignmentGroups: IAssignmentGroup[];
    error: string | null;
    onFieldChange: (field: keyof ICreateTicketRequest, value: unknown) => void;
    onShowTemplateSelector: () => void;
    onErrorDismiss: () => void;
}
export const TicketForm: React.FC<ITicketFormProps> = ({ mode, formData, formErrors, selectedTemplateInfo, isAgent, assignmentGroups, error, onFieldChange, onShowTemplateSelector, onErrorDismiss, }) => {
    const groupOptions: IDropdownOption[] = [
        { key: "", text: strings.TicketSelectGroup },
        ...assignmentGroups.map((g) => ({ key: g.id, text: g.name })),
    ];
    return (<div className={styles.formContainer}>
      {error && (<MessageBar messageBarType={MessageBarType.error} onDismiss={onErrorDismiss}>
          {error}
        </MessageBar>)}

      {mode === "create" && (<div className={styles.templateIndicator}>
          <div className={styles.templateIndicatorIcon}>
            <Icon iconName={selectedTemplateInfo?.iconName || "Warning"}/>
          </div>
          <div className={styles.templateIndicatorContent}>
            <div className={styles.templateIndicatorLabel}>
              {selectedTemplateInfo ? "Template" : "Incident Type"}
            </div>
            <div className={styles.templateIndicatorName}>
              {selectedTemplateInfo?.name || "Blank Incident"}
            </div>
            {selectedTemplateInfo?.category && (<div className={styles.templateIndicatorCategory}>
                {selectedTemplateInfo.category}
              </div>)}
          </div>
          <button className={styles.templateChangeBtn} onClick={onShowTemplateSelector} type="button">
            <Icon iconName="Edit"/>
            Change
          </button>
        </div>)}

      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.description}`}>
            <Icon iconName="TextDocument"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Details</div>
            <div className={styles.formSectionSubtitle}>
              Describe your issue or request
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <TextField label={strings.Subject} required placeholder="Brief summary of your issue..." value={formData.subject} onChange={(_, value) => onFieldChange("subject", value)} errorMessage={formErrors.subject} styles={{
            fieldGroup: { borderRadius: 8 },
        }}/>

          <div className={styles.descriptionWrapper}>
            <TextField label={strings.Description} required multiline rows={5} placeholder="Provide detailed information about your issue or request..." value={formData.description} onChange={(_, value) => onFieldChange("description", value)} errorMessage={formErrors.description} className={styles.descriptionField} styles={{
            fieldGroup: { borderRadius: 8 },
        }}/>
            <span className={`${styles.characterCount} ${(formData.description?.length || 0) > 900
            ? styles.characterCountWarning
            : ""} ${(formData.description?.length || 0) > 1000
            ? styles.characterCountError
            : ""}`}>
              {formData.description?.length || 0} / 1000
            </span>
          </div>
        </Stack>
      </div>

      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.priority}`}>
            <Icon iconName="FlagSolid"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Priority</div>
            <div className={styles.formSectionSubtitle}>
              How urgent is this issue?
            </div>
          </div>
        </div>

        <div className={styles.prioritySelector}>
          {[
            {
                key: TicketPriority.Critical,
                label: strings.PriorityCritical,
                style: styles.priorityCritical,
            },
            {
                key: TicketPriority.High,
                label: strings.PriorityHigh,
                style: styles.priorityHigh,
            },
            {
                key: TicketPriority.Medium,
                label: strings.PriorityMedium,
                style: styles.priorityMedium,
            },
            {
                key: TicketPriority.Low,
                label: strings.PriorityLow,
                style: styles.priorityLow,
            },
        ].map((option) => (<div key={option.key} className={`${styles.priorityOption} ${option.style} ${formData.priority === option.key ? styles.prioritySelected : ""}`} onClick={() => onFieldChange("priority", option.key)}>
              <div className={styles.priorityDot}/>
              <div className={styles.priorityLabel}>{option.label}</div>
            </div>))}
        </div>
        {formErrors.priority && (<div className={styles.fieldError}>
            <Icon iconName="ErrorBadge"/>
            {formErrors.priority}
          </div>)}
      </div>

      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.category}`}>
            <Icon iconName="Tag"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Category</div>
            <div className={styles.formSectionSubtitle}>
              Select the category that best fits your issue
            </div>
          </div>
        </div>

        <div className={styles.categoryGrid}>
          {[
            {
                key: "Hardware",
                icon: "Devices3",
                text: strings.TicketCategoryHardware,
            },
            {
                key: "Software",
                icon: "AppIconDefault",
                text: strings.TicketCategorySoftware,
            },
            {
                key: "Network",
                icon: "Globe",
                text: strings.TicketCategoryNetwork,
            },
            { key: "Email", icon: "Mail", text: strings.TicketCategoryEmail },
            {
                key: "Access",
                icon: "Permissions",
                text: strings.TicketCategoryAccess,
            },
            { key: "Other", icon: "More", text: strings.TicketCategoryOther },
        ].map((cat) => (<div key={cat.key} className={`${styles.categoryChip} ${formData.category === cat.key ? styles.categoryChipSelected : ""}`} onClick={() => onFieldChange("category", cat.key)}>
              <Icon iconName={cat.icon}/>
              {cat.text}
            </div>))}
        </div>
        {formErrors.category && (<div className={styles.fieldError}>
            <Icon iconName="ErrorBadge"/>
            {formErrors.category}
          </div>)}
      </div>

      {isAgent && (<div className={styles.formSection}>
          <div className={styles.formSectionHeader}>
            <div className={`${styles.formSectionIcon} ${styles.assignment}`}>
              <Icon iconName="Group"/>
            </div>
            <div>
              <div className={styles.formSectionTitle}>Assignment</div>
              <div className={styles.formSectionSubtitle}>
                Assign to a support group
              </div>
            </div>
          </div>

          <Dropdown placeholder={strings.TicketSelectGroup} selectedKey={formData.assignmentGroupId || ""} options={groupOptions} onChange={(_, option) => onFieldChange("assignmentGroupId", option?.key as string)} styles={{
                dropdown: { borderRadius: 8 },
            }}/>
        </div>)}
    </div>);
};
