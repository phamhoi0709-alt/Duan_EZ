
export type SortDir = "ASC" | "DESC" | string;

export type FilterCriteria = {
    field?: string;
    operator?: string;
    value?: any;
    values?: any[];
};

export type BioLinkPaginatedBody = {
    page: number | string;
    pageSize: number | string;
    orderBy?: string;
    orderDir?: SortDir;
    filterCriterias?: FilterCriteria[];
};

export type BioLink = {
    id: string;                 // UUID
    linkType: number;
    slug: string;
    status: number;
    title: string;
    viewCount: number;
    hideLogo: 0 | 1 | number;
    active: boolean;
    createdTime: string;        // "YYYY-MM-DD HH:mm:ss"
    updatedTime: string | null;
};

export type PaginatedBioLink = {
    list: BioLink[];
    page: number;
    pageSize: number;
    totalCount: number;
};
