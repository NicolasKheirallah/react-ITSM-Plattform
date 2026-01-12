import { IIncidentTemplate, ICreateTemplateRequest, ICreateTicketRequest, TicketType, TicketPriority, IUserReference } from '../data/models';
import { Logger } from '../utils/Logger';
import * as strings from 'SupportHubWebPartStrings';
import { IDataProvider } from '../data/providers';
export const DEFAULT_TEMPLATES: Omit<IIncidentTemplate, 'id' | 'createdBy' | 'createdOn' | 'modifiedBy' | 'modifiedOn'>[] = [
    {
        name: 'Workstation Problem',
        description: 'Hardware or software issue with computer, laptop, or workstation',
        category: 'Hardware',
        subcategory: 'Workstation',
        priority: TicketPriority.Medium,
        subjectTemplate: '[Hardware] Workstation Issue - ',
        descriptionTemplate: `**Issue Description:**
[Describe the problem you're experiencing]

**Device Details:**
- Computer Name: 
- Operating System: 
- Location: 

**When did the issue start?**
[Date/Time]

**Error Messages (if any):**
[Copy any error messages here]`,
        iconName: 'ThisPC',
        color: '#0078d4',
        isActive: true,
        sortOrder: 1,
        usageCount: 0,
        tags: ['hardware', 'workstation', 'computer', 'laptop']
    },
    {
        name: 'Email Issue',
        description: 'Problems with Outlook, email delivery, or mail flow',
        category: 'Software',
        subcategory: 'Email',
        priority: TicketPriority.High,
        subjectTemplate: '[Email] Issue - ',
        descriptionTemplate: `**Email Problem:**
[Describe the email issue]

**Affected Account:**
- Email Address: 
- Mailbox Type: (User/Shared/Distribution)

**Issue Type:**
[ ] Cannot send emails
[ ] Cannot receive emails
[ ] Cannot access mailbox
[ ] Missing emails
[ ] Other: 

**Error Messages:**
[Copy any error messages here]`,
        iconName: 'Mail',
        color: '#d13438',
        isActive: true,
        sortOrder: 2,
        usageCount: 0,
        tags: ['email', 'outlook', 'exchange', 'mail']
    },
    {
        name: 'Password Reset',
        description: 'Account lockout or password reset request',
        category: 'Access',
        subcategory: 'Account',
        priority: TicketPriority.High,
        subjectTemplate: 'Password Reset Required - ',
        descriptionTemplate: `**Account Issue:**
[ ] Forgotten password
[ ] Account locked out
[ ] MFA reset required
[ ] Account expired

**Account Details:**
- Username: 
- Employee ID: 
- Manager: 

**Identity Verification:**
I confirm this request is for my own account: [ ] Yes`,
        iconName: 'Lock',
        color: '#5c2d91',
        isActive: true,
        sortOrder: 3,
        usageCount: 0,
        tags: ['password', 'account', 'lockout', 'reset', 'mfa']
    },
    {
        name: 'Network Connectivity',
        description: 'Network, VPN, or internet connection issues',
        category: 'Network',
        subcategory: 'Connectivity',
        priority: TicketPriority.High,
        subjectTemplate: '[Network] Connectivity Issue - ',
        descriptionTemplate: `**Network Issue:**
[ ] No network connection
[ ] VPN not connecting
[ ] Slow network performance
[ ] Cannot access internal resources
[ ] WiFi issues

**Connection Type:**
[ ] Wired (Ethernet)
[ ] Wireless (WiFi)
[ ] VPN

**Location:**
- Building: 
- Floor: 
- Room/Desk: 

**Affected Devices:**
[List devices experiencing the issue]`,
        iconName: 'NetworkTower',
        color: '#107c10',
        isActive: true,
        sortOrder: 4,
        usageCount: 0,
        tags: ['network', 'connectivity', 'vpn', 'internet', 'wifi']
    },
    {
        name: 'Printer Issue',
        description: 'Printing problems or printer setup requests',
        category: 'Hardware',
        subcategory: 'Printer',
        priority: TicketPriority.Low,
        subjectTemplate: '[Printer] Issue - ',
        descriptionTemplate: `**Printer Issue:**
[ ] Cannot print
[ ] Printer not found
[ ] Print quality issue
[ ] Paper jam
[ ] Need printer installed

**Printer Details:**
- Printer Name: 
- Location: 
- 

**Error Messages:**
[Copy any error messages here]`,
        iconName: 'Print',
        color: '#6b6b6b',
        isActive: true,
        sortOrder: 5,
        usageCount: 0,
        tags: ['printer', 'printing', 'output']
    },
    {
        name: 'Software Installation',
        description: 'Request to install or update software',
        category: 'Software',
        subcategory: 'Installation',
        priority: TicketPriority.Low,
        subjectTemplate: 'Software Request - ',
        descriptionTemplate: `**Software Requested:**
- Application Name: 
- Version (if specific): 

**Business Justification:**
[Why do you need this software?]

**Approval:**
- Manager Approval: [ ] Obtained / [ ] Pending
- Manager Name: 

**Device for Installation:**
- Computer Name: `,
        iconName: 'AppIconDefault',
        color: '#0078d4',
        isActive: true,
        sortOrder: 6,
        usageCount: 0,
        tags: ['software', 'installation', 'application', 'install']
    },
    {
        name: 'Microsoft Teams Issue',
        description: 'Problems with Teams calls, chat, or meetings',
        category: 'Software',
        subcategory: 'Collaboration',
        priority: TicketPriority.High,
        subjectTemplate: '[Teams] Issue - ',
        descriptionTemplate: `**Teams Issue:**
[ ] Cannot join meetings
[ ] Audio/Video not working
[ ] Cannot send/receive messages
[ ] Teams not starting
[ ] Screen sharing issues
[ ] Calendar/Outlook integration

**Error Messages:**
[Copy any error messages here]

**Device:**
- Using: [ ] Desktop App / [ ] Web / [ ] Mobile
- Operating System: `,
        iconName: 'TeamsLogo',
        color: '#464eb8',
        isActive: true,
        sortOrder: 7,
        usageCount: 0,
        tags: ['teams', 'meeting', 'video', 'collaboration', 'chat']
    },
    {
        name: 'Access Request',
        description: 'Request access to systems, folders, or applications',
        category: 'Access',
        subcategory: 'Permissions',
        priority: TicketPriority.Medium,
        subjectTemplate: 'Access Request - ',
        descriptionTemplate: `**Access Required:**
- System/Application: 
- Specific Resource (folder, site, etc.): 

**Access Level Needed:**
[ ] Read Only
[ ] Edit/Contribute
[ ] Full Control
[ ] Other: 

**Business Justification:**
[Why do you need this access?]

**Approval:**
- Resource Owner: 
- Manager Approval: [ ] Obtained`,
        iconName: 'Permissions',
        color: '#038387',
        isActive: true,
        sortOrder: 8,
        usageCount: 0,
        tags: ['access', 'permissions', 'folder', 'share', 'sharepoint']
    }
];
export class IncidentTemplateService {
    private static instance: IncidentTemplateService;
    private templates: IIncidentTemplate[] = [];
    private isLoaded: boolean = false;
    private dataProvider: IDataProvider | undefined;
    private constructor() { }
    public static getInstance(): IncidentTemplateService {
        if (!IncidentTemplateService.instance) {
            IncidentTemplateService.instance = new IncidentTemplateService();
        }
        return IncidentTemplateService.instance;
    }
    public initialize(dataProvider: IDataProvider) {
        this.dataProvider = dataProvider;
    }
    public async getTemplates(): Promise<IIncidentTemplate[]> {
        if (!this.isLoaded) {
            await this.loadTemplates();
        }
        return this.templates.filter(t => t.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
    }
    public async getAllTemplates(): Promise<IIncidentTemplate[]> {
        if (!this.isLoaded) {
            await this.loadTemplates();
        }
        return [...this.templates].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    public async getTemplateById(id: string): Promise<IIncidentTemplate | undefined> {
        if (!this.isLoaded) {
            await this.loadTemplates();
        }
        return this.templates.find(t => t.id === id);
    }
    public async searchTemplates(query: string): Promise<IIncidentTemplate[]> {
        const templates = await this.getTemplates();
        const lowerQuery = query.toLowerCase();
        return templates.filter(t => t.name.toLowerCase().includes(lowerQuery) ||
            t.description.toLowerCase().includes(lowerQuery) ||
            t.category.toLowerCase().includes(lowerQuery) ||
            t.tags?.some(tag => tag.toLowerCase().includes(lowerQuery)));
    }
    public applyTemplate(template: IIncidentTemplate): ICreateTicketRequest {
        this.incrementUsageCount(template.id).catch(err => Logger.warn(strings.TemplateIncrementUsageFailed, err));
        return {
            type: TicketType.Incident,
            subject: template.subjectTemplate,
            description: template.descriptionTemplate,
            priority: template.priority,
            category: template.category,
            subcategory: template.subcategory,
            assignmentGroupId: template.defaultAssignmentGroupId,
            templateId: template.id
        };
    }
    public async createTemplate(request: ICreateTemplateRequest): Promise<IIncidentTemplate> {
        const template: IIncidentTemplate = {
            id: `template-${Date.now()}`,
            name: request.name,
            description: request.description,
            category: request.category,
            subcategory: request.subcategory,
            priority: request.priority,
            defaultAssignmentGroupId: request.defaultAssignmentGroupId,
            subjectTemplate: request.subjectTemplate,
            descriptionTemplate: request.descriptionTemplate,
            tags: request.tags,
            iconName: request.iconName || 'QuickNote',
            color: request.color,
            isActive: true,
            sortOrder: this.templates.length + 1,
            usageCount: 0,
            createdBy: { id: 'system', displayName: 'System', email: 'system@localhost' },
            createdOn: new Date().toISOString(),
            modifiedBy: { id: 'system', displayName: 'System', email: 'system@localhost' },
            modifiedOn: new Date().toISOString()
        };
        this.templates.push(template);
        Logger.info(`${strings.TemplateCreated}${template.name}`);
        return template;
    }
    public async updateTemplate(id: string, updates: Partial<IIncidentTemplate>): Promise<IIncidentTemplate | undefined> {
        const index = this.templates.findIndex(t => t.id === id);
        if (index === -1) {
            return undefined;
        }
        this.templates[index] = {
            ...this.templates[index],
            ...updates,
            modifiedOn: new Date().toISOString()
        };
        Logger.info(`${strings.TemplateUpdated}${this.templates[index].name}`);
        return this.templates[index];
    }
    public async deleteTemplate(id: string): Promise<boolean> {
        const template = this.templates.find(t => t.id === id);
        if (!template) {
            return false;
        }
        template.isActive = false;
        Logger.info(`${strings.TemplateDeleted}${template.name}`);
        return true;
    }
    public async getPopularTemplates(limit: number = 5): Promise<IIncidentTemplate[]> {
        const templates = await this.getTemplates();
        return templates
            .sort((a, b) => b.usageCount - a.usageCount)
            .slice(0, limit);
    }
    private async loadTemplates(): Promise<void> {
        try {
            this.templates = DEFAULT_TEMPLATES.map((t, index) => ({
                ...t,
                id: `default-template-${index + 1}`,
                createdBy: { id: 'system', displayName: 'System', email: 'system@localhost' } as IUserReference,
                createdOn: new Date().toISOString(),
                modifiedBy: { id: 'system', displayName: 'System', email: 'system@localhost' } as IUserReference,
                modifiedOn: new Date().toISOString()
            }));
            this.isLoaded = true;
            Logger.info(strings.TemplateLoadedCount.replace('{0}', this.templates.length.toString()));
        }
        catch (error) {
            Logger.error(strings.TemplateLoadFailed, error);
            throw error;
        }
    }
    private async incrementUsageCount(templateId: string): Promise<void> {
        const template = this.templates.find(t => t.id === templateId);
        if (template) {
            template.usageCount++;
        }
    }
    public async refresh(): Promise<void> {
        this.isLoaded = false;
        await this.loadTemplates();
    }
}
export default IncidentTemplateService;
