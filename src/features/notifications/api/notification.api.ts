import { http } from "../../../shared/services/api/client";

export async function fetchNotifications(input?: { page?: number; size?: number }) {
    const page = input?.page ?? 1;
    const size = input?.size ?? 50;
    const params = {
        page,
        pageSize: size,
        size,
    };

    const endpoints = [
        "/api/community/notification/list",
        "/api/notification/list",
        "/api/notifications/list",
        "/api/notification/notifications",
    ];

    let lastError: unknown = null;

    for (const endpoint of endpoints) {
        try {
            const res = await http.get(endpoint, { params });
            return res.data;
        } catch (error: any) {
            const status = Number(error?.response?.status ?? 0);
            lastError = error;

            if (status && status !== 404 && status !== 405) {
                throw error;
            }
        }
    }

    throw lastError;
}

export async function markNotificationRead(notificationId: number) {
    const endpoints = [
        `/api/notification/read/${notificationId}`,
        `/api/notifications/read/${notificationId}`,
        `/api/community/notification/read/${notificationId}`,
    ];

    for (const endpoint of endpoints) {
        try {
            await http.post(endpoint);
            return;
        } catch (error: any) {
            const status = Number(error?.response?.status ?? 0);
            if (status && status !== 404 && status !== 405) {
                return;
            }
        }
    }
}
