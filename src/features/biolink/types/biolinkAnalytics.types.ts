import type { BioLink } from "./biolink.types";

export type BioLinkAnalyticsAction =
    | "get_content_clicks"
    | "get_source_analytics"
    | "get_lib_page_visits_and_link_clicks";

export type BioLinkAnalyticsPoint = {
    date: string;
    value: number;
};

export type BioLinkSourceAnalyticsItem = {
    source: string;
    numPageVisits: number;
    numClicks: number;
    clickRate: number;
};

export type BioLinkTrafficAnalyticsBody = {
    bioId: string;
    action?: "get_content_clicks";
    startDate: string;
    endDate: string;
    linkType?: string;
};

export type BioLinkSourceAnalyticsBody = {
    bioId: string;
    action?: "get_source_analytics";
    startDate: string;
    endDate: string;
};

export type BioLinkLibraryAnalyticsBody = {
    bioId: string;
    action?: "get_lib_page_visits_and_link_clicks";
    startDate: string;
    endDate: string;
    timeAggregation?: "daily" | "weekly" | "monthly" | string;
};

export type BioLinkTrafficAnalyticsPayload = {
    linkClicks: BioLinkAnalyticsPoint[];
    pageVisits: BioLinkAnalyticsPoint[];
};

export type BioLinkSourceAnalyticsPayload = {
    sourceAnalytics: BioLinkSourceAnalyticsItem[];
};

export type BioLinkChartPoint = {
    value: number;
    label: string;
    dataPointText: string;
};

export type BioLinkChartData = {
    visitData: BioLinkChartPoint[];
    clickData: BioLinkChartPoint[];
};

export type BioLinkAnalyticsTableRow = {
    date: string;
    pageVisits: number;
    linkClicks: number;
    ctr: string;
};

export type BioLinkAnalyticsRouteParams = {
    item?: BioLink;
    baseDomain?: string;
    initialStartDate?: string;
    initialEndDate?: string;
};