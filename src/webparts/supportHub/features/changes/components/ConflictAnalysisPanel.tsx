import * as React from "react";
import { Stack, Text, Separator, MessageBar, MessageBarType, } from "@fluentui/react";
import { IChangeRequest, IChangeConflict, IBlackoutWindow, } from "../../../data/models";
import styles from "../ChangePanel.module.scss";
export interface IConflictAnalysisPanelProps {
    change: IChangeRequest;
    conflicts: IChangeConflict[];
    blackoutWindows: IBlackoutWindow[];
}
export const ConflictAnalysisPanel: React.FC<IConflictAnalysisPanelProps> = (props) => {
    const { change, conflicts, blackoutWindows } = props;
    return (<Stack tokens={{ childrenGap: 15 }} className={styles.section}>
      <Text variant="large">Conflict Analysis</Text>
      <Separator />

      <Stack tokens={{ childrenGap: 10 }}>
        {blackoutWindows.length > 0 && (<MessageBar messageBarType={MessageBarType.severeWarning}>
            <strong>Blackout Window Conflict:</strong>{" "}
            {blackoutWindows.map((w) => w.name).join(", ")}
          </MessageBar>)}

        {conflicts.length > 0 && (<MessageBar messageBarType={MessageBarType.warning}>
            <strong>Change Conflict:</strong> {conflicts.length} overlapping
            changes detected.
          </MessageBar>)}

        {blackoutWindows.length === 0 && conflicts.length === 0 && (<MessageBar messageBarType={MessageBarType.success}>
            No conflicts detected in the planned window.
          </MessageBar>)}
      </Stack>

      <div style={{ background: "#f3f2f1", padding: 20, textAlign: "center" }}>
        [Timeline Visualization Placeholder]
      </div>
    </Stack>);
};
