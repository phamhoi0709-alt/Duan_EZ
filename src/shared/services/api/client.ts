import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { API_BASE_URL } from "../../config/api";
import { getAuthSession, setAuthTokens, clearAuthSession } from "../storage/auth.storage";
import { refreshTokenApi } from "./auth.api";

export const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
});

export const http = axios.create({
    baseURL: "https://account.ezsharing.vn",
    timeout: 15000,
    headers: { "Content-Type": "application/json" },
});

async function attachAuthHeader(config: InternalAxiosRequestConfig) {
    const { accessToken } = await getAuthSession();
    if (accessToken) {
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
}

api.interceptors.request.use(attachAuthHeader, (e) => Promise.reject(e));
http.interceptors.request.use(attachAuthHeader, (e) => Promise.reject(e));


let isRefreshing = false;
let refreshWaitQueue: Array<(token: string | null) => void> = [];

function notifyRefreshDone(newAccessToken: string | null) {
    refreshWaitQueue.forEach((cb) => cb(newAccessToken));
    refreshWaitQueue = [];
}

function addToRefreshQueue(cb: (token: string | null) => void) {
    refreshWaitQueue.push(cb);
}

function shouldSkipRefresh(config: any) {
    const url = String(config?.url ?? "");
    return (
        url.includes("/authen/user/refresh") ||
        url.includes("/authen/user/logout")
    );
}

function attachRefreshInterceptor(instance: typeof api, name: "api" | "http") {
    instance.interceptors.response.use(
        (res) => res,
        async (error: AxiosError) => {
            const original = error.config as any;

            if (!original) return Promise.reject(error);

            // Skip refresh for certain endpoints (like logout)
            if (shouldSkipRefresh(original)) return Promise.reject(error);

            const status = error.response?.status;
            if (status !== 401) return Promise.reject(error);

            if (original._retry) return Promise.reject(error);
            original._retry = true;

            const session = await getAuthSession();
            const rt = (session as any)?.refreshToken;

            if (!rt) {
                await clearAuthSession();
                notifyRefreshDone(null);
                return Promise.reject(error);
            }

            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    addToRefreshQueue((newToken) => {
                        if (!newToken) return reject(error);
                        original.headers = original.headers ?? {};
                        original.headers.Authorization = `Bearer ${newToken}`;
                        resolve(instance(original));
                    });
                });
            }

            isRefreshing = true;

            try {
                const refreshRes: any = await refreshTokenApi(rt);

                const newAccessToken =
                    refreshRes?.payload?.accessToken ?? refreshRes?.accessToken ?? null;
                const newRefreshToken =
                    refreshRes?.payload?.refreshToken ?? refreshRes?.refreshToken ?? null;

                if (!newAccessToken) {
                    await clearAuthSession();
                    notifyRefreshDone(null);
                    return Promise.reject(error);
                }

                await setAuthTokens(newAccessToken, newRefreshToken);
                notifyRefreshDone(newAccessToken);

                original.headers = original.headers ?? {};
                original.headers.Authorization = `Bearer ${newAccessToken}`;

                return instance(original);
            } catch (e) {
                await clearAuthSession();
                notifyRefreshDone(null);
                return Promise.reject(e);
            } finally {
                isRefreshing = false;
            }
        }
    );
}

attachRefreshInterceptor(api, "api");
attachRefreshInterceptor(http, "http");