import * as React from "react";
import { IDropdownOption } from "@fluentui/react";
import { useAppContext, useDataProvider, useAssignmentGroups, useSlaDefinitions, useConfig, useWebPartContext, useCurrentUser, } from "../../../state/AppContext";
import { ITicket, ITicketComment, ICreateTicketRequest, IUpdateTicketRequest, IUserReference, TicketType, TicketStatus, TicketPriority, IServiceCatalogApprovalRequest, } from "../../../data/models";
import { DateUtils } from "../../../utils/DateUtils";
import { SlaCalculator } from "../../../utils/SlaCalculator";
import { validateForm, ticketValidationRules, Validator, } from "../../../utils/Validation";
import * as strings from "SupportHubWebPartStrings";
import { AutomationService } from "../../../services/AutomationService";
import { RoutingService } from "../../../services/RoutingService";
import { AIService, ISimilarIncidentMatch } from "../../../services/AIService";
import { ISelectedTemplateInfo } from "../components/IncidentTemplateSelector";
export interface IUseTicketPanelLogicProps {
    isOpen: boolean;
    mode: "view" | "create" | "edit";
    ticketId: string | null;
    onDismiss: () => void;
    isAgent?: boolean;
}
export const useTicketPanelLogic = ({ isOpen, mode, ticketId, isAgent = false, }: IUseTicketPanelLogicProps) => {
    const { dispatch } = useAppContext();
    const dataProvider = useDataProvider();
    const assignmentGroups = useAssignmentGroups();
    const config = useConfig();
    const webPartContext = useWebPartContext();
    const currentUser = useCurrentUser();
    const [ticket, setTicket] = React.useState<ITicket | null>(null);
    const [comments, setComments] = React.useState<ITicketComment[]>([]);
    const [approvalRequests, setApprovalRequests] = React.useState<IServiceCatalogApprovalRequest[]>([]);
    const [approvalRequestError, setApprovalRequestError] = React.useState<string | null>(null);
    const [showTemplateSelector, setShowTemplateSelector] = React.useState(false);
    const [selectedTemplateInfo, setSelectedTemplateInfo] = React.useState<ISelectedTemplateInfo | null>(null);
    const [parentTicket, setParentTicket] = React.useState<ITicket | undefined>(undefined);
    const [childTickets, setChildTickets] = React.useState<ITicket[]>([]);
    const [isLinkDialogOpen, setIsLinkDialogOpen] = React.useState(false);
    const [linkType, setLinkType] = React.useState<"parent" | "child">("child");
    const [isLoading, setIsLoading] = React.useState(false);
    const [isSaving, setIsSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [formData, setFormData] = React.useState<Partial<ICreateTicketRequest>>({
        type: TicketType.Incident,
        subject: "",
        description: "",
        priority: TicketPriority.Medium,
        category: "",
        subcategory: "",
    });
    const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});
    const [newComment, setNewComment] = React.useState("");
    const [isWorkNote, setIsWorkNote] = React.useState(false);
    const [similarIncidents, setSimilarIncidents] = React.useState<ISimilarIncidentMatch[]>([]);
    const [pirActive, setPirActive] = React.useState(false);
    const [isSuccess, setIsSuccess] = React.useState(false);
    const slaCalculator = React.useMemo(() => {
        return new SlaCalculator(config.businessHours);
    }, [config.businessHours]);
    const slaResult = ticket ? slaCalculator.calculateSla(ticket) : null;
    const slaProgress = React.useMemo(() => {
        if (!ticket?.createdOn || !ticket?.slaResolutionDue)
            return null;
        const start = new Date(ticket.createdOn).getTime();
        const due = new Date(ticket.slaResolutionDue).getTime();
        if (!Number.isFinite(start) || !Number.isFinite(due) || due <= start) {
            return null;
        }
        const now = Date.now();
        const ratio = (now - start) / (due - start);
        const progress = Math.min(1, Math.max(0, ratio));
        return {
            progress,
            dueDate: ticket.slaResolutionDue,
            isBreached: now > due,
        };
    }, [ticket?.createdOn, ticket?.slaResolutionDue]);
    React.useEffect(() => {
        let isCancelled = false;
        const loadTicket = async (): Promise<void> => {
            if (!dataProvider || !ticketId || mode === "create") {
                if (!isCancelled) {
                    setTicket(null);
                }
                return;
            }
            if (!isCancelled) {
                setIsLoading(true);
                setError(null);
            }
            try {
                const [ticketResult, commentsResult] = await Promise.all([
                    dataProvider.getTicket(ticketId),
                    dataProvider.getTicketComments(ticketId, isAgent),
                ]);
                if (isCancelled)
                    return;
                if (!ticketResult.success) {
                    throw new Error(ticketResult.error?.message || strings.TicketErrorLoad);
                }
                if (ticketResult.data) {
                    setTicket(ticketResult.data);
                }
                if (commentsResult.success && commentsResult.data) {
                    setComments(commentsResult.data.items || []);
                }
                if (mode === "edit" && ticketResult.data) {
                    setFormData({
                        type: ticketResult.data.type,
                        subject: ticketResult.data.subject,
                        description: ticketResult.data.description,
                        priority: ticketResult.data.priority,
                        category: ticketResult.data.category,
                        subcategory: ticketResult.data.subcategory,
                    });
                }
            }
            catch (err) {
                if (!isCancelled) {
                    setError(err instanceof Error ? err.message : strings.TicketErrorGeneric);
                }
            }
            finally {
                if (!isCancelled) {
                    setIsLoading(false);
                }
            }
        };
        if (isOpen) {
            loadTicket();
        }
        return () => {
            isCancelled = true;
        };
    }, [isOpen, ticketId, mode, dataProvider, isAgent]);
    React.useEffect(() => {
        let isCancelled = false;
        const loadLinkedTickets = async () => {
            if (!dataProvider || !ticket) {
                if (!isCancelled) {
                    setParentTicket(undefined);
                    setChildTickets([]);
                }
                return;
            }
            try {
                if (ticket.parentTicketId) {
                    const res = await dataProvider.getTicket(ticket.parentTicketId);
                    if (!isCancelled && res.success && res.data) {
                        setParentTicket(res.data);
                    }
                }
                else {
                    if (!isCancelled) {
                        setParentTicket(undefined);
                    }
                }
                if (ticket.childTicketIds && ticket.childTicketIds.length > 0) {
                    const result = await dataProvider.getTickets({
                        ids: ticket.childTicketIds,
                    });
                    if (!isCancelled && result.success && result.data) {
                        setChildTickets(result.data.items);
                    }
                }
                else {
                    if (!isCancelled) {
                        setChildTickets([]);
                    }
                }
            }
            catch (e) {
                console.error("Failed to load linked tickets", e);
            }
        };
        loadLinkedTickets();
        return () => {
            isCancelled = true;
        };
    }, [ticket, dataProvider]);
    React.useEffect(() => {
        let isCancelled = false;
        const loadApprovalRequests = async () => {
            if (!dataProvider || !ticket || ticket.type !== TicketType.Request) {
                if (!isCancelled) {
                    setApprovalRequests([]);
                    setApprovalRequestError(null);
                }
                return;
            }
            try {
                const result = await dataProvider.getServiceCatalogApprovalRequests(ticket.id);
                if (!isCancelled && result.success && result.data) {
                    setApprovalRequests(result.data);
                    setApprovalRequestError(null);
                }
                else if (!isCancelled) {
                    setApprovalRequests([]);
                    setApprovalRequestError(result.error?.message || strings.TicketErrorLoadApprovals);
                }
            }
            catch (err) {
                if (!isCancelled) {
                    setApprovalRequests([]);
                    setApprovalRequestError(err instanceof Error
                        ? err.message
                        : strings.TicketErrorLoadApprovals);
                }
            }
        };
        loadApprovalRequests();
        return () => {
            isCancelled = true;
        };
    }, [ticket, dataProvider]);
    React.useEffect(() => {
        let isCancelled = false;
        const loadExtraData = async () => {
            if (!ticket || !dataProvider)
                return;
            if ((ticket.isMajorIncident || ticket.pirRequired) &&
                (ticket.status === TicketStatus.Resolved ||
                    ticket.status === TicketStatus.Closed)) {
                if (!isCancelled) {
                    setPirActive(true);
                }
            }
            else {
                if (!isCancelled) {
                    setPirActive(false);
                }
            }
            if (ticket.type === TicketType.Incident &&
                (ticket.subject || ticket.description)) {
                const matches = await AIService.getInstance().findSimilarIncidents(ticket, dataProvider);
                if (!isCancelled) {
                    setSimilarIncidents(matches);
                }
            }
        };
        loadExtraData();
        return () => {
            isCancelled = true;
        };
    }, [ticket, dataProvider]);
    React.useEffect(() => {
        if (!isOpen) {
            setFormData({
                type: TicketType.Incident,
                subject: "",
                description: "",
                priority: TicketPriority.Medium,
                category: "",
            });
            setFormErrors({});
            setNewComment("");
            setIsWorkNote(false);
            setShowTemplateSelector(mode === "create");
        }
        else {
            if (mode === "create") {
                setShowTemplateSelector(true);
            }
            else {
                setShowTemplateSelector(false);
            }
        }
    }, [isOpen, mode]);
    const handleFieldChange = (field: keyof ICreateTicketRequest, value: unknown): void => {
        setFormData((prev) => {
            const newData = { ...prev, [field]: value };
            if (field === "category" || field === "subcategory") {
                const cat = field === "category" ? (value as string) : newData.category;
                const sub = field === "subcategory" ? (value as string) : newData.subcategory;
                if (cat) {
                    const routingService = RoutingService.getInstance();
                    const group = routingService.getAssignmentGroup(cat, sub);
                    if (group) {
                        newData.assignmentGroupId = group;
                    }
                }
            }
            return newData;
        });
        if (formErrors[field]) {
            setFormErrors((prev) => {
                const { [field]: _, ...rest } = prev;
                return rest;
            });
        }
    };
    const handleSubmit = async (): Promise<void> => {
        if (!dataProvider)
            return;
        const validation = validateForm(formData as Record<string, unknown>, ticketValidationRules as unknown as Partial<Record<string, Validator<unknown>>>);
        if (!validation.isValid) {
            setFormErrors(validation.errors as Record<string, string>);
            return;
        }
        setIsSaving(true);
        setError(null);
        try {
            if (mode === "create") {
                const result = await dataProvider.createTicket(formData as ICreateTicketRequest);
                if (!result.success || !result.data) {
                    throw new Error(result.error?.message || strings.TicketErrorCreate);
                }
                setIsSuccess(true);
                if (result.data) {
                    setTicket(result.data);
                }
                AutomationService.getInstance().onTicketCreated(result.data);
                window.dispatchEvent(new CustomEvent("supporthub:refresh"));
            }
            else if (mode === "edit" && ticketId) {
                const updateData: IUpdateTicketRequest = {
                    subject: formData.subject,
                    description: formData.description,
                    priority: formData.priority,
                    category: formData.category,
                    subcategory: formData.subcategory,
                };
                const result = await dataProvider.updateTicket(ticketId, updateData);
                if (!result.success || !result.data) {
                    throw new Error(result.error?.message || strings.TicketErrorUpdate);
                }
                const updatedTicket = result.data;
                if (ticket) {
                    AutomationService.getInstance().onTicketUpdated(ticket, updatedTicket);
                }
                setTicket(updatedTicket);
                window.dispatchEvent(new CustomEvent("supporthub:refresh"));
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.TicketErrorGeneric);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleStatusChange = async (newStatus: TicketStatus): Promise<void> => {
        if (!dataProvider || !ticketId || !ticket)
            return;
        const previousTicket = { ...ticket };
        const statusLabel = newStatus === TicketStatus.New
            ? strings.StatusNew
            : newStatus === TicketStatus.InProgress
                ? strings.StatusInProgress
                : newStatus === TicketStatus.OnHold
                    ? strings.StatusOnHold
                    : newStatus === TicketStatus.WaitingForCustomer
                        ? strings.StatusWaitingForCustomer
                        : newStatus === TicketStatus.Resolved
                            ? strings.StatusResolved
                            : newStatus === TicketStatus.Closed
                                ? strings.StatusClosed
                                : String(newStatus);
        const optimisticActivityEntry = {
            id: `temp-status-${Date.now()}`,
            type: "status",
            title: `${strings.TicketActivityStatusChangedPrefix} ${statusLabel}`,
            timestamp: new Date().toISOString(),
            author: currentUser
                ? {
                    id: currentUser.id,
                    displayName: currentUser.displayName,
                    email: currentUser.email,
                }
                : undefined,
        } as any;
        const optimisticTicket = {
            ...ticket,
            status: newStatus,
            activityHistory: [
                optimisticActivityEntry,
                ...(ticket.activityHistory || []),
            ],
        };
        setTicket(optimisticTicket as ITicket);
        try {
            const result = await dataProvider.updateTicket(ticketId, {
                status: newStatus,
                activityEntry: {
                    id: `status-${Date.now()}`,
                    type: "status",
                    title: `${strings.TicketActivityStatusChangedPrefix} ${statusLabel}`,
                    timestamp: new Date().toISOString(),
                    author: currentUser
                        ? {
                            id: currentUser.id,
                            displayName: currentUser.displayName,
                            email: currentUser.email,
                        }
                        : undefined,
                },
            });
            if (result.success && result.data) {
                const updatedTicket = result.data;
                if (ticket) {
                    AutomationService.getInstance().onTicketUpdated(previousTicket, updatedTicket);
                }
                setTicket(updatedTicket);
                window.dispatchEvent(new CustomEvent("supporthub:refresh"));
            }
            else {
                throw new Error(result.error?.message || strings.TicketErrorUpdateStatus);
            }
        }
        catch (err) {
            setTicket(previousTicket);
            setError(err instanceof Error ? err.message : strings.TicketErrorUpdateStatus);
        }
    };
    const handleAssignToMe = async (): Promise<void> => {
        if (!dataProvider || !ticketId || !currentUser?.id)
            return;
        setIsSaving(true);
        try {
            const result = await dataProvider.updateTicket(ticketId, {
                assignedToId: currentUser.id,
                activityEntry: {
                    id: `assignee-${Date.now()}`,
                    type: "assignment",
                    title: strings.TicketActivityAssignedToMe,
                    timestamp: new Date().toISOString(),
                    author: {
                        id: currentUser.id,
                        displayName: currentUser.displayName,
                        email: currentUser.email,
                    },
                },
            });
            if (result.success && result.data) {
                setTicket(result.data);
                window.dispatchEvent(new CustomEvent("supporthub:refresh"));
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.TicketErrorAssign);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleApprovalDecision = async (approved: boolean): Promise<void> => {
        if (!dataProvider || !ticketId || !ticket)
            return;
        const currentVars = ticket.requestVariables || {};
        const updatedVars = {
            ...currentVars,
            approvalStatus: approved ? "approved" : "rejected",
            approvalDecidedOn: new Date().toISOString(),
        };
        const nextStatus = approved
            ? TicketStatus.InProgress
            : TicketStatus.Cancelled;
        setIsSaving(true);
        try {
            const result = await dataProvider.updateTicket(ticketId, {
                status: nextStatus,
                requestVariables: updatedVars,
                activityEntry: {
                    id: `approval-${Date.now()}`,
                    type: "approval",
                    title: approved
                        ? strings.TicketActivityApprovalAccepted
                        : strings.TicketActivityApprovalRejected,
                    timestamp: new Date().toISOString(),
                    author: currentUser
                        ? {
                            id: currentUser.id,
                            displayName: currentUser.displayName,
                            email: currentUser.email,
                        }
                        : undefined,
                },
            });
            if (result.success) {
                setTicket({
                    ...ticket,
                    status: nextStatus,
                    requestVariables: updatedVars,
                });
                window.dispatchEvent(new CustomEvent("supporthub:refresh"));
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.TicketErrorUpdateApproval);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleAddComment = async (): Promise<void> => {
        if (!dataProvider || !ticketId || !newComment.trim())
            return;
        const previousComments = [...comments];
        const commentContent = newComment;
        const commentIsWorkNote = isWorkNote;
        const tempComment: ITicketComment = {
            id: `temp-${Date.now()}`,
            ticketId,
            content: commentContent,
            isWorkNote: commentIsWorkNote,
            createdOn: new Date().toISOString(),
            modifiedOn: new Date().toISOString(),
            author: currentUser
                ? {
                    id: currentUser.id,
                    displayName: currentUser.displayName,
                    email: currentUser.email,
                }
                : {
                    id: "unknown",
                    displayName: "You",
                    email: "",
                },
        };
        setComments((prev) => [tempComment, ...prev]);
        setNewComment("");
        try {
            const result = await dataProvider.addTicketComment(ticketId, commentContent, commentIsWorkNote);
            if (result.success && result.data) {
                const realComment = result.data;
                setComments((prev) => prev.map((c) => (c.id === tempComment.id ? realComment : c)));
            }
            else {
                throw new Error(result.error?.message || strings.TicketErrorAddComment);
            }
        }
        catch (err) {
            setComments(previousComments);
            setNewComment(commentContent);
            setError(err instanceof Error ? err.message : strings.TicketErrorAddComment);
        }
    };
    const handleAssignmentGroupChange = async (option: IDropdownOption): Promise<void> => {
        if (!dataProvider || !ticketId || !option || !ticket)
            return;
        const nextGroupId = (option.key as string) || undefined;
        const currentGroupName = ticket.assignmentGroupName ||
            assignmentGroups.find((group) => group.id === ticket.assignmentGroupId)
                ?.name ||
            "-";
        const nextGroupName = assignmentGroups.find((group) => group.id === nextGroupId)?.name || "-";
        try {
            const result = await dataProvider.updateTicket(ticketId, {
                assignmentGroupId: nextGroupId,
                activityEntry: {
                    id: `group-${Date.now()}`,
                    type: "assignment",
                    title: strings.TicketActivityAssignmentGroupUpdated,
                    content: `${currentGroupName} -> ${nextGroupName}`,
                    timestamp: new Date().toISOString(),
                    author: currentUser
                        ? {
                            id: currentUser.id,
                            displayName: currentUser.displayName,
                            email: currentUser.email,
                        }
                        : undefined,
                },
            });
            if (result.success) {
                setTicket(result.data!);
                window.dispatchEvent(new CustomEvent("supporthub:refresh"));
            }
        }
        catch (err) {
            console.error("Failed to assign group", err);
        }
    };
    const handleLinkTicket = async (selectedTickets: ITicket[]): Promise<void> => {
        setIsLinkDialogOpen(false);
        if (!dataProvider || !ticketId || selectedTickets.length === 0)
            return;
        setIsSaving(true);
        try {
            if (linkType === "parent") {
                const parent = selectedTickets[0];
                const res = await dataProvider.updateTicket(ticketId, {
                    parentTicketId: parent.id,
                });
                if (res.success && res.data) {
                    setTicket(res.data);
                    const parentRes = await dataProvider.getTicket(parent.id);
                    if (parentRes.success && parentRes.data) {
                        setParentTicket(parentRes.data);
                    }
                }
            }
            else {
                const promises = selectedTickets.map((t) => dataProvider.updateTicket(t.id, {
                    parentTicketId: ticketId,
                } as any));
                await Promise.all(promises);
                const res = await dataProvider.getTicket(ticketId);
                if (res.success && res.data) {
                    setTicket(res.data);
                }
            }
        }
        catch (e) {
            setError(strings.TicketErrorLink);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleUnlinkParent = async (): Promise<void> => {
        if (!dataProvider || !ticketId)
            return;
        setIsSaving(true);
        try {
            const res = await dataProvider.updateTicket(ticketId, {
                parentTicketId: null,
            } as any);
            if (res.success && res.data) {
                setTicket(res.data);
                setParentTicket(undefined);
            }
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleUnlinkChild = async (childId: string): Promise<void> => {
        if (!dataProvider || !ticketId || !childTickets)
            return;
        setIsSaving(true);
        try {
            const res = await dataProvider.updateTicket(childId, {
                parentTicketId: null,
            } as any);
            if (res.success) {
                const newChildren = childTickets.filter((c) => c.id !== childId);
                setChildTickets(newChildren);
                if (ticket) {
                    const newChildIds = (ticket.childTicketIds || []).filter((id) => id !== childId);
                    setTicket({ ...ticket, childTicketIds: newChildIds });
                }
            }
        }
        finally {
            setIsSaving(false);
        }
    };
    return {
        state: {
            ticket,
            comments,
            approvalRequests,
            approvalRequestError,
            showTemplateSelector,
            selectedTemplateInfo,
            parentTicket,
            childTickets,
            isLoading,
            isSaving,
            error,
            formData,
            formErrors,
            newComment,
            isWorkNote,
            similarIncidents,
            pirActive,
            isSuccess,
            slaResult,
            slaProgress,
            isLinkDialogOpen,
            linkType,
        },
        actions: {
            setFormData,
            setSelectedTemplateInfo,
            setShowTemplateSelector,
            setIsSuccess,
            setNewComment,
            setIsWorkNote,
            handleFieldChange,
            handleSubmit,
            handleStatusChange,
            handleAssignToMe,
            handleApprovalDecision,
            handleAddComment,
            handleAssignmentGroupChange,
            handleLinkTicket,
            handleUnlinkParent,
            handleUnlinkChild,
            setIsLinkDialogOpen,
            setLinkType,
            setTicket,
        },
        context: {
            currentUser,
            assignmentGroups,
            config,
            webPartContext,
            dispatch,
        },
    };
};
