# AI Assistant

## Overview

The AI Assistant module leverages Microsoft Copilot Studio and Azure OpenAI to provide intelligent assistance throughout the IT service management experience. It offers conversational support, automated ticket triage, smart suggestions, and natural language interactions to improve efficiency for both end users and support agents.

## Key Features

### Conversational Interface
- **Natural language queries**: Ask questions in plain English
- **Context-aware responses**: Understands conversation history
- **Multi-turn conversations**: Follow-up questions supported
- **Rich responses**: Text, links, images, and code snippets
- **Voice input support**: Speak your questions (browser support required)
- **Multi-language support**: Automatic language detection

### Ticket Assistance
- **Ticket creation helper**: Guide users through ticket creation
- **Field suggestions**: Auto-populate fields based on description
- **Category recommendation**: AI-powered categorization
- **Priority assessment**: Intelligent priority suggestions
- **Solution suggestions**: Search Knowledge Base for answers
- **Similar ticket matching**: Find related tickets and resolutions

### Automated Triage
- **Intelligent routing**: Route tickets to appropriate teams
- **Sentiment analysis**: Detect urgency and frustration
- **Keyword extraction**: Identify key terms and tags
- **Risk assessment**: Evaluate change risk automatically
- **Impact analysis**: Assess potential business impact
- **Escalation prediction**: Predict tickets likely to escalate

### Knowledge Base Integration
- **Semantic search**: Find relevant articles by meaning, not just keywords
- **Answer synthesis**: Combine multiple articles into coherent answer
- **Citation links**: References to source articles
- **Confidence scoring**: How certain AI is about the answer
- **Fallback options**: Suggest creating ticket if no good answer
- **Article suggestions**: Recommend reading related content

### Agent Copilot
- **Response drafting**: Generate reply suggestions for agents
- **Resolution recommendations**: Suggest solutions based on history
- **Next-best-action**: Guide agents through workflow
- **Knowledge discovery**: Find relevant internal documentation
- **Escalation guidance**: When and how to escalate
- **Customer insights**: Sentiment and satisfaction predictions

### Proactive Assistance
- **Guided workflows**: Step-by-step help for common tasks
- **Form validation**: Real-time help with required fields
- **Error prevention**: Warn about potential issues
- **Best practices**: Suggestions for better descriptions
- **Attachment reminders**: Prompt to add screenshots
- **Follow-up prompts**: Remind users to check status

## How to Use

### For End Users

**Starting a Conversation:**
1. Click the **Chat icon** in the bottom-right corner
2. Type your question
3. Review the response
4. Ask follow-up questions as needed

**Example Interactions:**

**Finding Information:**
```
User: "How do I reset my password?"
Copilot: "I found this helpful article: 'Password Reset Guide'
[Link to KB article]

Would you like me to walk you through the steps, or would
you prefer to create a support ticket?"
```

**Creating a Ticket:**
```
User: "My email isn't working"
Copilot: "I can help you create a ticket. Let me ask a few questions:

1. What error message do you see?
2. When did this start?
3. Can you access email on your phone?

Or I can search for solutions in our Knowledge Base first.
What would you prefer?"
```

**Getting Status:**
```
User: "What's the status of my ticket?"
Copilot: "You have 2 open tickets:

1. INC-00123: Email access issue
   Status: In Progress
   Assigned to: John from IT
   Last update: 2 hours ago

2. REQ-00456: New laptop request
   Status: Pending Approval
   Next step: Manager approval

Would you like more details on either ticket?"
```

### For Support Agents

**Activating Agent Copilot:**
1. Open a ticket
2. Click **Copilot** button in the toolbar
3. View suggestions panel on the right
4. Use suggestions or ask questions

**Getting Resolution Suggestions:**
```
Agent action: Opens ticket about printer not working
Copilot suggestions:
✓ Similar tickets: 15 resolved with "Restart print spooler"
✓ Knowledge Base: "Troubleshooting Printer Issues"
✓ Suggested resolution: Step-by-step printer troubleshooting
✓ Average resolution time: 12 minutes
```

