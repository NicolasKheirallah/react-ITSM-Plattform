import { getIcon } from "@fluentui/react";
export const DEFAULT_ICON_NAME = "AppIconDefault";
export const getSafeIconName = (iconName?: string, fallback: string = DEFAULT_ICON_NAME): string => {
    const trimmed = iconName?.trim();
    if (!trimmed) {
        return fallback;
    }
    return getIcon(trimmed) ? trimmed : fallback;
};
