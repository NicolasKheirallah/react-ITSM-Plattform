# Services and Data Access

## M365 Support Hub - Service Layer Documentation

### Document Control

| Property     | Value        |
| ------------ | ------------ |
| Version      | 1.0          |
| Last Updated | January 2026 |

---

## 1. Service Architecture Overview

The M365 Support Hub uses a layered service architecture:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        UI Components                                    │
│                              │                                          │
│                              ▼                                          │
│  ┌────────────────────────────────────────────────────────────────┐   │
│  │                    Business Services                            │   │
│  │   AutomationService │ SlaMonitorService │ CopilotService       │   │
│  │   EmailService      │ NotificationService│ IntuneService       │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                              │                                          │
│                              ▼                                          │
│  ┌────────────────────────────────────────────────────────────────┐   │
│  │                    IDataProvider Interface                      │   │
│  │                  (SharePointDataProvider)                       │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                              │                                          │
│                              ▼                                          │
│  ┌────────────────────────────────────────────────────────────────┐   │
│  │                   Specialized Providers                         │   │
│  │  TicketDataProvider │ ChangeManagementProvider │ CMDBProvider  │   │
│  │  ServiceCatalogProvider │ KnowledgeBaseProvider │ SLAProvider  │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                              │                                          │
│                              ▼                                          │
│  ┌────────────────────────────────────────────────────────────────┐   │
│  │                  SharePointBaseProvider                         │   │
│  │    (HTTP, caching, field mapping, retries, user lookup)        │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                              │                                          │
│            ┌─────────────────┼─────────────────┐                       │
│            ▼                 ▼                 ▼                       │
│    ┌──────────────┐  ┌───────────────┐  ┌──────────────────┐          │
│    │SPHttpClient  │  │MSGraphClient  │  │PnP JS (sp, graph)│          │
│    └──────────────┘  └───────────────┘  └──────────────────┘          │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Business Services (Singleton Pattern)

Business services use the **Singleton pattern** for global access and shared state.

### AutomationService

**File**: [AutomationService.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/services/AutomationService.ts)

**Purpose**: Evaluates and executes automation rules when tickets are created or updated.

```typescript
export class AutomationService {
  private static instance: AutomationService;
  private emailService = EmailService.getInstance();
  private notificationService = NotificationService.getInstance();
  private webhookService = WebhookService.getInstance();
  private dataProvider?: IDataProvider;
  private rules: IAutomationRule[] = [];

  public static getInstance(): AutomationService {
    if (!AutomationService.instance) {
      AutomationService.instance = new AutomationService();
    }
    return AutomationService.instance;
  }

  public initialize(
    dataProvider: IDataProvider,
    persistedRules: IAutomationRule[] = [],
    settingsRules: IAutomationRuleConfig[] = [],
    aadHttpClientFactory?: AadHttpClientFactory,
  ): void {
    this.dataProvider = dataProvider;
    // Merge persisted and settings-based rules
    this.rules = [
      ...persistedRules,
      ...this.convertSettingsRules(settingsRules),
    ];
  }

  async onTicketCreated(ticket: ITicket): Promise<void> {
    await this.evaluateRules("ticket_created", { ticket, oldTicket: null });
  }

  async onTicketUpdated(oldTicket: ITicket, newTicket: ITicket): Promise<void> {
    await this.evaluateRules("ticket_updated", {
      ticket: newTicket,
      oldTicket,
    });
  }

  private async evaluateRules(
    trigger: TriggerType,
    context: IAutomationContext,
  ): Promise<void> {
    for (const rule of this.rules) {
      if (!rule.isActive || rule.trigger !== trigger) continue;

      // Evaluate JSON-based conditions
      if (this.evaluateCondition(rule.conditions, context)) {
        await this.executeActions(rule.actions, context);
      }
    }
  }
}
```

**Key features**:

- JSON-based condition evaluation (`AND`, `OR`, nested groups)
- Action types: `setField`, `sendEmail`, `triggerWebhook`, `showNotification`
- Power Automate integration via webhooks

---

### CopilotService

**File**: [CopilotService.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/services/CopilotService.ts)

**Purpose**: Integrates with Microsoft 365 Copilot for AI-powered chat assistance.

**Key methods**:
| Method | Purpose |
|--------|---------|
| `checkAccess()` | Verify Copilot license availability |
| `sendMessage()` | Send user message and get AI response |
| `getSuggestedActions()` | Get contextual action suggestions |
| `analyzeSentiment()` | Analyze ticket sentiment |

---

### IntuneService

