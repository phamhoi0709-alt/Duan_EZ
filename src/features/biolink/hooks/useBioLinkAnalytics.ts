import * as React from "react";
import { Alert } from "react-native";
import { buildBioLinkPublicUrl } from "../utils/bioLinkUrl";
import type {
    BioLinkAnalyticsPoint,
    BioLinkAnalyticsRouteParams,
    BioLinkAnalyticsTableRow,
    BioLinkChartData,
    BioLinkSourceAnalyticsItem,
} from "../types/biolinkAnalytics.types";
import {
    fetchBioLinkLibraryAnalytics,
    fetchBioLinkSourceAnalytics,
} from "../api/bioLinkApi";

function sumValues(items?: BioLinkAnalyticsPoint[]) {
    return (items ?? []).reduce((sum, item) => sum + Number(item?.value || 0), 0);
}

function formatLabel(dateStr: string) {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}`;
}

/** Chuẩn hoá YYYY-MM-DD từ API (có thể kèm giờ) */
function normalizeDateKey(raw: string): string {
    const m = String(raw ?? "")
        .trim()
        .match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : String(raw ?? "").trim();
}

function parseYMD(iso: string): Date | null {
    const m = String(iso)
        .trim()
        .match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    const dt = new Date(y, mo, d);
    if (
        dt.getFullYear() !== y ||
        dt.getMonth() !== mo ||
        dt.getDate() !== d
    ) {
        return null;
    }
    return dt;
}

/** Mỗi ngày trong [start, end] — để biểu đồ luôn có ≥2 điểm và trục X đủ ngày */
function enumerateDaysInclusive(start: string, end: string): string[] {
    const a = parseYMD(start);
    const b = parseYMD(end);
    if (!a || !b || a > b) return [];

    const out: string[] = [];
    const cur = new Date(a.getTime());
    const endMs = b.getTime();

    while (cur.getTime() <= endMs) {
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, "0");
        const d = String(cur.getDate()).padStart(2, "0");
        out.push(`${y}-${m}-${d}`);
        cur.setDate(cur.getDate() + 1);
    }
    return out;
}

function buildChartData(
    visits: BioLinkAnalyticsPoint[],
    clicks: BioLinkAnalyticsPoint[],
    rangeStart?: string,
    rangeEnd?: string
): BioLinkChartData {
    const map = new Map<string, { visit: number; click: number }>();

    visits.forEach((item) => {
        const key = normalizeDateKey(item.date);
        if (!key) return;
        map.set(key, {
            visit: Number(item.value || 0),
            click: map.get(key)?.click || 0,
        });
    });

    clicks.forEach((item) => {
        const key = normalizeDateKey(item.date);
        if (!key) return;
        map.set(key, {
            visit: map.get(key)?.visit || 0,
            click: Number(item.value || 0),
        });
    });

    const daysInRange = enumerateDaysInclusive(
        rangeStart ?? "",
        rangeEnd ?? ""
    );
    let sortedKeys =
        daysInRange.length > 0
            ? daysInRange
            : Array.from(map.keys()).sort();

    /** LineChart + area cần ≥2 điểm; thêm ngày liền trước (0) nếu chỉ có 1 mốc */
    if (sortedKeys.length === 1) {
        const only = sortedKeys[0];
        const day = parseYMD(only);
        if (day) {
            const prev = new Date(day.getTime());
            prev.setDate(prev.getDate() - 1);
            const y = prev.getFullYear();
            const m = String(prev.getMonth() + 1).padStart(2, "0");
            const d0 = String(prev.getDate()).padStart(2, "0");
            const prevKey = `${y}-${m}-${d0}`;
            sortedKeys = [prevKey, only];
            if (!map.has(prevKey)) {
                map.set(prevKey, { visit: 0, click: 0 });
            }
        }
    }

    const visitData = sortedKeys.map((key) => ({
        value: map.get(key)?.visit ?? 0,
        label: formatLabel(key),
        dataPointText: `${map.get(key)?.visit ?? 0}`,
    }));

    const clickData = sortedKeys.map((key) => ({
        value: map.get(key)?.click ?? 0,
        label: formatLabel(key),
        dataPointText: `${map.get(key)?.click ?? 0}`,
    }));

    return { visitData, clickData };
}

function buildTableRows(
    visits: BioLinkAnalyticsPoint[],
    clicks: BioLinkAnalyticsPoint[]
): BioLinkAnalyticsTableRow[] {
    const dates = Array.from(
        new Set([...visits.map((x) => x.date), ...clicks.map((x) => x.date)])
    ).sort();

    return dates.map((date) => {
        const pageVisits = Number(
            visits.find((item) => item.date === date)?.value || 0
        );
        const linkClicks = Number(
            clicks.find((item) => item.date === date)?.value || 0
        );
        const ctr =
            pageVisits > 0
                ? `${((linkClicks / pageVisits) * 100).toFixed(1)}%`
                : "0.0%";

        return {
            date,
            pageVisits,
            linkClicks,
            ctr,
        };
    });
}

type UseBioLinkAnalyticsParams = {
    route?: {
        params?: BioLinkAnalyticsRouteParams;
    };
};

export function useBioLinkAnalytics({ route }: UseBioLinkAnalyticsParams) {
    const item = route?.params?.item;
    const baseDomain = route?.params?.baseDomain;
    const initialStartDate = route?.params?.initialStartDate || "2026-02-25";
    const initialEndDate = route?.params?.initialEndDate || "2026-03-27";

    const [startDate, setStartDate] = React.useState(initialStartDate);
    const [endDate, setEndDate] = React.useState(initialEndDate);
    const [loading, setLoading] = React.useState(true);

    const [pageVisits, setPageVisits] = React.useState<BioLinkAnalyticsPoint[]>([]);
    const [linkClicks, setLinkClicks] = React.useState<BioLinkAnalyticsPoint[]>([]);
    const [sourceAnalytics, setSourceAnalytics] = React.useState<
        BioLinkSourceAnalyticsItem[]
    >([]);

    const publicUrl = React.useMemo(() => {
        return buildBioLinkPublicUrl(baseDomain, item?.slug);
    }, [baseDomain, item?.slug]);

    const fetchAnalytics = React.useCallback(async () => {
        if (!item?.id) return;

        try {
            setLoading(true);

            const [libraryRes, sourceRes] = await Promise.all([
                fetchBioLinkLibraryAnalytics({
                    bioId: item.id,
                    action: "get_lib_page_visits_and_link_clicks",
                    startDate,
                    endDate,
                    timeAggregation: "daily",
                }),
                fetchBioLinkSourceAnalytics({
                    bioId: item.id,
                    action: "get_source_analytics",
                    startDate,
                    endDate,
                }),
            ]);

            const libraryPayload = libraryRes?.payload;
            const sourcePayload = sourceRes?.payload;

            setPageVisits(
                Array.isArray(libraryPayload?.pageVisits)
                    ? libraryPayload.pageVisits
                    : []
            );
            setLinkClicks(
                Array.isArray(libraryPayload?.linkClicks)
                    ? libraryPayload.linkClicks
                    : []
            );
            setSourceAnalytics(
                Array.isArray(sourcePayload?.sourceAnalytics)
                    ? sourcePayload.sourceAnalytics
                    : []
            );
        } catch (error: any) {
            Alert.alert(
                "Không thể tải phân tích",
                error?.message || "Đã xảy ra lỗi."
            );
        } finally {
            setLoading(false);
        }
    }, [item?.id, startDate, endDate]);

    React.useEffect(() => {
        void fetchAnalytics();
    }, [fetchAnalytics]);

    const totalVisits = React.useMemo(() => sumValues(pageVisits), [pageVisits]);
    const totalClicks = React.useMemo(() => sumValues(linkClicks), [linkClicks]);

    const ctr = React.useMemo(() => {
        return totalVisits > 0
            ? ((totalClicks / totalVisits) * 100).toFixed(1)
            : "0.0";
    }, [totalVisits, totalClicks]);

    const activeDays = React.useMemo(() => {
        return new Set([
            ...pageVisits.map((x) => x.date),
            ...linkClicks.map((x) => x.date),
        ]).size;
    }, [pageVisits, linkClicks]);

    const chart = React.useMemo(
        () => buildChartData(pageVisits, linkClicks, startDate, endDate),
        [pageVisits, linkClicks, startDate, endDate]
    );

    /** CTR theo từng ngày (%) — một line khi chế độ «Tỉ lệ click» */
    const ctrChartData = React.useMemo(() => {
        const { visitData, clickData } = chart;
        if (!visitData.length) return [];
        return visitData.map((v, i) => {
            const visits = Number(v.value || 0);
            const clicks = Number(clickData[i]?.value ?? 0);
            const pct = visits > 0 ? (clicks / visits) * 100 : 0;
            const rounded = Math.round(pct * 10) / 10;
            return {
                value: rounded,
                label: v.label,
                dataPointText: `${rounded}%`,
            };
        });
    }, [chart]);

    const tableRows = React.useMemo(
        () => buildTableRows(pageVisits, linkClicks),
        [pageVisits, linkClicks]
    );

    const totalSourceVisits = React.useMemo(() => {
        return sourceAnalytics.reduce(
            (sum, item) => sum + Number(item?.numPageVisits || 0),
            0
        );
    }, [sourceAnalytics]);

    const totalSourceClicks = React.useMemo(() => {
        return sourceAnalytics.reduce(
            (sum, item) => sum + Number(item?.numClicks || 0),
            0
        );
    }, [sourceAnalytics]);

    return {
        item,
        publicUrl,
        loading,

        startDate,
        endDate,
        setStartDate,
        setEndDate,

        pageVisits,
        linkClicks,
        sourceAnalytics,

        totalVisits,
        totalClicks,
        ctr,
        activeDays,
        totalSourceVisits,
        totalSourceClicks,

        chart,
        ctrChartData,
        tableRows,

        fetchAnalytics,
    };
}