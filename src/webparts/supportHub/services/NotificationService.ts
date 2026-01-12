export interface INotification {
    id: string;
    message: string;
    type: "info" | "success" | "warning" | "error";
    timestamp: Date;
    read: boolean;
}
const MAX_NOTIFICATIONS = 100;
const AUTO_EXPIRY_MS = 24 * 60 * 60 * 1000;
export class NotificationService {
    private static instance: NotificationService;
    private notifications: INotification[] = [];
    private listeners: ((notifications: INotification[]) => void)[] = [];
    private cleanupInterval: ReturnType<typeof setInterval> | null = null;
    private constructor() {
        this.startCleanupInterval();
    }
    public static getInstance(): NotificationService {
        if (!NotificationService.instance) {
            NotificationService.instance = new NotificationService();
        }
        return NotificationService.instance;
    }
    public notify(message: string, type: "info" | "success" | "warning" | "error" = "info"): void {
        const notification: INotification = {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            message,
            type,
            timestamp: new Date(),
            read: false,
        };
        this.notifications = [notification, ...this.notifications].slice(0, MAX_NOTIFICATIONS);
        this.notifyListeners();
    }
    public getNotifications(): INotification[] {
        return this.notifications;
    }
    public getUnreadCount(): number {
        return this.notifications.filter((n) => !n.read).length;
    }
    public markAsRead(id: string): void {
        const idx = this.notifications.findIndex((n) => n.id === id);
        if (idx !== -1) {
            this.notifications[idx] = { ...this.notifications[idx], read: true };
            this.notifyListeners();
        }
    }
    public markAllAsRead(): void {
        let changed = false;
        this.notifications = this.notifications.map((n) => {
            if (!n.read) {
                changed = true;
                return { ...n, read: true };
            }
            return n;
        });
        if (changed) {
            this.notifyListeners();
        }
    }
    public clearAll(): void {
        this.notifications = [];
        this.notifyListeners();
    }
    public clearRead(): void {
        const prevLength = this.notifications.length;
        this.notifications = this.notifications.filter((n) => !n.read);
        if (this.notifications.length !== prevLength) {
            this.notifyListeners();
        }
    }
    public subscribe(listener: (notifications: INotification[]) => void): () => void {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter((l) => l !== listener);
        };
    }
    public dispose(): void {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }
        this.listeners = [];
        this.notifications = [];
    }
    private startCleanupInterval(): void {
        this.cleanupInterval = setInterval(() => {
            this.cleanupExpiredNotifications();
        }, 60 * 60 * 1000);
    }
    private cleanupExpiredNotifications(): void {
        const now = Date.now();
        const prevLength = this.notifications.length;
        this.notifications = this.notifications.filter((n) => {
            const age = now - n.timestamp.getTime();
            return age < AUTO_EXPIRY_MS;
        });
        if (this.notifications.length !== prevLength) {
            this.notifyListeners();
        }
    }
    private notifyListeners(): void {
        const notificationsCopy = [...this.notifications];
        this.listeners.forEach((l) => l(notificationsCopy));
    }
}