**File**: [IntuneService.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/services/IntuneService.ts)

**Purpose**: Sync device data from Microsoft Intune via Graph API.

```typescript
async syncDevices(): Promise<IOperationResult<IAsset[]>> {
  const client = await this.graphClient;
  const devices = await client
    .api("/deviceManagement/managedDevices")
    .select("id,deviceName,operatingSystem,osVersion,serialNumber,model,manufacturer")
    .get();

  // Transform Intune devices to asset format
  return devices.value.map(this.mapIntuneDeviceToAsset);
}
```

**Graph permissions required**:

- `DeviceManagementManagedDevices.ReadWrite.All`
- `DeviceManagementConfiguration.Read.All`

---

### SlaMonitorService

**File**: [SlaMonitorService.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/services/SlaMonitorService.ts)

**Purpose**: Monitor tickets for SLA breaches and trigger notifications.

---

### NotificationService

**File**: [NotificationService.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/services/NotificationService.ts)

**Purpose**: Manage in-app notifications with timeout and dismissal.

---

### WebhookService

**File**: [WebhookService.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/services/WebhookService.ts)

**Purpose**: Call external webhooks (e.g., Power Automate triggers).

**Authentication modes**:

- **SAS**: URL with SAS token (no auth header needed)
- **OAuth**: Azure AD token acquired via `AadHttpClientFactory`

---

## 3. Data Provider Interface

**File**: [IDataProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/IDataProvider.ts)

The `IDataProvider` interface defines 150+ methods for all data operations. This abstraction allows for alternative backends (e.g., Dataverse) without UI changes.

```typescript
export interface IDataProvider {
  // Lifecycle
  initialize(): Promise<void>;
  isInitialized(): boolean;
  dispose(): void;

  // Users
  getCurrentUser(): Promise<ICurrentUser>;
  getGraphClient(): Promise<MSGraphClientV3>;
  searchUsers(query: string): Promise<IOperationResult<IPersonaProps[]>>;

  // Tickets (sample)
  getTicket(id: string): Promise<IOperationResult<ITicket>>;
  getTickets(
    filter?: ITicketFilter,
    options?: IQueryOptions,
  ): Promise<IOperationResult<IPagedResult<ITicket>>>;
  createTicket(
    request: ICreateTicketRequest,
  ): Promise<IOperationResult<ITicket>>;
  updateTicket(
    id: string,
    request: IUpdateTicketRequest,
  ): Promise<IOperationResult<ITicket>>;
  deleteTicket(id: string): Promise<IOperationResult<void>>;

  // ... 140+ more methods for all entities
}
```

### Operation Result Pattern

All data operations return `IOperationResult<T>`:

```typescript
interface IOperationResult<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    isRetryable?: boolean;
    details?: string;
  };
}
```

**Why this pattern**:

- Explicit success/failure handling
- Error codes for categorization
- Retryable flag for automatic retry logic
- No thrown exceptions for expected failures

---

## 4. SharePoint Data Layer

### SharePointBaseProvider

**File**: [SharePointBaseProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/SharePointBaseProvider.ts)

This is the foundation class providing common SharePoint operations.

#### HTTP with Retry

```typescript
protected async httpGet(url: string): Promise<SPHttpClientResponse> {
  const maxRetries = 3;
  let lastResponse: SPHttpClientResponse | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await spGet(url);
    lastResponse = response;

    if (response.ok) return response;

    const isRetryable = response.status === 429 || response.status >= 500;
    if (!isRetryable || attempt === maxRetries) return response;

    // Exponential backoff with Retry-After header support
    const retryAfter = response.headers.get("Retry-After");
    const delayMs = retryAfter
      ? parseInt(retryAfter) * 1000
      : 1000 * Math.pow(2, attempt);
    await this.delay(delayMs);
  }
  return lastResponse!;
}
```

#### Field Mapping

SharePoint field names (e.g., `AssignedTo` vs `AssignedToId`) require careful mapping:

```typescript
public async getListFieldMap(listTitle: string): Promise<Map<string, string>> {
  // Caches field metadata from /_api/web/lists/fields
  // Maps display names and variations to internal names
  // Example: "assigned to" -> "AssignedTo", "status" -> "Status"
}
```

#### User Resolution

User lookups require resolving Azure AD GUIDs to SharePoint user IDs:

```typescript
public async searchUsers(query: string): Promise<IOperationResult<IPersonaProps[]>> {
  // 1. Search via Graph API for displayName/email match
  const graphResult = await client.api("/users").filter(...).get();

  // 2. Resolve each user to SharePoint User ID via ensureUser
  for (const user of graphResult.value) {
    const spUserId = await this.resolveUserId(user.mail);
    // Return SP User ID, not Azure AD GUID
  }
}
```

