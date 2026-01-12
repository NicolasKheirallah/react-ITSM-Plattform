import * as React from "react";
import { Panel, PanelType, Spinner, SpinnerSize, Stack, PrimaryButton, DefaultButton, IDropdownOption, } from "@fluentui/react";
import * as strings from "SupportHubWebPartStrings";
import styles from "./TicketPanel.module.scss";
import { TicketStatus, TicketPriority } from "../../data/models";
import { useTicketPanelLogic } from "./hooks/useTicketPanelLogic";
import { TicketSuccessPanel } from "./components/TicketSuccessPanel";
import { TicketForm } from "./components/TicketForm";
import { TicketDetails } from "./components/TicketDetails";
import { IncidentTemplateSelector } from "./components/IncidentTemplateSelector";
import { DateUtils } from "../../utils/DateUtils";
export interface ITicketPanelProps {
    isOpen: boolean;
    mode: "view" | "create" | "edit";
    ticketId: string | null;
    onDismiss: () => void;
    isAgent?: boolean;
}
export const TicketPanel: React.FC<ITicketPanelProps> = ({ isOpen, mode, ticketId, onDismiss, isAgent = false, }) => {
    const { state, actions, context } = useTicketPanelLogic({
        isOpen,
        mode,
        ticketId,
        onDismiss,
        isAgent,
    });
    const { ticket, comments, approvalRequests, approvalRequestError, showTemplateSelector, selectedTemplateInfo, parentTicket, childTickets, isLoading, isSaving, error, formData, formErrors, newComment, isWorkNote, similarIncidents, pirActive, isSuccess, slaResult, slaProgress, isLinkDialogOpen, linkType, } = state;
    const { setFormData, setSelectedTemplateInfo, setShowTemplateSelector, setIsSuccess, setNewComment, setIsWorkNote, handleFieldChange, handleSubmit, handleStatusChange, handleAssignToMe, handleApprovalDecision, handleAddComment, handleAssignmentGroupChange, handleLinkTicket, handleUnlinkParent, handleUnlinkChild, setIsLinkDialogOpen, setLinkType, setTicket, } = actions;
    const { currentUser, assignmentGroups, config, webPartContext } = context;
    const groupOptions: IDropdownOption[] = React.useMemo(() => {
        return [
            { key: "", text: strings.TicketSelectGroup },
            ...assignmentGroups.map((g) => ({ key: g.id, text: g.name })),
        ];
    }, [assignmentGroups]);
    const statusOptions: IDropdownOption[] = React.useMemo(() => {
        return [
            { key: TicketStatus.New, text: strings.StatusNew },
            { key: TicketStatus.InProgress, text: strings.StatusInProgress },
            { key: TicketStatus.OnHold, text: strings.StatusOnHold },
            {
                key: TicketStatus.WaitingForCustomer,
                text: strings.StatusWaitingForCustomer,
            },
            { key: TicketStatus.Resolved, text: strings.StatusResolved },
            { key: TicketStatus.Closed, text: strings.StatusClosed },
            { key: TicketStatus.Cancelled, text: strings.StatusCancelled },
        ];
    }, []);
    const formatTimestamp = React.useCallback((val?: string) => DateUtils.formatDate(val), []);
    const renderFooter = () => {
        if (isLoading)
            return null;
        if (isSuccess) {
            return (<PrimaryButton onClick={() => {
                    setIsSuccess(false);
                    onDismiss();
                }} text={strings.Close}/>);
        }
        if (mode === "view" && ticket) {
            return <DefaultButton onClick={onDismiss} text={strings.Close}/>;
        }
        return (<Stack horizontal tokens={{ childrenGap: 8 }}>
        <PrimaryButton onClick={handleSubmit} text={mode === "create"
                ? strings.Create || "Create"
                : strings.Save || "Save"} disabled={isSaving}/>
        <DefaultButton onClick={onDismiss} text={strings.Cancel} disabled={isSaving}/>
      </Stack>);
    };
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText={mode === "create"
            ? strings.Create
            : ticket?.ticketNumber
                ? `${ticket.ticketNumber} - ${ticket.subject}`
                : strings.Loading} isFooterAtBottom={true} onRenderFooterContent={renderFooter}>
      {showTemplateSelector && (<IncidentTemplateSelector onTemplateSelect={(request, templateInfo) => {
                if (templateInfo) {
                    setSelectedTemplateInfo(templateInfo);
                }
                setFormData((prev) => ({
                    ...prev,
                    subject: request.subject,
                    description: request.description || prev.description,
                    priority: request.priority || prev.priority,
                    category: request.category || prev.category,
                    subcategory: request.subcategory || prev.subcategory,
                }));
                setShowTemplateSelector(false);
            }} onBlankSelect={() => {
                if (mode === "create" && !formData.subject) {
                    setFormData((prev) => ({
                        ...prev,
                        subject: "",
                    }));
                }
                setShowTemplateSelector(false);
            }}/>)}

      {isLoading ? (<Spinner size={SpinnerSize.large} label={strings.Loading}/>) : isSuccess && ticket ? (<TicketSuccessPanel ticket={ticket} onViewTicket={() => {
                setIsSuccess(false);
                context.dispatch({ type: "SELECT_TICKET", ticketId: ticket.id });
                context.dispatch({ type: "OPEN_PANEL", mode: "view" });
            }} onClose={onDismiss}/>) : mode === "view" && ticket ? (<TicketDetails ticket={ticket} currentUser={currentUser} isAgent={isAgent} isSaving={isSaving} formatTimestamp={formatTimestamp} assignmentGroups={assignmentGroups} groupOptions={groupOptions} statusOptions={statusOptions} onStatusChange={handleStatusChange} onAssignToMe={handleAssignToMe} onAssignmentGroupChange={handleAssignmentGroupChange} requestVariables={ticket.requestVariables} approvalRequired={(ticket.requestVariables as Record<string, any>)?.approvalRequired} approvalStatus={(ticket.requestVariables as Record<string, any>)?.approvalStatus} approvalRequests={approvalRequests} approvalRequestError={approvalRequestError} onApprovalDecision={handleApprovalDecision} comments={comments} newComment={newComment} isWorkNote={isWorkNote} onAddComment={handleAddComment} onNewCommentChange={setNewComment} onIsWorkNoteChange={setIsWorkNote} parentTicket={parentTicket} childTickets={childTickets} similarIncidents={similarIncidents} onLinkParent={() => {
                setLinkType("parent");
                setIsLinkDialogOpen(true);
            }} onLinkChild={() => {
                setLinkType("child");
                setIsLinkDialogOpen(true);
            }} onUnlinkParent={handleUnlinkParent} onUnlinkChild={handleUnlinkChild} onViewTicket={(id) => window.open(`?ticketId=${id}`, "_blank")} isLinkDialogOpen={isLinkDialogOpen} linkType={linkType} onLinkDialogDismiss={() => setIsLinkDialogOpen(false)} onLinkTicket={handleLinkTicket} onTicketUpdate={setTicket} pirActive={pirActive} mimActive={!!(ticket.isMajorIncident ||
                ticket.priority === TicketPriority.Critical)} slaResult={slaResult} slaProgress={slaProgress} enableSlaBadges={config.enableSlaBadges ?? false} serviceScope={webPartContext?.serviceScope} webUrl={webPartContext?.pageContext?.web?.absoluteUrl || ""}/>) : (<TicketForm mode={mode} formData={formData} formErrors={formErrors} selectedTemplateInfo={selectedTemplateInfo} isAgent={isAgent} assignmentGroups={assignmentGroups} error={error} onFieldChange={handleFieldChange} onShowTemplateSelector={() => setShowTemplateSelector(true)} onErrorDismiss={() => { }}/>)}
    </Panel>);
};
