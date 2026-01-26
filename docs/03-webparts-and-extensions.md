# Web Part Configuration

## Component Overview

**Web Part:** `SupportHubWebPart` (`c7e4f2a1-3b5d-4e8a-9f6c-2d1b7a8e5c3f`)
**Type:** SPFx Client-Side Web Part
**Hosts:** SharePoint Page, Teams Tab, Teams Personal App.

## Configuration Properties

The web part property pane exposes the following configuration.

### Data Source

- `defaultAssignmentGroup`: The default group ID for new tickets.

### Business Rules

- `businessHoursStart` / `businessHoursEnd`: Defines the SLA window (e.g., "09:00" - "17:00").
- `businessDays`: Enabled days (0=Sunday, 6=Saturday). Default: `1,2,3,4,5` (Mon-Fri).

### Feature Flags

- `enableChangeModule`: Toggle Change Management features.
- `enableCmdbModule`: Toggle CMDB/Asset features.
- `enableSlaBadges`: Toggle visual SLA tracking availability.

## Component Structure

### Main Entry (`SupportHubWebPart.ts`)

1. **`onInit`**:
   - Initializes `PnPService` singleton.
   - Disables PnP telemetry.
   - Subscribes to SharePoint Theme Provider.
2. **`render`**:
   - Mounts `ErrorBoundary`.
   - Mounts `AppProvider` (injects Context).
   - Mounts `SupportHub` (Root UI).

### Root UI (`SupportHub.tsx`)

Handles the high-level layout and routing between "Portal" (End User) and "Agent" views.

**Portal Mode Logic:**

- **Employee**: Defaults for non-agents. Shows Self-Service Portal.
- **Agent**: Defaults to Dashboard/Ticket view.
- **Admin**: Accessible via settings gear.

**Common UI Elements:**

- `NotificationCenter`: Toast notifications.
- `CopilotChatButton`: Floating AI assistant trigger.
- `Pivot`: Main navigation tabs (Tickets, Changes, CMDB, Stats).

### Feature Modules

Each module is lazily loaded and wrapped in a `FeatureErrorBoundary`.

- **Tickets**: `TicketQueues`, `TicketPanel`.
- **Changes**: `ChangeList`, `ChangePanel`, `CABWorkbench`.
- **Assets**: `AssetManagement`, `CIPanel`.
- **Settings**: `SettingsPage` (Admin only).
