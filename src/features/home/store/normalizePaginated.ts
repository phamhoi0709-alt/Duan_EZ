type AnyRecord = Record<string, any>;

function pickList(payload: any): any[] {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.list)) return payload.list;
    if (Array.isArray(payload?.items)) return payload.items;
    if (Array.isArray(payload?.records)) return payload.records;
    if (Array.isArray(payload?.content)) return payload.content;
    if (Array.isArray(payload?.data)) return payload.data;
    return [];
}

export function unwrapPayload<T extends AnyRecord>(response: any): T {
    return (response?.payload ?? response?.data ?? response ?? {}) as T;
}

export function normalizePaginated<T>(response: any, defaults?: Partial<{
    page: number;
    pageSize: number;
}>): {
    list: T[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalItems: number;
    totalPages: number;
} {
    const payload = unwrapPayload(response);
    const list = pickList(payload) as T[];
    const page = Number(payload.page ?? payload.pageIndex ?? defaults?.page ?? 1) || 1;
    const pageSize = Number(payload.pageSize ?? payload.size ?? defaults?.pageSize ?? list.length) || list.length;
    const totalCount = Number(
        payload.totalCount ??
        payload.totalItems ??
        payload.totalElements ??
        payload.total ??
        list.length
    ) || list.length;

    return {
        ...payload,
        list,
        page,
        pageSize,
        totalCount,
        totalItems: Number(payload.totalItems ?? totalCount) || totalCount,
        totalPages: Number(payload.totalPages ?? Math.ceil(totalCount / Math.max(pageSize, 1))) || 1,
    };
}
