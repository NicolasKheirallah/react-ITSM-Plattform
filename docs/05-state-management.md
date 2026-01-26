# State Management

## M365 Support Hub - State Management Architecture

### Document Control

| Property     | Value        |
| ------------ | ------------ |
| Version      | 1.0          |
| Last Updated | January 2026 |

---

## 1. Overview

The M365 Support Hub uses **React Context with useReducer** for global state management. This approach was chosen over Redux for:

- Simpler architecture with fewer dependencies
- Sufficient for the application's complexity
- Native React patterns

```
┌────────────────────────────────────────────────────────────────────────┐
│                           AppProvider                                   │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                        AppContext                                 │ │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │ │
│  │  │    IAppState    │  │    dispatch     │  │  Helper Methods │  │ │
│  │  │  (Immutable)    │  │  (Actions)      │  │   hasRole()     │  │ │
│  │  │                 │  │                 │  │   canViewCMDB() │  │ │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────┘  │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                 │                                      │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                       CopilotProvider                             │ │
│  │  ┌─────────────────┐  ┌─────────────────┐                        │ │
│  │  │ CopilotContext  │  │   MSGraphClient │                        │ │
│  │  │   (AI State)    │  │ AadTokenProvider│                        │ │
│  │  └─────────────────┘  └─────────────────┘                        │ │
│  └──────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. AppContext

**File**: [AppContext.tsx](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/state/AppContext.tsx)

### State Interface

```typescript
export interface IAppState {
  // Core configuration
  config: ISupportHubConfig;
  webPartContext: WebPartContext | null;
  dataProvider: IDataProvider | null;

  // Initialization
  isInitialized: boolean;
  isInitializing: boolean;
  initError: string | null;

  // User context
  currentUser: ICurrentUser | null;
  userGroups: string[];
  isSiteAdmin: boolean;

  // Reference data (loaded at startup)
  settings: IAppSettings | null;
  assignmentGroups: IAssignmentGroup[];
  slaDefinitions: ISlaDefinition[];
  serviceCatalogItems: IServiceCatalogItem[];
  persistedAutomationRules: IAutomationRule[];

  // UI state
  activeTab: string;
  selectedTicketId: string | null;
  selectedChangeId: string | null;
  selectedCIId: string | null;
  isPanelOpen: boolean;
  panelMode: "view" | "create" | "edit";
  ticketDraft: Partial<ICreateTicketRequest> | null;

  // Persisted filters (localStorage)
  ticketFilters: TicketFiltersState;
  changeFilters: IPersistedFilters;
  ciFilters: IPersistedFilters;
}
```

### Actions

Actions are defined as a discriminated union for type safety:

```typescript
export type AppAction =
  | { type: "INITIALIZE_START" }
  | { type: "INITIALIZE_SUCCESS"; provider: IDataProvider; user: ICurrentUser; ... }
  | { type: "INITIALIZE_ERROR"; error: string }
  | { type: "SET_CONFIG"; config: Partial<ISupportHubConfig> }
  | { type: "SET_ACTIVE_TAB"; tab: string }
  | { type: "SELECT_TICKET"; ticketId: string | null }
  | { type: "SELECT_CHANGE"; changeId: string | null }
  | { type: "SELECT_CI"; ciId: string | null }
  | { type: "OPEN_PANEL"; mode: "view" | "create" | "edit" }
  | { type: "SET_TICKET_DRAFT"; draft: Partial<ICreateTicketRequest> | null }
  | { type: "CLOSE_PANEL" }
  | { type: "SET_TICKET_FILTERS"; filters: TicketFiltersState }
  | { type: "SET_CHANGE_FILTERS"; filters: IPersistedFilters }
  | { type: "SET_CI_FILTERS"; filters: IPersistedFilters }
  | { type: "REFRESH_REFERENCE_DATA"; groups: IAssignmentGroup[]; ... }
  | { type: "REFRESH_USER_CONTEXT"; user: ICurrentUser; ... }
  | { type: "UPDATE_SETTINGS"; settings: IAppSettings };
```

### Reducer

```typescript
function appReducer(state: IAppState, action: AppAction): IAppState {
  switch (action.type) {
    case "INITIALIZE_START":
      return { ...state, isInitializing: true, initError: null };

    case "INITIALIZE_SUCCESS":
      return {
        ...state,
        isInitialized: true,
        isInitializing: false,
        dataProvider: action.provider,
        currentUser: action.user,
        // ... more state updates
      };

    case "SET_ACTIVE_TAB":
      return {
        ...state,
        activeTab: action.tab,
        // Reset selections when changing tabs
        selectedTicketId: null,
        selectedChangeId: null,
        selectedCIId: null,
        isPanelOpen: false,
      };

    case "SET_TICKET_FILTERS":
      persistFilters("ticketFilters", action.filters); // Side effect for persistence
      return { ...state, ticketFilters: action.filters };

    // ... more cases
  }
}
```

---

## 3. Context Value

The context provides state, dispatch, and helper methods:

```typescript
export interface IAppContext {
  state: IAppState;
  dispatch: React.Dispatch<AppAction>;

  // Authorization helpers
  hasRole: (role: UserRole) => boolean;
  canViewTeamQueue: () => boolean;
  canManageChanges: () => boolean;
  canViewCMDB: () => boolean;
  canAccessModule: (moduleId: string) => boolean;
  canAccessSettings: () => boolean;

  // Actions
  refreshCurrentUser: () => Promise<void>;
}
```

### Authorization Helper Example

```typescript
const hasRole = React.useCallback(
  (role: UserRole): boolean => {
    if (!state.currentUser?.roles) return false;
    return state.currentUser.roles.includes(role);
  },
  [state.currentUser?.roles],
);

