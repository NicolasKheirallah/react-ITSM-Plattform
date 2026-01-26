# User Guide

This guide details the core features of the M365 Support Hub for End Users and Agents.

## Copilot Assistant

The integrated AI assistant provides context-aware support and automation.

### Features

- **Chat Assistant**: Access via the floating action button. queries are grounded in internal Knowledge Base articles and SharePoint pages.
- **Smart Suggestions**: Automatically surfaces relevant articles during ticket creation to promote self-service resolution.
- **Agent Similar Tickets**: Analyzes incoming ticket descriptions to display historically resolved tickets with similar context (Agents only).
- **Meeting Insights**: Generates summaries, action items, and decisions from recorded Change Advisory Board (CAB) meetings.

## Knowledge Management

Problem Managers use the **Known Error Database (KEDB)** to document workarounds.

1. Navigate to **Problem Management > Known Errors**.
2. Select **New Known Error**.
3. Link to a valid Problem record.
4. Document Root Cause and Workaround.
5. Publish to index for Search and Copilot retrieval.

## SLA Dashboard

Provides real-time visualization of service level performance.

- **KPI Widgets**:
  - **MTTR**: Mean Time To Resolution.
  - **MTTA**: Mean Time To Assign.
  - **FCR**: First Contact Resolution rate.
- **Status Indicators**:
  - 🟢 **On Track**: >95% Compliance
  - 🟡 **At Risk**: 90-95% Compliance
  - 🔴 **Breached**: <90% Compliance

## Email Automation

- **Notifications**: Automated HTML emails for ticket lifecycle events (Created, Assigned, Resolved, Commented).
- **Inbound Processing**: System parses emails sent to the support alias, mapping Subject to Title and Body to Description.

## Settings

Configurable via the **Settings** panel (Admin only):

- **Copilot**: Toggle specific AI features.
- **Email**: Manage templates and inbound addresses.
- **General**: Define SLA thresholds and categorization logic.
