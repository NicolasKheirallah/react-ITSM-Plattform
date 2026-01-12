import * as React from "react";
import { Panel, PanelType, Stack, Text, Persona, PersonaSize, Label, Pivot, PivotItem, MessageBar, MessageBarType, DefaultButton, Separator, Icon, } from "@fluentui/react";
import { useAppContext, useDataProvider } from "../../state/AppContext";
import { IConfigurationItem, ICIWithRelationships, CIType, CILifecycleState, ICIAuditEntry, } from "../../data/models";
import { DetailPanelShimmer } from "../../components/common";
import { CIForm } from "./CIForm";
import { CIRelationshipGraph } from "./CIRelationshipGraph";
import { CIRelatedItems } from "./CIRelatedItems";
import { CIAuditHistory } from "./CIAuditHistory";
import * as strings from "SupportHubWebPartStrings";
import styles from "./CIPanel.module.scss";
export interface ICIPanelProps {
    isOpen: boolean;
    ciId: string | null;
    onDismiss: () => void;
}
export const CIPanel: React.FC<ICIPanelProps> = (props) => {
    const { isOpen, ciId, onDismiss } = props;
    const dataProvider = useDataProvider();
    const [ci, setCI] = React.useState<ICIWithRelationships | null>(null);
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [activeTab, setActiveTab] = React.useState("details");
    const [isEditing, setIsEditing] = React.useState(false);
    React.useEffect(() => {
        if (isOpen && ciId) {
            loadCI();
            setIsEditing(false);
        }
    }, [isOpen, ciId]);
    const loadCI = async (): Promise<void> => {
        if (!dataProvider || !ciId)
            return;
        setIsLoading(true);
        setError(null);
        setActiveTab("details");
        try {
            const ciResult = await dataProvider.getConfigurationItem(ciId);
            if (!ciResult.success || !ciResult.data) {
                throw new Error(ciResult.error?.message || strings.CipanelLoadError);
            }
            setCI(ciResult.data as ICIWithRelationships);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : strings.CipanelGenericError);
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleSave = async (updatedCI: Partial<IConfigurationItem>) => {
        if (!dataProvider || !ci)
            return;
        setIsLoading(true);
        try {
            const res = await dataProvider.updateConfigurationItem(ci.id, updatedCI);
            if (!res.success)
                throw new Error(res.error?.message);
            const changes: ICIAuditEntry[] = [];
            const now = new Date().toISOString();
            const currentUser = await dataProvider.getCurrentUser();
            const fields = [
                "name",
                "type",
                "lifecycleState",
                "location",
                "environment",
            ] as const;
            fields.forEach((f) => {
                if (updatedCI[f] !== undefined && updatedCI[f] !== ci[f]) {
                    changes.push({
                        ciId: ci.id,
                        action: "Updated",
                        fieldChanged: f,
                        oldValue: String(ci[f] || ""),
                        newValue: String(updatedCI[f] || ""),
                        changedBy: currentUser,
                        changeDate: now,
                    });
                }
            });
            if (updatedCI.attributes) {
                const oldAttrs = ci.attributes || {};
                const newAttrs = updatedCI.attributes;
                const allKeys = new Set([
                    ...Object.keys(oldAttrs),
                    ...Object.keys(newAttrs),
                ]);
                allKeys.forEach((k) => {
                    if (oldAttrs[k] !== newAttrs[k]) {
                        changes.push({
                            ciId: ci.id,
                            action: "Updated",
                            fieldChanged: `Attribute: ${k}`,
                            oldValue: String(oldAttrs[k] || ""),
                            newValue: String(newAttrs[k] || ""),
                            changedBy: currentUser,
                            changeDate: now,
                        });
                    }
                });
            }
            for (const change of changes) {
                await dataProvider.createCIAuditEntry(change);
            }
            setCI(res.data as ICIWithRelationships);
            setIsEditing(false);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Update failed");
        }
        finally {
            setIsLoading(false);
        }
    };
    const renderHeader = (): React.ReactNode => {
        if (isLoading || !ci) {
            return null;
        }
        return (<Stack horizontal horizontalAlign="space-between" verticalAlign="center" style={{ width: "100%" }}>
        <Stack tokens={{ childrenGap: 8 }}>
          <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 12 }}>
            <Icon iconName={getCITypeIcon(ci.type)} className={styles.headerIcon}/>
            <Text variant="xLarge" className={styles.headerTitle}>
              {ci.name}
            </Text>
          </Stack>
          <Stack horizontal tokens={{ childrenGap: 12 }} verticalAlign="center">
            <Text variant="small" className={styles.headerMeta}>
              {getCITypeLabel(ci.type)}
            </Text>
            <LifecycleBadge state={ci.lifecycleState}/>
          </Stack>
        </Stack>
        {!isEditing && (<DefaultButton iconProps={{ iconName: "Edit" }} text="Edit" onClick={() => setIsEditing(true)}/>)}
      </Stack>);
    };
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} isLightDismiss closeButtonAriaLabel={strings.Close} className={styles.panelRoot} onRenderHeader={() => (<div className={styles.panelHeader}>{renderHeader()}</div>)} onRenderFooterContent={() => (<DefaultButton text={strings.Close} onClick={onDismiss}/>)} isFooterAtBottom>
      {error && (<MessageBar messageBarType={MessageBarType.error} onDismiss={() => setError(null)} className={styles.messageBar}>
          {error}
        </MessageBar>)}

      {isLoading ? (<div className={styles.panelContent}>
          <DetailPanelShimmer />
        </div>) : isEditing && ci ? (<div className={styles.panelContent}>
          <CIForm ci={ci} onSave={handleSave} onCancel={() => setIsEditing(false)} isSaving={isLoading}/>
        </div>) : ci ? (<div className={styles.panelContent}>
          <Pivot selectedKey={activeTab} onLinkClick={(item) => setActiveTab(item?.props.itemKey || "details")}>
            <PivotItem headerText={strings.CipanelTabDetails} itemKey="details">
              <Stack className={styles.section} tokens={{ childrenGap: 16 }}>
                <FieldDisplay label={strings.CipanelNumberLabel} value={ci.ciNumber}/>
                <FieldDisplay label={strings.Description} value={ci.description} multiline/>

                <Separator />

                <FieldDisplay label={strings.CmdbOwnerLabel}>
                  {ci.owner ? (<Persona text={ci.owner.displayName} secondaryText={ci.owner.email} size={PersonaSize.size32}/>) : (<Text className={styles.emptyItalic}>
                      {strings.CipanelNoOwner}
                    </Text>)}
                </FieldDisplay>

                <FieldDisplay label={strings.CmdbSupportGroupLabel} value={ci.supportGroupName || strings.CipanelNoSupportGroup}/>
                <FieldDisplay label={strings.CIFormEnvironmentLabel} value={ci.environment || strings.CmdbValuePlaceholder}/>
                <FieldDisplay label={strings.CIFormLocationLabel} value={ci.location || strings.CmdbValuePlaceholder}/>

                <FieldDisplay label={strings.CmdbTagsLabel}>
                  {ci.tags && ci.tags.length > 0 ? (<Stack horizontal tokens={{ childrenGap: 8 }} wrap>
                      {ci.tags.map((tag: string, i: number) => (<span key={i} className={styles.tagPill}>
                          {tag}
                        </span>))}
                    </Stack>) : (<Text className={styles.emptyItalic}>
                      {strings.CipanelNoTags}
                    </Text>)}
                </FieldDisplay>
              </Stack>
            </PivotItem>

            
            <PivotItem headerText="Specifications" itemKey="specs">
              <Stack className={styles.section} tokens={{ childrenGap: 16 }}>
                {ci.attributes && Object.keys(ci.attributes).length > 0 ? (Object.entries(ci.attributes).map(([key, value]) => (<FieldDisplay key={key} label={key} value={String(value)}/>))) : (<Text className={styles.emptyItalic}>
                    No technical specifications defined.
                  </Text>)}
              </Stack>
            </PivotItem>

            <PivotItem headerText={strings.CipanelTabRelationships} itemKey="relationships">
              <Stack className={styles.section} tokens={{ childrenGap: 16 }}>
                {(() => {
                const allRelationships: any[] = [];
                const allRelatedCIs: any[] = [];
                if (ci.upstreamRelationships) {
                    ci.upstreamRelationships.forEach((r) => {
                        allRelationships.push(r.relationship);
                        allRelatedCIs.push(r.ci);
                    });
                }
                if (ci.downstreamRelationships) {
                    ci.downstreamRelationships.forEach((r) => {
                        allRelationships.push(r.relationship);
                        allRelatedCIs.push(r.ci);
                    });
                }
                return (<CIRelationshipGraph rootCI={ci} relationships={allRelationships} relatedCIs={allRelatedCIs}/>);
            })()}
              </Stack>
            </PivotItem>

            
            <PivotItem headerText="Related Items" itemKey="related">
              <Stack className={styles.section}>
                <CIRelatedItems ci={ci}/>
              </Stack>
            </PivotItem>

            
            <PivotItem headerText="Activity" itemKey="activity">
              <CIAuditHistory ciId={ci.id}/>
            </PivotItem>
          </Pivot>
        </div>) : null}
    </Panel>);
};
interface IFieldDisplayProps {
    label: string;
    value?: string;
    multiline?: boolean;
    children?: React.ReactNode;
}
const FieldDisplay: React.FC<IFieldDisplayProps> = ({ label, value, multiline, children, }) => {
    return (<Stack tokens={{ childrenGap: 4 }}>
      <Label className={styles.fieldLabel}>{label}</Label>
      {children || (<Text className={`${styles.fieldValue} ${multiline ? styles.fieldValueMultiline : ""}`}>
          {value || strings.CmdbValuePlaceholder}
        </Text>)}
    </Stack>);
};
const LifecycleBadge: React.FC<{
    state: CILifecycleState;
}> = ({ state }) => {
    const getConfig = (): {
        label: string;
        color: string;
    } => {
        switch (state) {
            case CILifecycleState.Production:
                return { label: strings.CmdbStateProduction, color: "#107c10" };
            case CILifecycleState.Development:
                return { label: strings.CmdbStateDevelopment, color: "#0078d4" };
            case CILifecycleState.Retiring:
                return { label: strings.CmdbStateRetiring, color: "#ff8c00" };
            case CILifecycleState.Retired:
                return { label: strings.CmdbStateRetired, color: "#605e5c" };
            case CILifecycleState.Planning:
                return { label: strings.CmdbStatePlanning, color: "#8764b8" };
            default:
                return { label: state, color: "#605e5c" };
        }
    };
    const config = getConfig();
    const statusClass = state === CILifecycleState.Production
        ? styles.statusProduction
        : state === CILifecycleState.Development
            ? styles.statusDevelopment
            : state === CILifecycleState.Retiring
                ? styles.statusRetiring
                : state === CILifecycleState.Planning
                    ? styles.statusPlanning
                    : styles.statusRetired;
    return (<span className={`${styles.statusBadge} ${statusClass}`}>
      {config.label}
    </span>);
};
function getCITypeIcon(type: CIType): string {
    switch (type) {
        case CIType.Device:
            return "Devices2";
        case CIType.Application:
            return "AppIconDefault";
        case CIType.Service:
            return "CloudImportExport";
        case CIType.Server:
            return "Server";
        default:
            return "Settings";
    }
}
function getCITypeLabel(type: CIType): string {
    switch (type) {
        case CIType.Device:
            return strings.CmdbTypeDevice;
        case CIType.Application:
            return strings.CmdbTypeApplication;
        case CIType.Service:
            return strings.CmdbTypeService;
        case CIType.Server:
            return strings.CmdbTypeServer;
        default:
            return type;
    }
}
export default CIPanel;
