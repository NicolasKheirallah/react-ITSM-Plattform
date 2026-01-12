import { CIType } from "./index";
export interface ICIFieldDefinition {
    key: string;
    label: string;
    type: "text" | "number" | "dropdown" | "date";
    options?: string[];
    required?: boolean;
    placeholder?: string;
}
export const CITypeFields: Record<CIType, ICIFieldDefinition[]> = {
    [CIType.Server]: [
        {
            key: "os",
            label: "Operating System",
            type: "text",
            required: true,
            placeholder: "e.g. Windows Server 2022",
        },
        {
            key: "ipAddress",
            label: "IP Address",
            type: "text",
            required: true,
            placeholder: "192.168.x.x",
        },
        { key: "cpuCount", label: "vCPUs", type: "number", placeholder: "4" },
        { key: "ramGb", label: "RAM (GB)", type: "number", placeholder: "16" },
    ],
    [CIType.Application]: [
        { key: "version", label: "Version", type: "text", required: true },
        { key: "vendor", label: "Vendor", type: "text" },
        {
            key: "licenseType",
            label: "License Type",
            type: "dropdown",
            options: ["Per User", "Per Core", "Enterprise", "Open Source"],
        },
    ],
    [CIType.Device]: [
        { key: "model", label: "Model", type: "text" },
        {
            key: "serialNumber",
            label: "Serial Number",
            type: "text",
            required: true,
        },
        { key: "assignedUser", label: "Primary User", type: "text" },
    ],
    [CIType.Service]: [
        {
            key: "criticality",
            label: "Business Criticality",
            type: "dropdown",
            options: ["High", "Medium", "Low"],
        },
        {
            key: "slaLevel",
            label: "SLA Level",
            type: "dropdown",
            options: ["Gold", "Silver", "Bronze"],
        },
    ],
};
