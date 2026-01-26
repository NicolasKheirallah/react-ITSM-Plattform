# Build, Package, and Deployment

## M365 Support Hub - Build and Deployment Guide

### Document Control

| Property     | Value        |
| ------------ | ------------ |
| Version      | 1.0          |
| Last Updated | January 2026 |

---

## 1. Build System Overview

The solution uses **Heft** (SPFx 1.22+) as the build system, replacing the older Gulp-based toolchain.

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Build Pipeline                                │
├─────────────────────────────────────────────────────────────────────┤
│  Source (.ts/.tsx)                                                   │
│         │                                                            │
│         ▼                                                            │
│  ┌─────────────────┐                                                 │
│  │   TypeScript    │  → Compile to ES2015                           │
│  │   Compilation   │  → Type checking                               │
│  └─────────────────┘                                                 │
│         │                                                            │
│         ▼                                                            │
│  ┌─────────────────┐                                                 │
│  │   SCSS Build    │  → SCSS modules → CSS                          │
│  └─────────────────┘                                                 │
│         │                                                            │
│         ▼                                                            │
│  ┌─────────────────┐                                                 │
│  │    Webpack      │  → Bundle JS/CSS                               │
│  │    Bundler      │  → Tree shaking                                │
│  └─────────────────┘                                                 │
│         │                                                            │
│         ▼                                                            │
│  ┌─────────────────┐                                                 │
│  │   SPFx Package  │  → .sppkg file                                 │
│  └─────────────────┘                                                 │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Build Commands

| Command                    | Description                  | Output                        |
| -------------------------- | ---------------------------- | ----------------------------- |
| `npm run build`            | Full development build       | `lib/`, `dist/`               |
| `npm run bundle`           | Production bundle (minified) | `temp/deploy/`                |
| `npm run package-solution` | Create SharePoint package    | `sharepoint/solution/*.sppkg` |
| `npm run serve`            | Start dev server with watch  | localhost:4321                |
| `npm run clean`            | Clean build artifacts        | -                             |
| `npm run lint`             | Run ESLint                   | Console output                |
| `npm run lint:fix`         | Auto-fix lint issues         | Modified files                |

### Production Build

```bash
# Clean build
npm run clean

# Lint check
npm run lint

# Production bundle (minified, optimized)
npm run bundle -- --production

# Create .sppkg package
npm run package-solution -- --production
```

**Output**: `sharepoint/solution/m365-support-hub.sppkg`

---

## 3. Development Workflow

### First-Time Setup

```bash
# Install dependencies
npm install

# Trust development certificate
npm run trust-dev-cert
```

### Local Development

```bash
# Start development server
npm run serve
```

**Access points**:

- Local workbench: `https://localhost:4321/_layouts/15/workbench.aspx`
- Hosted workbench: `https://your-site.sharepoint.com/_layouts/15/workbench.aspx`

### Debugging

1. Open browser DevTools (F12)
2. Source files at: `localhost:4321/dist/*.js`
3. React DevTools extension for component inspection
4. Network tab for API calls

---

## 4. Versioning Strategy

### Package Version

**File**: `config/package-solution.json`

```json
{
  "solution": {
    "version": "1.0.0.0"
  }
}
```

Format: `MAJOR.MINOR.PATCH.BUILD`

### Upgrade Guidelines

| Change Type      | Version Bump | Example           |
| ---------------- | ------------ | ----------------- |
| Breaking changes | MAJOR        | 1.0.0.0 → 2.0.0.0 |
| New features     | MINOR        | 1.0.0.0 → 1.1.0.0 |
| Bug fixes        | PATCH        | 1.0.0.0 → 1.0.1.0 |
| Build iteration  | BUILD        | 1.0.0.0 → 1.0.0.1 |

---

## 5. Packaging (.sppkg)

The `.sppkg` file is a CAB archive containing:

| File              | Purpose                 |
| ----------------- | ----------------------- |
| `*.manifest.json` | Web part manifests      |
| `*.js`            | Bundled JavaScript      |
| `AppManifest.xml` | SharePoint app manifest |
| Feature XML       | Feature definitions     |

