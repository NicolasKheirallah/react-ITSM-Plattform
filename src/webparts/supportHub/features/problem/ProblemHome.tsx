import * as React from "react";
import { Stack, Spinner, SpinnerSize, MessageBar, MessageBarType, Panel, PanelType, } from "@fluentui/react";
import { useAppContext } from "../../state/AppContext";
import { IProblem } from "../../data/models";
import { ProblemManagement } from "./ProblemManagement";
import { ProblemForm } from "./ProblemForm";
import * as strings from "SupportHubWebPartStrings";
import styles from "./ProblemHome.module.scss";
export const ProblemHome: React.FC = () => {
    const { state } = useAppContext();
    const { dataProvider } = state;
    const [problems, setProblems] = React.useState<IProblem[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    const [selectedProblem, setSelectedProblem] = React.useState<IProblem | undefined>(undefined);
    const [isSaving, setIsSaving] = React.useState(false);
    const loadData = React.useCallback(async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        try {
            const result = await dataProvider.getProblems();
            if (result.success && result.data) {
                setProblems(result.data.items);
            }
            else {
                setError(result.error?.message || strings.ProblemLoadError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider]);
    React.useEffect(() => {
        loadData();
    }, [loadData]);
    const handleCreate = () => {
        setSelectedProblem(undefined);
        setIsPanelOpen(true);
    };
    const handleEdit = (problem: IProblem) => {
        setSelectedProblem(problem);
        setIsPanelOpen(true);
    };
    const handleDelete = async (problem: IProblem) => {
        if (!dataProvider)
            return;
        try {
            const result = await dataProvider.deleteProblem(problem.id);
            if (result.success) {
                await loadData();
            }
            else {
                setError(result.error?.message || strings.ProblemDeleteError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
    };
    const handleSave = async (problemData: Partial<IProblem>) => {
        if (!dataProvider)
            return;
        setIsSaving(true);
        try {
            let result;
            if (selectedProblem) {
                result = await dataProvider.updateProblem(selectedProblem.id, problemData);
            }
            else {
                result = await dataProvider.createProblem(problemData);
            }
            if (result.success) {
                setIsPanelOpen(false);
                await loadData();
            }
            else {
                throw new Error(result.error?.message || strings.ProblemSaveError);
            }
        }
        catch (e: any) {
            throw e;
        }
        finally {
            setIsSaving(false);
        }
    };
    const closePanel = () => {
        if (!isSaving) {
            setIsPanelOpen(false);
            setSelectedProblem(undefined);
        }
    };
    if (isLoading && problems.length === 0) {
        return (<Spinner size={SpinnerSize.large} label={strings.ProblemLoadingLabel}/>);
    }
    return (<Stack tokens={{ childrenGap: 20 }} className={styles.problemHome}>
      {error && (<MessageBar messageBarType={MessageBarType.error} onDismiss={() => setError(null)}>
          {error}
        </MessageBar>)}

      <ProblemManagement problems={problems} onNew={handleCreate} onEdit={handleEdit} onDelete={handleDelete} onRefresh={loadData}/>

      <Panel isOpen={isPanelOpen} onDismiss={closePanel} type={PanelType.medium} headerText={selectedProblem
            ? `${strings.ProblemFormEditTitle} - ${selectedProblem.problemNumber}`
            : strings.ProblemFormNewTitle} closeButtonAriaLabel="Close" styles={{
            main: { borderTopLeftRadius: 12 },
            headerText: {
                fontSize: 20,
                fontWeight: 600,
            },
            header: {
                borderBottom: "1px solid #e0e0e0",
                paddingBottom: 16,
                marginBottom: 0,
            },
            content: { paddingTop: 20 },
        }}>
        <ProblemForm problem={selectedProblem} onSave={handleSave} onCancel={closePanel} isSaving={isSaving}/>
      </Panel>
    </Stack>);
};
