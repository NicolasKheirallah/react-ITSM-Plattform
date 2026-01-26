# Architecture Overview

## M365 Support Hub - Technical Architecture

### Document Control

| Property     | Value        |
| ------------ | ------------ |
| Version      | 1.0          |
| Last Updated | January 2026 |

---

## 1. Logical Architecture

### Layer Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              Presentation Layer                                  │
│  ┌────────────────────────────────────────────────────────────────────────────┐ │
│  │                         SupportHub.tsx (Main Component)                     │ │
│  │  ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌──────────────┐ │ │
│  │  │ Tickets   │ │ Changes   │ │   CMDB    │ │ Knowledge │ │   Settings   │ │ │
│  │  │ Feature   │ │ Feature   │ │  Feature  │ │  Feature  │ │   Feature    │ │ │
│  │  └───────────┘ └───────────┘ └───────────┘ └───────────┘ └──────────────┘ │ │
│  └────────────────────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────────────────┤
│                              State Management Layer                              │
│  ┌────────────────────────────────────────────────────────────────────────────┐ │
│  │  AppContext.tsx (React Context + useReducer)                                │ │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────────────┐│ │
│  │  │  AppState        │  │  Actions/Dispatch│  │   Custom Hooks (useXxx)    ││ │
│  │  │  (Immutable)     │  │                  │  │   useDataProvider          ││ │
│  │  └──────────────────┘  └──────────────────┘  │   useCurrentUser           ││ │
│  │                                              │   useSettings etc.         ││ │
│  │                                              └────────────────────────────┘│ │
│  └────────────────────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────────────────┤
│                              Business Logic Layer                                │
│  ┌────────────────────────────────────────────────────────────────────────────┐ │
│  │                            Services (Singleton Pattern)                     │ │
│  │  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐ ┌─────────────┐ │ │
│  │  │ AutomationSvc  │ │ SlaMonitorSvc  │ │ CopilotSvc     │ │ IntuneServ. │ │ │
│  │  │ EmailSvc       │ │ NotificationSvc│ │ KBSearchSvc    │ │ RoutingSvc  │ │ │
│  │  └────────────────┘ └────────────────┘ └────────────────┘ └─────────────┘ │ │
│  └────────────────────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────────────────┤
│                              Data Access Layer                                   │
│  ┌────────────────────────────────────────────────────────────────────────────┐ │
│  │                      IDataProvider Interface                                │ │
│  │  ┌──────────────────────────────────────────────────────────────────────┐  │ │
│  │  │                    SharePointDataProvider (Facade)                    │  │ │
│  │  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌────────────────┐  │  │ │
│  │  │  │TicketData-  │ │ChangeManage-│ │   CMDB      │ │ServiceCatalog  │  │  │ │
│  │  │  │ Provider    │ │ mentProvider │ │  Provider   │ │  Provider      │  │  │ │
│  │  │  └─────────────┘ └─────────────┘ └─────────────┘ └────────────────┘  │  │ │
│  │  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌────────────────┐  │  │ │
│  │  │  │  KnowledgeBase │ │SLAProvider│ │ AssetMgmt   │ │   CABMgmt     │  │  │ │
│  │  │  │  Provider      │ │           │ │ Provider    │ │   Provider    │  │  │ │
│  │  │  └─────────────┘ └─────────────┘ └─────────────┘ └────────────────┘  │  │ │
│  │  │                                                                       │  │ │
│  │  │  ┌────────────────────────────────────────────────────────────────┐  │  │ │
│  │  │  │                  SharePointBaseProvider                        │  │  │ │
│  │  │  │  (Common SP operations: CRUD, batch, user lookup, caching)     │  │  │ │
│  │  │  └────────────────────────────────────────────────────────────────┘  │  │ │
│  │  └──────────────────────────────────────────────────────────────────────┘  │ │
│  └────────────────────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────────────────┤
│                              External APIs                                       │
│  ┌────────────────┐   ┌────────────────┐   ┌────────────────────────────────┐  │
│  │ SharePoint REST│   │ Microsoft Graph│   │     Power Automate Webhooks   │  │
│  │    (sp-http)   │   │ (msGraphClient)│   │                                │  │
│  └────────────────┘   └────────────────┘   └────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. SPFx Runtime Model

### Web Part Initialization Flow

```mermaid
sequenceDiagram
    participant SP as SharePoint
    participant WP as SupportHubWebPart
    participant Ctx as AppContext
    participant DP as DataProvider
    participant Graph as MS Graph

    SP->>WP: Load manifest
    WP->>WP: onInit()
    WP->>WP: Initialize PnPService
    WP->>WP: Consume ThemeProvider
    WP->>WP: render()
    WP->>Ctx: Create AppProvider
    Ctx->>DP: Create SharePointDataProvider
    DP->>Graph: getGraphClient()
    Graph-->>DP: MSGraphClientV3
    DP->>DP: Initialize sub-providers
    DP-->>Ctx: Provider ready
    Ctx->>Ctx: Load current user
    Ctx->>Ctx: Load assignment groups
    Ctx->>Ctx: Load settings
    Ctx-->>WP: Render SupportHub
```