**Why this matters**: SharePoint Person/Group fields require numeric SP User IDs, not Azure AD GUIDs.

---

### Specialized Providers

Each domain has a dedicated provider:

| Provider                   | File                                                                                                                                                                                   | Lists Used                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `TicketDataProvider`       | [TicketDataProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/TicketDataProvider.ts)             | Tickets, TicketComments, TicketActivity |
| `ChangeManagementProvider` | [ChangeManagementProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/ChangeManagementProvider.ts) | ChangeRequests, ChangeApprovals         |
| `CMDBProvider`             | [CMDBProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/CMDBProvider.ts)                         | CMDBItems, CIRelationships              |
| `ServiceCatalogProvider`   | [ServiceCatalogProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/ServiceCatalogProvider.ts)     | ServiceCatalog, Categories, Approvals   |
| `KnowledgeBaseProvider`    | [KnowledgeBaseProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/KnowledgeBaseProvider.ts)       | KnowledgeBase, KBCategories             |
| `AssetManagementProvider`  | [AssetManagementProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/AssetManagementProvider.ts)   | Assets, AssetHistory, Stockrooms        |
| `SLAProvider`              | [SLAProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/SLAProvider.ts)                           | SLADefinitions                          |
| `CABManagementProvider`    | [CABManagementProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/CABManagementProvider.ts)       | CABMeetings, CABVotes                   |

---

## 5. Microsoft Graph Integration

### Graph Client Acquisition

```typescript
// From AppContext.tsx
const graphClient = await webPartContext.msGraphClientFactory.getClient("3");
```

### API Permissions Required

Declared in `package-solution.json`:

| Scope                                          | Purpose                 |
| ---------------------------------------------- | ----------------------- |
| `User.Read.All`                                | User directory searches |
| `People.Read.All`                              | People suggestions      |
| `Group.Read.All`                               | Group membership        |
| `Mail.Read`, `Mail.Send`                       | Email notifications     |
| `DeviceManagementManagedDevices.ReadWrite.All` | Intune device sync      |
| `DeviceManagementConfiguration.Read.All`       | Device configuration    |
| `Organization.Read.All`                        | Tenant information      |
| `Directory.Read.All`                           | Full directory read     |
| `OnlineMeetings.Read`                          | Meeting insights        |
| `Chat.Read`                                    | Teams chat context      |
| `ExternalItem.Read.All`                        | Search connector        |

---

## 6. Error Handling Strategy

### Result-Based Errors

```typescript
// Success case
return this.success({ id: "123", title: "New ticket" });

// Failure case
return this.failure("VALIDATION_ERROR", "Subject is required", false);
```

### Retry Logic

Retryable errors (429, 5xx) are automatically retried with exponential backoff:

```typescript
public async withRetry<T>(
  operation: () => Promise<IOperationResult<T>>,
  maxRetries = 3,
  baseDelayMs = 1000,
): Promise<IOperationResult<T>> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const result = await operation();
    if (result.success || !result.error?.isRetryable) return result;
    await this.delay(baseDelayMs * Math.pow(2, attempt));
  }
  return operation();
}
```

### Error Codes

| Code               | Description        | Retryable |
| ------------------ | ------------------ | --------- |
| `HTTP_404`         | Resource not found | No        |
| `HTTP_429`         | Throttled          | Yes       |
| `HTTP_500`         | Server error       | Yes       |
| `SP_EXCEPTION`     | SharePoint error   | Maybe     |
| `VALIDATION_ERROR` | Invalid input      | No        |
| `TIMEOUT`          | Request timed out  | Yes       |

---

## 7. Data Models

**File**: [models/index.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/models/index.ts)

Key entity types (1400+ lines):

| Model                 | Purpose                  |
| --------------------- | ------------------------ |
| `ITicket`             | Incident/Request ticket  |
| `IChangeRequest`      | Change request           |
| `IConfigurationItem`  | CMDB configuration item  |
| `IAsset`              | IT asset                 |
| `IKBArticle`          | Knowledge base article   |
| `IServiceCatalogItem` | Catalog service offering |
| `IAssignmentGroup`    | Support team             |
| `ISlaDefinition`      | SLA targets              |

---

## Related Documentation

- [Architecture Overview](./02-architecture-overview.md)
- [State Management](./05-state-management.md)
- [Security and Compliance](./08-security-and-compliance.md)
