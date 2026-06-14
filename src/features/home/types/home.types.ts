import { FilterCriteria } from "../../../shared/types/types.pagination";


export type PublicCoursesBody = {
    courseCategoryIdList: number[];
    accountId: number;
    page: number;
    pageSize: number;
    orderBy: string;
    orderDir: "asc" | "desc";
    filterCriterias: FilterCriteria[];
};

export type Course = {
    id: number;
    userFullName?: string;
    totalStudents?: number;
    userId?: number;
    title: string;
    description?: string;
    coverFile?: string;
    strikethroughPrice?: number;
    price?: number;
    rateValue?: number;
    totalReviews?: number;
};

export type PaginatedCourse<T> = {
    list: T[];
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
};

export type SlideItem = {
    id: number;
    accountId: number;
    imageSlug: string;
    displayOrder: number;
    createTime: string;
    active: boolean;
};

export type SlideResponse = {
    code: number;
    message: string;
    payload: SlideItem[];
};


export type PublicAffiliateBody = {
    filterCriterias: FilterCriteria[],
    orderBy: string,
    orderDir: "desc",
    page: number,
    pageSize: number
}
type CampaignType = "PRODUCT" | "COURSE" | string;
type ProductType = "COURSE" | "PRODUCT" | string;
type CommissionType = "PERCENT" | "FIXED" | string;

export type Affiliate = {
    id: number;
    name: string;
    description?: string | null;
    contentDescription?: string | null;
    imageSlug?: string | null;
    contentImageSlug?: string | null;
    campaignType?: CampaignType;
    productType?: ProductType;
    commissionType?: CommissionType;
    commissionValue?: number | null;
    subscriberCount?: number | null;
    startDate?: string | null;
    endDate?: string | null;
    active?: boolean | null;
    status?: number | null;
};

export type PaginatedAffiliate<T> = {
    list: T[];
    page: number;
    pageSize: number;
    totalCount: number
};

// Shop Product Types
export type ShopProductType = {
    id: number;
    name: string;
};

export type ShopProduct = {
    id: number;
    name: string;
    description: string | null;
    price: number;
    salePrice: number;
    quantity: number;
    soldQuantity: number;
    slug: string | null;
    type: ShopProductType | null;
    categories: any | null;
    medias: any | null;
    variants: any | null;
};

export type PaginatedShopProduct<T> = {
    page: number;
    pageSize: number;
    totalCount: number;
    list: T[];
};

// Community Types
export type Community = {
    id: number;
    name: string;
    description: string | null;
    coverImage?: string | null;
    memberCount?: number;
    postCount?: number;
    isJoined?: boolean;
};

export type PaginatedCommunity<T> = {
    page: number;
    pageSize: number;
    totalCount: number;
    list: T[];
};

// Appointment Types
export type AppointmentStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | string;

export type Appointment = {
    id: number;
    title?: string | null;
    customerName?: string | null;
    customerPhone?: string | null;
    staffName?: string | null;
    serviceName?: string | null;
    appointmentDate?: string | null;
    appointmentTime?: string | null;
    status?: AppointmentStatus | null;
    notes?: string | null;
    createdAt?: string | null;
    coverImage?: string | null;
    price?: number;
    linkUrl?: string | null;
};

export type PaginatedAppointment<T> = {
    list: T[];
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
};
