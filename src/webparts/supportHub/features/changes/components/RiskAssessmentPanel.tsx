import * as React from "react";
import { Panel, PanelType, Stack, Text, PrimaryButton, DefaultButton, ChoiceGroup, IChoiceGroupOption, MessageBar, MessageBarType, } from "@fluentui/react";
import { RiskAssessmentService, IRiskAssessmentResult, } from "../../../services/RiskAssessmentService";
import { RiskLevel } from "../../../data/models";
import { PriorityBadge } from "../../../components/common";
interface IRiskAssessmentPanelProps {
    isOpen: boolean;
    onDismiss: () => void;
    onSave: (result: IRiskAssessmentResult) => void;
    currentRiskLevel?: RiskLevel;
}
export const RiskAssessmentPanel: React.FC<IRiskAssessmentPanelProps> = (props) => {
    const { isOpen, onDismiss, onSave, currentRiskLevel } = props;
    const [answers, setAnswers] = React.useState<Record<string, number>>({});
    const [result, setResult] = React.useState<IRiskAssessmentResult | null>(null);
    const service = React.useMemo(() => RiskAssessmentService.getInstance(), []);
    const questions = React.useMemo(() => service.getQuestions(), [service]);
    const handleAnswerChange = (questionId: string, optionValue: number) => {
        setAnswers((prev) => ({
            ...prev,
            [questionId]: optionValue,
        }));
        if (result)
            setResult(null);
    };
    const handleCalculate = () => {
        const res = service.calculateRisk(answers);
        setResult(res);
    };
    const handleApply = () => {
        if (result) {
            onSave(result);
            onDismiss();
        }
    };
    const allQuestionsAnswered = questions.every((q) => answers[q.id] !== undefined);
    const onRenderFooter = () => (<Stack horizontal tokens={{ childrenGap: 10 }}>
      {!result ? (<PrimaryButton text="Calculate Risk" onClick={handleCalculate} disabled={!allQuestionsAnswered}/>) : (<PrimaryButton text="Apply Risk Level" onClick={handleApply}/>)}
      <DefaultButton text="Cancel" onClick={onDismiss}/>
    </Stack>);
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} headerText="Risk Assessment" type={PanelType.medium} onRenderFooterContent={onRenderFooter} isFooterAtBottom>
      <Stack tokens={{ childrenGap: 20 }}>
        <MessageBar messageBarType={MessageBarType.info}>
          Answer the following questions to determine the Risk Level for this
          Change Request.
        </MessageBar>

        {questions.map((q) => (<Stack key={q.id} tokens={{ childrenGap: 8 }}>
            <Text variant="mediumPlus" styles={{ root: { fontWeight: 600 } }}>
              {q.text}
            </Text>
            <ChoiceGroup options={q.options.map((o) => ({
                key: String(o.value),
                text: o.text,
            }))} selectedKey={answers[q.id] ? String(answers[q.id]) : undefined} onChange={(ev, option) => handleAnswerChange(q.id, Number(option?.key))}/>
          </Stack>))}

        {result && (<Stack tokens={{ childrenGap: 10 }} styles={{
                root: {
                    background: "#f3f2f1",
                    padding: 15,
                    borderRadius: 4,
                    border: "1px solid #e1dfdd",
                    marginTop: 20,
                },
            }}>
            <Text variant="large">Assessment Result</Text>
            <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 10 }}>
              <Text>Calculated Risk:</Text>
              <PriorityBadge priority={result.riskLevel}/>
            </Stack>
            <Text variant="small">
              Score: {result.score} / {result.maxPossibleScore}
            </Text>

            {currentRiskLevel && currentRiskLevel !== result.riskLevel && (<MessageBar messageBarType={MessageBarType.warning}>
                This will change the risk level from{" "}
                <Text style={{ fontWeight: 600 }}>{currentRiskLevel}</Text> to{" "}
                <Text style={{ fontWeight: 600 }}>{result.riskLevel}</Text>.
              </MessageBar>)}
          </Stack>)}
      </Stack>
    </Panel>);
};
