# Error Handling, Logging, and Telemetry

## M365 Support Hub - Error Handling Guide

### Document Control

| Property     | Value        |
| ------------ | ------------ |
| Version      | 1.0          |
| Last Updated | January 2026 |

---

## 1. Error Handling Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Error Handling Layers                            │
├────────────────────────────────────────────────────────────────────────┤
│  UI Layer (React)                                                       │
│  • ErrorBoundary - Catches render errors                               │
│  • FeatureErrorBoundary - Feature-scoped recovery                      │
│  • try/catch in event handlers                                         │
├────────────────────────────────────────────────────────────────────────┤
│  Service Layer                                                          │
│  • IOperationResult pattern - Explicit success/failure                 │
│  • Retry with exponential backoff                                      │
│  • Timeout handling                                                     │
├────────────────────────────────────────────────────────────────────────┤
│  Data Layer                                                             │
│  • HTTP error handling (4xx, 5xx)                                      │
│  • SharePoint-specific errors                                          │
│  • Graph API errors                                                     │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. React Error Boundaries

### Global ErrorBoundary

**File**: [ErrorBoundary.tsx](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/components/common/ErrorBoundary.tsx)

Wraps the entire application:

```typescript
<ErrorBoundary onError={(error) => console.error("Critical error:", error)}>
  <AppProvider>
    <SupportHub />
  </AppProvider>
</ErrorBoundary>
```

### FeatureErrorBoundary

**File**: [FeatureErrorBoundary.tsx](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/components/common/FeatureErrorBoundary.tsx)

Isolates feature failures:

```typescript
<FeatureErrorBoundary featureName="Tickets">
  <TicketQueues />
</FeatureErrorBoundary>
```

**Behavior**: If a feature crashes, only that feature shows an error; other features continue working.

---

## 3. Operation Result Pattern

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

### Usage Pattern

```typescript
const result = await dataProvider.getTicket(ticketId);

if (!result.success) {
  if (result.error?.isRetryable) {
    // Show retry option
  } else {
    // Show error message
    showError(result.error?.message || "Unknown error");
  }
  return;
}

// Use result.data safely
const ticket = result.data;
```

### Error Codes

| Code               | Description       | Retryable |
| ------------------ | ----------------- | --------- |
| `HTTP_400`         | Bad request       | No        |
| `HTTP_401`         | Unauthorized      | No        |
| `HTTP_403`         | Forbidden         | No        |
| `HTTP_404`         | Not found         | No        |
| `HTTP_429`         | Throttled         | Yes       |
| `HTTP_500`         | Server error      | Yes       |
| `SP_EXCEPTION`     | SharePoint error  | Maybe     |
| `VALIDATION_ERROR` | Invalid input     | No        |
| `TIMEOUT`          | Request timed out | Yes       |
| `ABORTED`          | Request cancelled | No        |

---

## 4. Retry Logic

### Automatic Retry

**File**: [SharePointBaseProvider.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/data/providers/sharepoint/SharePointBaseProvider.ts)

```typescript
protected async httpGet(url: string): Promise<SPHttpClientResponse> {
  const maxRetries = 3;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await spGet(url);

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
}
```

### Retry Helper

```typescript
public async withRetry<T>(
  operation: () => Promise<IOperationResult<T>>,
  maxRetries = 3,
  baseDelayMs = 1000,
): Promise<IOperationResult<T>> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const result = await operation();

    if (result.success || !result.error?.isRetryable) {
      return result;
    }

    await this.delay(baseDelayMs * Math.pow(2, attempt));
  }
  return operation();
}
```

---

## 5. Logging

### Logger Utility

**File**: [Logger.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/utils/Logger.ts)

```typescript
export class Logger {
  private static instance: Logger;

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  info(message: string, data?: unknown): void {
    console.log(`[M365 Support Hub] ${message}`, data);
  }

  warn(message: string, data?: unknown): void {
    console.warn(`[M365 Support Hub] ${message}`, data);
  }

  error(message: string, error?: unknown): void {
    console.error(`[M365 Support Hub] ${message}`, error);
  }
}

// Convenience exports
export const Logger = {
  info: (msg: string, data?: unknown) => Logger.getInstance().info(msg, data),
  warn: (msg: string, data?: unknown) => Logger.getInstance().warn(msg, data),
  error: (msg: string, err?: unknown) => Logger.getInstance().error(msg, err),
};
```

### Log Levels

| Level   | Use Case                            |
| ------- | ----------------------------------- |
| `info`  | Normal operations, initialization   |
| `warn`  | Non-critical issues, fallback paths |
| `error` | Failures, exceptions                |

---

## 6. Telemetry

### PnP Telemetry (Disabled)

PnP telemetry is disabled to prevent CORS errors:

```typescript
// In SupportHubWebPart.ts
import PnPTelemetry from "@pnp/telemetry-js";

const telemetry = PnPTelemetry.getInstance();
telemetry.optOut();
```

### Custom Telemetry (Optional)

The solution includes a `TelemetryService` stub for future integration:

**File**: [TelemetryService.ts](file:///Users/nicolaskheirallah/Documents/GitHub/react-ITSM-Plattform/src/webparts/supportHub/services/TelemetryService.ts)

Can be extended to integrate with:

- Application Insights
- SharePoint usage analytics
- Custom analytics endpoints

---

## 7. User-Facing Error Messages

### Localized Strings

Error messages use localization:

```typescript
import * as strings from "SupportHubWebPartStrings";

// In error handling:
showError(strings.TicketLoadFailed);
```

### Error Display Components

```typescript
<ErrorState
  title={strings.InitFailedTitle}
  message={initError}
  onRetry={() => window.location.reload()}
/>
```

---

## 8. Debugging Strategy

### Development Debugging

1. **Browser DevTools Console**: All Logger output
2. **Network Tab**: API call inspection
3. **React DevTools**: Component state inspection
4. **Source Maps**: TypeScript debugging

### Production Debugging

1. Check browser console for `[M365 Support Hub]` prefixed messages
2. Review SharePoint list data for corruption
3. Check API permission status in Admin Center
4. Enable verbose logging temporarily

---

## Related Documentation

- [Services and Data Access](./04-services-and-data-access.md)
- [Architecture Overview](./02-architecture-overview.md)