### Package Settings

```json
{
  "solution": {
    "includeClientSideAssets": true,
    "skipFeatureDeployment": true,
    "isDomainIsolated": false
  }
}
```

| Setting                   | Value | Meaning                           |
| ------------------------- | ----- | --------------------------------- |
| `includeClientSideAssets` | true  | Bundle assets in package (no CDN) |
| `skipFeatureDeployment`   | true  | Enable tenant-wide deployment     |
| `isDomainIsolated`        | false | Share domain with SharePoint      |

---

## 6. Deployment Procedure

### Step 1: Upload to App Catalog

1. Navigate to **SharePoint Admin Center** → **More features** → **Apps**
2. Click **App Catalog** → **Apps for SharePoint**
3. Upload `m365-support-hub.sppkg`
4. Check **"Make this solution available to all sites"** (tenant-wide)
5. Click **Deploy**

### Step 2: Approve API Permissions

1. Go to **SharePoint Admin Center** → **API access**
2. Approve pending requests for:
   - `User.Read.All`
   - `Group.Read.All`
   - `DeviceManagementManagedDevices.ReadWrite.All`
   - (See full list in [08-security-and-compliance.md](./08-security-and-compliance.md))

### Step 3: Add to Site

**Option A: Tenant-wide (Full Page App)**

1. Site automatically has access after tenant deployment

**Option B: Site Collection App**

1. Go to site → **Site contents** → **New** → **App**
2. Find "M365 Support Hub"
3. Click **Add**

### Step 4: Add Web Part to Page

1. Create or edit a SharePoint page
2. Click **+** → Search "Support Hub"
3. Configure web part properties
4. Publish page

---

## 7. Upgrade Strategy

### In-Place Upgrade

1. Increment version in `package-solution.json`
2. Build new `.sppkg`
3. Upload to App Catalog (overwrite existing)
4. Users get new version on next page refresh

### Side-by-Side Deployment

For major version upgrades with breaking changes:

1. Create new app with different `solution.id`
2. Deploy alongside existing version
3. Migrate sites gradually
4. Remove old version after migration

### Data Migration

SharePoint lists are **not affected** by web part upgrades. Data persists independently.

---

## 8. CI/CD Pipeline

### Example Azure DevOps Pipeline

```yaml
trigger:
  - main

pool:
  vmImage: "ubuntu-latest"

steps:
  - task: NodeTool@0
    inputs:
      versionSpec: "18.x"

  - script: npm ci
    displayName: "Install dependencies"

  - script: npm run lint
    displayName: "Lint check"

  - script: npm run bundle -- --production
    displayName: "Bundle for production"

  - script: npm run package-solution -- --production
    displayName: "Create package"

  - task: PublishBuildArtifacts@1
    inputs:
      pathToPublish: "sharepoint/solution"
      artifactName: "sppkg"
```

### Automated Deployment

Use PnP PowerShell or CLI for automated deployment:

```powershell
# Connect to SharePoint
Connect-PnPOnline -Url "https://tenant-admin.sharepoint.com" -Interactive

# Upload to app catalog
Add-PnPApp -Path "./sharepoint/solution/m365-support-hub.sppkg" -Overwrite

# Deploy tenant-wide
Publish-PnPApp -Identity "a5c4e8f2-1b3d-4e6a-9c8b-7d2e5f4a3b1c" -SkipFeatureDeployment
```

---

## 9. Troubleshooting

### Build Fails with Memory Error

```bash
export NODE_OPTIONS="--max-old-space-size=4096"
npm run build
```

### "Cannot find module" Errors

```bash
rm -rf node_modules package-lock.json
npm install
```

### Web Part Not Loading

1. Check browser console for errors
2. Verify API permissions approved
3. Clear browser cache
4. Check SharePoint Admin Center for app status

---

## Related Documentation

- [Configuration and Environments](./06-configuration-and-environments.md)
- [Security and Compliance](./08-security-and-compliance.md)
