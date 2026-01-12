import * as React from "react";
import { Stack, Icon, Text, IconButton } from "@fluentui/react";
import { NotificationService, INotification, } from "../../services/NotificationService";
import styles from "./NotificationContainer.module.scss";
export const NotificationContainer: React.FC = () => {
    const [notifications, setNotifications] = React.useState<INotification[]>([]);
    React.useEffect(() => {
        const service = NotificationService.getInstance();
        setNotifications(service.getNotifications().filter((n) => !n.read));
        const unsubscribe = service.subscribe((notes) => {
            const active = notes.filter((n) => !n.read);
            setNotifications([...active]);
            active.forEach((n) => {
                if (n.type === "success" || n.type === "info") {
                    setTimeout(() => {
                        service.markAsRead(n.id);
                    }, 5000);
                }
            });
        });
        return unsubscribe;
    }, []);
    const handleDismiss = (id: string) => {
        NotificationService.getInstance().markAsRead(id);
    };
    if (notifications.length === 0)
        return null;
    return (<div className={styles.container}>
      <Stack tokens={{ childrenGap: 8 }}>
        {notifications.map((n) => (<div key={n.id} className={`${styles.toast} ${getToastClass(n.type)}`}>
            <Icon iconName={getToastIcon(n.type)} className={styles.icon}/>
            <div className={styles.content}>
              <Text variant="medium" className={styles.message}>
                {n.message}
              </Text>
            </div>
            <IconButton iconProps={{ iconName: "Cancel" }} className={styles.closeBtn} onClick={() => handleDismiss(n.id)}/>
          </div>))}
      </Stack>
    </div>);
};
function getToastClass(type: string): string {
    switch (type) {
        case "error":
            return styles.toastError;
        case "warning":
            return styles.toastWarning;
        case "success":
            return styles.toastSuccess;
        default:
            return styles.toastInfo;
    }
}
function getToastIcon(type: string): string {
    switch (type) {
        case "error":
            return "ErrorBadge";
        case "warning":
            return "Warning";
        case "success":
            return "Completed";
        default:
            return "Info";
    }
}
