import * as React from "react";
import { Stack, Text, Icon, SearchBox, mergeStyles, getTheme, Spinner, SpinnerSize, MessageBar, MessageBarType, Separator, } from "@fluentui/react";
import { IStandardChangeTemplate, ChangeType } from "../../../data/models";
import { useDataProvider } from "../../../state/AppContext";
import { getSafeIconName } from "../../../components/common";
const theme = getTheme();
const containerStyles = mergeStyles({
    padding: 24,
});
const headerStyles = mergeStyles({
    marginBottom: 24,
});
const gridStyles = mergeStyles({
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
    gap: 16,
});
const templateCardStyles = mergeStyles({
    padding: 20,
    borderRadius: 12,
    border: `1px solid ${theme.palette.neutralLight}`,
    backgroundColor: theme.palette.white,
    cursor: "pointer",
    transition: "all 0.2s ease",
    position: "relative",
    overflow: "hidden",
    minHeight: 140,
    display: "flex",
    flexDirection: "column",
    ":hover": {
        borderColor: theme.palette.themePrimary,
        boxShadow: theme.effects.elevation8,
        transform: "translateY(-2px)",
    },
    ":active": {
        transform: "translateY(0px)",
    },
});
const ghostCardStyles = mergeStyles({
    border: `2px dashed ${theme.palette.neutralTertiary}`,
    backgroundColor: theme.palette.neutralLighter,
    ":hover": {
        borderColor: theme.palette.themePrimary,
        backgroundColor: theme.palette.themeLighterAlt,
    },
});
const iconContainerStyles = mergeStyles({
    width: 40,
    height: 40,
    borderRadius: 8,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    background: theme.palette.neutralLight,
});
const categoryTagStyles = mergeStyles({
    alignSelf: "flex-start",
    padding: "2px 8px",
    borderRadius: 4,
    backgroundColor: theme.palette.neutralLighter,
    fontSize: 10,
    color: theme.palette.neutralSecondary,
    marginTop: "auto",
    paddingTop: 4,
});
export interface IChangeTemplateSelectorProps {
    onSelectType: (type: ChangeType) => void;
    onSelectTemplate: (template: IStandardChangeTemplate) => void;
    onCancel: () => void;
}
export const ChangeTemplateSelector: React.FC<IChangeTemplateSelectorProps> = ({ onSelectType, onSelectTemplate, }) => {
    const dataProvider = useDataProvider();
    const [templates, setTemplates] = React.useState<IStandardChangeTemplate[]>([]);
    const [filteredTemplates, setFilteredTemplates] = React.useState<IStandardChangeTemplate[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [searchQuery, setSearchQuery] = React.useState("");
    React.useEffect(() => {
        loadTemplates();
    }, [dataProvider]);
    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredTemplates(templates);
        }
        else {
            const lower = searchQuery.toLowerCase();
            setFilteredTemplates(templates.filter((t) => t.name.toLowerCase().includes(lower) ||
                (t.description || "").toLowerCase().includes(lower) ||
                (t.category || "").toLowerCase().includes(lower)));
        }
    }, [searchQuery, templates]);
    const loadTemplates = async () => {
        if (!dataProvider)
            return;
        setIsLoading(true);
        try {
            const result = await dataProvider.getStandardChangeTemplates();
            if (result.success && result.data) {
                setTemplates(result.data);
                setFilteredTemplates(result.data);
            }
            else {
                setError(result.error?.message || null);
            }
        }
        catch (e: any) {
            setError(e.message);
        }
        finally {
            setIsLoading(false);
        }
    };
    const renderCard = (title: string, description: string, iconName: string, color: string, onClick: () => void, isGhost: boolean = false) => (<div className={`${templateCardStyles} ${isGhost ? ghostCardStyles : ""}`} onClick={onClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onClick()}>
      <div className={iconContainerStyles} style={{
            background: isGhost
                ? theme.palette.neutralLight
                : `linear-gradient(135deg, ${color}20, ${color}40)`,
        }}>
        <Icon iconName={iconName} styles={{
            root: {
                fontSize: 20,
                color: isGhost ? theme.palette.neutralSecondary : color,
            },
        }}/>
      </div>
      <Text variant="mediumPlus" styles={{ root: { fontWeight: 600, marginBottom: 4 } }}>
        {title}
      </Text>
      <Text variant="small" styles={{
            root: {
                color: theme.palette.neutralSecondary,
                marginBottom: 8,
                flexGrow: 1,
            },
        }}>
        {description}
      </Text>
    </div>);
    if (!dataProvider)
        return null;
    return (<div className={containerStyles}>
      <div className={headerStyles}>
        <Text variant="xLarge" block styles={{ root: { fontWeight: 600, marginBottom: 8 } }}>
          New Change Request
        </Text>
        <Text variant="medium" styles={{ root: { color: theme.palette.neutralSecondary } }}>
          Select a change type or a standard change template to get started.
        </Text>
      </div>

      <Text variant="medium" styles={{
            root: { fontWeight: 600, marginBottom: 12, display: "block" },
        }}>
        Core Change Types
      </Text>

      <div className={gridStyles} style={{ marginBottom: 32 }}>
        {renderCard("Normal Change", "Non-emergency changes that require approval. Start from scratch.", "Diff", theme.palette.themePrimary, () => onSelectType(ChangeType.Normal), true)}
        {renderCard("Emergency Change", "Urgent changes to fix critical issues. Expedited approval.", "Warning", theme.palette.red, () => onSelectType(ChangeType.Emergency), true)}
      </div>

      <Separator />

      <Stack horizontal horizontalAlign="space-between" verticalAlign="center" styles={{ root: { marginBottom: 16, marginTop: 16 } }}>
        <Text variant="medium" styles={{ root: { fontWeight: 600 } }}>
          Standard Change Templates
        </Text>
        <SearchBox placeholder="Search templates..." value={searchQuery} onChange={(_, v) => setSearchQuery(v || "")} styles={{ root: { width: 250 } }}/>
      </Stack>

      {isLoading ? (<Spinner size={SpinnerSize.large} label="Loading templates..."/>) : (<div className={gridStyles}>
          {filteredTemplates.map((t) => (<div key={t.id} className={templateCardStyles} onClick={() => onSelectTemplate(t)} role="button" tabIndex={0}>
              <div className={iconContainerStyles} style={{
                    background: `linear-gradient(135deg, ${theme.palette.green}20, ${theme.palette.green}40)`,
                }}>
                <Icon iconName="Template" styles={{
                    root: { fontSize: 20, color: theme.palette.green },
                }}/>
              </div>
              <Text variant="mediumPlus" styles={{ root: { fontWeight: 600, marginBottom: 4 } }}>
                {t.name}
              </Text>
              <Text variant="small" styles={{
                    root: {
                        color: theme.palette.neutralSecondary,
                        marginBottom: 8,
                        flexGrow: 1,
                    },
                }}>
                {t.description}
              </Text>
              <span className={categoryTagStyles}>
                {t.category || "General"}
              </span>
            </div>))}
          {filteredTemplates.length === 0 && (<Text styles={{
                    root: {
                        gridColumn: "1 / -1",
                        textAlign: "center",
                        padding: 20,
                        color: theme.palette.neutralSecondary,
                    },
                }}>
              {searchQuery
                    ? "No templates match your search."
                    : "No standard change templates available."}
            </Text>)}
        </div>)}
    </div>);
};