### Code Reference: Web Part Entry Point

**File**: [SupportHubWebPart.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/SupportHubWebPart.ts)

```typescript
export default class SupportHubWebPart extends BaseClientSideWebPart<ISupportHubWebPartProps> {
  private _themeProvider: ThemeProvider | undefined;
  private _themeVariant: IReadonlyTheme | undefined;

  protected async onInit(): Promise<void> {
    await super.onInit();
    // Initialize PnP service singleton with SPFx context
    PnPService.getInstance().initialize(this.context);

    // Opt out of PnP telemetry to prevent CORS errors
    const telemetry = PnPTelemetry.getInstance();
    telemetry.optOut();

    // Suppress icon re-registration warnings
    setIconOptions({ disableWarnings: true });

    // Subscribe to theme changes for dynamic theming
    this._themeProvider = this.context.serviceScope.consume(
      ThemeProvider.serviceKey,
    );
    this._themeVariant = this._themeProvider?.tryGetTheme();
    this._themeProvider?.themeChangedEvent.add(
      this,
      this._handleThemeChangedEvent,
    );

    return Promise.resolve();
  }

  public render(): void {
    const config = this._buildConfig();
    // Wrap entire app in AppProvider (React Context) and ErrorBoundary
    const appContent = React.createElement(AppProvider, {
      webPartContext: this.context,
      config: config,
      children: React.createElement(SupportHub, {}),
    });
    const element = React.createElement(ErrorBoundary, {
      children: appContent,
      onError: (error: Error) => {
        console.error("[M365 Support Hub] Critical error:", error);
      },
    });
    ReactDom.render(element, this.domElement);
  }
}
```

**Why it matters**: The web part is the entry point that:

1. Bootstraps the SPFx context
2. Initializes the PnP service singleton
3. Consumes the theme provider for dynamic styling
4. Creates the React component tree with context providers

---

## 3. Client-Side Execution Model

### Component Mount Lifecycle

1. **Web Part mounts** → `onInit()` called
2. **AppProvider mounts** → `initializeProvider()` useEffect runs
3. **Parallel initialization**:
   - Load current user from SharePoint
   - Load user's Azure AD group memberships
   - Check site admin status
   - Load app settings
   - Load assignment groups, SLA definitions, catalog items
4. **Dispatch INITIALIZE_SUCCESS** → UI renders feature modules
5. **SLA monitor starts** → Background timer for SLA breach checks

### Error Recovery

```typescript
// From AppContext.tsx - Error handling during initialization
} catch (error) {
  Logger.getInstance().error("AppContext", "Initialization failed", {
    error: String(error),
  });
  dispatch({
    type: "INITIALIZE_FAILURE",
    error: error instanceof Error
      ? error.message
      : strings.initializationFailedGenericError,
  });
}
```

---

## 4. Data Provider Architecture

### Design Pattern: Facade + Composition

The data layer uses a **Facade pattern** where `SharePointDataProvider` is the public interface, internally delegating to specialized providers.

**File**: [SharePointDataProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/SharePointDataProvider.ts)

```typescript
export class SharePointDataProvider
  extends BaseDataProvider
  implements IDataProvider
{
  private spHttpClient: SPHttpClient;
  private siteUrl: string;
  private msGraphClientFactory: MSGraphClientFactory;
  private baseProvider: SharePointBaseProvider;
  private ctx!: ISharePointProviderContext;

  // Specialized providers (composition)
  private ticketProvider!: TicketDataProvider;
  private changeProvider!: ChangeManagementProvider;
  private cmdbProvider!: CMDBProvider;
  private serviceCatalogProvider!: ServiceCatalogProvider;
  private kbProvider!: KnowledgeBaseProvider;
  private problemProvider!: ProblemManagementProvider;
  private assetProvider!: AssetManagementProvider;
  private cabProvider!: CABManagementProvider;
  private incidentProvider!: IncidentManagementProvider;
  private slaProvider!: SLAProvider;
  private maintenanceProvider!: MaintenanceProvider;
  private automationProvider!: AutomationProvider;

  async initialize(): Promise<void> {
    // Create shared context for all providers
    this.ctx = {
      siteUrl: this.siteUrl,
      spHttpClient: this.spHttpClient,
      graphClientFactory: this.msGraphClientFactory,
      graphClient: await this.msGraphClientFactory.getClient("3"),
    };

    // Initialize base provider (common operations)
    this.baseProvider = new SharePointBaseProvider(this.ctx);
    await this.baseProvider.initialize();

    // Wire up specialized providers with shared base
    this.ticketProvider = new TicketDataProvider(this.ctx, this.baseProvider);
    this.changeProvider = new ChangeManagementProvider(
      this.ctx,
      this.baseProvider,
    );
    // ... (similar for other providers)
  }

  // Facade delegates to appropriate provider
  async getTicket(id: string): Promise<IOperationResult<ITicket>> {
    return this.ticketProvider.getTicket(id);
  }
}
```