**Drafting Responses:**
```
Agent: "Draft a response asking user for more information"
Copilot generates:
"Hi [User],

Thank you for contacting IT support. To help resolve your
printer issue, could you please provide:

1. The exact error message you're seeing
2. The printer name/location
3. Whether this affects printing from all applications

I'll investigate further once I have this information.

Best regards,
[Your Name]"
```

**Getting Escalation Guidance:**
```
Ticket: High complexity, multiple failed resolution attempts
Copilot alert: "⚠️ This ticket may require escalation:
- 3 failed resolution attempts
- User sentiment: Frustrated
- SLA: 2 hours remaining
- Similar tickets: Usually escalated to Level 2

Recommended action: Escalate to senior support with context."
```

## Configuration

### Enabling AI Assistant

1. Navigate to **Settings > Integrations > AI Assistant**
2. Click **Enable Copilot Studio**
3. Connect Microsoft 365 account
4. Select Copilot environment
5. Grant necessary permissions:
   - Read SharePoint lists (tickets, KB)
   - Send emails (notifications)
   - Access user profiles
6. Configure settings:
   - **Response style**: Formal, Casual, Technical
   - **Response length**: Concise, Balanced, Detailed
   - **Confidence threshold**: Minimum confidence to display answer
   - **Fallback behavior**: What to do if no good answer
7. Test the connection
8. Click **Save**

### Copilot Studio Configuration

**Connecting Data Sources:**
1. Open Copilot Studio portal
2. Select your copilot
3. Add data sources:
   - SharePoint: Tickets list
   - SharePoint: Knowledge Base
   - SharePoint: Assets
   - Azure AD: User directory
4. Configure permissions
5. Set refresh schedule (hourly recommended)

**Creating Custom Topics:**

Topics are conversation flows for specific scenarios.

**Example: Password Reset Topic**
```
Trigger phrases:
- "reset password"
- "forgot password"
- "can't log in"
- "password not working"

Questions:
1. "What is your username?"
2. "Can you access your phone for verification?"

Actions:
- Search KB for password reset article
- If user needs help: Create ticket automatically
- If user can self-service: Send reset link

Success message:
"Password reset instructions sent to your email.
If you need further help, ticket INC-{TicketID} has been created."
```

**Example: Software Request Topic**
```
Trigger phrases:
- "need software"
- "install application"
- "request program"

Questions:
1. "What software do you need?"
2. "What is your business justification?"
3. "Is this urgent?"

Actions:
- Check if software is in catalog
- Verify user eligibility
- Create service request
- Route to appropriate approver

Confirmation:
"Request REQ-{RequestID} created for {Software}.
Estimated approval time: 1-2 business days."
```

### Fine-Tuning Responses

**Tone and Style:**
- **Professional**: For customer-facing interactions
- **Technical**: For IT staff and power users
- **Friendly**: For internal casual communications

**Response Templates:**
Configure in **Settings > AI Assistant > Templates**:
- Greeting messages
- Ticket creation confirmations
- Escalation notifications
- Closure messages
- Error responses

**Confidence Thresholds:**
- **High (>80%)**: Display answer confidently
- **Medium (50-80%)**: Show answer with disclaimer
- **Low (<50%)**: Don't show, suggest ticket creation

## AI Features in Detail

### Semantic Search

Unlike keyword matching, semantic search understands meaning:

**Traditional search:**
- Query: "computer won't start"
- Matches: Articles containing exact words "computer", "won't", "start"

**Semantic search:**
- Query: "computer won't start"
- Matches: Articles about:
  - Boot failures
  - Black screen issues
  - Power button not responding
  - Startup repair procedures
  - Even if they don't contain exact phrase

### Sentiment Analysis

AI analyzes ticket text to detect:
- **Positive**: Satisfied, thankful, complimentary
- **Neutral**: Factual, descriptive, informational
- **Negative**: Frustrated, angry, urgent
- **Critical**: Escalated language, threats, legal

**Actions based on sentiment:**
- Negative → Increase priority, notify manager
- Critical → Immediate escalation, executive alert
- Positive → Track for satisfaction metrics

### Auto-Categorization

