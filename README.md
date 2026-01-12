# M365 Support Hub

Enterprise IT Service Management web part for Microsoft 365. Delivers ServiceNow-like ITSM workflows for Incidents/Requests, Change Management, CMDB, and SLAs.

## Features

- **Tickets**: Create, triage, and resolve incidents and service requests
- **Change Management**: Standard/Normal/Emergency changes with approval workflows
- **CMDB**: Configuration items with relationship graphs and impact analysis
- **SLA Tracking**: Business hours-aware SLA calculations with at-risk/breach indicators
- **Knowledge Base**: Create and search articles for self-service or agent use
- **Problem Management**: Track root causes and known errors
- **Automation**: Rule-based notifications and SLA breach escalation

## Prerequisites

- Node.js 18.17.1+
- SharePoint Online tenant
- SPFx development environment ([setup guide](https://docs.microsoft.com/en-us/sharepoint/dev/spfx/set-up-your-development-environment))

## Quick Start

```bash
# Install dependencies
npm install

# Start local development
npm run serve
```

Then navigate to your SharePoint workbench:

```
https://[your-tenant].sharepoint.com/_layouts/15/workbench.aspx
```

## Build & Deploy

```bash
# Build for production
npm run bundle

# Create package
npm run package

# Output: sharepoint/solution/m365-support-hub.sppkg
```

Upload the `.sppkg` to your SharePoint App Catalog.

## Configuration

### Web Part Properties

| Property                 | Description                            | Default   |
| ------------------------ | -------------------------------------- | --------- |
| `siteUrl`                | Optional SharePoint site URL override  | Current site |
| `defaultAssignmentGroup` | Default group ID for new tickets       | -         |
| `businessHoursStart`     | SLA start time (HH:mm)                 | 09:00     |
| `businessHoursEnd`       | SLA end time (HH:mm)                   | 17:00     |
| `businessDays`           | Days (1=Mon to 7=Sun, comma-separated) | 1,2,3,4,5 |
| `enableChangeModule`     | Show Changes tab                       | true      |
| `enableCmdbModule`       | Show CMDB tab                          | true      |
| `enableSlaBadges`        | Display SLA indicators                 | true      |

### SharePoint Configuration

1. Ensure the web part has permissions to the target site and lists.
2. Provision required SharePoint lists and fields using the Settings → Provisioning tool.
3. Configure list-level permissions to enforce data-layer restrictions.

## Project Structure

```
src/webparts/supportHub/
├── components/          # UI Components
│   ├── common/          # Shared components (badges, shimmer, etc.)
│   └── SupportHub.tsx   # Main component
├── features/            # Feature modules
│   ├── tickets/         # Ticket list and panel
│   ├── changes/         # Change management
│   └── cmdb/            # Configuration database
├── data/
│   ├── models/          # TypeScript interfaces
│   └── providers/       # Data abstraction layer
├── state/               # React Context state
├── services/            # Graph, telemetry
└── utils/               # SLA calculator, validation
```
## Authors

- Nicolas Kheirallah


## License

MIT
