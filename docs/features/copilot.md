# Copilot Integration

## Overview

The **Copilot Integration** brings Microsoft 365 Copilot capabilities directly into the Support Hub. It enables conversational assistance, intelligent knowledge retrieval (RAG), and meeting insights analysis. The implementation relies on the **Microsoft Graph Copilot APIs (Beta)**.

> [!IMPORTANT]
> Microsoft 365 Copilot requires an additional license. Users without a license will see a graceful fallback UI.

---

## Capabilities

### 1. Chat Assistant (Conversational AI)

A floating chat button provides instant access to Copilot assistance.

| Feature                      | Description                         |
| ---------------------------- | ----------------------------------- |
| **Multi-turn conversations** | Maintains context across messages   |
| **Web grounding**            | Optional public web search          |
| **Citations**                | Source references for all answers   |
| **Context-aware**            | Understands ticket and user context |

**UI Components:**

- `CopilotChatButton.tsx` - Floating action button (56×56px)
- `CopilotChatPanel.tsx` - Chat interface (380×620px)

**API Endpoint:** `POST /beta/copilot/conversations`

### 2. Retrieval Augmented Generation (RAG)

Fetches relevant enterprise data to ground responses.

**Use Cases:**

- **Ticket Creation**: Suggests KB articles as user types description
- **Agent Assist**: Finds similar resolved tickets
- **Ticket Deflection**: Helps users self-service before submitting

**API Endpoint:** `POST /beta/copilot/retrieval/retrieve`

### 3. Meeting Insights (CAB Workbench)

Analyzes Teams meeting recordings for CAB meetings.

**Insight Types:**

- Summary
- Action items (with assignees and due dates)
- Mentions
- Topics
- Sentiment analysis

**API Endpoint:** `GET /beta/copilot/users/{userId}/onlineMeetings/{meetingId}/aiInsights`

### 4. Changes Assistant

Inline AI assistant for Change Management with quick actions:

- **Analyze Risk** - AI-powered risk assessment
- **Generate Checklist** - Implementation checklist generation
- **Summarize Impact** - Change impact analysis

---

## Architecture

```mermaid
graph TD
    subgraph "UI Layer"
        ChatBtn[CopilotChatButton]
        ChatPanel[CopilotChatPanel]
        Suggestions[ArticleSuggestions]
        Insights[MeetingInsightsPanel]
    end

    subgraph "Service Layer"
        CopilotSvc[CopilotService]
        Context[CopilotContext]
    end

    subgraph "Microsoft Cloud"
        Graph[Microsoft Graph API]
        Copilot[Copilot Orchestrator]
        SemanticIdx[Semantic Index]
    end

    ChatBtn --> ChatPanel
    ChatPanel --> CopilotSvc
    Suggestions --> CopilotSvc
    Insights --> CopilotSvc
    CopilotSvc --> Graph
    Graph --> Copilot
    Copilot --> SemanticIdx
```

### CopilotService

**Path:** `src/webparts/supportHub/services/CopilotService.ts`

**Key Methods:**

| Method                                          | Purpose                                  |
| ----------------------------------------------- | ---------------------------------------- |
| `checkAccess()`                                 | Verifies Copilot license and permissions |
| `sendMessage(message, history, conversationId)` | Sends chat message with context          |
| `getArticleSuggestions(query)`                  | RAG retrieval for KB articles            |
| `getMeetingInsights(meetingId)`                 | Fetches AI meeting analysis              |
| `retrieveBatch(queries)`                        | Batch retrieval for efficiency           |

---

## Configuration

### Feature Flags (SharePoint Settings List)

| Setting                        | Default | Description                  |
| ------------------------------ | ------- | ---------------------------- |
| `copilotEnableChatAssistant`   | `true`  | Master toggle for chat panel |
| `copilotEnableSuggestions`     | `true`  | Ticket form KB suggestions   |
| `copilotEnableMeetingInsights` | `true`  | CAB Workbench insights       |

### Required Graph Permissions

```json
{
  "webApiPermissionRequests": [
    { "resource": "Microsoft Graph", "scope": "OnlineMeetings.Read" },
    {
      "resource": "Microsoft Graph",
      "scope": "OnlineMeetingAiInsight.Read.All"
    },
    { "resource": "Microsoft Graph", "scope": "Files.Read.All" },
    { "resource": "Microsoft Graph", "scope": "Sites.Read.All" }
  ]
}
```

---

## Security Features

| Feature                | Implementation                   |
| ---------------------- | -------------------------------- |
| **Input sanitization** | XSS protection, 2000 char limit  |
| **Rate limiting**      | 1 second minimum between calls   |
| **Retry logic**        | Exponential backoff (1s, 2s, 4s) |
| **Error handling**     | Don't retry 4xx (except 429)     |
| **User ID caching**    | Reduces API calls                |

---

## UX Design

### Fluent 2 Compliance

- **Copilot gradient**: `linear-gradient(135deg, #4f67e4 0%, #954fe4 100%)`
- **Shadows**: Fluent 2 elevation scale
- **Spacing**: 8px grid system
- **Border radius**: 4px, 8px, 12px, 16px hierarchy
- **Typography**: Segoe UI Variable
- **Animations**: GPU-accelerated (transform, opacity)

### Accessibility

- Full keyboard navigation
- ARIA labels on all interactive elements
- WCAG 2.1 AA compliance
- Screen reader compatible

---

## Error Handling

| Error Code | Meaning                                | Handling                       |
| ---------- | -------------------------------------- | ------------------------------ |
| 401/403    | Missing Copilot license or permissions | Hide button, show "No License" |
| 429        | Rate limited                           | Retry with exponential backoff |
| 500        | Server error                           | Show friendly error, retry     |

---

## Troubleshooting

### "No access" error

1. Verify user has M365 Copilot license
2. Check Azure AD app permissions approved
3. Verify tenant has Copilot enabled

### Meeting Insights not loading

1. Ensure meeting was recorded/transcribed
2. Check meeting hasn't expired
3. Verify user has meeting access

### Conversations losing context

1. Verify conversationId is passed correctly
2. Check conversation TTL hasn't expired
3. Ensure state isn't being reset

---

## Related Documentation

- [Solution Overview](../01-solution-overview.md)
- [Services and Data Access](../04-services-and-data-access.md)
- [AI Assistant Feature](./ai-assistant.md)
