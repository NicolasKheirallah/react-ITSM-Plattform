import * as React from "react";
import { Text, Icon, SearchBox, mergeStyles, getTheme, MessageBar, MessageBarType, } from "@fluentui/react";
import { AssetType } from "../../data/models";
import * as strings from "SupportHubWebPartStrings";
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
    width: 48,
    height: 48,
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    background: `linear-gradient(135deg, ${theme.palette.themeLighter}, ${theme.palette.themeLight})`,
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
interface IAssetTemplate {
    type: AssetType;
    iconName: string;
    description: string;
    color?: string;
}
const ASSET_TEMPLATES: IAssetTemplate[] = [
    {
        type: AssetType.Laptop,
        iconName: "LaptopSecure",
        description: strings.AssetDescLaptop,
    },
    {
        type: AssetType.Desktop,
        iconName: "Desktop",
        description: strings.AssetDescDesktop,
    },
    {
        type: AssetType.Mobile,
        iconName: "CellPhone",
        description: strings.AssetDescMobile,
    },
    {
        type: AssetType.Tablet,
        iconName: "Tablet",
        description: strings.AssetDescTablet,
    },
    {
        type: AssetType.Accessory,
        iconName: "Plug",
        description: strings.AssetDescAccessory,
    },
    {
        type: AssetType.Printer,
        iconName: "Print",
        description: strings.AssetDescPrinter,
    },
    {
        type: AssetType.Server,
        iconName: "Server",
        description: strings.AssetDescServer,
    },
    {
        type: AssetType.Network,
        iconName: "NetworkTower",
        description: strings.AssetDescNetwork,
    },
    {
        type: AssetType.Other,
        iconName: "DeviceOff",
        description: strings.AssetDescOther,
    },
];
export interface ISelectedAssetTypeInfo {
    type: AssetType;
    iconName: string;
    description: string;
}
export interface IAssetTypeSelectorProps {
    onSelect: (type: AssetType, typeInfo: ISelectedAssetTypeInfo) => void;
}
export const AssetTypeSelector: React.FC<IAssetTypeSelectorProps> = ({ onSelect, }) => {
    const [searchQuery, setSearchQuery] = React.useState("");
    const [filteredTemplates, setFilteredTemplates] = React.useState(ASSET_TEMPLATES);
    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredTemplates(ASSET_TEMPLATES);
        }
        else {
            const lowerQuery = searchQuery.toLowerCase();
            setFilteredTemplates(ASSET_TEMPLATES.filter((t) => t.type.toLowerCase().includes(lowerQuery) ||
                t.description.toLowerCase().includes(lowerQuery)));
        }
    }, [searchQuery]);
    return (<div className={containerStyles}>
      <div className={headerStyles}>
        <Text variant="xLarge" block styles={{ root: { fontWeight: 600, marginBottom: 8 } }}>
          {strings.AssetSelectorTitle}
        </Text>
        <Text variant="medium" styles={{ root: { color: theme.palette.neutralSecondary } }}>
          {strings.AssetSelectorSubtitle}
        </Text>
      </div>

      <SearchBox placeholder={strings.AssetSelectorSearchPlaceholder} value={searchQuery} onChange={(_, value) => setSearchQuery(value || "")} styles={{ root: { marginBottom: 24, maxWidth: 400 } }}/>

      <div className={gridStyles}>
        {filteredTemplates.map((template) => (<div key={template.type} className={cardStyles} onClick={() => onSelect(template.type, { type: template.type, iconName: template.iconName, description: template.description })} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onSelect(template.type, { type: template.type, iconName: template.iconName, description: template.description })}>
            <div className={iconContainerStyles}>
              <Icon iconName={template.iconName} styles={{
                root: {
                    fontSize: 24,
                    color: theme.palette.themePrimary,
                },
            }}/>
            </div>

            <Text variant="mediumPlus" styles={{ root: { fontWeight: 600, marginBottom: 4 } }}>
              {template.type}
            </Text>

            <span className={typeDescriptionStyles}>
              {template.description}
            </span>
          </div>))}
      </div>

      {filteredTemplates.length === 0 && (<MessageBar messageBarType={MessageBarType.info}>
          {strings.AssetSelectorNoResults.replace("{0}", searchQuery)}
        </MessageBar>)}
    </div>);
};
