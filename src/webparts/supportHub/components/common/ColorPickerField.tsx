import * as React from "react";
import { Stack, Text, TextField, ColorPicker, getColorFromString, IColor, } from "@fluentui/react";
import strings from "SupportHubWebPartStrings";
import styles from "./ColorPickerField.module.scss";
export interface IColorPickerFieldProps {
    label?: string;
    value?: string;
    onChange: (color: string) => void;
}
const fallbackColor = "#0078d4";
export const ColorPickerField: React.FC<IColorPickerFieldProps> = ({ label = strings.ColorLabel, value, onChange, }) => {
    const [color, setColor] = React.useState<IColor>(getColorFromString(value || fallbackColor) ||
        getColorFromString(fallbackColor)!);
    React.useEffect(() => {
        const parsed = getColorFromString(value || fallbackColor);
        if (parsed) {
            setColor(parsed);
        }
    }, [value]);
    const handleColorChange = (_ev: unknown, newColor: IColor) => {
        setColor(newColor);
        onChange(newColor.str);
    };
    return (<Stack tokens={{ childrenGap: 8 }}>
      <Text variant="mediumPlus">{label}</Text>
      <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 12 }}>
        <div className={styles.swatch} style={{
            ["--swatch-color" as string]: color.str,
        } as React.CSSProperties}/>
        <Text>{(color.str || "").toUpperCase()}</Text>
      </Stack>
      <ColorPicker color={color} onChange={handleColorChange} alphaType="none"/>
      <TextField label={strings.HexValueLabel} value={value || color.str} onChange={(_, v) => {
            const next = v || "";
            const parsed = getColorFromString(next);
            if (parsed) {
                setColor(parsed);
                onChange(parsed.str);
            }
            else {
                onChange(next);
            }
        }}/>
    </Stack>);
};
