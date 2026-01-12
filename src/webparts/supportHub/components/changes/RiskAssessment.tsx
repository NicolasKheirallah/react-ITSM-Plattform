import * as React from "react";
import { Stack, Text, ChoiceGroup, IChoiceGroupOption, PrimaryButton, DefaultButton, MessageBar, MessageBarType, ProgressIndicator, } from "@fluentui/react";
import { IDataProvider } from "../../data/providers/IDataProvider";
import { IRiskAssessment, IRiskAssessmentQuestion, RiskLevel, } from "../../data/models";
import * as strings from "SupportHubWebPartStrings";
import styles from "./RiskAssessment.module.scss";
interface IRiskAssessmentProps {
    changeId: string;
    dataProvider: IDataProvider;
    onSave?: (assessment: IRiskAssessment) => void;
    onCancel?: () => void;
    readOnly?: boolean;
}
export const RiskAssessment: React.FC<IRiskAssessmentProps> = ({ changeId, dataProvider, onSave, onCancel, readOnly, }) => {
    const [questions, setQuestions] = React.useState<IRiskAssessmentQuestion[]>([]);
    const [answers, setAnswers] = React.useState<Record<string, number>>({});
    const [isLoading, setIsLoading] = React.useState<boolean>(true);
    const [existingAssessment, setExistingAssessment] = React.useState<IRiskAssessment | null>(null);
    const [error, setError] = React.useState<string | undefined>(undefined);
    React.useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            try {
                const qResult = await dataProvider.getRiskAssessmentQuestions();
                if (qResult.success && qResult.data) {
                    setQuestions(qResult.data);
                }
                else {
                    setError(strings.RiskAssessmentLoadQuestionsError);
                }
                if (changeId !== "new") {
                    const aResult = await dataProvider.getRiskAssessment(changeId);
                    if (aResult.success && aResult.data) {
                        setExistingAssessment(aResult.data);
                        const loadedAnswers: Record<string, number> = {};
                        aResult.data.responses.forEach((r) => {
                            if (qResult.data) {
                                const q = qResult.data.find((qu) => qu.id === r.questionId);
                                if (q) {
                                    const opt = q.options.find((o) => o.text === r.selectedOptionText);
                                    if (opt)
                                        loadedAnswers[q.id] = opt.value;
                                }
                            }
                        });
                        setAnswers(loadedAnswers);
                    }
                }
            }
            catch (e: any) {
                setError(e.message);
            }
            finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, [changeId, dataProvider]);
    const handleAnswerChange = (questionId: string, option: IChoiceGroupOption) => {
        if (readOnly)
            return;
        const q = questions.find((qu) => qu.id === questionId);
        if (!q)
            return;
        const parts = option.key.split("_");
        if (parts.length < 2)
            return;
        const idx = parseInt(parts[1], 10);
        const val = q.options[idx]?.value;
        if (val !== undefined) {
            setAnswers((prev) => ({
                ...prev,
                [questionId]: val,
            }));
        }
    };
    const calculateScore = (): {
        score: number;
        level: RiskLevel;
    } => {
        let totalScore = 0;
        Object.keys(answers).forEach((qId) => {
            const q = questions.find((qu) => qu.id === qId);
            if (q) {
                const val = answers[qId];
                totalScore += val * q.weight;
            }
        });
        let level = RiskLevel.Low;
        if (totalScore > 25)
            level = RiskLevel.High;
        else if (totalScore > 15)
            level = RiskLevel.Medium;
        return { score: totalScore, level };
    };
    const handleSave = async () => {
        const { score, level } = calculateScore();
        const responses = Object.keys(answers).map((qId) => {
            const q = questions.find((qu) => qu.id === qId)!;
            const val = answers[qId];
            const optText = q.options.find((o) => o.value === val)?.text || "";
            return {
                questionId: qId,
                questionText: q.text,
                selectedOptionText: optText,
                score: val,
            };
        });
        const assessment: Omit<IRiskAssessment, "id" | "createdOn" | "modifiedOn"> = {
            changeRequestId: changeId,
            totalScore: score,
            riskLevel: level,
            responses: responses,
        };
        try {
            const result = await dataProvider.saveRiskAssessment(assessment);
            if (result.success && result.data) {
                if (onSave)
                    onSave(result.data);
            }
            else {
                const resAny = result as any;
                setError(resAny.error?.message ||
                    resAny.errorMessage ||
                    strings.RiskAssessmentSaveError);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
    };
    if (isLoading)
        return <ProgressIndicator label={strings.RiskAssessmentLoadingLabel}/>;
    const { score, level } = calculateScore();
    const riskLevelLabel = level === RiskLevel.High
        ? strings.RiskAssessmentLevelHigh
        : level === RiskLevel.Medium
            ? strings.RiskAssessmentLevelMedium
            : strings.RiskAssessmentLevelLow;
    const riskLevelClassName = level === RiskLevel.High
        ? styles.riskLevelHigh
        : level === RiskLevel.Medium
            ? styles.riskLevelMedium
            : styles.riskLevelLow;
    return (<Stack tokens={{ childrenGap: 20 }} className={styles.riskAssessmentRoot}>
      <Text variant="xLarge">{strings.RiskAssessmentTitle}</Text>
      {error && (<MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>)}

      {existingAssessment && readOnly && (<MessageBar>
          Completed on{" "}
          {new Date(existingAssessment.createdOn).toLocaleDateString()}. Score:{" "}
          {existingAssessment.totalScore} ({existingAssessment.riskLevel})
        </MessageBar>)}

      {questions.map((q) => {
            const options: IChoiceGroupOption[] = q.options.map((o, idx) => ({
                key: `${q.id}_${idx}`,
                text: `${o.text} (${o.value})`,
                disabled: readOnly,
            }));
            const currentVal = answers[q.id];
            let selectedKey: string | undefined = undefined;
            if (currentVal !== undefined) {
                const foundIndex = q.options.findIndex((o) => o.value === currentVal);
                if (foundIndex !== -1) {
                    selectedKey = `${q.id}_${foundIndex}`;
                }
            }
            return (<Stack key={q.id} tokens={{ childrenGap: 5 }}>
            <Text variant="mediumPlus" className={styles.questionTitle}>
              {q.text}
            </Text>
            <Text variant="small" className={styles.questionMeta}>
              Category: {q.category} | Weight: {q.weight}
            </Text>
            <ChoiceGroup options={options} selectedKey={selectedKey} onChange={(_, opt) => opt && handleAnswerChange(q.id, opt)}/>
          </Stack>);
        })}

      <Stack tokens={{ childrenGap: 10 }} className={styles.summarySection}>
        <Text variant="large">
          {strings.RiskAssessmentTotalScoreLabel} <b>{score}</b>
        </Text>
        <Text variant="large" className={riskLevelClassName}>
          {strings.RiskAssessmentRiskLevelLabel}{" "}
          <b>{riskLevelLabel.toUpperCase()}</b>
        </Text>
      </Stack>

      {!readOnly && (<Stack horizontal tokens={{ childrenGap: 10 }}>
          <PrimaryButton text={strings.RiskAssessmentSaveLabel} onClick={handleSave} disabled={Object.keys(answers).length !== questions.length}/>
          <DefaultButton text={strings.RiskAssessmentCancelLabel} onClick={onCancel}/>
        </Stack>)}
    </Stack>);
};
