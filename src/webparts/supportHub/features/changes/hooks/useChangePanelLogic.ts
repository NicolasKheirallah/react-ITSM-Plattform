import { useState, useEffect, useMemo, useCallback } from "react";
import { IChangeRequest, ICreateChangeRequest, IUpdateChangeRequest, ChangeType, ChangeStatus, RiskLevel, IChangeConflict, IUserReference, IBlackoutWindow, IStandardChangeTemplate, } from "../../../data/models";
import { useAppContext, useDataProvider, useAssignmentGroups, } from "../../../state/AppContext";
import { ChangeWorkflowService, ChangeConflictService, } from "../../../services";
import { IPeoplePickerContext } from "@pnp/spfx-controls-react/lib/PeoplePicker";
export interface IUseChangePanelLogicProps {
    isOpen: boolean;
    mode: "view" | "create" | "edit";
    changeId: string | null;
    onDismiss: () => void;
}
interface ChangeFormState extends Partial<ICreateChangeRequest> {
    requester?: IUserReference;
    standardChangeTemplateId?: string;
}
export const useChangePanelLogic = ({ isOpen, mode, changeId, onDismiss, }: IUseChangePanelLogicProps) => {
    const { state } = useAppContext();
    const dataProvider = useDataProvider();
    const assignmentGroups = useAssignmentGroups();
    const workflowService = useMemo(() => ChangeWorkflowService.getInstance(), []);
    const conflictService = useMemo(() => (dataProvider ? new ChangeConflictService(dataProvider) : null), [dataProvider]);
    const [change, setChange] = useState<IChangeRequest | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState("general");
    const [showSelector, setShowSelector] = useState(false);
    const [isEditing, setIsEditing] = useState(mode === "edit" || mode === "create");
    const [conflicts, setConflicts] = useState<IChangeConflict[]>([]);
    const [blackoutConflicts, setBlackoutConflicts] = useState<IBlackoutWindow[]>([]);
    const [isCheckingConflicts, setIsCheckingConflicts] = useState(false);
    const [showRiskPanel, setShowRiskPanel] = useState(false);
    const [formData, setFormData] = useState<ChangeFormState>({
        type: ChangeType.Normal,
        subject: "",
        description: "",
        riskLevel: RiskLevel.Medium,
        implementationPlan: "",
        backoutPlan: "",
        testPlan: "",
        affectedCIIds: [],
        status: ChangeStatus.New,
        outageRequired: false,
    });
    const peoplePickerContext: IPeoplePickerContext | undefined = useMemo(() => {
        if (!state.webPartContext)
            return undefined;
        return {
            absoluteUrl: state.webPartContext.pageContext.web.absoluteUrl,
            msGraphClientFactory: state.webPartContext.msGraphClientFactory,
            spHttpClient: state.webPartContext.spHttpClient,
        } as any;
    }, [state.webPartContext]);
    const loadChange = useCallback(async () => {
        if (!dataProvider || !changeId)
            return;
        setIsLoading(true);
        setError(null);
        const res = await dataProvider.getChangeRequest(changeId);
        if (res.success && res.data) {
            setChange(res.data);
            setFormData({
                ...res.data,
                requester: res.data.requester,
            });
        }
        else {
            setError((res as any).errorMessage || "Failed to load change");
        }
        setIsLoading(false);
    }, [dataProvider, changeId]);
    useEffect(() => {
        if (isOpen && changeId && mode !== "create") {
            loadChange();
        }
        else if (mode === "create") {
            setChange(null);
            setFormData({
                type: ChangeType.Normal,
                status: ChangeStatus.New,
                subject: "",
                description: "",
                riskLevel: RiskLevel.Medium,
                implementationPlan: "",
                backoutPlan: "",
                testPlan: "",
                affectedCIIds: [],
                outageRequired: false,
                requester: state.currentUser
                    ? { ...state.currentUser, id: state.currentUser.id }
                    : undefined,
            });
            setConflicts([]);
            setBlackoutConflicts([]);
            setActiveTab("general");
            setShowSelector(true);
        }
    }, [isOpen, changeId, mode, state.currentUser, loadChange]);
    useEffect(() => {
        setIsEditing(mode === "edit" || mode === "create");
    }, [mode, isOpen]);
    useEffect(() => {
        const checkConflicts = async () => {
            if (!conflictService ||
                !formData.plannedStartDate ||
                !formData.plannedEndDate)
                return;
            setIsCheckingConflicts(true);
            try {
                const currentId = changeId || "new";
                const result = await conflictService.checkAllConflicts(currentId, new Date(formData.plannedStartDate), new Date(formData.plannedEndDate), formData.affectedServiceId ? [formData.affectedServiceId] : [], formData.affectedCIIds || []);
                setConflicts(result.changeConflicts);
                setBlackoutConflicts(result.blackoutConflicts);
            }
            catch (e) {
                console.error(e);
            }
            finally {
                setIsCheckingConflicts(false);
            }
        };
        const timer = setTimeout(() => checkConflicts(), 1000);
        return () => clearTimeout(timer);
    }, [
        formData.plannedStartDate,
        formData.plannedEndDate,
        formData.affectedCIIds,
        formData.affectedServiceId,
        conflictService,
        changeId,
    ]);
    const handleTransition = async (nextStatus: ChangeStatus) => {
        if (!change || !dataProvider)
            return;
        const canMove = workflowService.canMoveTo(change, nextStatus);
        if (!canMove.allowed) {
            setError(canMove.reason || "Transition not allowed");
            return;
        }
        setIsSaving(true);
        try {
            const update: IUpdateChangeRequest = { status: nextStatus };
            const res = await dataProvider.updateChangeRequest(change.id, update);
            if (!res.success)
                throw new Error((res as any).errorMessage || "Update failed");
            await loadChange();
            window.dispatchEvent(new CustomEvent("supporthub:refresh"));
        }
        catch (e: any) {
            setError(e.message || "Unknown error");
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleSave = async () => {
        if (!dataProvider)
            return;
        if (!formData.subject) {
            setError("Subject is required");
            return;
        }
        setIsSaving(true);
        try {
            if (mode === "create") {
                const res = await dataProvider.createChangeRequest(formData as ICreateChangeRequest);
                if (!res.success)
                    throw new Error((res as any).errorMessage || "Create failed");
                onDismiss();
                window.dispatchEvent(new CustomEvent("supporthub:refresh"));
            }
            else {
                if (changeId) {
                    const res = await dataProvider.updateChangeRequest(changeId, formData as IUpdateChangeRequest);
                    if (!res.success)
                        throw new Error((res as any).errorMessage || "Update failed");
                    onDismiss();
                    window.dispatchEvent(new CustomEvent("supporthub:refresh"));
                }
            }
        }
        catch (e: any) {
            setError(e.message || "Unknown error");
            setIsSaving(false);
        }
    };
    const handleSelectType = (type: ChangeType) => {
        setFormData({ ...formData, type });
        setShowSelector(false);
    };
    const handleSelectTemplate = (template: IStandardChangeTemplate) => {
        setFormData({
            ...formData,
            type: ChangeType.Standard,
            subject: template.name,
            description: template.description || "",
            riskLevel: template.riskLevel || RiskLevel.Low,
            assignmentGroupId: template.defaultAssignmentGroupId,
            implementationPlan: template.implementationPlan || "",
            backoutPlan: template.backoutPlan || "",
            testPlan: template.testPlan || "",
            affectedCIIds: template.affectedCIIds || [],
            outageRequired: false,
            standardChangeTemplateId: template.id,
        });
        setShowSelector(false);
    };
    const handleUserChange = (items: any[]) => {
        if (items.length > 0) {
            const u = items[0];
            setFormData({
                ...formData,
                requester: {
                    id: u.id || u.loginName,
                    displayName: u.text,
                    email: u.secondaryText,
                },
            });
        }
        else {
            setFormData({ ...formData, requester: undefined });
        }
    };
    const handleRiskSave = (result: any) => {
        setFormData({
            ...formData,
            riskLevel: result.riskLevel,
        });
    };
    return {
        state: {
            change,
            isLoading,
            isSaving,
            error,
            activeTab,
            showSelector,
            isEditing,
            conflicts,
            blackoutConflicts,
            isCheckingConflicts,
            formData,
            peoplePickerContext,
            assignmentGroups,
            showRiskPanel,
        },
        actions: {
            setFormData,
            setActiveTab,
            setShowSelector,
            setIsEditing,
            setError,
            handleSave,
            handleTransition,
            handleSelectType,
            handleSelectTemplate,
            handleUserChange,
            setShowRiskPanel,
            handleRiskSave,
        },
    };
};
