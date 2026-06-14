import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../storage/keys";

export type StartRoute = "DomainInput" | "Login" | "HomeTabs";

export async function resolveStartRoute(): Promise<StartRoute> {
    const appDomain = await AsyncStorage.getItem(STORAGE_KEYS.APP_DOMAIN);
    if (!appDomain) return "DomainInput";

    const accessToken = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const refreshToken = await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

    if (accessToken || refreshToken) return "HomeTabs";

    return "Login";
}