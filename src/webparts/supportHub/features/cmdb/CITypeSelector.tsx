import * as React from "react";
import { Text, Icon, SearchBox, mergeStyles, getTheme, MessageBar, MessageBarType, } from "@fluentui/react";
import { CIType } from "../../data/models";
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
const cardStyles = mergeStyles({
    padding: 20,
    borderRadius: 12,
    border: `1px solid ${theme.palette.neutralLight}`,
    backgroundColor: theme.palette.white,
    cursor: "pointer",
    transition: "all 0.2s ease",
    position: "relative",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    ":hover": {
        borderColor: theme.palette.themePrimary,
        boxShadow: theme.effects.elevation8,
        transform: "translateY(-2px)",
    },
    ":active": {
        transform: "translateY(0px)",
    },
});
const iconContainerStyles = mergeStyles({
    width: 56,
    height: 56,
    borderRadius: 14,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
});
const typeDescriptionStyles = mergeStyles({
    color: theme.palette.neutralSecondary,
    fontSize: 12,
    marginTop: 4,
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
});
interface ICITemplate {
    type: CIType;
    iconName: string;
    description: string;
    color: string;
}
const CI_TEMPLATES: ICITemplate[] = [
    {
        type: CIType.Device,
        iconName: "Devices2",
        description: "Physical or virtual devices like computers, laptops, and mobile devices",
        color: "#0078d4",
    },
    {
        type: CIType.Server,
        iconName: "Server",
        description: "Physical or virtual servers hosting applications and services",
        color: "#5c2d91",
    },
    {
        type: CIType.Application,
        iconName: "AppIconDefault",
        description: "Software applications deployed across the organization",
        color: "#107c10",
    },
    {
        type: CIType.Service,
        iconName: "CloudImportExport",
        description: "Business services and cloud-based offerings",
        color: "#ff8c00",
    },
];
export interface ISelectedCITypeInfo {
    type: CIType;
    iconName: string;
    description: string;
    color: string;
}
export interface ICITypeSelectorProps {
    onSelect: (type: CIType, typeInfo: ISelectedCITypeInfo) => void;
}
export const CITypeSelector: React.FC<ICITypeSelectorProps> = ({ onSelect }) => {
    const [searchQuery, setSearchQuery] = React.useState("");
    const [filteredTemplates, setFilteredTemplates] = React.useState(CI_TEMPLATES);
    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredTemplates(CI_TEMPLATES);
        }
        else {
            const lowerQuery = searchQuery.toLowerCase();
            setFilteredTemplates(CI_TEMPLATES.filter((t) => t.type.toLowerCase().includes(lowerQuery) ||
                t.description.toLowerCase().includes(lowerQuery)));
        }
    }, [searchQuery]);
    return (<div className={containerStyles}>
      <div className={headerStyles}>
        <Text variant="xLarge" block styles={{ root: { fontWeight: 600, marginBottom: 8 } }}>
          Select Configuration Item Type
        </Text>
        <Text variant="medium" styles={{ root: { color: theme.palette.neutralSecondary } }}>
          Choose the type of configuration item you want to create
        </Text>
      </div>

      <SearchBox placeholder="Search CI types..." value={searchQuery} onChange={(_, value) => setSearchQuery(value || "")} styles={{ root: { marginBottom: 24, maxWidth: 400 } }}/>

      <div className={gridStyles}>
        {filteredTemplates.map((template) => (<div key={template.type} className={cardStyles} onClick={() => onSelect(template.type, {
                type: template.type,
                iconName: template.iconName,
                description: template.description,
                color: template.color,
            })} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" &&
                onSelect(template.type, {
                    type: template.type,
                    iconName: template.iconName,
                    description: template.description,
                    color: template.color,
                })}>
            <div className={iconContainerStyles} style={{
                background: `linear-gradient(135deg, ${template.color}20, ${template.color}40)`,
            }}>
              <Icon iconName={template.iconName} styles={{
                root: {
                    fontSize: 28,
                    color: template.color,
                },
            }}/>
            </div>

            <Text variant="mediumPlus" styles={{ root: { fontWeight: 600, marginBottom: 4 } }}>
              {template.type.charAt(0).toUpperCase() + template.type.slice(1)}
            </Text>

            <span className={typeDescriptionStyles}>{template.description}</span>
          </div>))}
      </div>

      {filteredTemplates.length === 0 && (<MessageBar messageBarType={MessageBarType.info}>
          {`No CI types found matching '${searchQuery}'`}
        </MessageBar>)}
    </div>);
};
export default CITypeSelector;
