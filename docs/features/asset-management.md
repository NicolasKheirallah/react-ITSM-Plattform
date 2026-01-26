# Asset Management

## Overview

The Asset Management module provides comprehensive tracking and management of IT assets throughout their lifecycle—from procurement to retirement. It enables organizations to maintain an accurate inventory of hardware, software, and other IT assets, track assignments, monitor warranties, and optimize asset utilization.

## Key Features

### Asset Tracking
- **Comprehensive asset registry** for all IT equipment
- **Unique asset tagging** with barcode/QR code support
- **Asset categorization** (Hardware, Software, Mobile, Network)
- **Serial number tracking** and verification
- **Custom fields** for organization-specific data
- **Asset relationships** and dependencies
- **Asset history** and audit trail

### Lifecycle Management
- **Procurement tracking** from request to delivery
- **Deployment status** and location tracking
- **Assignment management** to users and locations
- **Transfer workflow** between users or locations
- **Maintenance scheduling** and tracking
- **Warranty management** with expiration alerts
- **Disposal/retirement** process and compliance

### Hardware Assets
- **Computers** (Desktop, Laptop, Tablet)
- **Mobile devices** (Phone, Tablet, Wearable)
- **Network equipment** (Router, Switch, Firewall)
- **Peripherals** (Monitor, Printer, Keyboard, Mouse)
- **Servers** and storage devices
- **Other equipment** (Projector, Dock, Adapter)

### Software Assets
- **License management** and compliance tracking
- **Software inventory** across all devices
- **Version tracking** and update management
- **Subscription management** (Microsoft 365, Adobe, etc.)
- **User assignments** and concurrent usage
- **Compliance reporting** for audits
- **Cost optimization** insights

### Financial Tracking
- **Purchase price** and acquisition date
- **Depreciation calculations** (straight-line, declining balance)
- **Total cost of ownership** (TCO) analysis
- **Budget allocation** and cost center tracking
- **Lease vs. buy** comparisons
- **Residual value** tracking
- **Cost per user** metrics

### Check-In/Check-Out
- **Asset reservation** system
- **Check-out workflow** with approval
- **Check-in process** with condition assessment
- **Overdue alerts** and reminders
- **Damage reporting** during return
- **Usage analytics** for pool assets
- **Mobile app support** for on-the-go management

## How to Use

### Adding a New Asset

1. Navigate to **ITAM > Assets**
2. Click **New Asset**
3. Select asset type (Hardware/Software)
4. Fill in required fields:
   - **Asset tag**: Unique identifier
   - **Category**: Laptop, Desktop, Software, etc.
   - **Manufacturer**: Dell, Apple, Microsoft, etc.
   - **Model**: Specific model number
   - **Serial number**: Device serial number
   - **Purchase date** and **Purchase price**
   - **Status**: In Stock, Deployed, Retired, etc.
5. Add optional details:
   - **Assigned to**: User or location
   - **Warranty information**
   - **Custom fields**
6. Upload supporting documents
7. Click **Save**

### Assigning Assets to Users

1. Open the asset record
2. Click **Assign**
3. Select user from directory
4. Set assignment date
5. Add assignment notes (optional)
6. Click **Assign Asset**
7. User receives notification email
8. Asset status updates to "Deployed"

### Tracking Asset Location

Assets can be tracked by:
- **User assignment**: John Smith (Sales)
- **Physical location**: Building A, Floor 3, Room 301
- **Department**: Marketing, IT, Finance
- **Cost center**: For financial reporting
- **Site**: For multi-site organizations

### Managing Software Licenses

1. Navigate to **ITAM > Software**
2. Add software asset with:
   - **Product name**
   - **Publisher**
   - **License key/Serial**
   - **Purchase date**
   - **Total licenses purchased**
   - **License type** (Per User, Per Device, Concurrent)
3. Assign licenses to users
4. Monitor license usage
5. Receive alerts when nearing limit
6. Track compliance status

### Check-Out Process (Pool Assets)

**For end users:**
1. Navigate to **ITAM > Available Assets**
2. Find desired asset (e.g., projector)
3. Click **Reserve** or **Check Out**
4. Select date range
5. Add purpose/notes
6. Submit request
7. Collect asset from IT

**For IT staff:**
1. Review check-out request
2. Approve or deny
3. Mark asset as checked out
4. Provide asset to user
5. Set expected return date
6. Send confirmation to user

### Check-In Process

