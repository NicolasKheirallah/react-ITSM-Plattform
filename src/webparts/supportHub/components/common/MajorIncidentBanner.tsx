import * as React from "react";
import { Stack, Text, Icon, Link, getTheme, IconButton, TooltipHost, } from "@fluentui/react";
import { ITicket, MajorIncidentStatus } from "../../data/models";
import strings from "SupportHubWebPartStrings";
import styles from "./MajorIncidentBanner.module.scss";
const theme = getTheme();
const themeVars = {
    ["--mim-red-dark" as string]: theme.palette.redDark,
    ["--mim-red" as string]: theme.palette.red,
    ["--mim-white" as string]: theme.palette.white,
} as React.CSSProperties;
export interface IMajorIncidentBannerProps {
    incident: ITicket;
    onViewDetails: () => void;
    onDismiss?: () => void;
    showDismiss?: boolean;
}
export const MajorIncidentBanner: React.FC<IMajorIncidentBannerProps> = ({ incident, onViewDetails, onDismiss, showDismiss = false, }) => {
    const [elapsedTime, setElapsedTime] = React.useState<string>("00:00:00");
    React.useEffect(() => {
        const startTime = incident.mimDeclaredOn
            ? new Date(incident.mimDeclaredOn).getTime()
            : new Date(incident.createdOn).getTime();
        const updateTimer = (): void => {
            const now = Date.now();
            const elapsed = now - startTime;
            const hours = Math.floor(elapsed / (1000 * 60 * 60));
            const minutes = Math.floor((elapsed % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((elapsed % (1000 * 60)) / 1000);
            setElapsedTime(`${hours.toString().padStart(2, "0")}:${minutes
                .toString()
                .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
        };
        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [incident.mimDeclaredOn, incident.createdOn]);
    const getStatusLabel = (status?: MajorIncidentStatus): string => {
        const labels: Record<MajorIncidentStatus, string> = {
            [MajorIncidentStatus.Declared]: strings.MajorIncidentStatusDeclared,
            [MajorIncidentStatus.Investigating]: strings.MajorIncidentStatusInvestigating,
            [MajorIncidentStatus.Identified]: strings.MajorIncidentStatusIdentified,
            [MajorIncidentStatus.Monitoring]: strings.MajorIncidentStatusMonitoring,
            [MajorIncidentStatus.Resolved]: strings.MajorIncidentStatusResolved,
            [MajorIncidentStatus.PIRPending]: strings.MajorIncidentStatusPirPending,
            [MajorIncidentStatus.Closed]: strings.MajorIncidentStatusClosed,
        };
        return status ? labels[status] : strings.MajorIncidentStatusActive;
    };
    return (<div className={styles.banner} style={themeVars}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
        <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 16 }}>
          <Icon iconName="Warning" className={styles.iconPulse}/>
          <Stack>
            <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
              <Text variant="large" className={styles.title}>
                {strings.MajorIncidentBannerTitle}
              </Text>
              <span className={styles.statusBadge}>
                {getStatusLabel(incident.majorIncidentStatus)}
              </span>
            </Stack>
            <Link onClick={onViewDetails} className={styles.detailsLink}>
              {incident.ticketNumber} - {incident.subject}
            </Link>
          </Stack>
        </Stack>

        <Stack horizontal tokens={{ childrenGap: 24 }} className={styles.centerDetails}>
          {incident.incidentCommander && (<Stack horizontalAlign="center">
              <Text variant="xSmall" className={styles.smallLabel}>
                {strings.MajorIncidentCommanderLabel}
              </Text>
              <Text variant="small" className={styles.strongValue}>
                {incident.incidentCommander.displayName}
              </Text>
            </Stack>)}

          {incident.affectedUserCount !== undefined &&
            incident.affectedUserCount > 0 && (<Stack horizontalAlign="center">
                <Text variant="xSmall" className={styles.smallLabel}>
                  {strings.MajorIncidentAffectedLabel}
                </Text>
                <Text variant="small" className={styles.strongValue}>
                  {strings.MajorIncidentAffectedUsers.replace("{0}", incident.affectedUserCount.toLocaleString())}
                </Text>
              </Stack>)}
        </Stack>

        <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 12 }}>
          <Stack horizontalAlign="center">
            <Text variant="xSmall" className={styles.smallLabel}>
              {strings.MajorIncidentDurationLabel}
            </Text>
            <span className={styles.timer}>{elapsedTime}</span>
          </Stack>

          <TooltipHost content={strings.MajorIncidentViewDetailsLabel}>
            <IconButton iconProps={{ iconName: "OpenInNewTab" }} className={styles.actionButton} onClick={onViewDetails}/>
          </TooltipHost>

          {showDismiss && onDismiss && (<TooltipHost content={strings.MajorIncidentDismissLabel}>
              <IconButton iconProps={{ iconName: "Cancel" }} className={styles.actionButton} onClick={onDismiss}/>
            </TooltipHost>)}
        </Stack>
      </Stack>
    </div>);
};
export default MajorIncidentBanner;
