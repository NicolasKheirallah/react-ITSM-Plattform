import * as React from "react";
import { Stack, Text, Icon, SearchBox, mergeStyles, getTheme, Spinner, SpinnerSize, MessageBar, MessageBarType, } from "@fluentui/react";
import { IIncidentTemplate, ICreateTicketRequest } from "../../../data/models";
import { IncidentTemplateService } from "../../../services/IncidentTemplateService";
import { getSafeIconName } from "../../../components/common";
import * as strings from "SupportHubWebPartStrings";
import { Text as FormatText } from "@microsoft/sp-core-library";
const theme = getTheme();
const containerStyles = mergeStyles({
    padding: 24,
});
const headerStyles = mergeStyles({
    marginBottom: 24,
});
const gridStyles = mergeStyles({
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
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
    ":hover": {
        borderColor: theme.palette.themePrimary,
        boxShadow: theme.effects.elevation8,
        transform: "translateY(-2px)",
    },
    ":active": {
        transform: "translateY(0px)",
    },
});
const blankCardStyles = mergeStyles({
    border: `2px dashed ${theme.palette.neutralTertiary}`,
    backgroundColor: theme.palette.neutralLighter,
    ":hover": {
        borderColor: theme.palette.themePrimary,
        backgroundColor: theme.palette.themeLighterAlt,
    },
});
const iconContainerStyles = mergeStyles({
    width: 48,
    height: 48,
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    background: `linear-gradient(135deg, ${theme.palette.themeLighter}, ${theme.palette.themeLight})`,
});
const popularBadgeStyles = mergeStyles({
    position: "absolute",
    top: 8,
    right: 8,
    padding: "2px 8px",
    borderRadius: 4,
    backgroundColor: theme.palette.themePrimary,
    color: theme.palette.white,
    fontSize: 10,
    fontWeight: 600,
    textTransform: "uppercase",
});
const categoryTagStyles = mergeStyles({
    display: "inline-block",
    padding: "2px 8px",
    borderRadius: 4,
    backgroundColor: theme.palette.neutralLighter,
    fontSize: 11,
    color: theme.palette.neutralSecondary,
    marginTop: 8,
});
export interface ISelectedTemplateInfo {
    name: string;
    iconName: string;
    category: string;
}
export interface IIncidentTemplateSelectorProps {
    onTemplateSelect: (request: ICreateTicketRequest, templateInfo?: ISelectedTemplateInfo) => void;
    onBlankSelect: () => void;
}
export const IncidentTemplateSelector: React.FC<IIncidentTemplateSelectorProps> = ({ onTemplateSelect, onBlankSelect }) => {
    const [templates, setTemplates] = React.useState<IIncidentTemplate[]>([]);
    const [filteredTemplates, setFilteredTemplates] = React.useState<IIncidentTemplate[]>([]);
    const [popularTemplates, setPopularTemplates] = React.useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [searchQuery, setSearchQuery] = React.useState("");
    React.useEffect(() => {
        loadTemplates();
    }, []);
    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredTemplates(templates);
        }
        else {
            const lowerQuery = searchQuery.toLowerCase();
            setFilteredTemplates(templates.filter((t) => t.name.toLowerCase().includes(lowerQuery) ||
                t.description.toLowerCase().includes(lowerQuery) ||
                t.category.toLowerCase().includes(lowerQuery) ||
                t.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery))));
        }
    }, [searchQuery, templates]);
    const loadTemplates = async (): Promise<void> => {
        setIsLoading(true);
        setError(null);
        try {
            const service = IncidentTemplateService.getInstance();
            const [allTemplates, popular] = await Promise.all([
                service.getTemplates(),
                service.getPopularTemplates(3),
            ]);
            setTemplates(allTemplates);
            setFilteredTemplates(allTemplates);
            setPopularTemplates(new Set(popular.map((t) => t.id)));
        }
        catch (err) {
            setError(strings.TemplateSelectorError);
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleTemplateClick = (template: IIncidentTemplate): void => {
        const request = IncidentTemplateService.getInstance().applyTemplate(template);
        const templateInfo: ISelectedTemplateInfo = {
            name: template.name,
            iconName: template.iconName,
            category: template.category,
        };
        onTemplateSelect(request, templateInfo);
    };
    const getPriorityColor = (priority: string): string => {
        switch (priority) {
            case "critical":
                return theme.palette.redDark;
            case "high":
                return theme.palette.red;
            case "medium":
                return theme.palette.yellow;
            case "low":
                return theme.palette.green;
            default:
                return theme.palette.neutralSecondary;
        }
    };
    if (isLoading) {
        return (<Stack horizontalAlign="center" verticalAlign="center" styles={{ root: { minHeight: 300 } }}>
        <Spinner size={SpinnerSize.large} label={strings.TemplateSelectorLoading}/>
      </Stack>);
    }
    return (<div className={containerStyles}>
      <div className={headerStyles}>
        <Text variant="xLarge" block styles={{ root: { fontWeight: 600, marginBottom: 8 } }}>
          {strings.TemplateSelectorTitle}
        </Text>
        <Text variant="medium" styles={{ root: { color: theme.palette.neutralSecondary } }}>
          {strings.TemplateSelectorSubtitle}
        </Text>
      </div>

      <SearchBox placeholder={strings.TemplateSelectorSearchPlaceholder} value={searchQuery} onChange={(_, value) => setSearchQuery(value || "")} styles={{ root: { marginBottom: 24, maxWidth: 400 } }}/>

      {error && (<MessageBar messageBarType={MessageBarType.error} styles={{ root: { marginBottom: 16 } }}>
          {error}
        </MessageBar>)}

      <div className={gridStyles}>
        <div className={`${templateCardStyles} ${blankCardStyles}`} onClick={onBlankSelect} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onBlankSelect()}>
          <Stack horizontalAlign="center" verticalAlign="center" styles={{ root: { minHeight: 140 } }}>
            <div className={iconContainerStyles} style={{ background: theme.palette.neutralLight }}>
              <Icon iconName="Add" styles={{
            root: { fontSize: 24, color: theme.palette.neutralSecondary },
        }}/>
            </div>
            <Text variant="mediumPlus" styles={{ root: { fontWeight: 600, textAlign: "center" } }}>
              {strings.TemplateSelectorBlankTitle}
            </Text>
            <Text variant="small" styles={{
            root: {
                color: theme.palette.neutralSecondary,
                textAlign: "center",
            },
        }}>
              {strings.TemplateSelectorBlankDescription}
            </Text>
          </Stack>
        </div>

        {filteredTemplates.map((template) => {
            const templateColor = template.color || getPriorityColor(template.priority);
            return (<div key={template.id} className={templateCardStyles} onClick={() => handleTemplateClick(template)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && handleTemplateClick(template)}>
              {popularTemplates.has(template.id) && (<span className={popularBadgeStyles}>
                  {strings.TemplateSelectorPopular}
                </span>)}

              <div className={iconContainerStyles} style={{
                    background: `linear-gradient(135deg, ${templateColor}20, ${templateColor}40)`,
                }}>
                <Icon iconName={getSafeIconName(template.iconName)} styles={{
                    root: {
                        fontSize: 24,
                        color: templateColor,
                    },
                }}/>
              </div>

              <Text variant="mediumPlus" styles={{ root: { fontWeight: 600, marginBottom: 4 } }}>
                {template.name}
              </Text>

              <Text variant="small" styles={{
                    root: {
                        color: theme.palette.neutralSecondary,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                    },
                }}>
                {template.description}
              </Text>

              <span className={categoryTagStyles}>{template.category}</span>
            </div>);
        })}
      </div>

      {filteredTemplates.length === 0 && searchQuery && (<Stack horizontalAlign="center" styles={{ root: { marginTop: 40 } }}>
          <Icon iconName="SearchIssue" styles={{
                root: {
                    fontSize: 48,
                    color: theme.palette.neutralTertiary,
                    marginBottom: 12,
                },
            }}/>
          <Text variant="large" styles={{ root: { color: theme.palette.neutralSecondary } }}>
            {FormatText.format(strings.TemplateSelectorNoResults, searchQuery)}
          </Text>
          <Text variant="small" styles={{ root: { color: theme.palette.neutralTertiary } }}>
            {strings.TemplateSelectorNoResultsAction}
          </Text>
        </Stack>)}
    </div>);
};
export default IncidentTemplateSelector;
