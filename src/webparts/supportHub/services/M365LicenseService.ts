import { MSGraphClient } from "@microsoft/sp-http";
import { IM365License, ILicenseAssignment, ILicenseAssignmentRequest, } from "../data/models";
import { Logger } from "../utils/Logger";
import * as strings from "SupportHubWebPartStrings";
export class M365LicenseService {
    private graphClient: any;
    constructor(graphClient: any) {
        this.graphClient = graphClient;
    }
    public async getOrganizationLicenses(): Promise<IM365License[]> {
        try {
            const response = await this.graphClient
                .api("/subscribedSkus")
                .version("v1.0")
                .get();
            return (response.value || []).map((sku: any) => this.mapSkuToLicense(sku));
        }
        catch (error) {
            Logger.error(strings.LicenseFetchOrgFailed, error);
            throw error;
        }
    }
    public async getLicense(skuId: string): Promise<IM365License | null> {
        try {
            const response = await this.graphClient
                .api(`/subscribedSkus/${skuId}`)
                .version("v1.0")
                .get();
            return this.mapSkuToLicense(response);
        }
        catch (error) {
            Logger.error(`Error fetching license ${skuId}`, error);
            return null;
        }
    }
    public async getUserLicenses(userId: string): Promise<ILicenseAssignment[]> {
        try {
            const user = await this.graphClient
                .api(`/users/${userId}`)
                .version("v1.0")
                .select("id,displayName,userPrincipalName")
                .get();
            const response = await this.graphClient
                .api(`/users/${userId}/licenseDetails`)
                .version("v1.0")
                .get();
            return (response.value || []).map((ld: any) => this.mapLicenseDetail(ld, user));
        }
        catch (error) {
            Logger.error(strings.LicenseFetchUserFailed.replace("{0}", userId), error);
            throw error;
        }
    }
    public async getUsersWithLicense(skuId: string): Promise<ILicenseAssignment[]> {
        try {
            const response = await this.graphClient
                .api("/users")
                .version("v1.0")
                .filter(`assignedLicenses/any(x:x/skuId eq ${skuId})`)
                .select("id,displayName,userPrincipalName,assignedLicenses")
                .top(999)
                .get();
            const assignments: ILicenseAssignment[] = [];
            for (const user of response.value || []) {
                const license = user.assignedLicenses?.find((l: any) => l.skuId === skuId);
                if (license) {
                    assignments.push({
                        id: `${user.id}_${skuId}`,
                        userId: user.id,
                        userDisplayName: user.displayName,
                        userEmail: user.userPrincipalName,
                        skuId: license.skuId,
                        skuPartNumber: "",
                        displayName: "",
                        disabledPlans: license.disabledPlans || [],
                        servicePlans: [],
                    });
                }
            }
            return assignments;
        }
        catch (error) {
            Logger.error(strings.LicenseFetchUsersWithSkuFailed.replace("{0}", skuId), error);
            throw error;
        }
    }
    public async assignLicense(request: ILicenseAssignmentRequest): Promise<void> {
        try {
            await this.graphClient
                .api(`/users/${request.userId}/assignLicense`)
                .version("v1.0")
                .post({
                addLicenses: [
                    {
                        skuId: request.skuId,
                        disabledPlans: request.disabledPlans || [],
                    },
                ],
                removeLicenses: [],
            });
        }
        catch (error) {
            Logger.error(strings.LicenseAssignFailed, error);
            throw error;
        }
    }
    public async removeLicense(userId: string, skuId: string): Promise<void> {
        try {
            await this.graphClient
                .api(`/users/${userId}/assignLicense`)
                .version("v1.0")
                .post({
                addLicenses: [],
                removeLicenses: [skuId],
            });
        }
        catch (error) {
            Logger.error(strings.LicenseRemoveFailed, error);
            throw error;
        }
    }
    public async getLicenseSummary(): Promise<{
        totalLicenses: number;
        usedLicenses: number;
        availableLicenses: number;
        licenses: IM365License[];
    }> {
        const licenses = await this.getOrganizationLicenses();
        const summary = {
            totalLicenses: 0,
            usedLicenses: 0,
            availableLicenses: 0,
            licenses,
        };
        for (const license of licenses) {
            summary.totalLicenses += license.totalLicenses;
            summary.usedLicenses += license.consumedLicenses;
            summary.availableLicenses += license.availableLicenses;
        }
        return summary;
    }
    private mapSkuToLicense(sku: any): IM365License {
        const consumed = sku.consumedUnits || 0;
        const total = sku.prepaidUnits?.enabled || 0;
        const warning = sku.prepaidUnits?.warning || 0;
        return {
            id: sku.id,
            skuId: sku.skuId,
            skuPartNumber: sku.skuPartNumber,
            displayName: this.getSkuDisplayName(sku.skuPartNumber),
            totalLicenses: total,
            consumedLicenses: consumed,
            availableLicenses: total - consumed,
            warningThreshold: warning,
            status: this.mapCapabilityStatus(sku.capabilityStatus),
            capabilityStatus: sku.capabilityStatus,
            appliesTo: sku.appliesTo,
            servicePlans: (sku.servicePlans || []).map((sp: any) => ({
                servicePlanId: sp.servicePlanId,
                servicePlanName: sp.servicePlanName,
                provisioningStatus: sp.provisioningStatus,
                appliesTo: sp.appliesTo,
            })),
        };
    }
    private mapLicenseDetail(ld: any, user: any): ILicenseAssignment {
        return {
            id: ld.id,
            userId: user.id,
            userDisplayName: user.displayName,
            userEmail: user.userPrincipalName,
            skuId: ld.skuId,
            skuPartNumber: ld.skuPartNumber,
            displayName: this.getSkuDisplayName(ld.skuPartNumber),
            disabledPlans: [],
            servicePlans: (ld.servicePlans || []).map((sp: any) => ({
                servicePlanId: sp.servicePlanId,
                servicePlanName: sp.servicePlanName,
                provisioningStatus: sp.provisioningStatus,
                appliesTo: sp.appliesTo,
            })),
        };
    }
    private mapCapabilityStatus(status: string): "Enabled" | "Warning" | "Suspended" | "Deleted" {
        switch (status?.toLowerCase()) {
            case "enabled":
                return strings.LicenseCapabilityEnabled as any;
            case "warning":
                return strings.LicenseCapabilityWarning as any;
            case "suspended":
                return strings.LicenseCapabilitySuspended as any;
            case "deleted":
                return strings.LicenseCapabilityDeleted as any;
            default:
                return strings.LicenseCapabilityEnabled as any;
        }
    }
    private getSkuDisplayName(skuPartNumber: string): string {
        const skuNames: Record<string, string> = {
            O365_BUSINESS_ESSENTIALS: strings.SkuName_O365_BUSINESS_ESSENTIALS,
            O365_BUSINESS_PREMIUM: strings.SkuName_O365_BUSINESS_PREMIUM,
            SPB: strings.SkuName_SPB,
            SMB_BUSINESS_ESSENTIALS: strings.SkuName_SMB_BUSINESS_ESSENTIALS,
            SMB_BUSINESS_PREMIUM: strings.SkuName_SMB_BUSINESS_PREMIUM,
            ENTERPRISEPACK: strings.SkuName_ENTERPRISEPACK,
            ENTERPRISEPREMIUM: strings.SkuName_ENTERPRISEPREMIUM,
            STANDARDPACK: strings.SkuName_STANDARDPACK,
            SPE_E3: strings.SkuName_SPE_E3,
            SPE_E5: strings.SkuName_SPE_E5,
            SPE_F1: strings.SkuName_SPE_F1,
            M365_F1: strings.SkuName_M365_F1,
            EXCHANGESTANDARD: strings.SkuName_EXCHANGESTANDARD,
            EXCHANGEENTERPRISE: strings.SkuName_EXCHANGEENTERPRISE,
            POWER_BI_PRO: strings.SkuName_POWER_BI_PRO,
            POWER_BI_PREMIUM: strings.SkuName_POWER_BI_PREMIUM,
            PROJECTPREMIUM: strings.SkuName_PROJECTPREMIUM,
            PROJECTPROFESSIONAL: strings.SkuName_PROJECTPROFESSIONAL,
            VISIOPROFESSIONAL: strings.SkuName_VISIOPROFESSIONAL,
            VISIOONLINE_PLAN1: strings.SkuName_VISIOONLINE_PLAN1,
            TEAMS_EXPLORATORY: strings.SkuName_TEAMS_EXPLORATORY,
            TEAMS_FREE: strings.SkuName_TEAMS_FREE,
            IDENTITY_THREAT_PROTECTION: strings.SkuName_IDENTITY_THREAT_PROTECTION,
            EMS: strings.SkuName_EMS,
            EMSPREMIUM: strings.SkuName_EMSPREMIUM,
            AAD_PREMIUM: strings.SkuName_AAD_PREMIUM,
            AAD_PREMIUM_P2: strings.SkuName_AAD_PREMIUM_P2,
            INTUNE_A: strings.SkuName_INTUNE_A,
            ATP_ENTERPRISE: strings.SkuName_ATP_ENTERPRISE,
            THREAT_INTELLIGENCE: strings.SkuName_THREAT_INTELLIGENCE,
            MDATP_XPLAT: strings.SkuName_MDATP_XPLAT,
            Microsoft_365_Copilot: strings.SkuName_M365_COPILOT,
            M365_COPILOT: strings.SkuName_M365_COPILOT,
            WIN10_PRO_ENT_SUB: strings.SkuName_WIN10_PRO_ENT_SUB,
            WIN10_VDA_E5: strings.SkuName_WIN10_VDA_E5,
        };
        return skuNames[skuPartNumber] || skuPartNumber;
    }
}
