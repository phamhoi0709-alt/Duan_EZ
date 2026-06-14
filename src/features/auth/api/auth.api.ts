import { api } from "../../../shared/services/api/client";
import { LoginRes } from "./type";

export type LoginBody = {
    accountId: number;
    email: string;
    password: string;

    deviceId: string;
    platform: "web" | "android" | "ios";
    pushProvider: "fcm" | "apns" | "webpush";
    pushToken: string;
};

export async function loginApi(body: LoginBody) {
    const res = await api.post<LoginRes>("/authen/user/login", body);
    return res.data;
}