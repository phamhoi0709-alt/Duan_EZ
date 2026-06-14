export type OrderTabKey = "course" | "appointment" | "product";

export type OrderTabItem = {
    key: OrderTabKey;
    label: string;
};

export type PaginatedBody = {
    page: number;
    pageSize: number;
    orderBy?: string;
    orderDir?: "ASC" | "DESC" | "asc" | "desc";
    filterCriterias?: any[];
};


export type PaginatedPayload<T> = {
    page: number;
    pageSize: number;
    totalCount: number;
    list: T[];
};

export type CourseOrderItem = {
    orderId: number;
    authorId: number;
    authorName: string;
    courseTitle: string;
    courseCoverFile?: string | null;
    coursePrice?: number | null;
    strikethroughPrice?: number | null;
    courseId?: number | null;
    user?: {
        id?: number | null;
        fullName?: string | null;
        email?: string | null;
        phoneNumber?: string | null;
    } | null;
    paymentStatus?: number | null;
    orderTime?: string | null;
};

export type AppointmentOrderItem = {
    id: number;
    appointmentId?: number | null;
    appointmentTitle?: string | null;
    appointmentImage?: string | null;
    price?: number | null;
    totalPrice?: number | null;
    status?: number | null;
    createdTime?: string | null;
    authorName?: string | null;
};

export type ProductOrderAttribute = {
    id?: number | null;
    code?: string | null;
    name?: string | null;
    value?: string | null;
};

export type ProductOrderLineItem = {
    id: number;
    orderId?: number | null;
    productId?: number | null;
    variantId?: number | null;
    productName?: string | null;
    slug?: string | null;
    quantity?: number | null;
    price?: number | null;
    totalPrice?: number | null;
    attributes?: ProductOrderAttribute[];
};

export type ProductOrderItem = {
    id: number;
    sellerId?: number | null;
    customerId?: number | null;
    customerName?: string | null;
    customerPhoneNumber?: string | null;
    customerEmail?: string | null;
    customerAddress?: string | null;
    status?: string | null;
    paymentId?: number | null;
    paymentMessage?: string | null;
    paymentMethod?: string | null;
    paymentStatus?: string | null;
    total?: number | null;
    discount?: number | null;
    createdTime?: string | null;
    updatedTime?: string | null;
    items?: ProductOrderLineItem[];
    shipping?: any;
};

export type ListState<T> = {
    page: number;
    pageSize: number;
    totalCount: number;
    items: T[];
    loading: boolean;
    refreshing: boolean;
    loadingMore: boolean;
    loaded: boolean;
};