1. User returns asset to IT
2. IT staff inspects condition
3. Note any damage or issues
4. Update asset condition
5. Mark as checked in
6. Asset becomes available again

## Configuration

### Asset Categories

Configure in **Settings > ITAM > Categories**:

```
Hardware
├── Computers
│   ├── Desktop
│   ├── Laptop
│   └── Tablet
├── Mobile Devices
│   ├── Smartphone
│   ├── Tablet
│   └── Wearable
├── Network Equipment
│   ├── Router
│   ├── Switch
│   ├── Firewall
│   └── Access Point
└── Peripherals
    ├── Monitor
    ├── Printer
    ├── Keyboard
    └── Mouse

Software
├── Operating System
├── Productivity Suite
├── Design Software
├── Development Tools
└── Security Software
```

### Asset Statuses

| Status | Description | Typical Use |
|--------|-------------|-------------|
| On Order | Purchased, awaiting delivery | New procurement |
| In Stock | Received, not yet deployed | Inventory |
| Deployed | Assigned to user/location | Active use |
| In Repair | Being serviced | Maintenance |
| Reserved | Held for specific purpose | Planning |
| Retired | End of life, removed from service | Disposal |
| Lost/Stolen | Missing asset | Security incident |
| Donated | Given to charity/recycling | Asset disposal |

### Warranty Tracking

Set warranty alerts at:
- 90 days before expiration (start planning replacement)
- 30 days before expiration (final warning)
- On expiration date

Configure in **Settings > ITAM > Warranty Alerts**

### Custom Fields

Add organization-specific fields:
- **Building/Floor/Room**: Detailed location
- **Asset owner**: Business unit owner
- **Project code**: For project tracking
- **Security classification**: Confidential, Public
- **Maintenance contract**: Service agreement reference
- **Replacement date**: Planned refresh
- **BIOS/Firmware version**: For compliance

## Asset Lifecycle Stages

### 1. Procurement
- Request approval
- Vendor selection
- Purchase order
- Delivery tracking
- Receipt confirmation

### 2. Deployment
- Asset tagging
- Configuration
- User assignment
- Documentation
- User training

### 3. Operations
- Regular updates
- Maintenance
- Support tickets
- Transfers
- Upgrades

### 4. Retirement
- Data wipe/destruction
- Decommissioning
- Disposal (recycle/donate/sell)
- Documentation
- Asset removal from inventory

## Reports and Analytics

### Asset Reports

1. **Asset Inventory Report**
   - Complete list of all assets
   - Filter by category, status, location
   - Export to Excel
   - Summary statistics

2. **Hardware by User Report**
   - Assets assigned to each user
   - Useful for audit purposes
   - Identify over/under-allocated users

3. **Software License Report**
   - License usage vs. purchased
   - Compliance status
   - Upcoming renewals
   - Cost per user

4. **Warranty Expiration Report**
   - Assets with expiring warranties
   - Grouped by timeframe (30/60/90 days)
   - Replacement recommendations

5. **Asset Depreciation Report**
   - Current book value
   - Depreciation schedule
   - Total asset value

6. **Check-Out History Report**
   - Pool asset utilization
   - Identify heavily-used assets
   - Overdue asset tracking

7. **Asset Movement Report**
   - Transfer history
   - Assignment changes
   - Location changes

### Key Metrics

- **Total asset value**: Current book value of all assets
- **Average age**: Age of asset fleet
- **Asset utilization**: % of assets deployed vs. in stock
- **Warranty coverage**: % of assets under warranty
- **Software compliance**: % license compliance
- **Cost per user**: Total IT asset cost / employee count
- **Refresh rate**: Asset replacement frequency

### Dashboards

**Executive Dashboard:**
- Total asset value
- Assets by category
- Warranty expiration alerts
- Budget utilization
- Key trends

**IT Manager Dashboard:**
- Assets by status
- Recent assignments
- Pending check-outs
- Software compliance
- Maintenance due

**Helpdesk Dashboard:**
- Assets per user
- Recent asset tickets
- Available pool assets
- Overdue returns

## Integration

### Related Modules

- **[Incident Management](./incident-management.md)**: Link assets to support tickets
- **[Change Management](./change-management.md)**: Track asset changes
- **[Service Catalog](./service-catalog.md)**: Request new equipment
- **[Knowledge Base](./knowledge-base.md)**: Asset setup guides

### External Systems

