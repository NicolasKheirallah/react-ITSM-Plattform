import * as React from "react";
import { Callout, Text, Stack, List, IconButton, Icon, DirectionalHint, DefaultButton, Separator, } from "@fluentui/react";
import { INotification, NotificationService, } from "../../services/NotificationService";
import { DateUtils } from "../../utils/DateUtils";
import strings from "SupportHubWebPartStrings";
import styles from "./NotificationCenter.module.scss";
export interface INotificationCenterProps {
    isOpen: boolean;
    target: HTMLElement | null;
    onDismiss: () => void;
}
export const NotificationCenter: React.FC<INotificationCenterProps> = ({ isOpen, target, onDismiss, }) => {
    const [notifications, setNotifications] = React.useState<INotification[]>([]);
    const loadNotifications = React.useCallback(() => {
        const service = NotificationService.getInstance();
        setNotifications([...service.getNotifications()]);
    }, []);
    React.useEffect(() => {
        if (isOpen) {
            loadNotifications();
            const service = NotificationService.getInstance();
            const unsubscribe = service.subscribe((notes) => {
                setNotifications([...notes]);
            });
            return unsubscribe;
        }
        return undefined;
    }, [isOpen, loadNotifications]);
    const handleClearAll = () => {
        NotificationService.getInstance().clearAll();
    };
    const handleMarkAsRead = (id: string) => {
        NotificationService.getInstance().markAsRead(id);
    };
    const handleMarkAllAsRead = () => {
        notifications.forEach((n) => {
            if (!n.read)
                NotificationService.getInstance().markAsRead(n.id);
        });
    };
    const onRenderCell = (item?: INotification) => {
        if (!item)
            return null;
        return (<div className={`${styles.notificationItem} ${item.read ? "" : styles.notificationItemUnread}`} onClick={() => handleMarkAsRead(item.id)}>
        {!item.read && <div className={styles.unreadIndicator}/>}
        <Stack>
          <Text variant="medium" className={item.read ? styles.messageRead : styles.messageUnread}>
            {item.message}
          </Text>
          <Text variant="xSmall" className={styles.timestamp}>
            {DateUtils.formatDate(item.timestamp.toISOString(), {
                relative: true,
            })}
          </Text>
        </Stack>
      </div>);
    };
    if (!isOpen)
        return null;
    const hasUnread = notifications.some((n) => !n.read);
    return (<Callout target={target} onDismiss={onDismiss} setInitialFocus directionalHint={DirectionalHint.bottomRightEdge} gapSpace={8} className={styles.callout}>
      <Stack>
        <Stack horizontal horizontalAlign="space-between" verticalAlign="center" className={styles.header}>
          <Text variant="large" className={styles.title}>
            {strings.NotificationsLabel}
          </Text>
          <Stack horizontal tokens={{ childrenGap: 8 }}>
            {hasUnread && (<DefaultButton text={strings.MarkAllAsReadLabel} onClick={handleMarkAllAsRead} className={styles.actionButton}/>)}
            <DefaultButton text={strings.ClearAllLabel} onClick={handleClearAll} disabled={notifications.length === 0} className={styles.actionButton}/>
          </Stack>
        </Stack>

        <div className={styles.listContainer}>
          {notifications.length === 0 ? (<div className={styles.emptyState}>
              <Icon iconName="Ringer" className={styles.emptyIcon}/>
              <Text variant="medium" className={styles.emptyText}>
                {strings.NotificationsEmpty}
              </Text>
            </div>) : (<List items={notifications} onRenderCell={onRenderCell}/>)}
        </div>
      </Stack>
    </Callout>);
};
