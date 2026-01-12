import * as React from "react";
import { Stack, PrimaryButton, DefaultButton, Panel, PanelType, TextField, Dropdown, IDropdownOption, Toggle, } from "@fluentui/react";
import { IServiceCatalogApprovalProfile, IServiceCatalogApprovalProfileInput, } from "../../../../data/models";
import styles from "../ServiceCatalogBuilder.module.scss";
import * as strings from "SupportHubWebPartStrings";
interface IApprovalProfileDraft {
    name: string;
    description?: string;
    isActive: boolean;
    approvalGroupId?: string;
    approvalFlowMode?: "single" | "multi";
    approvalFlowUrls?: string[];
}
export interface IApprovalProfilePanelProps {
    isOpen: boolean;
    onDismiss: () => void;
    onSave: (input: IServiceCatalogApprovalProfileInput, isEdit: boolean, existingId?: string) => Promise<void>;
    editingProfile?: IServiceCatalogApprovalProfile | null;
    assignmentGroupOptions: IDropdownOption[];
    isSaving: boolean;
}
const approvalModeOptions: IDropdownOption[] = [
    { key: "single", text: strings.ApprovalSingle },
    { key: "multi", text: strings.ApprovalMulti },
];
const createEmptyProfileDraft = (): IApprovalProfileDraft => ({
    name: "",
    description: "",
    isActive: true,
    approvalGroupId: "",
    approvalFlowMode: "single",
    approvalFlowUrls: [],
});
export const ApprovalProfilePanel: React.FC<IApprovalProfilePanelProps> = ({ isOpen, onDismiss, onSave, editingProfile, assignmentGroupOptions, isSaving, }) => {
    const [profileDraft, setProfileDraft] = React.useState<IApprovalProfileDraft>(createEmptyProfileDraft());
    const isEditing = Boolean(editingProfile);
    React.useEffect(() => {
        if (isOpen) {
            if (editingProfile) {
                setProfileDraft({
                    name: editingProfile.name,
                    description: editingProfile.description || "",
                    isActive: editingProfile.isActive !== false,
                    approvalGroupId: editingProfile.approvalGroupId || "",
                    approvalFlowMode: editingProfile.approvalFlowMode || "single",
                    approvalFlowUrls: editingProfile.approvalFlowUrls || [],
                });
            }
            else {
                setProfileDraft(createEmptyProfileDraft());
            }
        }
    }, [isOpen, editingProfile]);
    const handleSave = async () => {
        const input: IServiceCatalogApprovalProfileInput = {
            name: profileDraft.name,
            description: profileDraft.description,
            isActive: profileDraft.isActive,
            approvalGroupId: profileDraft.approvalGroupId || undefined,
            approvalFlowMode: profileDraft.approvalFlowMode || "single",
            approvalFlowUrls: profileDraft.approvalFlowUrls || [],
        };
        await onSave(input, isEditing, editingProfile?.id);
    };
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText={isEditing
            ? strings.ApprovalProfileTitleEdit
            : strings.ApprovalProfileTitleNew} closeButtonAriaLabel={strings.Close}>
      <Stack tokens={{ childrenGap: 12 }}>
        <TextField label={strings.ApprovalProfileNameLabel} value={profileDraft.name} onChange={(_, v) => setProfileDraft((prev: IApprovalProfileDraft) => ({
            ...prev,
            name: v || "",
        }))} required/>

        <TextField label={strings.Description} value={profileDraft.description || ""} onChange={(_, v) => setProfileDraft((prev: IApprovalProfileDraft) => ({
            ...prev,
            description: v || "",
        }))} multiline rows={3}/>

        <Toggle label={strings.Active} checked={profileDraft.isActive} onChange={(_, checked) => setProfileDraft((prev: IApprovalProfileDraft) => ({
            ...prev,
            isActive: Boolean(checked),
        }))}/>

        <Dropdown label={strings.ApprovalProfileGroupLabel} selectedKey={profileDraft.approvalGroupId || ""} options={assignmentGroupOptions} onChange={(_, opt) => setProfileDraft((prev: IApprovalProfileDraft) => ({
            ...prev,
            approvalGroupId: (opt?.key as string) || "",
        }))}/>

        <Dropdown label={strings.ApprovalFlowTypeLabel} selectedKey={profileDraft.approvalFlowMode || "single"} options={approvalModeOptions} onChange={(_, opt) => setProfileDraft((prev: IApprovalProfileDraft) => ({
            ...prev,
            approvalFlowMode: (opt?.key as "single" | "multi") || "single",
        }))}/>

        <TextField label={strings.SCBFlowURLsLabel} value={(profileDraft.approvalFlowUrls || []).join("\n")} onChange={(_, v) => setProfileDraft((prev: IApprovalProfileDraft) => ({
            ...prev,
            approvalFlowUrls: (v || "")
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean),
        }))} multiline rows={4} placeholder={strings.SCBFlowURLsPlaceholder}/>

        <Stack horizontal tokens={{ childrenGap: 10 }} className={styles.panelFooter}>
          <PrimaryButton text={isEditing ? strings.SaveProfile : strings.CreateProfile} onClick={handleSave} disabled={isSaving}/>
          <DefaultButton text={strings.Cancel} onClick={onDismiss}/>
        </Stack>
      </Stack>
    </Panel>);
};
export default ApprovalProfilePanel;
