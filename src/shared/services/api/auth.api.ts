import { api, http } from "./client";

export async function refreshTokenApi(refreshToken: string) {
    const res = await api.post("/authen/user/refresh", { refreshToken });
    return res.data;
}
export async function logoutApi(params: {
    refreshToken: string;
    deviceId: string;
    pushToken: string;
    platform: string;
}) {
    const res = await api.post("/authen/user/logout", {
        refreshToken: params.refreshToken,
        deviceId: params.deviceId,
        pushToken: params.pushToken,
        platform: params.platform,
    });
    return res.data;
}
