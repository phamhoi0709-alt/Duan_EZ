import * as Keychain from "react-native-keychain";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { v4 as uuidv4 } from "uuid";

const DEVICE_ID_KEY = "APP_DEVICE_ID";

export async function getOrCreateDeviceId() {
    try {
        const kc = await Keychain.getGenericPassword({ service: DEVICE_ID_KEY });
        if (kc && kc.password) return kc.password;
    } catch { }

    const stored = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (stored) {
        try {
            await Keychain.setGenericPassword("device", stored, { service: DEVICE_ID_KEY });
        } catch { }
        return stored;
    }

    const id = `${Platform.OS}-${uuidv4()}`;

    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
    try {
        await Keychain.setGenericPassword("device", id, { service: DEVICE_ID_KEY });
    } catch { }

    return id;
}
