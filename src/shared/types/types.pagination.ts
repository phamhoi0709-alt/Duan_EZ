export type FilterCriteria = {
    criteria: string;
    value: string | number | boolean | null;
    type: number;
    method: number;
};

export type ApiResponse<T> = {
    code: number;
    message: string;
    payload: T;
};