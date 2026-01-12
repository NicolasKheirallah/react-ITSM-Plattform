import { MSGraphClient } from "@microsoft/sp-http";
import { IAsset, AssetType, AssetStatus, IIntuneDeviceExtended, IIntuneHardwareInfo, IEndpointAnalyticsSummary, IDevicePerformance, IDeviceActionResult, } from "../data/models";
import { Logger } from "../utils/Logger";
import * as strings from "SupportHubWebPartStrings";
export interface IIntuneDevice {
    id: string;
    deviceName: string;
    managedDeviceOwnerType: string;
    enrolledDateTime: string;
    lastSyncDateTime: string;
    operatingSystem: string;
    osVersion: string;
    emailAddress: string;
    azureADDeviceId: string;
    deviceRegistrationState: string;
    deviceCategoryDisplayName: string;
    isEncrypted: boolean;
    isSupervised: boolean;
    manufacturer: string;
    model: string;
    serialNumber: string;
    wiFiMacAddress: string;
    ethernetMacAddress: string;
    complianceState: string;
}
export class IntuneService {
    private graphClient: any;
    constructor(graphClient: any) {
        this.graphClient = graphClient;
    }
    public async getManagedDevicesExtended(): Promise<IIntuneDeviceExtended[]> {
        try {
            const response = await this.graphClient
                .api("/deviceManagement/managedDevices")
                .version("beta")
                .select("id,deviceName,azureADDeviceId,azureADRegistered," +
                "userPrincipalName,userDisplayName,emailAddress,userId," +
                "manufacturer,model,serialNumber,operatingSystem,osVersion,skuFamily," +
                "enrolledDateTime,lastSyncDateTime,managedDeviceOwnerType,deviceRegistrationState,deviceEnrollmentType,managementAgent," +
                "complianceState,complianceGracePeriodExpirationDateTime,isEncrypted,isSupervised,jailBroken," +
                "autopilotEnrolled,deviceCategoryDisplayName,enrollmentProfileName," +
                "wiFiMacAddress,ethernetMacAddress,imei,meid,phoneNumber,subscriberCarrier," +
                "totalStorageSpaceInBytes,freeStorageSpaceInBytes," +
                "deviceActionResults,managementState,activationLockBypassCode," +
                "hardwareInformation")
                .top(999)
                .get();
            return (response.value || []).map((device: any) => this.mapToExtendedDevice(device));
        }
        catch (error) {
            Logger.error(strings.IntuneFetchExtendedFailed, error);
            throw error;
        }
    }
    public async getManagedDevices(): Promise<IIntuneDevice[]> {
        try {
            const response = await this.graphClient
                .api("/deviceManagement/managedDevices")
                .version("v1.0")
                .select("id,deviceName,managedDeviceOwnerType,enrolledDateTime,lastSyncDateTime,operatingSystem,osVersion,emailAddress,azureADDeviceId,deviceRegistrationState,deviceCategoryDisplayName,isEncrypted,isSupervised,manufacturer,model,serialNumber,wiFiMacAddress,ethernetMacAddress,complianceState")
                .top(999)
                .get();
            return response.value as IIntuneDevice[];
        }
        catch (error) {
            Logger.error(strings.IntuneFetchBasicFailed, error);
            throw error;
        }
    }
    public async getDevice(deviceId: string): Promise<IIntuneDeviceExtended | null> {
        try {
            const response = await this.graphClient
                .api(`/deviceManagement/managedDevices/${deviceId}`)
                .version("beta")
                .get();
            return this.mapToExtendedDevice(response);
        }
        catch (error) {
            Logger.error(strings.IntuneFetchDeviceFailed.replace("{0}", deviceId), error);
            return null;
        }
    }
    public async getAutopilotDevices(): Promise<any[]> {
        try {
            const response = await this.graphClient
                .api("/deviceManagement/windowsAutopilotDeviceIdentities")
                .version("beta")
                .select("id,groupTag,purchaseOrderIdentifier,serialNumber,productKey,manufacturer,model," +
                "enrollmentState,lastContactedDateTime,addressableUserName,userPrincipalName," +
                "azureActiveDirectoryDeviceId,managedDeviceId,displayName,systemFamily")
                .top(999)
                .get();
            return response.value || [];
        }
        catch (error) {
            Logger.error(strings.IntuneFetchAutopilotFailed, error);
            throw error;
        }
    }
    public async getAutopilotProfiles(): Promise<any[]> {
        try {
            const response = await this.graphClient
                .api("/deviceManagement/windowsAutopilotDeploymentProfiles")
                .version("beta")
                .get();
            return response.value || [];
        }
        catch (error) {
            Logger.error(strings.IntuneFetchProfilesFailed, error);
            throw error;
        }
    }
    public async getEndpointAnalyticsSummary(): Promise<IEndpointAnalyticsSummary | null> {
        try {
            const response = await this.graphClient
                .api("/deviceManagement/userExperienceAnalyticsOverview")
                .version("beta")
                .get();
            return {
                id: response.id,
                startupPerformanceScore: response.startupPerformanceScore || 0,
                appReliabilityScore: response.appReliabilityScore || 0,
                workFromAnywhereScore: response.workFromAnywhereScore || 0,
                endpointAnalyticsScore: response.endpointAnalyticsScore || 0,
                modelScores: [],
            };
        }
        catch {
            return null;
        }
    }
    public async getDevicePerformanceScores(): Promise<IDevicePerformance[]> {
        try {
            const response = await this.graphClient
                .api("/deviceManagement/userExperienceAnalyticsDevicePerformance")
                .version("beta")
                .top(100)
                .get();
            return (response.value || []).map((perf: any) => ({
                deviceId: perf.id,
                deviceName: perf.deviceName,
                model: perf.model,
                manufacturer: perf.manufacturer,
                startupScore: perf.startupPerformanceScore || 0,
                startupDuration: perf.startupDuration || 0,
                coreBootDuration: perf.coreBootTimeInMs
                    ? perf.coreBootTimeInMs / 1000
                    : 0,
                coreSigninDuration: perf.coreLoginTimeInMs
                    ? perf.coreLoginTimeInMs / 1000
                    : 0,
                loginDuration: perf.loginTimeInMs ? perf.loginTimeInMs / 1000 : 0,
                recommendedSoftware: perf.responsiveDesktopTimeInMs !== undefined,
                blueScreenCount: perf.blueScreenCount || 0,
                restartCount: perf.restartCount || 0,
                healthStatus: this.mapHealthStatus(perf.healthStatus),
            }));
        }
        catch (error) {
            Logger.error(strings.IntuneFetchPerformanceFailed, error);
            return [];
        }
    }
    public async getModelPerformanceScores(): Promise<any[]> {
        try {
            const response = await this.graphClient
                .api("/deviceManagement/userExperienceAnalyticsDeviceScoresByModel")
                .version("beta")
                .top(50)
                .get();
            return response.value || [];
        }
        catch (error) {
            Logger.error(strings.IntuneFetchModelScoresFailed, error);
            return [];
        }
    }
    public async syncDevice(deviceId: string): Promise<void> {
        try {
            await this.graphClient
                .api(`/deviceManagement/managedDevices/${deviceId}/syncDevice`)
                .version("v1.0")
                .post({});
        }
        catch (error) {
            Logger.error(strings.IntuneSyncDeviceFailed.replace("{0}", deviceId), error);
            throw error;
        }
    }
    public async remoteLock(deviceId: string): Promise<void> {
        try {
            await this.graphClient
                .api(`/deviceManagement/managedDevices/${deviceId}/remoteLock`)
                .version("v1.0")
                .post({});
        }
        catch (error) {
            Logger.error(strings.IntuneLockDeviceFailed.replace("{0}", deviceId), error);
            throw error;
        }
    }
    public async wipeDevice(deviceId: string, keepEnrollmentData: boolean = false): Promise<void> {
        try {
            await this.graphClient
                .api(`/deviceManagement/managedDevices/${deviceId}/wipe`)
                .version("v1.0")
                .post({
                keepEnrollmentData,
                keepUserData: false,
            });
        }
        catch (error) {
            Logger.error(strings.IntuneWipeDeviceFailed.replace("{0}", deviceId), error);
            throw error;
        }
    }
    public async retireDevice(deviceId: string): Promise<void> {
        try {
            await this.graphClient
                .api(`/deviceManagement/managedDevices/${deviceId}/retire`)
                .version("v1.0")
                .post({});
        }
        catch (error) {
            Logger.error(strings.IntuneRetireDeviceFailed.replace("{0}", deviceId), error);
            throw error;
        }
    }
    public async rebootDevice(deviceId: string): Promise<void> {
        try {
            await this.graphClient
                .api(`/deviceManagement/managedDevices/${deviceId}/rebootNow`)
                .version("v1.0")
                .post({});
        }
        catch (error) {
            Logger.error(strings.IntuneRebootDeviceFailed.replace("{0}", deviceId), error);
            throw error;
        }
    }
    public async getDashboardSummary(): Promise<{
        totalDevices: number;
        compliantDevices: number;
        nonCompliantDevices: number;
        pendingDevices: number;
        corpOwned: number;
        personalOwned: number;
        encryptedDevices: number;
        autopilotDevices: number;
        byOS: Record<string, number>;
        byManufacturer: Record<string, number>;
        storageWarning: number;
        staleDevices: number;
        analyticsScore?: number;
    }> {
        const devices = await this.getManagedDevicesExtended();
        const analytics = await this.getEndpointAnalyticsSummary();
        const summary = {
            totalDevices: devices.length,
            compliantDevices: 0,
            nonCompliantDevices: 0,
            pendingDevices: 0,
            corpOwned: 0,
            personalOwned: 0,
            encryptedDevices: 0,
            autopilotDevices: 0,
            byOS: {} as Record<string, number>,
            byManufacturer: {} as Record<string, number>,
            storageWarning: 0,
            staleDevices: 0,
            analyticsScore: analytics?.endpointAnalyticsScore,
        };
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        for (const device of devices) {
            if (device.complianceState === "compliant")
                summary.compliantDevices++;
            else if (device.complianceState === "noncompliant")
                summary.nonCompliantDevices++;
            else
                summary.pendingDevices++;
            if (device.managedDeviceOwnerType === "company")
                summary.corpOwned++;
            else
                summary.personalOwned++;
            if (device.isEncrypted)
                summary.encryptedDevices++;
            if (device.autopilotEnrolled)
                summary.autopilotDevices++;
            const os = device.operatingSystem || strings.GenericUnknown;
            summary.byOS[os] = (summary.byOS[os] || 0) + 1;
            const mfr = device.manufacturer || strings.GenericUnknown;
            summary.byManufacturer[mfr] = (summary.byManufacturer[mfr] || 0) + 1;
            if (device.storageUsedPercent && device.storageUsedPercent > 90) {
                summary.storageWarning++;
            }
            if (device.lastSyncDateTime) {
                const lastSync = new Date(device.lastSyncDateTime);
                if (lastSync < thirtyDaysAgo)
                    summary.staleDevices++;
            }
        }
        return summary;
    }
    public mapIntuneDeviceToAsset(device: IIntuneDevice): Partial<IAsset> {
        const asset: Partial<IAsset> = {
            deviceId: device.id,
            entraDeviceId: device.azureADDeviceId,
            assetTag: device.deviceName,
            serialNumber: device.serialNumber,
            manufacturer: device.manufacturer,
            model: device.model,
            osVersion: `${device.operatingSystem} ${device.osVersion}`,
            lastCheckIn: device.lastSyncDateTime,
            macAddress: device.ethernetMacAddress || device.wiFiMacAddress,
            assetType: this.mapDeviceType(device.operatingSystem, device.model),
        };
        return asset;
    }
    private mapToExtendedDevice(device: any): IIntuneDeviceExtended {
        const totalBytes = device.totalStorageSpaceInBytes || 0;
        const freeBytes = device.freeStorageSpaceInBytes || 0;
        const usedBytes = totalBytes - freeBytes;
        return {
            id: device.id,
            deviceName: device.deviceName,
            azureADDeviceId: device.azureADDeviceId,
            azureADRegistered: device.azureADRegistered || false,
            userPrincipalName: device.userPrincipalName || "",
            userDisplayName: device.userDisplayName || "",
            emailAddress: device.emailAddress || "",
            userId: device.userId,
            manufacturer: device.manufacturer || "",
            model: device.model || "",
            serialNumber: device.serialNumber || "",
            operatingSystem: device.operatingSystem || "",
            osVersion: device.osVersion || "",
            skuFamily: device.skuFamily,
            enrolledDateTime: device.enrolledDateTime,
            lastSyncDateTime: device.lastSyncDateTime,
            managedDeviceOwnerType: device.managedDeviceOwnerType || "unknown",
            deviceRegistrationState: device.deviceRegistrationState || "",
            deviceEnrollmentType: device.deviceEnrollmentType || "",
            managementAgent: device.managementAgent || "",
            complianceState: device.complianceState || "unknown",
            complianceGracePeriodExpirationDateTime: device.complianceGracePeriodExpirationDateTime,
            isEncrypted: device.isEncrypted || false,
            isSupervised: device.isSupervised || false,
            jailBroken: device.jailBroken || strings.GenericUnknown,
            autopilotEnrolled: device.autopilotEnrolled || false,
            deviceCategoryDisplayName: device.deviceCategoryDisplayName,
            enrollmentProfileName: device.enrollmentProfileName,
            wiFiMacAddress: device.wiFiMacAddress,
            ethernetMacAddress: device.ethernetMacAddress,
            imei: device.imei,
            meid: device.meid,
            phoneNumber: device.phoneNumber,
            subscriberCarrier: device.subscriberCarrier,
            totalStorageSpaceInBytes: totalBytes,
            freeStorageSpaceInBytes: freeBytes,
            hardwareInformation: device.hardwareInformation
                ? this.mapHardwareInfo(device.hardwareInformation)
                : undefined,
            remoteLockSupported: true,
            deviceActionResults: device.deviceActionResults,
            managementState: device.managementState || "",
            activationLockBypassCode: device.activationLockBypassCode,
            storageUsedPercent: totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 100) : 0,
            storageUsedGB: Math.round((usedBytes / (1024 * 1024 * 1024)) * 10) / 10,
            storageTotalGB: Math.round((totalBytes / (1024 * 1024 * 1024)) * 10) / 10,
            lastSyncAgo: this.getTimeAgo(device.lastSyncDateTime),
        };
    }
    private mapHardwareInfo(hw: any): IIntuneHardwareInfo {
        return {
            serialNumber: hw.serialNumber,
            totalStorageSpace: hw.totalStorageSpace,
            freeStorageSpace: hw.freeStorageSpace,
            imei: hw.imei,
            meid: hw.meid,
            manufacturer: hw.manufacturer,
            model: hw.model,
            phoneNumber: hw.phoneNumber,
            subscriberCarrierNetwork: hw.subscriberCarrierNetwork,
            cellularTechnology: hw.cellularTechnology,
            wifiMac: hw.wifiMac,
            operatingSystemLanguage: hw.operatingSystemLanguage,
            isSharedDevice: hw.isSharedDevice,
            tpmSpecificationVersion: hw.tpmSpecificationVersion,
            tpmManufacturer: hw.tpmManufacturer,
            tpmVersion: hw.tpmVersion,
            batteryHealthPercentage: hw.batteryHealthPercentage,
            batteryChargeCycles: hw.batteryChargeCycles,
            batterySerialNumber: hw.batterySerialNumber,
            residentUsersCount: hw.residentUsersCount,
            deviceFullQualifiedDomainName: hw.deviceFullQualifiedDomainName,
            deviceGuardVirtualizationBasedSecurityHardwareRequirementState: hw.deviceGuardVirtualizationBasedSecurityHardwareRequirementState,
            deviceGuardVirtualizationBasedSecurityState: hw.deviceGuardVirtualizationBasedSecurityState,
            deviceGuardLocalSystemAuthorityCredentialGuardState: hw.deviceGuardLocalSystemAuthorityCredentialGuardState,
            esimIdentifier: hw.esimIdentifier,
            systemManagementBIOSVersion: hw.systemManagementBIOSVersion,
            osBuildNumber: hw.osBuildNumber,
            ipAddressV4: hw.ipAddressV4,
        };
    }
    private mapDeviceType(os: string, model: string): AssetType {
        const osLower = (os || "").toLowerCase();
        const modelLower = (model || "").toLowerCase();
        if (osLower.includes("windows") || osLower.includes("macos")) {
            if (modelLower.includes("desktop") ||
                modelLower.includes("tower") ||
                modelLower.includes("pc")) {
                return AssetType.Desktop;
            }
            return AssetType.Laptop;
        }
        if (osLower.includes("ios") || osLower.includes("android")) {
            if (modelLower.includes("ipad") || modelLower.includes("tablet")) {
                return AssetType.Tablet;
            }
            return AssetType.Mobile;
        }
        return AssetType.Other;
    }
    private mapHealthStatus(status: string): "Healthy" | "Needs Attention" | "Unhealthy" {
        switch (status?.toLowerCase()) {
            case "healthy":
                return strings.HealthStatusHealthy as any;
            case "needsattention":
                return strings.HealthStatusNeedsAttention as any;
            case "unhealthy":
                return strings.HealthStatusUnhealthy as any;
            default:
                return strings.HealthStatusHealthy as any;
        }
    }
    private getTimeAgo(dateString: string): string {
        if (!dateString)
            return strings.GenericNever;
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);
        if (diffMins < 60)
            return strings.TimeAgoMinutes.replace("{0}", diffMins.toString());
        if (diffHours < 24)
            return strings.TimeAgoHours.replace("{0}", diffHours.toString());
        if (diffDays < 7)
            return strings.TimeAgoDays.replace("{0}", diffDays.toString());
        if (diffDays < 30)
            return strings.TimeAgoWeeks.replace("{0}", Math.floor(diffDays / 7).toString());
        return strings.TimeAgoMonths.replace("{0}", Math.floor(diffDays / 30).toString());
    }
}
