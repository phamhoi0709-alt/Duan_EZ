/**
 * @format
 */
import "react-native-get-random-values";

import { AppRegistry } from "react-native";
import { name as appName } from "./app.json";
import App from "./src/app/App";

import { getApp } from '@react-native-firebase/app';
import {
    getMessaging,
    setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';

import {
    ensureDefaultChannel,
    displayFromRemote,
    getFcmToken,
} from "./src/shared/notifications/notification.core";

const app = getApp();
const firebaseMessaging = getMessaging(app);
setBackgroundMessageHandler(firebaseMessaging, async (remoteMessage) => {
    try {
        await ensureDefaultChannel();
        // Android automatically displays FCM messages that include a
        // notification payload while the app is in background/killed state.
        // Only render data-only messages here to avoid duplicate notifications.
        if (!remoteMessage?.notification) {
            await displayFromRemote(remoteMessage);
        }
        await getFcmToken();
    } catch (e) {
    }
});

AppRegistry.registerComponent(appName, () => App);
