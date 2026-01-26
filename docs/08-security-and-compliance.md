# Security and Compliance

## M365 Support Hub - Security Architecture

### Document Control

| Property     | Value        |
| ------------ | ------------ |
| Version      | 1.0          |
| Last Updated | January 2026 |

---

## 1. Security Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Security Layers                                  │
├─────────────────────────────────────────────────────────────────────────┤
│  Presentation Layer                                                      │
│  • XSS Prevention (DOMPurify)                                           │
│  • CSRF Protection (SPFx built-in)                                      │
│  • Content Security Policy (SharePoint)                                 │
├─────────────────────────────────────────────────────────────────────────┤
│  Application Layer                                                       │
│  • Input Validation (schema-based)                                      │
│  • Role-Based Access Control (RBAC)                                     │
│  • OAuth 2.0 Authentication (Azure AD)                                  │
├─────────────────────────────────────────────────────────────────────────┤
│  Data Layer                                                              │
│  • SharePoint List Permissions                                          │
│  • Graph API Scopes                                                     │
│  • Encryption at Rest (SharePoint managed)                              │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Authentication

### Azure AD OAuth 2.0

Authentication is handled automatically by SharePoint and SPFx:

1. User authenticates to SharePoint via Azure AD
2. SPFx context provides authenticated tokens
3. Graph API calls use delegated permissions

### Token Acquisition

```typescript
// Graph client with automatic token management
const graphClient = await context.msGraphClientFactory.getClient("3");

// AAD token for external APIs
const tokenProvider = await context.aadTokenProviderFactory.getTokenProvider();
const token = await tokenProvider.getToken("https://api.example.com");
```

---

## 3. Authorization (RBAC)

### User Roles

| Role            | Description       | Capabilities                      |
| --------------- | ----------------- | --------------------------------- |
| `EndUser`       | Standard employee | Submit tickets, view own requests |
| `Agent`         | IT support staff  | Work tickets, view team queues    |
| `Lead`          | Team lead         | Manage queues, view reports       |
| `ChangeManager` | Change authority  | Approve changes, manage CAB       |
| `CABMember`     | Advisory board    | Vote on changes                   |
| `Admin`         | Administrator     | Full access, settings management  |

### Role Assignment

Roles are determined by:

1. **SharePoint Site Admin status** → Auto-grants Admin role
2. **Assignment Group membership** → Agent role via group config
3. **Azure AD group membership** → Mapped via settings

### Authorization Checks

```typescript
// In components
const { hasRole, canAccessSettings, canViewCMDB } = useAppContext();

if (hasRole(UserRole.Agent)) {
  // Show agent features
}

if (canAccessSettings()) {
  // Show settings tab
}
```

---

## 4. API Permissions

### Microsoft Graph Scopes

Declared in `config/package-solution.json`:

| Scope                                          | Sensitivity | Purpose            | Admin Consent |
| ---------------------------------------------- | ----------- | ------------------ | ------------- |
| `User.Read.All`                                | Medium      | User directory     | Yes           |
| `People.Read.All`                              | Low         | People suggestions | No            |
| `Group.Read.All`                               | Medium      | Group membership   | Yes           |
| `Mail.Read`                                    | Medium      | Email context      | Yes           |
| `Mail.Send`                                    | Medium      | Notifications      | Yes           |
| `DeviceManagementManagedDevices.ReadWrite.All` | High        | Intune sync        | Yes           |
| `DeviceManagementConfiguration.Read.All`       | High        | Device config      | Yes           |
| `DeviceManagementServiceConfig.Read.All`       | High        | Service config     | Yes           |
| `Organization.Read.All`                        | Medium      | Tenant info        | Yes           |
| `Directory.Read.All`                           | High        | Full directory     | Yes           |
| `OnlineMeetings.Read`                          | Medium      | Meeting insights   | Yes           |
| `Chat.Read`                                    | Medium      | Teams context      | Yes           |
| `ExternalItem.Read.All`                        | Medium      | Search connector   | Yes           |

