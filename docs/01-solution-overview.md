# Solution Overview

## M365 Support Hub

**Version:** 1.0 (January 2026)

### Purpose

The M365 Support Hub is an SPFx-based ITSM solution hosted natively in SharePoint Online. It provides Incident, Change, and Asset Management capabilities, leveraging Microsoft Graph and Azure AD for identity and data integration.

### Core Objectives

1. **Unified Interface**: Single-page application (SPA) for all ITSM operations.
2. **Integration**: Direct access to Microsoft Graph for User, Device, and Mail data.
3. **Data Sovereignty**: All data persists within the tenant's SharePoint lists.

---

## Functional Modules

### Ticket Management (`features/tickets/`)

- **Incidents**: Operational disruption management.
- **Service Requests**: Approval-based workflows.
- **SLA Engine**: Time-to-response/resolution tracking with automated breach detection.
- **Major Incidents**: High-priority workflows with specialized communication templates.

### Change Management (`features/changes/`)

- **Lifecycle**: Standard ITIL workflow (Draft -> CAB -> Approved -> Implemented -> Closed).
- **CAB Workbench**: Meeting management tools with voting and automated risk scoring.

### Problem Management (`features/problem/`)

- **KEDB**: Known Error Database for workaround publication.
- **RCA**: Root Cause Analysis tracking and linking.

### Service Catalog (`features/service-catalog/`)

- **Offerings**: Configurable service definitions.
- **Dynamic Forms**: JSON-schema driven request inputs.
- **Ordering**: multi-item request submission cart.

### CMDB (`features/cmdb/`)

- **Analysis**: Visual relationship mapping and impact assessment for Configuration Items.

### IT Asset Management (`features/itam/`)

- **Lifecycle**: Tracking from procurement to retirement.
- **Intune Sync**: Automated device inventory synchronization via Graph API.
- **Licensing**: Software license allocation tracking.

### Portal (`features/portal/`)

- Self-service interface for End Users to submit tickets and view status.

### Settings (`features/settings/`)

- Configuration for routing rules, SLAs, email templates, and auto-provisioning.

---

## Environment Support

| Environment              | Status      | Notes                                         |
| ------------------------ | ----------- | --------------------------------------------- |
| **SharePoint Online**    | Supported   | Deployment Target                             |
| **SharePoint 2019/2016** | Unsupported | Incompatible with required Graph API features |

### Requirements

- **License**: Microsoft 365 E3/Business Premium (minimum).
- **Permissions**: SharePoint Admin (deployment), Global Admin (Graph API consent).

---

## System Context

**Client Layer**

- **Framework**: SPFx 1.22.1 (React 17, Fluent UI v8).
- **Hosting**: SharePoint Online Modern Pages / Teams Tab.

**Data Layer**

- **Storage**: SharePoint Lists (Indices: Tickets, Assets, Changes, KB).
- **Identity**: Azure Active Directory (via MSGraph).

**Integration Layer**

- **Microsoft Graph**: Users, Groups, Devices, Mail.
- **Power Automate**: Webhook triggers for complex workflows.

---

## Package Metadata

- **Package**: `m365-support-hub.sppkg`
- **ID**: `a5c4e8f2-1b3d-4e6a-9c8b-7d2e5f4a3b1c`
- **Runtime**: Node.js v22.18.0+
