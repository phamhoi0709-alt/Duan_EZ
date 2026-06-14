
import { http } from "../../../shared/services/api/client";

export type RegisterUserDeviceBody = {
    deviceId: string;
    platform: "android" | "ios" | "web";
    pushProvider?: "fcm" | "apns" | "webpush";
    pushToken: string;
};

export async function registerUserDevice(input: RegisterUserDeviceBody) {
    const body: RegisterUserDeviceBody = {
        ...input,
        pushProvider: input.pushProvider ?? "fcm",
    };

    const res = await http.post("api/community/user-device/register", body);
    return res.data;
}

export async function getMyActiveDevices() {
    const res = await http.get("/api/community/user-device/me");
    return res.data;
}

export async function deactivateDeviceToken(pushToken: string) {
    const res = await http.post("/api/community/user-device/deactivate", { pushToken });
    return res.data;
}
