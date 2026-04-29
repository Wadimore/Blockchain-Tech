import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

const isExpoGo =
  Constants.appOwnership === "expo" ||
  Constants.executionEnvironment === "storeClient";

export const isAndroidExpoGo = Platform.OS === "android" && isExpoGo;

let notificationsModule = null;
let handlerReady = false;

export function getNotificationsModule() {
  if (isAndroidExpoGo) return null;

  if (!notificationsModule) {
    notificationsModule = require("expo-notifications");
  }

  if (!handlerReady) {
    notificationsModule.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
    handlerReady = true;
  }

  return notificationsModule;
}

export async function registerForPushNotifications() {
  if (!Device.isDevice) {
    console.warn("Push notification hanya bisa di device fisik.");
    return null;
  }

  const Notifications = getNotificationsModule();
  if (!Notifications) {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.warn("Izin notifikasi ditolak.");
    return null;
  }

  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId: "b4b9dbb3-c60f-402d-8fa5-507438920f2e",
  });

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#1565C0",
      sound: true,
    });

    await Notifications.setNotificationChannelAsync("medis", {
      name: "Rekam Medis",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#1565C0",
      sound: true,
    });

    await Notifications.setNotificationChannelAsync("surat_sakit", {
      name: "Surat Sakit",
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: "#00897B",
      sound: true,
    });
  }

  return tokenData.data;
}

export async function sendLocalNotification({ title, body, data = {} }) {
  try {
    const Notifications = getNotificationsModule();
    if (!Notifications) return;

    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") {
      console.warn("Izin notifikasi belum diberikan.");
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: null,
    });
  } catch (err) {
    console.warn("Notifikasi lokal gagal:", err);
  }
}

export async function scheduleNotification({ title, body, data = {}, seconds = 60 }) {
  try {
    const Notifications = getNotificationsModule();
    if (!Notifications) return;

    await Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: true },
      trigger: { seconds },
    });
  } catch (err) {
    console.warn("Schedule notifikasi gagal:", err);
  }
}

export async function sendTokenToServer(token, apiBaseUrl, authToken) {
  try {
    await fetch(`${apiBaseUrl}/push-token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ token, platform: Platform.OS }),
    });
  } catch (err) {
    console.error("Gagal kirim token ke server:", err);
  }
}

export async function clearAllNotifications() {
  try {
    const Notifications = getNotificationsModule();
    if (!Notifications) return;

    await Notifications.dismissAllNotificationsAsync();
    await Notifications.setBadgeCountAsync(0);
  } catch (err) {
    console.warn("Clear notifikasi gagal:", err);
  }
}
