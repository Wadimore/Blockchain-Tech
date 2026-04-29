import { useEffect, useRef, useState } from "react";
import { getNotificationsModule, registerForPushNotifications } from "../services/notification";

export function useNotifications(navigation) {
  const [expoPushToken, setExpoPushToken] = useState(null);
  const [notification, setNotification] = useState(null);
  const notificationListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    const Notifications = getNotificationsModule();
    if (!Notifications) return;

    registerForPushNotifications().then(token => {
      if (token) setExpoPushToken(token);
    });

    notificationListener.current = Notifications.addNotificationReceivedListener(notif => {
      setNotification(notif);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (navigation && data?.screen) {
        navigation.navigate(data.screen, data.params ?? {});
      }
    });

    return () => {
      // ← Ganti dari Notifications.removeNotificationSubscription() ke .remove()
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [navigation]);

  return { expoPushToken, notification };
}