**How it works:**
1. User enters ticket description
2. AI analyzes text:
   - Keywords (printer, email, password)
   - Context (can't access, not working, error)
   - Entities (software names, device types)
3. Suggests category with confidence:
   - Hardware > Printers (85% confidence)
   - Software > Email (92% confidence)
4. User can accept or change

**Continuous learning:**
- When agents change category, AI learns
- Model improves over time
- Regular retraining based on new data

### Risk Assessment (Changes)

For change requests, AI evaluates:

**Technical Risk Factors:**
- System criticality
- Number of affected systems
- Complexity of change
- Past failure rate
- Dependencies

**Business Risk Factors:**
- User impact (number of affected users)
- Time of change (business hours vs. maintenance window)
- Revenue impact
- Compliance implications

**Risk Score Output:**
```
Overall Risk: MEDIUM (65/100)

Breakdown:
- Technical complexity: Medium (servers involved)
- Business impact: Low (only 5 users affected)
- Timing: Medium (during business hours)
- Historical data: 3 similar changes, 1 failed

Recommendation: Schedule for maintenance window
Required approvals: Manager + CAB review
```

### Smart Routing

AI determines best assignee based on:

**Agent Skills:**
- Technical expertise (networking, email, hardware)
- Software knowledge (Office 365, Adobe, etc.)
- Language capabilities

**Current Workload:**
- Open tickets count
- Average resolution time
- SLA pressure

**Historical Performance:**
- Success rate with similar tickets
- Average resolution time
- User satisfaction ratings
- Specialization areas

**Business Rules:**
- Team assignments
- On-call schedules
- Priority handling
- Location preferences

## Copilot Studio Features

### Conversational Topics

Pre-built topics included:
1. **Password Reset**: Guide through self-service
2. **Software Requests**: Automated request creation
3. **Ticket Status**: Check open tickets
4. **Knowledge Search**: Find KB articles
5. **Asset Information**: Look up assigned assets
6. **IT Hours**: Service desk availability
7. **Common Issues**: FAQs with quick answers
8. **Escalation**: When to escalate, how to escalate

### Custom Actions

Create custom actions using Power Automate:

**Example: Create Ticket Action**
- Input: Description, Category, Priority
- Process:
  - Validate input
  - Create SharePoint item
  - Generate ticket number
  - Send confirmation email
- Output: Ticket ID, Expected response time

**Example: Check Warranty Action**
- Input: Asset tag or serial number
- Process:
  - Search asset database
  - Check warranty end date
  - Calculate remaining days
- Output: Warranty status, Expiration date

### Generative Answers

Copilot can generate answers from your data:
- No need to create topics for every question
- AI synthesizes answer from Knowledge Base
- Cites sources automatically
- Works for unexpected questions

**Enable Generative Answers:**
1. Copilot Studio > Settings
2. Enable "Generative answers"
3. Select data sources
4. Set content moderation level
5. Configure citations

### Analytics

Track Copilot performance:
- **Total conversations**: Volume of usage
- **Resolution rate**: % solved without ticket
- **Topic trigger rate**: Most used topics
- **Escalation rate**: % requiring human help
- **User satisfaction**: Ratings after conversation
- **Containment rate**: Self-service success

## Best Practices

### For End Users

1. **Be specific**: Detailed questions get better answers
2. **Use natural language**: No need for keywords
3. **Provide context**: Error messages, screenshots help
4. **Try self-service first**: Check Copilot before creating ticket
5. **Rate responses**: Help improve AI accuracy
6. **Follow-up questions**: Clarify if needed

### For Support Agents

1. **Review suggestions**: Don't ignore AI recommendations
2. **Provide feedback**: Mark suggestions as helpful/not helpful
3. **Update Knowledge Base**: If AI suggests wrong article
4. **Verify before sending**: Always review AI-generated responses
5. **Report issues**: If AI consistently wrong about something
6. **Use as assistant**: Not replacement for judgment

### For Administrators

1. **Monitor usage**: Track adoption and effectiveness
2. **Curate Knowledge Base**: High-quality content = better AI
3. **Train staff**: Educate on AI capabilities
4. **Review analytics**: Identify improvement opportunities
5. **Update topics**: Refine based on real conversations
6. **Test regularly**: Verify AI responses are accurate
7. **Maintain data sources**: Keep content fresh and relevant

## Privacy and Security

### Data Protection

- **Data processing**: Within Microsoft 365 tenant
- **No external APIs**: Unless explicitly configured
- **Compliance**: GDPR, SOC 2, ISO 27001
- **Audit logs**: All interactions logged
- **Data residency**: Honors tenant location

### Access Control

- **User authentication**: Azure AD required
- **Permission inheritance**: Respects SharePoint permissions
- **Row-level security**: Users only see authorized data
- **Admin controls**: Disable for specific users/groups

### Responsible AI

- **Content moderation**: Filters inappropriate content
- **Bias mitigation**: Regular fairness assessments
- **Transparency**: AI indicates when it's unsure
- **Human oversight**: Critical actions require human approval
- **Feedback loops**: Continuous improvement from user input

## Troubleshooting

### Common Issues

**Copilot not responding:**
- Check internet connection
- Verify Copilot Studio is connected
- Review service health dashboard
- Check user permissions

**Incorrect answers:**
- Review Knowledge Base content
- Check data source connections
- Verify articles are published (not draft)
- Update fine-tuning based on feedback

**Slow responses:**
- Check data source size (may need optimization)
- Review network latency
- Consider caching frequently asked questions
- Check Microsoft service status

**Can't create tickets via Copilot:**
- Verify permissions to create items
- Check Power Automate flow is enabled
- Review error logs
- Test flow manually

## Integration

### Supported Channels

- **Web interface**: Built into Support Hub
- **Microsoft Teams**: Teams app integration
- **Mobile**: Responsive web interface
- **Email**: Email-to-Copilot (experimental)
- **SharePoint**: Embedded in SP pages

### API Access

For custom integrations:
```http
POST /api/copilot/chat
Authorization: Bearer {token}
Content-Type: application/json

{
  "message": "How do I reset my password?",
  "conversationId": "abc-123",
  "userId": "user@company.com"
}
```

Response:
```json
{
  "response": "I found this article...",
  "suggestions": ["Create ticket", "View more articles"],
  "confidence": 0.89,
  "sources": [
    {
      "title": "Password Reset Guide",
      "url": "https://..."
    }
  ]
}
```

## Roadmap

**Coming Soon:**
- **Voice conversations**: Full voice interface
- **Proactive suggestions**: AI initiates helpful conversations
- **Deeper integrations**: Intune, Azure Monitor
- **Custom models**: Train on your specific data
- **Predictive analytics**: Forecast ticket volume, identify trends

## Getting Started

### Quick Start Guide

1. **Enable AI Assistant** in Settings
2. **Test basic queries** yourself
3. **Review Knowledge Base**: Ensure content quality
4. **Configure 2-3 custom topics**: Most common scenarios
5. **Soft launch**: Pilot with small group
6. **Gather feedback**: Survey pilot users
7. **Refine and iterate**: Adjust based on feedback
8. **Full rollout**: Enable for all users
9. **Monitor metrics**: Track adoption and satisfaction
10. **Continuous improvement**: Regular updates based on usage

### Training Resources

- [Copilot Studio documentation](https://learn.microsoft.com/en-us/microsoft-copilot-studio/)
- [Video: Introduction to AI Assistant](../tutorials/)
- [Best practices guide](../guides/ai-assistant-best-practices.md)
- [FAQ](../faq.md#ai-assistant)

## Related Features

- **[Knowledge Base](./knowledge-base.md)**: AI-powered search and recommendations
- **[Automation](./automation.md)**: AI-driven automated triage
- **[Incident Management](./incident-management.md)**: AI assistant for ticket creation
- **[Change Management](./change-management.md)**: Risk assessment automation

## Support

For questions about AI Assistant:
- Review [AI Assistant FAQ](../faq.md#ai-assistant)
- Check [Copilot Studio documentation](https://learn.microsoft.com/en-us/microsoft-copilot-studio/)
- Visit the [GitHub repository](https://github.com/NicolasKheirallah/react-ITSM-Plattform)
- Contact your Copilot administrator
