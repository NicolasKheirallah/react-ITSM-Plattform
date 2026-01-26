# Known Issues and Technical Debt

## Architectural Limitations

- **Monolithic Bundle**: High initial load time (~1.2MB).
  - _Plan_: Future split into multiple Web Parts (TicketCenter, ChangeCenter).
- **Client-Side Scalability**: Large lists (>5000 items) will suffer performance degradation despite paging.
  - _Plan_: Implement migrate to Dataverse for Enterprise scale or DB in azure.

## Technical Debt (Code Level)

- **Mixed HTTP Patterns**: Some legacy code uses `SPHttpClient` directly instead of the PnPjs wrapper.
- **Inline Styles**: Minor components still use inline styles instead of SCSS modules.
- **Hardcoded strings**: Might be some hardcoded strings not been added to the localizations.

## Security

- **Client-Side RBAC**: The UI hides elements based on roles, but true security depends on underlying List Permissions, which are currently manual.
  - _Recommendation_: Automate list permission breaking via Power Automate.