**Why this design**:

- **Single responsibility**: Each provider handles one domain
- **Shared infrastructure**: `SharePointBaseProvider` centralizes HTTP, caching, error handling
- **Consistent interface**: `IDataProvider` interface decouples UI from implementation
- **Testability**: Individual providers can be mocked

### Provider Composition

| Provider                    | Responsibility                       | List Dependencies                         |
| --------------------------- | ------------------------------------ | ----------------------------------------- |
| `SharePointBaseProvider`    | HTTP, caching, user lookups          | None (infrastructure)                     |
| `TicketDataProvider`        | Tickets, comments, attachments       | Tickets, Ticket Comments, Ticket Activity |
| `ChangeManagementProvider`  | Change requests, approvals           | Change Requests, Change Approvals         |
| `CABManagementProvider`     | CAB meetings, voting                 | CAB Meetings, CAB Votes                   |
| `CMDBProvider`              | Configuration items, relationships   | CMDB Items, CI Relationships              |
| `ServiceCatalogProvider`    | Catalog items, categories, workflows | Service Catalog, Categories, Approvals    |
| `KnowledgeBaseProvider`     | KB articles, categories              | Knowledge Base, KB Categories             |
| `AssetManagementProvider`   | Assets, history, stockrooms          | Assets, Asset History, Stockrooms         |
| `SLAProvider`               | SLA definitions, calculation         | SLA Definitions                           |
| `ProblemManagementProvider` | Problems, known errors               | Problems                                  |

---

## 5. Dependency Graph

### Module Dependencies

```mermaid
graph TD
    A[SupportHubWebPart] --> B[AppContext]
    B --> C[SharePointDataProvider]
    B --> D[CopilotContext]
    C --> E[SharePointBaseProvider]
    E --> F[SPHttpClient]
    E --> G[MSGraphClient]
    C --> H[TicketDataProvider]
    C --> I[ChangeManagementProvider]
    C --> J[CMDBProvider]
    C --> K[ServiceCatalogProvider]
    H --> E
    I --> E
    J --> E
    K --> E

    L[SupportHub.tsx] --> M[Feature Components]
    M --> N[Tickets Module]
    M --> O[Changes Module]
    M --> P[CMDB Module]
    N --> Q[useAppContext]
    O --> Q
    P --> Q
    Q --> B
```

### Third-Party Dependencies

| Package           | Version | Purpose                     |
| ----------------- | ------- | --------------------------- |
| `@fluentui/react` | 8.125.x | UI component library        |
| `@pnp/sp`         | 4.17.x  | SharePoint REST abstraction |
| `@pnp/graph`      | 4.17.x  | Graph API abstraction       |
| `react`           | 17.0.1  | UI framework                |
| `quill`           | 1.3.7   | Rich text editor            |
| `dompurify`       | 3.3.x   | HTML sanitization           |
| `marked`          | 17.0.x  | Markdown parsing            |

---

## 6. Integration Boundaries

### SharePoint REST API

**File**: [SpRestClient.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/utils/SpRestClient.ts)

All SharePoint operations go through `SharePointBaseProvider`, which uses `spHttpClient` with proper headers:

```typescript
// From SharePointBaseProvider.ts
protected async httpGet<T>(endpoint: string, select?: string, expand?: string): Promise<T> {
  const url = new URL(endpoint, this.ctx.siteUrl);
  if (select) url.searchParams.append("$select", select);
  if (expand) url.searchParams.append("$expand", expand);

  const response = await this.ctx.spHttpClient.get(
    url.toString(),
    SPHttpClient.configurations.v1,
    {
      headers: {
        "Accept": "application/json;odata=verbose",
        "OData-Version": "3.0",
      },
    }
  );
  // ... error handling
}
```

### Microsoft Graph API

Graph access is obtained via SPFx's `MSGraphClientFactory`:

```typescript
// From AppContext.tsx
const graphClient = await webPartContext.msGraphClientFactory.getClient("3");
```

Scopes are declared in `package-solution.json` and must be admin-consented.

### Power Automate Integration

**File**: [WebhookService.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/services/WebhookService.ts)

Webhooks trigger Power Automate flows for notifications and external integrations.

---

## 7. Key Architecture Decisions

| Decision                     | Rationale                                                           |
| ---------------------------- | ------------------------------------------------------------------- |
| **Single web part**          | Simpler configuration, consistent UX, single deployment unit        |
| **React Context over Redux** | Sufficient for this scale, fewer dependencies, native React         |
| **Provider composition**     | Separation of concerns, easier testing, domain isolation            |
| **Singleton services**       | Shared state (e.g., automation rules), prevents duplicate instances |
| **SCSS modules**             | Scoped styles, SPFx theme token support                             |
| **SPFx built-in HTTP**       | Automatic auth token handling, CORS handling                        |

---

## Related Documentation

- [Solution Overview](./01-solution-overview.md)
- [Web Parts and Extensions](./03-webparts-and-extensions.md)
- [Services and Data Access](./04-services-and-data-access.md)
- [State Management](./05-state-management.md)