const canAccessSettings = React.useCallback((): boolean => {
  return hasRole(UserRole.Admin) || state.isSiteAdmin;
}, [hasRole, state.isSiteAdmin]);
```

---

## 4. Custom Hooks

Convenience hooks for accessing specific parts of state:

**File**: [AppContext.tsx](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/state/AppContext.tsx#L946-L984)

```typescript
export function useAppContext(): IAppContext {
  const context = React.useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return context;
}

export function useDataProvider(): IDataProvider | null {
  const { state } = useAppContext();
  return state.dataProvider;
}

export function useCurrentUser(): ICurrentUser | null {
  const { state } = useAppContext();
  return state.currentUser;
}

export function useConfig(): ISupportHubConfig {
  const { state } = useAppContext();
  return state.config;
}

export function useAssignmentGroups(): IAssignmentGroup[] {
  const { state } = useAppContext();
  return state.assignmentGroups;
}

export function useSlaDefinitions(): ISlaDefinition[] {
  const { state } = useAppContext();
  return state.slaDefinitions;
}

export function useServiceCatalogItems(): IServiceCatalogItem[] {
  const { state } = useAppContext();
  return state.serviceCatalogItems;
}

export function useSettings(): IAppSettings | null {
  const { state } = useAppContext();
  return state.settings;
}

export function useWebPartContext(): WebPartContext | null {
  const { state } = useAppContext();
  return state.webPartContext;
}
```

---

## 5. State Persistence

### Filter Persistence

Filters are persisted to localStorage for session continuity:

```typescript
const STORAGE_KEY_PREFIX = "m365-support-hub-";

function persistFilters(key: string, filters: unknown): void {
  try {
    localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(filters));
  } catch (error) {
    Logger.error("Failed to persist filters", error);
  }
}

function loadFilters<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (stored) {
      return JSON.parse(stored) as T;
    }
  } catch {
    // Ignore parse errors
  }
  return fallback;
}
```

**Persisted keys**:
| Key | Content |
|-----|---------|
| `m365-support-hub-ticketFilters` | Ticket list filters per queue |
| `m365-support-hub-changeFilters` | Change list filters |
| `m365-support-hub-ciFilters` | CMDB list filters |

---

## 6. CopilotContext

**File**: [CopilotContext.tsx](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/state/CopilotContext.tsx)

Separate context for Copilot AI functionality:

```typescript
interface ICopilotContextValue {
  graphClient: MSGraphClientV3 | null;
  tokenProvider: AadTokenProvider | null;
  isCopilotAvailable: boolean;
  isCheckingAvailability: boolean;
}
```

**Why separate context**: Copilot availability depends on license and API access, which is determined asynchronously and doesn't affect core app functionality.

---

## 7. Cross-Component Communication

### Pattern 1: Dispatch Actions

```typescript
// In any component:
const { dispatch } = useAppContext();

const handleSelectTicket = (ticketId: string) => {
  dispatch({ type: "SELECT_TICKET", ticketId });
  dispatch({ type: "OPEN_PANEL", mode: "view" });
};
```

### Pattern 2: Custom Events

For refresh notifications across unrelated components:

```typescript
// Trigger refresh
window.dispatchEvent(new CustomEvent("supporthub:refresh"));

// Listen for refresh
React.useEffect(() => {
  const handler = () => refetchData();
  window.addEventListener("supporthub:refresh", handler);
  return () => window.removeEventListener("supporthub:refresh", handler);
}, []);
```

### Pattern 3: Callback Props

Parent-to-child communication via callbacks:

```typescript
<TicketPanel
  isOpen={isPanelOpen}
  ticketId={selectedTicketId}
  onDismiss={handlePanelClose}  // Callback to parent
/>
```

---

## 8. Performance Considerations

### Memoization

Heavy computations are memoized:

```typescript
const allowedTabs = React.useMemo(() => {
  // Compute visible tabs based on roles and settings
  return tabs;
}, [canAccessModule, hasRole, portalMode]);

const theme = React.useMemo(() => {
  // Generate Fluent theme from brand colors
  return createTheme({ palette: ... });
}, [generalSettings?.brandPrimaryColor]);
```

### Refs for Mutable State

Refs prevent stale closures in callbacks:

```typescript
const slaDefinitionsRef = React.useRef<ISlaDefinition[]>([]);

React.useEffect(() => {
  slaDefinitionsRef.current = state.slaDefinitions;
}, [state.slaDefinitions]);

// In callback:
SlaMonitorService.getInstance().initialize(
  provider,
  slaDefinitionsRef.current, // Always current value
);
```

### Selective Re-renders

Custom hooks return only needed state slices:

```typescript
// Only re-renders when currentUser changes
const currentUser = useCurrentUser();

// Instead of:
const { state } = useAppContext(); // Re-renders on ANY state change
```

---

## 9. Known Limitations

| Limitation               | Description                | Mitigation                                 |
| ------------------------ | -------------------------- | ------------------------------------------ |
| No time-travel debugging | Unlike Redux DevTools      | Use Logger for debugging                   |
| Single context tree      | All state in one context   | Split into feature contexts if needed      |
| Sync dispatch only       | No async action middleware | Handle async in useEffect, dispatch result |
| LocalStorage quota       | Filters may exceed quota   | Try/catch with fallback                    |

---

## Related Documentation

- [Architecture Overview](./02-architecture-overview.md)
- [Web Parts and Extensions](./03-webparts-and-extensions.md)
- [Services and Data Access](./04-services-and-data-access.md)
