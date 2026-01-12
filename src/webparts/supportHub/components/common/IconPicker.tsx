import * as React from "react";
import { Stack, Text, TextField, Icon, IconButton, mergeStyles, } from "@fluentui/react";
import { getSafeIconName } from "./IconUtils";
export interface IIconPickerProps {
    label?: string;
    value?: string;
    onChange: (iconName: string) => void;
    iconNames?: string[];
    allowCustom?: boolean;
}
const defaultIcons: string[] = [
    "AppIconDefault",
    "AppIconDefaultList",
    "CubeShape",
    "Tag",
    "GridViewMedium",
    "LaptopSecure",
    "ThisPC",
    "Tablet",
    "Phone",
    "Mail",
    "Inbox",
    "Calendar",
    "Lock",
    "Permissions",
    "Shield",
    "NetworkTower",
    "Globe",
    "Cloud",
    "Server",
    "Database",
    "Print",
    "Toolbox",
    "BuildDefinition",
    "Settings",
    "People",
    "UserFollowed",
    "TeamsLogo",
    "SharepointLogo",
    "AdminALogo32",
    "Rocket",
    "Warning",
    "Info",
    "LightningBolt",
    "Bug",
    "ClipboardList",
    "Checklist",
    "DeliveryTruck",
];
const gridStyles = mergeStyles({
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(36px, 1fr))",
    gap: 8,
    maxHeight: 180,
    overflowY: "auto",
    padding: 4,
    border: "1px solid #edebe9",
    borderRadius: 4,
    background: "#faf9f8",
});
const tileStyles = (isSelected: boolean): string => mergeStyles({
    width: 36,
    height: 36,
    borderRadius: 4,
    border: isSelected ? "2px solid #0078d4" : "1px solid transparent",
    backgroundColor: isSelected ? "#e5f1fb" : "transparent",
});
export const IconPicker: React.FC<IIconPickerProps> = ({ label = "Icon", value, onChange, iconNames, allowCustom = true, }) => {
    const [query, setQuery] = React.useState<string>("");
    const [customValue, setCustomValue] = React.useState<string>(value || "");
    React.useEffect(() => {
        setCustomValue(value || "");
    }, [value]);
    const list = iconNames && iconNames.length > 0 ? iconNames : defaultIcons;
    const filtered = query
        ? list.filter((name) => name.toLowerCase().includes(query.toLowerCase()))
        : list;
    return (<Stack tokens={{ childrenGap: 8 }}>
      <Text variant="mediumPlus">{label}</Text>
      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
        <Icon iconName={getSafeIconName(value || "AppIconDefault")}/>
        <Text>{value || "Select an icon"}</Text>
      </Stack>
      <TextField label="Search icons" value={query} onChange={(_, v) => setQuery(v || "")} placeholder="Type to filter..."/>
      <div className={gridStyles}>
        {filtered.map((iconName) => (<IconButton key={iconName} className={tileStyles(iconName === value)} iconProps={{ iconName: getSafeIconName(iconName) }} title={iconName} ariaLabel={iconName} onClick={() => onChange(iconName)}/>))}
      </div>
      {allowCustom && (<TextField label="Custom icon name" value={customValue} onChange={(_, v) => {
                const next = v || "";
                setCustomValue(next);
                onChange(next);
            }} placeholder="e.g. 'LaptopSecure', 'Mail', 'NetworkTower'"/>)}
    </Stack>);
};
