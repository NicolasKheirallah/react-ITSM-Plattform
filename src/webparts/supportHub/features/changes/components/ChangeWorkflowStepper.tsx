import * as React from "react";
import { Stack, Text, Icon, IStackTokens } from "@fluentui/react";
import { ChangeStatus } from "../../../data/models";
import styles from "../ChangeList.module.scss";
interface IChangeWorkflowStepperProps {
    currentStatus: ChangeStatus;
    onTransition?: (nextStatus: ChangeStatus) => Promise<void>;
}
const steps = [
    { key: ChangeStatus.New, label: "New" },
    { key: ChangeStatus.Assess, label: "Assess" },
    { key: ChangeStatus.Authorize, label: "Authorize" },
    { key: ChangeStatus.Scheduled, label: "Scheduled" },
    { key: ChangeStatus.Implement, label: "Implement" },
    { key: ChangeStatus.Review, label: "Review" },
    { key: ChangeStatus.Closed, label: "Closed" },
];
export const ChangeWorkflowStepper: React.FC<IChangeWorkflowStepperProps> = ({ currentStatus, }) => {
    const getCurrentStepIndex = () => {
        return steps.findIndex((s) => s.key === currentStatus);
    };
    const currentStepIndex = getCurrentStepIndex();
    if (currentStatus === ChangeStatus.Cancelled) {
        return (<Stack horizontal horizontalAlign="center" tokens={{ childrenGap: 10 }}>
        <Icon iconName="Cancel" style={{ color: "#a80000", fontSize: 20 }}/>
        <Text variant="mediumPlus" style={{ color: "#a80000" }}>
          Change Cancelled
        </Text>
      </Stack>);
    }
    const stackTokens: IStackTokens = { childrenGap: 0 };
    return (<Stack horizontal horizontalAlign="space-between" tokens={stackTokens}>
      {steps.map((step, index) => {
            const isCompleted = index < currentStepIndex;
            const isCurrent = index === currentStepIndex;
            let circleColor = "#e1dfdd";
            let textColor = "#605e5c";
            let fontWeight = 400;
            if (isCompleted) {
                circleColor = "#107c10";
                textColor = "#107c10";
            }
            else if (isCurrent) {
                circleColor = "#0078d4";
                textColor = "#0078d4";
                fontWeight = 600;
            }
            return (<Stack key={step.key} horizontal verticalAlign="center" grow={1}>
            {index > 0 && (<div style={{
                        height: 2,
                        flexGrow: 1,
                        backgroundColor: index <= currentStepIndex ? "#0078d4" : "#e1dfdd",
                        marginRight: 8,
                    }}/>)}

            <Stack horizontalAlign="center" tokens={{ childrenGap: 4 }}>
              <div style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    backgroundColor: circleColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontSize: 12,
                }}>
                {isCompleted ? <Icon iconName="CheckMark"/> : index + 1}
              </div>
              <Text variant="small" style={{ color: textColor, fontWeight }}>
                {step.label}
              </Text>
            </Stack>

            {index < steps.length - 1 && (<div style={{
                        height: 2,
                        flexGrow: 1,
                        backgroundColor: index < currentStepIndex ? "#0078d4" : "#e1dfdd",
                        marginLeft: 8,
                    }}/>)}
          </Stack>);
        })}
    </Stack>);
};
