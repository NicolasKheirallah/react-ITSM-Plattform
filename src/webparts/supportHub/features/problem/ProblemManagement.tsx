import * as React from "react";
import { CommandBar, ICommandBarItemProps, Stack, Text, Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton, IconButton, Icon, Link, TooltipHost, } from "@fluentui/react";
import { useAppContext } from "../../state/AppContext";
import { IProblem, ProblemStatus, TicketPriority } from "../../data/models";
import { DateUtils } from "../../utils/DateUtils";
import { PriorityBadge, StatusBadge, } from "../../components/common/PriorityBadge";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ProblemManagement.module.scss";
interface IProblemManagementProps {
    problems: IProblem[];
    onNew: () => void;
    onEdit: (problem: IProblem) => void;
    onDelete: (problem: IProblem) => void;
    onRefresh: () => void;
}
export const ProblemManagement: React.FC<IProblemManagementProps> = ({ problems, onNew, onEdit, onDelete, onRefresh, }) => {
    const { dispatch } = useAppContext();
    const [showDeleteDialog, setShowDeleteDialog] = React.useState(false);
    const [selectedProblem, setSelectedProblem] = React.useState<IProblem | null>(null);
    const [hoveredProblemId, setHoveredProblemId] = React.useState<string | null>(null);
    const [activeFilter, setActiveFilter] = React.useState<"all" | "open" | "resolved">("all");
    const priorityColors: Record<string, string> = {
        [TicketPriority.Critical]: "#d13438",
        [TicketPriority.High]: "#ff8c00",
        [TicketPriority.Medium]: "#ffb900",
        [TicketPriority.Low]: "#8a8886",
    };
    const filteredProblems = React.useMemo(() => {
        if (activeFilter === "all")
            return problems;
        if (activeFilter === "resolved") {
            return problems.filter((p) => p.status === ProblemStatus.Resolved ||
                p.status === ProblemStatus.Closed);
        }
        return problems.filter((p) => p.status !== ProblemStatus.Resolved && p.status !== ProblemStatus.Closed);
    }, [problems, activeFilter]);
    const filterCounts = React.useMemo(() => {
        return {
            all: problems.length,
            open: problems.filter((p) => p.status !== ProblemStatus.Resolved &&
                p.status !== ProblemStatus.Closed).length,
            resolved: problems.filter((p) => p.status === ProblemStatus.Resolved ||
                p.status === ProblemStatus.Closed).length,
        };
    }, [problems]);
    const handleDeleteClick = (problem: IProblem): void => {
        setSelectedProblem(problem);
        setShowDeleteDialog(true);
    };
    const confirmDelete = async (): Promise<void> => {
        if (selectedProblem) {
            await onDelete(selectedProblem);
            setShowDeleteDialog(false);
            setSelectedProblem(null);
        }
    };
    const commandBarItems: ICommandBarItemProps[] = [
        {
            key: "newItem",
            text: strings.ProblemManageNew,
            iconProps: { iconName: "Add" },
            onClick: onNew,
        },
        {
            key: "refresh",
            text: strings.Refresh,
            iconProps: { iconName: "Refresh" },
            onClick: onRefresh,
        },
    ];
    return (<div>
      <div className={styles.filterTabs}>
        <button className={`${styles.filterTab} ${activeFilter === "all" ? styles.filterTabActive : ""}`} onClick={() => setActiveFilter("all")}>
          All
          <span className={styles.filterCount}>{filterCounts.all}</span>
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "open" ? styles.filterTabActive : ""}`} onClick={() => setActiveFilter("open")}>
          Open
          <span className={styles.filterCount}>{filterCounts.open}</span>
        </button>
        <button className={`${styles.filterTab} ${activeFilter === "resolved" ? styles.filterTabActive : ""}`} onClick={() => setActiveFilter("resolved")}>
          Resolved
          <span className={styles.filterCount}>{filterCounts.resolved}</span>
        </button>
      </div>

      <CommandBar items={commandBarItems} className={styles.commandBar}/>

      <div className={styles.listList}>
        {filteredProblems.map((problem) => {
            const priorityColor = priorityColors[problem.priority] || priorityColors.Low;
            const isHovered = hoveredProblemId === problem.id;
            return (<div key={problem.id} className={`${styles.problemRow} ${isHovered ? styles.problemRowHovered : ""}`} onClick={() => onEdit(problem)} onMouseEnter={() => setHoveredProblemId(problem.id)} onMouseLeave={() => setHoveredProblemId(null)} style={{
                    "--priority-color": priorityColor,
                } as React.CSSProperties}>
              <div className={styles.priorityBar}/>
              <div className={styles.problemContent}>
                <div className={styles.problemHeader}>
                  <div className={styles.problemIdSection}>
                    <Icon iconName="Warning" className={styles.typeIcon}/>
                    <Link className={styles.problemId}>{problem.id}</Link>
                  </div>
                  <h3 className={styles.problemTitle}>{problem.title}</h3>
                </div>
                <div className={styles.problemMeta}>
                  <StatusBadge status={problem.status} statusType="problem" size="small"/>
                  <PriorityBadge priority={problem.priority}/>
                  <span className={styles.createdDate}>
                    {DateUtils.formatDate(problem.createdOn, {
                    relative: true,
                })}
                  </span>
                </div>
              </div>

              <div className={`${styles.hoverActions} ${isHovered ? styles.visible : ""}`}>
                <TooltipHost content={strings.ProblemManageEditLabel}>
                  <IconButton iconProps={{ iconName: "Edit" }} className={styles.actionBtn} onClick={(e) => {
                    e.stopPropagation();
                    onEdit(problem);
                }}/>
                </TooltipHost>
                <TooltipHost content={strings.ProblemManageDeleteLabel}>
                  <IconButton iconProps={{ iconName: "Delete" }} className={styles.actionBtn} onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(problem);
                }}/>
                </TooltipHost>
              </div>
            </div>);
        })}
      </div>

      <Dialog hidden={!showDeleteDialog} onDismiss={() => setShowDeleteDialog(false)} dialogContentProps={{
            type: DialogType.normal,
            title: strings.ProblemManageDeleteTitle,
            subText: strings.ProblemManageDeleteMessage.replace("{0}", selectedProblem?.title || ""),
        }}>
        <DialogFooter>
          <PrimaryButton onClick={confirmDelete} text={strings.ProblemManageDeleteConfirm} className={styles.deleteButton}/>
          <DefaultButton onClick={() => setShowDeleteDialog(false)} text={strings.ProblemManageCancel}/>
        </DialogFooter>
      </Dialog>
    </div>);
};
