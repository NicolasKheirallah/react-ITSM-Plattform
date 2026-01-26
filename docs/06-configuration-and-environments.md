# Configuration and Environments

## Build Configuration (`config/`)

Key SPFx configuration files:

- **`config.json`**: Entry point definition (`./src/webparts/supportHub/SupportHubWebPart.manifest.json`).
- **`package-solution.json`**:
  - **ID**: `c7e4f2a1-3b5d-4e8a-9f6c-2d1b7a8e5c3f`
  - **Permissions**: Defined in `webApiPermissionRequests` (Graph API scopes).
- **`tsconfig.json`**: TypeScript Strict Mode is enabled.

## Code Configuration

### 1. Web Part Properties

Configured in the SharePoint Page Edit mode Property Pane.

| Property                 | Default   | Description             |
| ------------------------ | --------- | ----------------------- |
| `defaultAssignmentGroup` | `""`      | Default triage team ID. |
| `businessHoursStart`     | `"09:00"` | SLA Start               |
| `businessHoursEnd`       | `"17:00"` | SLA End                 |
| `enableChangeModule`     | `true`    | Feature Toggle          |

### 2. Runtime Settings (SharePoint List)

Dynamic settings are stored in the `SupportHubSettings` list (JSON blob).
This allows Admin configuration without redeployment.

**Key Settings**:

- `brandPrimaryColor`: Theme customization.
- `defaultPortalMode`: Force Agent or Employee view.
- `automationRules`: JSON logic for triggers.
- `webhookUrl`: Power Automate endpoint.

## Environments

### Local Workbench

**URL**: `https://localhost:4321/_layouts/15/workbench.aspx`
**Limitations**: Cannot test interaction with specialized SharePoint lists unless mapped to a real site.

### Production

Managed via the App Catalog.
**Update Process**:

1. Bump version in `package-solution.json`.
2. Run `gulp bundle --ship` & `gulp package-solution --ship`.
3. Upload `.sppkg` to App Catalog.

## Localization

**Path**: `src/webparts/supportHub/loc`
**Default**: `en-us.js`
**Strategy**: All user-facing strings must be in the `loc` file. No hardcoded strings in components.

## SharePoint List Schema

Lists are auto-provisioned by the "Provisioning" tab in Settings.
**Core Lists**: `Tickets`, `ChangeRequests`, `CMDBItems`, `Assets`, `KnowledgeBase`.
