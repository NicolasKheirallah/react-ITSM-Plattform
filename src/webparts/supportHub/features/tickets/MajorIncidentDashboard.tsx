import * as React from "react";
import { Stack, Text, mergeStyles, getTheme, Icon, Spinner, SpinnerSize, MessageBar, MessageBarType, Persona, PersonaSize, PrimaryButton, Separator, } from "@fluentui/react";
import { ITicket, MajorIncidentStatus, TicketPriority, } from "../../data/models";
import { useDataProvider } from "../../state/AppContext";
import { DateUtils } from "../../utils/DateUtils";
import { MajorIncidentService } from "../../services/MajorIncidentService";
import * as strings from "SupportHubWebPartStrings";
export interface IMajorIncidentDashboardProps {
    onOpenTicket: (ticket: ITicket) => void;
}
const theme = getTheme();
const containerStyles = mergeStyles({
    padding: 24,
});
const cardGridStyles = mergeStyles({
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
    gap: 24,
    marginTop: 24,
});
const cardStyles = mergeStyles({
    backgroundColor: theme.palette.white,
    borderRadius: 8,
    boxShadow: theme.effects.elevation4,
    overflow: "hidden",
    transition: "transform 0.2s",
    ":hover": {
        transform: "translateY(-4px)",
        boxShadow: theme.effects.elevation8,
        cursor: "pointer",
    },
});
const headerStyles = mergeStyles({
    padding: 16,
    backgroundColor: theme.palette.redDark,
    color: theme.palette.white,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
});
const bodyStyles = mergeStyles({
    padding: 16,
});
const statusBadgeStyles = (status: MajorIncidentStatus) => mergeStyles({
    padding: "4px 8px",
    borderRadius: 4,
    fontSize: 12,
    fontWeight: 600,
    backgroundColor: theme.palette.neutralLight,
    color: theme.palette.neutralPrimary,
});
const statsContainerStyles = mergeStyles({
    marginTop: 16,
    display: "flex",
    gap: 8,
});
const statCardStyles = mergeStyles({
    flex: 1,
    textAlign: "center",
    padding: 8,
    backgroundColor: theme.palette.neutralLighter,
    borderRadius: 4,
});
export const MajorIncidentDashboard: React.FC<IMajorIncidentDashboardProps> = ({ onOpenTicket, }) => {
    const dataProvider = useDataProvider();
    const [incidents, setIncidents] = React.useState<ITicket[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const loadIncidents = React.useCallback(async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        try {
            const filter = { isMajorIncident: true };
            const result = await dataProvider.getTickets(filter);
            if (result.success && result.data) {
                setIncidents(result.data.items);
            }
        }
        catch (err) {
            console.error(err);
            setError(strings.MimLoadError);
        }
        finally {
            setIsLoading(false);
        }
    }, [dataProvider]);
    React.useEffect(() => {
        let isMounted = true;
        const safeLoad = async () => {
            if (!isMounted)
                return;
            await loadIncidents();
        };
        safeLoad();
        const interval = setInterval(() => {
            if (isMounted)
                loadIncidents();
        }, 30000);
        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [loadIncidents]);
    const service = MajorIncidentService.getInstance();
    if (isLoading && incidents.length === 0) {
        return <Spinner size={SpinnerSize.large} label={strings.MimLoadingLabel}/>;
    }
    return (<div className={containerStyles}>
      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 16 }}>
        <Icon iconName="LightningBolt" styles={{ root: { fontSize: 32, color: theme.palette.redDark } }}/>
        <Stack>
          <Text variant="xLarge" styles={{ root: { fontWeight: 600 } }}>
            {strings.MimDashboardTitle}
          </Text>
          <Text variant="medium">{strings.MimDashboardSubtitle}</Text>
        </Stack>
        <Stack.Item grow={1}>
          <span />
        </Stack.Item>
        <PrimaryButton iconProps={{ iconName: "Refresh" }} text={strings.Refresh} onClick={loadIncidents}/>
      </Stack>

      {error && (<MessageBar messageBarType={MessageBarType.error} styles={{ root: { marginTop: 16 } }}>
          {error}
        </MessageBar>)}

      {incidents.length === 0 && !isLoading && (<Stack horizontalAlign="center" styles={{ root: { marginTop: 48 } }}>
          <Icon iconName="CheckMark" styles={{ root: { fontSize: 48, color: theme.palette.green } }}/>
          <Text variant="large" styles={{ root: { marginTop: 16 } }}>
            {strings.MimNoActiveIncidentsTitle}
          </Text>
          <Text variant="medium">{strings.MimNoActiveIncidentsSubtitle}</Text>
        </Stack>)}

      <div className={cardGridStyles}>
        {incidents.map((incident) => (<div key={incident.id} className={cardStyles} onClick={() => onOpenTicket(incident)}>
            <div className={headerStyles}>
              <Text variant="mediumPlus" styles={{ root: { fontWeight: 600, color: "white" } }}>
                {incident.ticketNumber}
              </Text>
              <span className={statusBadgeStyles(incident.majorIncidentStatus!)}>
                {(service.getStatusLabel(incident.majorIncidentStatus || MajorIncidentStatus.Declared) || "-").toUpperCase()}
              </span>
            </div>
            <div className={bodyStyles}>
              <Text variant="medium" block styles={{ root: { fontWeight: 600, marginBottom: 8 } }}>
                {incident.subject}
              </Text>

              <Stack tokens={{ childrenGap: 8 }}>
                <Stack horizontal horizontalAlign="space-between">
                  <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
                    {strings.MimDurationLabel}
                  </Text>
                  <Text variant="small" styles={{ root: { fontWeight: 600 } }}>
                    {DateUtils.getDuration(incident.mimDeclaredOn || incident.createdOn, incident.mimResolvedOn || new Date())}
                  </Text>
                </Stack>

                <Separator />

                <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                  <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
                    {strings.MimCommanderLabel}
                  </Text>
                  <Persona text={incident.incidentCommander?.displayName ||
                strings.MimUnassigned} size={PersonaSize.size24} hidePersonaDetails={!incident.incidentCommander}/>
                </Stack>

                <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                  <Text variant="small" styles={{ root: { color: theme.palette.neutralSecondary } }}>
                    {strings.MimCommsLeadLabel}
                  </Text>
                  <Persona text={incident.communicationLead?.displayName ||
                strings.MimUnassigned} size={PersonaSize.size24} hidePersonaDetails={!incident.communicationLead}/>
                </Stack>
              </Stack>

              <div className={statsContainerStyles}>
                <div className={statCardStyles}>
                  <Text variant="xLarge" block styles={{ root: { color: theme.palette.themePrimary } }}>
                    {incident.affectedUserCount || 0}
                  </Text>
                  <Text variant="small">{strings.MimAffectedUsersLabel}</Text>
                </div>
                <div className={statCardStyles}>
                  <Text variant="xLarge" block styles={{ root: { color: theme.palette.red } }}>
                    {(incident.impactedServices || []).length}
                  </Text>
                  <Text variant="small">{strings.MimServicesLabel}</Text>
                </div>
              </div>
            </div>
          </div>))}
      </div>
    </div>);
};
