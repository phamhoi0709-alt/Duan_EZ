import { CommonActions, createNavigationContainerRef } from "@react-navigation/native";
import type { RootStackParamList } from "./types/RootStackParamList";

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function resetToLogin() {
    if (!navigationRef.isReady()) return;

    navigationRef.dispatch(
        CommonActions.reset({
            index: 0,
            routes: [{ name: "DomainInput" }],
        })
    );
}