import "react-native-gesture-handler";
import { useEffect } from "react";
import { Provider } from "react-redux";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import AppNavigator from "./navigation/AppNavigator";
import { store } from "../store";
import { startNotificationListeners } from "../shared/notifications/notification.bootstrap";
import { ensureDefaultChannel } from "../shared/notifications/notification.core";
import { ChatSocketProvider } from "../features/chat/socket/ChatSocketProvider";
import { DialogProvider } from "../shared/components/ui/dialog/DialogComponent";

export default function App() {
  useEffect(() => {
    void ensureDefaultChannel();
    const stop = startNotificationListeners();
    return stop;
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <Provider store={store}>
          <ChatSocketProvider>
            <DialogProvider>
              <AppNavigator />
            </DialogProvider>
          </ChatSocketProvider>
        </Provider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
