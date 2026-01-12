import * as React from "react";
import { Panel, PanelType, Stack, TextField, Dropdown, IDropdownOption, DatePicker, PrimaryButton, DefaultButton, MessageBar, MessageBarType, Pivot, PivotItem, Text, Separator, ProgressIndicator, Checkbox, } from "@fluentui/react";
import { PeoplePicker } from "@pnp/spfx-controls-react/lib/PeoplePicker";
import { ChangeType, RiskLevel, IChangeRequest, TicketPriority, } from "../../data/models";
import { StatusBadge, PriorityBadge } from "../../components/common";
import { ConflictAnalysisPanel } from "./components/ConflictAnalysisPanel";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ChangePanel.module.scss";
import { ChangeTemplateSelector } from "./components/ChangeTemplateSelector";
import { ChangeWorkflowStepper } from "./components/ChangeWorkflowStepper";
import { RiskAssessmentPanel } from "./components/RiskAssessmentPanel";
import { useChangePanelLogic } from "./hooks/useChangePanelLogic";
export interface IChangePanelProps {
    isOpen: boolean;
    mode: "view" | "create" | "edit";
    changeId: string | null;
    onDismiss: () => void;
}
export const ChangePanel: React.FC<IChangePanelProps> = (props) => {
    const { isOpen, mode, changeId, onDismiss } = props;
    const { state, actions } = useChangePanelLogic({
        isOpen,
        mode,
        changeId,
        onDismiss,
    });
    const { change, isLoading, isSaving, error, activeTab, showSelector, isEditing, conflicts, blackoutConflicts, formData, peoplePickerContext, assignmentGroups, showRiskPanel, } = state;
    const { setFormData, setActiveTab, handleSave, handleTransition, handleSelectType, handleSelectTemplate, handleUserChange, setShowRiskPanel, handleRiskSave, setIsEditing, } = actions;
    const typeOptions: IDropdownOption[] = [
        { key: ChangeType.Standard, text: "Standard" },
        { key: ChangeType.Normal, text: "Normal" },
        { key: ChangeType.Emergency, text: "Emergency" },
    ];
    const riskOptions: IDropdownOption[] = [
        { key: RiskLevel.Low, text: "Low" },
        { key: RiskLevel.Medium, text: "Medium" },
        { key: RiskLevel.High, text: "High" },
    ];
    const renderGeneralTab = () => (<Stack tokens={{ childrenGap: 15 }} className={styles.section}>
      <TextField label={strings.Subject} required value={formData.subject} onChange={(e, v) => setFormData({ ...formData, subject: v })}/>
      <TextField label={strings.Description} multiline rows={4} value={formData.description} onChange={(e, v) => setFormData({ ...formData, description: v })}/>
      <Stack horizontal tokens={{ childrenGap: 20 }}>
        <Dropdown label={strings.ChangeType} options={typeOptions} selectedKey={formData.type} onChange={(e, o) => setFormData({ ...formData, type: o?.key as ChangeType })} styles={{ root: { width: 200 } }}/>
        <PeoplePicker context={peoplePickerContext as any} titleText={strings.Requester} personSelectionLimit={1} defaultSelectedUsers={[formData.requester?.email || ""]} showtooltip={true} onChange={handleUserChange}/>
      </Stack>
      <Dropdown label="Assignment Group" options={[
            { key: "", text: "Select Group" },
            ...assignmentGroups.map((g) => ({ key: g.id, text: g.name })),
        ]} selectedKey={formData.assignmentGroupId || ""} onChange={(e, o) => setFormData({ ...formData, assignmentGroupId: String(o?.key) })} styles={{ root: { width: 300 } }}/>
    </Stack>);
    const renderPlanTab = () => (<Stack tokens={{ childrenGap: 15 }} className={styles.section}>
      <TextField label={strings.ImplementationPlan} multiline rows={6} required value={formData.implementationPlan} onChange={(e, v) => setFormData({ ...formData, implementationPlan: v })}/>
      <TextField label={strings.BackoutPlan} multiline rows={6} required value={formData.backoutPlan} onChange={(e, v) => setFormData({ ...formData, backoutPlan: v })}/>
      <TextField label="Test Plan" multiline rows={6} required value={formData.testPlan} onChange={(e, v) => setFormData({ ...formData, testPlan: v })}/>
    </Stack>);
    const renderScheduleTab = () => (<Stack tokens={{ childrenGap: 15 }} className={styles.section}>
      <Stack horizontal tokens={{ childrenGap: 20 }}>
        <DatePicker label="Planned Start Date" value={formData.plannedStartDate
            ? new Date(formData.plannedStartDate)
            : undefined} onSelectDate={(d) => setFormData({ ...formData, plannedStartDate: d?.toISOString() })}/>
        <DatePicker label="Planned End Date" value={formData.plannedEndDate
            ? new Date(formData.plannedEndDate)
            : undefined} onSelectDate={(d) => setFormData({ ...formData, plannedEndDate: d?.toISOString() })}/>
      </Stack>

      <Separator />
      <Text variant="mediumPlus" styles={{ root: { fontWeight: 600 } }}>
        Conflict Analysis
      </Text>
      {formData.plannedStartDate && formData.plannedEndDate ? (<ConflictAnalysisPanel change={change || ({ ...formData, id: changeId || "new" } as IChangeRequest)} conflicts={conflicts} blackoutWindows={blackoutConflicts}/>) : (<MessageBar>Select Planned Dates to analyze conflicts.</MessageBar>)}

      <Separator />
      <Stack tokens={{ childrenGap: 10 }}>
        <Text variant="mediumPlus" styles={{ root: { fontWeight: 600 } }}>
          Outage Details
        </Text>
        <Checkbox label="This change requires service outage" checked={formData.outageRequired} onChange={(e, v) => setFormData({ ...formData, outageRequired: !!v })}/>
        {formData.outageRequired && (<Stack horizontal tokens={{ childrenGap: 20 }}>
            <DatePicker label="Outage Start" value={formData.outageStartTime
                ? new Date(formData.outageStartTime)
                : undefined} onSelectDate={(d) => setFormData({ ...formData, outageStartTime: d?.toISOString() })}/>
            <DatePicker label="Outage End" value={formData.outageEndTime
                ? new Date(formData.outageEndTime)
                : undefined} onSelectDate={(d) => setFormData({ ...formData, outageEndTime: d?.toISOString() })}/>
          </Stack>)}
      </Stack>
    </Stack>);
    const renderRiskTab = () => (<Stack tokens={{ childrenGap: 15 }} className={styles.section}>
      <Stack horizontal verticalAlign="end" tokens={{ childrenGap: 20 }}>
        <Dropdown label="Risk Level" options={riskOptions} selectedKey={formData.riskLevel} onChange={(e, o) => setFormData({ ...formData, riskLevel: o?.key as RiskLevel })} styles={{ root: { width: 200 } }} disabled={true}/>
        <PrimaryButton text="Perform Risk Assessment" iconProps={{ iconName: "AssessmentGroup" }} onClick={() => setShowRiskPanel(true)}/>
      </Stack>
    </Stack>);
    const renderCommands = () => (<Stack horizontal horizontalAlign="end" tokens={{ childrenGap: 10 }}>
      {isEditing ? (<>
          <PrimaryButton text="Save" onClick={handleSave} disabled={isSaving}/>
          <DefaultButton text="Cancel" onClick={() => setIsEditing(false)} disabled={isSaving}/>
        </>) : (<>
          <PrimaryButton text="Edit" onClick={() => setIsEditing(true)} iconProps={{ iconName: "Edit" }}/>
          <DefaultButton text="Close" onClick={onDismiss}/>
        </>)}
    </Stack>);
    const renderWorkflowActions = () => {
        if (!change || isEditing)
            return null;
        return (<Stack horizontal tokens={{ childrenGap: 10 }}>
        
        <ChangeWorkflowStepper currentStatus={change.status} onTransition={handleTransition}/>
      </Stack>);
    };
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText={mode === "create"
            ? "Create Change Request"
            : change
                ? change.changeNumber
                : "Loading..."} onRenderFooterContent={renderCommands} isFooterAtBottom={true}>
      {showSelector ? (<ChangeTemplateSelector onSelectType={handleSelectType} onSelectTemplate={handleSelectTemplate} onCancel={onDismiss}/>) : (<Stack tokens={{ childrenGap: 20 }}>
          {error && (<MessageBar messageBarType={MessageBarType.error} onDismiss={() => { }}>
              {error}
            </MessageBar>)}

          {isLoading ? (<ProgressIndicator label="Loading change details..."/>) : (<>
              {change && (<Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                  <Stack horizontal tokens={{ childrenGap: 10 }}>
                    <StatusBadge status={change.status}/>
                    <PriorityBadge priority={TicketPriority.Medium}/>
                  </Stack>
                  {!isEditing && renderWorkflowActions()}
                </Stack>)}

              <Pivot selectedKey={activeTab} onLinkClick={(item) => setActiveTab(item?.props.itemKey || "")}>
                <PivotItem headerText="General" itemKey="general">
                  {renderGeneralTab()}
                </PivotItem>
                <PivotItem headerText="Planning" itemKey="planning">
                  {renderPlanTab()}
                </PivotItem>
                <PivotItem headerText="Schedule" itemKey="schedule">
                  {renderScheduleTab()}
                </PivotItem>
                <PivotItem headerText="Risk" itemKey="risk">
                  {renderRiskTab()}
                </PivotItem>
              </Pivot>
            </>)}
        </Stack>)}
      {showRiskPanel && (<RiskAssessmentPanel isOpen={showRiskPanel} onDismiss={() => setShowRiskPanel(false)} onSave={handleRiskSave}/>)}
    </Panel>);
};
