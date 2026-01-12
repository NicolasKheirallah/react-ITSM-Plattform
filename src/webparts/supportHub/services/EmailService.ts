export class EmailService {
    private static instance: EmailService;
    private constructor() { }
    public static getInstance(): EmailService {
        if (!EmailService.instance) {
            EmailService.instance = new EmailService();
        }
        return EmailService.instance;
    }
    public async sendEmail(to: string, subject: string, body: string): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 500));
    }
}