### Permission Approval

1. Deploy `.sppkg` to App Catalog
2. Navigate to SharePoint Admin Center → API access
3. Approve each pending permission request
4. Verify approval status before testing

---

## 5. Data Protection

### Input Sanitization

All user input is sanitized before storage and display:

```typescript
// HTML sanitization
import DOMPurify from "dompurify";

const sanitizedHtml = DOMPurify.sanitize(userInput, {
  ALLOWED_TAGS: [
    "b",
    "i",
    "u",
    "strong",
    "em",
    "a",
    "ul",
    "ol",
    "li",
    "p",
    "br",
  ],
  ALLOWED_ATTR: ["href", "target", "rel"],
  ALLOW_DATA_ATTR: false,
});
```

### OData Injection Prevention

```typescript
// OData string sanitization
export function sanitizeODataString(value: string): string {
  return value
    .replace(/'/g, "''") // Escape single quotes
    .replace(/[<>]/g, ""); // Remove angle brackets
}
```

### SQL Injection Prevention (SharePoint)

SharePoint REST API uses OData, not SQL. The solution:

- Uses parameterized queries via PnPjs
- Sanitizes all filter values
- Never constructs raw query strings with user input

---

## 6. XSS Prevention

### Defense Layers

1. **React's default escaping**: JSX escapes content by default
2. **DOMPurify**: Sanitizes rich text before rendering
3. **CSP headers**: SharePoint's Content Security Policy

### Dangerous Patterns Avoided

```typescript
// ❌ NEVER DO THIS
element.innerHTML = userInput;
dangerouslySetInnerHTML={{ __html: userInput }};

// ✅ ALWAYS DO THIS
dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(userInput) }};
```

---

## 7. Secrets Management

### No Hardcoded Secrets

The solution does **not** store:

- API keys in code
- Connection strings
- Passwords or certificates

### External API Authentication

For Power Automate webhooks:

- **SAS tokens**: Embedded in URL (managed by Power Automate)
- **OAuth tokens**: Acquired at runtime via `AadHttpClientFactory`

---

## 8. Audit Logging

### Activity Trail

All significant actions are logged to SharePoint lists:

| Event              | Data Captured                   |
| ------------------ | ------------------------------- |
| Ticket created     | User, timestamp, ticket details |
| Status changed     | Old/new status, user, timestamp |
| Assignment changed | Old/new assignee, user          |
| Comment added      | Author, timestamp, content hash |
| Change approved    | Approver, decision, timestamp   |

### Retention

Audit data follows SharePoint list retention policies configured by the tenant administrator.

---

## 9. Compliance Considerations

### PII Handling

| Data Type           | Classification | Handling              |
| ------------------- | -------------- | --------------------- |
| User display name   | Internal       | Stored in tickets     |
| User email          | Confidential   | Stored, not logged    |
| Ticket descriptions | Internal       | May contain PII       |
| Work notes          | Confidential   | Agent-only visibility |

### Data Residency

Data is stored in SharePoint Online and follows Microsoft 365 data residency rules:

- Data stays in tenant's primary region
- No cross-tenant data sharing
- Subject to tenant's DLP policies

### GDPR Considerations

- Users can request ticket history export
- PII can be redacted via SharePoint admin tools
- No third-party data processors (all Microsoft services)

---

## 10. Security Checklist

### Pre-Deployment

- [ ] Review and approve only required Graph API scopes
- [ ] Configure SharePoint list permissions appropriately
- [ ] Verify tenant conditional access policies
- [ ] Test with non-admin user account

### Ongoing Operations

- [ ] Regularly review API access grants
- [ ] Monitor SharePoint audit logs
- [ ] Update dependencies for security patches
- [ ] Review assignment group memberships

---

## Related Documentation

- [Solution Overview](./01-solution-overview.md)
- [Services and Data Access](./04-services-and-data-access.md)