**Active Directory/Azure AD:**
- Automatic user sync
- Computer object tracking
- Group membership for asset eligibility

**Microsoft Intune:**
- Device inventory sync
- Compliance status
- Application inventory
- Security posture

**Microsoft Endpoint Manager:**
- Hardware inventory
- Software inventory
- Update status
- Remote actions

**Procurement Systems:**
- Purchase order import
- Vendor information
- Cost tracking

**Financial Systems:**
- Depreciation schedules
- Cost center allocation
- Budget tracking

## Best Practices

### For IT Asset Managers

1. **Tag everything**: Use physical asset tags (barcode/QR)
2. **Conduct audits**: Quarterly physical inventory checks
3. **Document thoroughly**: Keep detailed records
4. **Track warranties**: Never miss warranty coverage
5. **Plan refresh cycles**: 3-5 years for computers
6. **Monitor licenses**: Stay compliant, avoid waste
7. **Secure data**: Wipe before disposal
8. **Budget proactively**: Use reports for planning

### For End Users

1. **Report issues**: Submit tickets for asset problems
2. **Keep assigned assets**: Don't swap with colleagues
3. **Return on exit**: Process when leaving company
4. **Report damage**: Immediately notify IT
5. **Protect equipment**: Use cases, handle carefully
6. **Return borrowed assets**: Check-in on time
7. **Update location**: If you move, notify IT

### For Administrators

1. **Automate discovery**: Use agent-based inventory
2. **Set up workflows**: Approval for high-value assets
3. **Define policies**: Clear ownership and responsibilities
4. **Regular cleanup**: Archive old/retired assets
5. **Train users**: Asset management processes
6. **Review metrics**: Monthly performance reviews
7. **Maintain accuracy**: Data quality is critical

## Security and Compliance

### Data Protection

- **Secure disposal**: NIST 800-88 compliant data wiping
- **Chain of custody**: Track asset history
- **Access controls**: Role-based permissions
- **Audit logging**: All changes tracked
- **Encryption**: For sensitive asset data

### Compliance Requirements

**ITIL Compliance:**
- Configuration Management Database (CMDB)
- Change management integration
- Service asset lifecycle management

**Financial Compliance:**
- Capitalization thresholds
- Depreciation schedules
- Audit trails
- Asset verification

**Security Compliance:**
- Asset inventory for security assessments
- Vulnerability management integration
- Incident response (lost/stolen devices)
- Data protection compliance

## Troubleshooting

### Common Issues

**Asset not found in search**
- Check status filters
- Verify asset exists
- Check permissions
- Review spelling

**Cannot assign asset to user**
- Verify user exists in directory
- Check asset status (must be "In Stock")
- Ensure user permissions
- Check for duplicate assignments

**Software license showing overcompliance**
- Verify assigned licenses
- Check for duplicates
- Review uninstallation tracking
- Audit license keys

**Barcode not scanning**
- Check barcode quality
- Use supported scanner
- Update barcode reader app
- Manual entry as backup

## Mobile App Features

The ITAM mobile app provides:
- **Quick asset lookup**: Scan barcode
- **Check-out/check-in**: On-the-go processing
- **Asset details**: View full record
- **Photo capture**: Document condition
- **Signature capture**: For transfers
- **Offline mode**: Work without connectivity
- **Location services**: Auto-populate location

## Getting Started

### Initial Setup Checklist

1. **Configure categories**: Set up asset types
2. **Define statuses**: Customize lifecycle stages
3. **Set up locations**: Buildings, floors, rooms
4. **Create custom fields**: Organization-specific
5. **Define approval workflows**: For high-value assets
6. **Set depreciation rules**: Per asset category
7. **Configure notifications**: Warranty, compliance alerts
8. **Import existing assets**: Bulk upload
9. **Print asset tags**: Create labels
10. **Train staff**: IT and end users

### Quick Win: First Asset

1. Add your first asset (e.g., your laptop)
2. Assign it to yourself
3. Add warranty information
4. Take a photo
5. Review the asset record
6. Try searching for it
7. Generate a simple report

Congratulations! You're now using ITAM.

## Support

For questions about Asset Management:
- Review [ITAM FAQ](../faq.md#asset-management)
- Watch [tutorial videos](../tutorials/)
- Check the [quick reference guide](../guides/itam-quick-reference.md)
- Visit the [GitHub repository](https://github.com/NicolasKheirallah/react-ITSM-Plattform)
- Contact your IT Asset Manager
