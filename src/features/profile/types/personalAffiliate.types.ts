export type PersonalAffiliateTransactionLogItem = {
    transactionLogId: number;
    invoiceImageSlug?: string | null;
    qrImageSlug?: string | null;

    bankAccountName?: string | null;
    bankAccountNumber?: string | null;
    bankAcquirerId?: string | null;
    bankName?: string | null;

    commissionRecordId?: number | null;

    studentId?: number | null;
    studentName?: string | null;
    studentEmail?: string | null;
    studentPhone?: string | null;

    amount?: number | null;
    identification?: string | null;
    taxCode?: string | null;

    paymentStatus?: number | null;
    paymentTime?: string | null;
};

export type PersonalAffiliateTransactionLogPaginatedBody = {
    page: number;
    pageSize: number;
    orderBy?: string;
    orderDir?: "ASC" | "DESC";
    filterCriterias?: any[];
};

export type PersonalAffiliateTransactionLogPaginatedPayload = {
    page: number;
    pageSize: number;
    totalCount: number;
    list: PersonalAffiliateTransactionLogItem[];
};
