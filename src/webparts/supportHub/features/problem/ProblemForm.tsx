import * as React from "react";
import { Stack, TextField, PrimaryButton, DefaultButton, Dropdown, IDropdownOption, MessageBar, MessageBarType, Toggle, Icon, } from "@fluentui/react";
import { IProblem, ProblemStatus, TicketPriority } from "../../data/models";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ProblemForm.module.scss";
interface IProblemFormProps {
    problem?: IProblem;
    onSave: (problem: Partial<IProblem>) => Promise<void>;
    onCancel: () => void;
    isSaving?: boolean;
}
export const ProblemForm: React.FC<IProblemFormProps> = ({ problem, onSave, onCancel, isSaving, }) => {
    const [title, setTitle] = React.useState(problem?.title || "");
    const [description, setDescription] = React.useState(problem?.description || "");
    const [status, setStatus] = React.useState<ProblemStatus>(problem?.status || ProblemStatus.New);
    const [priority, setPriority] = React.useState<TicketPriority>(problem?.priority || TicketPriority.Medium);
    const [rootCause, setRootCause] = React.useState(problem?.rootCause || "");
    const [workaround, setWorkaround] = React.useState(problem?.workaround || "");
    const [knownError, setKnownError] = React.useState(problem?.knownError || false);
    const [error, setError] = React.useState<string | null>(null);
    const isNew = !problem;
    const [isEditing, setIsEditing] = React.useState(isNew);
    const statusConfig: Record<ProblemStatus, {
        color: string;
        bg: string;
        icon: string;
    }> = {
        [ProblemStatus.New]: {
            color: "#0078d4",
            bg: "#e8f4fd",
            icon: "StatusCircleInner",
        },
        [ProblemStatus.RCAInProgress]: {
            color: "#8764b8",
            bg: "#f3e8ff",
            icon: "SearchAndApps",
        },
        [ProblemStatus.RCACompleted]: {
            color: "#ca5010",
            bg: "#fff4e5",
            icon: "CheckMark",
        },
        [ProblemStatus.FixInProgress]: {
            color: "#ff8c00",
            bg: "#fff4e5",
            icon: "Repair",
        },
        [ProblemStatus.Resolved]: {
            color: "#107c10",
            bg: "#e8f5e9",
            icon: "StatusCircleCheckmark",
        },
        [ProblemStatus.Closed]: {
            color: "#605e5c",
            bg: "#f3f2f1",
            icon: "CompletedSolid",
        },
    };
    const priorityConfig: Record<TicketPriority, {
        color: string;
        bg: string;
        icon: string;
    }> = {
        [TicketPriority.Critical]: {
            color: "#d13438",
            bg: "#fde7e9",
            icon: "Important",
        },
        [TicketPriority.High]: {
            color: "#ff8c00",
            bg: "#fff4e5",
            icon: "AlertSolid",
        },
        [TicketPriority.Medium]: {
            color: "#ca5010",
            bg: "#fff4e5",
            icon: "InfoSolid",
        },
        [TicketPriority.Low]: {
            color: "#107c10",
            bg: "#e8f5e9",
            icon: "ChevronDown",
        },
    };
    const handleSave = async (): Promise<void> => {
        if (!title) {
            setError(strings.ProblemFormTitleRequired);
            return;
        }
        try {
            setError(null);
            await onSave({
                title,
                description,
                status,
                priority,
                rootCause,
                workaround,
                knownError,
            });
        }
        catch (e: any) {
            setError(e.message || strings.ProblemFormSaveError);
        }
    };
    return (<div className={styles.formContainer}>
      {error && (<MessageBar messageBarType={MessageBarType.error} className={styles.errorBanner}>
          {error}
        </MessageBar>)}

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.overview}`}>
            <Icon iconName="Info"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Problem Overview</div>
            <div className={styles.formSectionSubtitle}>
              Basic information about the problem
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <TextField label={strings.ProblemFormTitleLabel} value={title} onChange={(_, val) => setTitle(val || "")} required placeholder="Enter problem title" readOnly={!isEditing} borderless={!isEditing} styles={{ fieldGroup: { borderRadius: 8 } }}/>

          <div className={styles.descriptionWrapper}>
            <TextField label={strings.ProblemFormDescriptionLabel} value={description} onChange={(_, val) => setDescription(val || "")} multiline rows={4} required placeholder="Detailed description of the problem" readOnly={!isEditing} borderless={!isEditing} styles={{ fieldGroup: { borderRadius: 8 } }}/>
            <span className={styles.characterCount}>{description.length} characters</span>
          </div>
        </Stack>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.statusSection}`}>
            <Icon iconName="ProgressRingDots"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Status</div>
            <div className={styles.formSectionSubtitle}>Current problem status</div>
          </div>
        </div>

        <div className={styles.statusSelector}>
          {Object.values(ProblemStatus).map((s) => {
            const config = statusConfig[s];
            const isSelected = status === s;
            return (<div key={s} className={`${styles.statusOption} ${isSelected ? styles.statusSelected : ""} ${!isEditing ? styles.disabled : ""}`} style={{
                    "--status-color": config.color,
                    "--status-bg": config.bg,
                } as React.CSSProperties} onClick={() => isEditing && setStatus(s)}>
                <Icon iconName={config.icon} className={styles.statusIcon}/>
                <span className={styles.statusLabel}>{s}</span>
              </div>);
        })}
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.priority}`}>
            <Icon iconName="FavoriteStar"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Priority & Classification</div>
            <div className={styles.formSectionSubtitle}>
              Priority level and error classification
            </div>
          </div>
        </div>

        <div className={styles.prioritySelector}>
          {Object.values(TicketPriority).map((p) => {
            const config = priorityConfig[p];
            const isSelected = priority === p;
            return (<div key={p} className={`${styles.priorityOption} ${isSelected ? styles.prioritySelected : ""} ${!isEditing ? styles.disabled : ""}`} style={{
                    "--priority-color": config.color,
                    "--priority-bg": config.bg,
                } as React.CSSProperties} onClick={() => isEditing && setPriority(p)}>
                <Icon iconName={config.icon} className={styles.priorityIcon}/>
                <span className={styles.priorityLabel}>{p}</span>
              </div>);
        })}
        </div>

        <div className={styles.knownErrorToggle}>
          <Toggle label={strings.ProblemFormKnownErrorLabel} checked={knownError} onChange={(_, checked) => setKnownError(!!checked)} inlineLabel disabled={!isEditing} styles={{
            root: { marginTop: 16 },
            pill: { borderRadius: 12 },
        }}/>
          <div className={styles.knownErrorDescription}>
            Mark this as a known error if the root cause is identified and documented
          </div>
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.technical}`}>
            <Icon iconName="BugSolid"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Technical Details</div>
            <div className={styles.formSectionSubtitle}>
              Root cause analysis and workaround information
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <div className={styles.descriptionWrapper}>
            <TextField label={strings.ProblemFormRootCauseLabel} value={rootCause} onChange={(_, val) => setRootCause(val || "")} multiline rows={3} placeholder="Root cause analysis" readOnly={!isEditing} borderless={!isEditing} styles={{ fieldGroup: { borderRadius: 8 } }}/>
            <span className={styles.characterCount}>{rootCause.length} characters</span>
          </div>

          <div className={styles.descriptionWrapper}>
            <TextField label={strings.ProblemFormWorkaroundLabel} value={workaround} onChange={(_, val) => setWorkaround(val || "")} multiline rows={3} placeholder="Available workaround" readOnly={!isEditing} borderless={!isEditing} styles={{ fieldGroup: { borderRadius: 8 } }}/>
            <span className={styles.characterCount}>{workaround.length} characters</span>
          </div>
        </Stack>
      </div>

      
      <div className={styles.actionRow}>
        {isEditing ? (<>
            <DefaultButton text={isNew ? strings.ProblemFormCancelLabel : "Cancel"} onClick={() => {
                if (isNew)
                    onCancel();
                else
                    setIsEditing(false);
            }} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
            <PrimaryButton text={strings.ProblemFormSaveLabel} onClick={handleSave} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
          </>) : (<>
            <DefaultButton text="Close" onClick={onCancel} styles={{ root: { borderRadius: 8 } }}/>
            <PrimaryButton text="Edit" onClick={() => setIsEditing(true)} styles={{ root: { borderRadius: 8 } }}/>
          </>)}
      </div>
    </div>);
};
