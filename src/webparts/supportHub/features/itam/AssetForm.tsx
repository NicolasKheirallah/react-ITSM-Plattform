import * as React from "react";
import { TextField, PrimaryButton, DefaultButton, Stack, Dropdown, IDropdownOption, DatePicker, Label, MessageBar, MessageBarType, Icon, } from "@fluentui/react";
import { IAsset, AssetStatus, AssetType } from "../../data/models";
import { PeoplePicker, PrincipalType, IPeoplePickerContext, } from "@pnp/spfx-controls-react/lib/PeoplePicker";
import { useAppContext } from "../../state/AppContext";
import { ISelectedAssetTypeInfo } from "./AssetTypeSelector";
import * as strings from "SupportHubWebPartStrings";
import styles from "./AssetForm.module.scss";
export interface IAssetFormProps {
    asset?: IAsset;
    onSave: (asset: Partial<IAsset>) => Promise<void>;
    onCancel: () => void;
    isSaving?: boolean;
    selectedTypeInfo?: ISelectedAssetTypeInfo | null;
    onChangeType?: () => void;
    isCreateMode?: boolean;
}
const getAssetTypeIcon = (type: AssetType): string => {
    const icons: Record<AssetType, string> = {
        [AssetType.Laptop]: "LaptopSecure",
        [AssetType.Desktop]: "Desktop",
        [AssetType.Mobile]: "CellPhone",
        [AssetType.Tablet]: "Tablet",
        [AssetType.Accessory]: "Plug",
        [AssetType.Printer]: "Print",
        [AssetType.Server]: "Server",
        [AssetType.Network]: "NetworkTower",
        [AssetType.Other]: "DeviceOff",
    };
    return icons[type] || "DeviceOff";
};
export const AssetForm: React.FC<IAssetFormProps> = ({ asset, onSave, onCancel, isSaving, selectedTypeInfo, onChangeType, isCreateMode, }) => {
    const { state } = useAppContext();
    const [formData, setFormData] = React.useState<Partial<IAsset>>(asset || {
        assetTag: "",
        serialNumber: "",
        model: "",
        manufacturer: "",
        status: AssetStatus.InStock,
        assetType: AssetType.Laptop,
        cost: 0,
        location: "",
    });
    const [errors, setErrors] = React.useState<Record<string, string>>({});
    const [stockroomOptions, setStockroomOptions] = React.useState<IDropdownOption[]>([]);
    React.useEffect(() => {
        const loadStockrooms = async (): Promise<void> => {
            if (state.dataProvider) {
                const result = await state.dataProvider.getStockrooms();
                if (result.success && result.data) {
                    setStockroomOptions(result.data.map((s) => ({
                        key: parseInt(s.id),
                        text: s.title,
                    })));
                }
            }
        };
        void loadStockrooms();
    }, [state.dataProvider]);
    const peoplePickerContext: IPeoplePickerContext | undefined = React.useMemo(() => {
        if (!state.webPartContext)
            return undefined;
        return {
            absoluteUrl: state.webPartContext.pageContext.web.absoluteUrl,
            msGraphClientFactory: state.webPartContext.msGraphClientFactory,
            spHttpClient: state.webPartContext.spHttpClient,
        } as unknown as IPeoplePickerContext;
    }, [state.webPartContext]);
    const handleChange = (field: keyof IAsset, value: unknown): void => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };
    const handleUserChange = (items: Array<{
        id?: string;
        loginName?: string;
        text?: string;
        secondaryText?: string;
    }>): void => {
        const selected = items[0];
        if (!selected) {
            handleChange("assignedToUser", undefined);
            return;
        }
        handleChange("assignedToUser", {
            id: selected.id || selected.loginName || "",
            displayName: selected.text || "",
            email: selected.secondaryText || "",
        });
    };
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formData.assetTag)
            newErrors.assetTag = strings.RequiredFieldMessage;
        if (!formData.serialNumber)
            newErrors.serialNumber = strings.RequiredFieldMessage;
        if (formData.status === AssetStatus.Assigned && !formData.assignedToUser) {
            newErrors.assignedToUser =
                "Asset marked as Assigned must have a user selected.";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleSave = (): void => {
        if (!validate())
            return;
        const finalData = { ...formData };
        if (finalData.status === AssetStatus.InStock) {
            finalData.assignedToUser = undefined;
        }
        void onSave(finalData);
    };
    const statusConfig: Record<AssetStatus, {
        color: string;
        bg: string;
        icon: string;
    }> = {
        [AssetStatus.OnOrder]: {
            color: "#8764b8",
            bg: "#f3e8ff",
            icon: "ShoppingCart",
        },
        [AssetStatus.PendingReceipt]: {
            color: "#8764b8",
            bg: "#f3e8ff",
            icon: "Package",
        },
        [AssetStatus.InStock]: {
            color: "#0078d4",
            bg: "#e8f4fd",
            icon: "BoxCheckmarkSolid",
        },
        [AssetStatus.Reserved]: {
            color: "#ca5010",
            bg: "#fff4e5",
            icon: "ReservationOrders",
        },
        [AssetStatus.Assigned]: {
            color: "#5c2d91",
            bg: "#f3e8ff",
            icon: "Contact",
        },
        [AssetStatus.Loaner]: {
            color: "#107c10",
            bg: "#e8f5e9",
            icon: "Handshake",
        },
        [AssetStatus.InTransit]: {
            color: "#0078d4",
            bg: "#e8f4fd",
            icon: "DeliveryTruck",
        },
        [AssetStatus.InRepair]: {
            color: "#ff8c00",
            bg: "#fff4e5",
            icon: "Repair",
        },
        [AssetStatus.RMA]: {
            color: "#ff8c00",
            bg: "#fff4e5",
            icon: "ReturnToSession",
        },
        [AssetStatus.EndOfLife]: {
            color: "#a19f9d",
            bg: "#f3f2f1",
            icon: "Clock",
        },
        [AssetStatus.Retired]: { color: "#605e5c", bg: "#f3f2f1", icon: "Archive" },
        [AssetStatus.Lost]: { color: "#d13438", bg: "#fde7e9", icon: "Warning" },
        [AssetStatus.Disposed]: {
            color: "#8a8886",
            bg: "#f3f2f1",
            icon: "Delete",
        },
    };
    return (<div className={styles.formContainer}>
      {Object.keys(errors).length > 0 && (<MessageBar messageBarType={MessageBarType.error} className={styles.errorBanner}>
          Please fix the errors below.
        </MessageBar>)}

      
      {isCreateMode && (<div className={styles.typeIndicator}>
          <div className={styles.typeIndicatorIcon}>
            <Icon iconName={selectedTypeInfo?.iconName ||
                getAssetTypeIcon(formData.assetType as AssetType)}/>
          </div>
          <div className={styles.typeIndicatorContent}>
            <div className={styles.typeIndicatorLabel}>Asset Type</div>
            <div className={styles.typeIndicatorName}>
              {selectedTypeInfo?.type || formData.assetType}
            </div>
            {selectedTypeInfo?.description && (<div className={styles.typeIndicatorDescription}>
                {selectedTypeInfo.description}
              </div>)}
          </div>
          {onChangeType && (<button className={styles.typeChangeBtn} onClick={onChangeType} type="button">
              <Icon iconName="Edit"/>
              Change
            </button>)}
        </div>)}

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.identification}`}>
            <Icon iconName="Tag"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Identification</div>
            <div className={styles.formSectionSubtitle}>
              Asset tag and serial number
            </div>
          </div>
        </div>

        <div className={styles.formGrid}>
          <TextField label={strings.AssetFormAssetTagLabel} value={formData.assetTag} onChange={(_, v) => handleChange("assetTag", v)} required errorMessage={errors.assetTag} placeholder="e.g., ASSET-001" styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <TextField label={strings.AssetFormSerialNumberLabel} value={formData.serialNumber} onChange={(_, v) => handleChange("serialNumber", v)} required errorMessage={errors.serialNumber} placeholder="e.g., SN123456789" styles={{ fieldGroup: { borderRadius: 8 } }}/>
        </div>

        <div className={styles.formGrid}>
          <TextField label={strings.AssetFormManufacturerLabel} value={formData.manufacturer} onChange={(_, v) => handleChange("manufacturer", v)} placeholder="e.g., Dell, HP, Lenovo" styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <TextField label={strings.AssetFormModelLabel} value={formData.model} onChange={(_, v) => handleChange("model", v)} placeholder="e.g., Latitude 5520" styles={{ fieldGroup: { borderRadius: 8 } }}/>
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.status}`}>
            <Icon iconName="StatusCircleCheckmark"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Status</div>
            <div className={styles.formSectionSubtitle}>
              Current asset status
            </div>
          </div>
        </div>

        <div className={styles.statusSelector}>
          {Object.values(AssetStatus).map((status) => {
            const config = statusConfig[status];
            const isSelected = formData.status === status;
            return (<div key={status} className={`${styles.statusOption} ${isSelected ? styles.statusSelected : ""}`} style={{
                    "--status-color": config.color,
                    "--status-bg": config.bg,
                } as React.CSSProperties} onClick={() => handleChange("status", status)}>
                <Icon iconName={config.icon} className={styles.statusIcon}/>
                <span className={styles.statusLabel}>{status}</span>
              </div>);
        })}
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.assignment}`}>
            <Icon iconName="People"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Assignment</div>
            <div className={styles.formSectionSubtitle}>
              User and location details
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <div>
            <Label required={formData.status === AssetStatus.Assigned} className={styles.fieldLabel}>
              Assigned To
            </Label>
            {peoplePickerContext ? (<PeoplePicker context={peoplePickerContext} personSelectionLimit={1} groupName={""} showtooltip={true} required={formData.status === AssetStatus.Assigned} disabled={false} onChange={handleUserChange} showHiddenInUI={false} principalTypes={[PrincipalType.User]} defaultSelectedUsers={formData.assignedToUser
                ? [
                    formData.assignedToUser.email ||
                        formData.assignedToUser.displayName,
                ]
                : []} resolveDelay={1000}/>) : (<TextField disabled value="User Context not available"/>)}
            {errors.assignedToUser && (<div className={styles.fieldError}>
                <Icon iconName="ErrorBadge"/>
                {errors.assignedToUser}
              </div>)}
          </div>

          <div className={styles.formGrid}>
            <Dropdown label={strings.AssetFormLocationLabel} options={[
            { key: "New York", text: "New York" },
            { key: "London", text: "London" },
            { key: "Tokyo", text: "Tokyo" },
            { key: "Singapore", text: "Singapore" },
            { key: "Remote", text: "Remote" },
        ]} selectedKey={formData.location} onChange={(_, opt) => handleChange("location", opt?.key)} placeholder="Select a location" styles={{ dropdown: { borderRadius: 8 } }}/>
            <Dropdown label="Stockroom" options={stockroomOptions} selectedKey={formData.stockroomId} onChange={(_, opt) => handleChange("stockroomId", opt?.key)} placeholder="Select a stockroom" styles={{ dropdown: { borderRadius: 8 } }}/>
          </div>

          <TextField label="Support Team" value={formData.supportTeam} onChange={(_, v) => handleChange("supportTeam", v)} placeholder="e.g., IT Support Team" styles={{ fieldGroup: { borderRadius: 8 } }}/>
        </Stack>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.financial}`}>
            <Icon iconName="Money"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Financial</div>
            <div className={styles.formSectionSubtitle}>
              Purchase and warranty information
            </div>
          </div>
        </div>

        <div className={styles.formGrid}>
          <TextField label={strings.AssetFormCostLabel} type="number" value={formData.cost?.toString()} onChange={(_, v) => handleChange("cost", parseFloat(v || "0"))} prefix="$" styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <TextField label="Vendor" value={formData.vendor} onChange={(_, v) => handleChange("vendor", v)} placeholder="e.g., CDW, Insight" styles={{ fieldGroup: { borderRadius: 8 } }}/>
        </div>

        <div className={styles.formGrid}>
          <DatePicker label="Purchase Date" value={formData.purchaseDate
            ? new Date(formData.purchaseDate)
            : undefined} onSelectDate={(d) => handleChange("purchaseDate", d?.toISOString())} styles={{
            textField: { fieldGroup: { borderRadius: 8 } } as never,
        }}/>
          <Stack tokens={{ childrenGap: 4 }}>
            <Label>Warranty Expiration</Label>
            <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="end">
              <DatePicker value={formData.warrantyExpiration
            ? new Date(formData.warrantyExpiration)
            : undefined} onSelectDate={(d) => handleChange("warrantyExpiration", d?.toISOString())} styles={{
            root: { flex: 1 },
            textField: { fieldGroup: { borderRadius: 8 } } as never,
        }}/>
              <DefaultButton text="Check" iconProps={{ iconName: "Search" }} onClick={() => {
            if (!formData.purchaseDate || !formData.serialNumber) {
                alert("Checking warranty requires Serial Number and Purchase Date.");
                return;
            }
            const pDate = new Date(formData.purchaseDate);
            const wDate = new Date(pDate);
            wDate.setFullYear(pDate.getFullYear() + 3);
            handleChange("warrantyExpiration", wDate.toISOString());
            alert(`Warranty found (Mock): Expires ${wDate.toLocaleDateString()}`);
        }} styles={{ root: { borderRadius: 8, minWidth: 80 } }}/>
            </Stack>
          </Stack>
        </div>

        <TextField label="Warranty Support Link" value={formData.warrantySupportLink} onChange={(_, v) => handleChange("warrantySupportLink", v)} placeholder="https://support.vendor.com/warranty" styles={{ fieldGroup: { borderRadius: 8 } }}/>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.technical}`}>
            <Icon iconName="Settings"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Technical Details</div>
            <div className={styles.formSectionSubtitle}>
              Device and network information
            </div>
          </div>
        </div>

        {formData.deviceId && (<MessageBar messageBarType={MessageBarType.info} className={styles.infoBar}>
            <Icon iconName="CloudImportExport"/> This device is managed by
            Intune. Some fields are read-only.
          </MessageBar>)}

        <div className={styles.formGrid}>
          <TextField label="Device ID (Intune)" value={formData.deviceId} onChange={(_, v) => handleChange("deviceId", v)} readOnly={!!formData.deviceId} styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <TextField label="Entra Device ID" value={formData.entraDeviceId} onChange={(_, v) => handleChange("entraDeviceId", v)} readOnly={!!formData.deviceId} styles={{ fieldGroup: { borderRadius: 8 } }}/>
        </div>

        <div className={styles.formGrid}>
          <TextField label="MAC Address" value={formData.macAddress} onChange={(_, v) => handleChange("macAddress", v)} readOnly={!!formData.deviceId} placeholder="e.g., 00:1A:2B:3C:4D:5E" styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <TextField label="IP Address" value={formData.ipAddress} onChange={(_, v) => handleChange("ipAddress", v)} readOnly={!!formData.deviceId} placeholder="e.g., 192.168.1.100" styles={{ fieldGroup: { borderRadius: 8 } }}/>
        </div>

        <div className={styles.formGrid}>
          <TextField label="OS Version" value={formData.osVersion} onChange={(_, v) => handleChange("osVersion", v)} readOnly={!!formData.deviceId} placeholder="e.g., Windows 11 Pro 23H2" styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <DatePicker label="Last Check-In" value={formData.lastCheckIn ? new Date(formData.lastCheckIn) : undefined} onSelectDate={(d) => handleChange("lastCheckIn", d?.toISOString())} disabled={!!formData.deviceId} styles={{
            textField: { fieldGroup: { borderRadius: 8 } } as never,
        }}/>
        </div>

        <TextField label="Hardware Hash" multiline rows={2} value={formData.hardwareHash} onChange={(_, v) => handleChange("hardwareHash", v)} placeholder="Autopilot hardware hash (if applicable)" styles={{ fieldGroup: { borderRadius: 8 } }}/>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.notes}`}>
            <Icon iconName="EditNote"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>
              Additional Information
            </div>
            <div className={styles.formSectionSubtitle}>Notes and image URL</div>
          </div>
        </div>

        <TextField label="Image URL" value={formData.image} onChange={(_, v) => handleChange("image", v)} placeholder="https://example.com/asset-image.jpg" styles={{ fieldGroup: { borderRadius: 8 } }}/>

        <div className={styles.notesWrapper}>
          <TextField label="Notes" multiline rows={4} value={formData.notes} onChange={(_, v) => handleChange("notes", v)} placeholder="Add any additional notes about this asset..." styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <span className={styles.characterCount}>
            {formData.notes?.length || 0} characters
          </span>
        </div>
      </div>

      
      <div className={styles.actionRow}>
        <DefaultButton text={strings.AssetFormCancelLabel} onClick={onCancel} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
        <PrimaryButton text={isSaving ? strings.AssetFormSavingLabel : strings.AssetFormSaveLabel} onClick={handleSave} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
      </div>
    </div>);
};
