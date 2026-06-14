import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    StatusBar,
    Platform,
    ActivityIndicator,
    ScrollView,
    TextInput,
    useWindowDimensions,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import { SafeAreaView } from "react-native-safe-area-context";
import { LineChart } from "react-native-gifted-charts";

import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import { useBioLinkAnalytics } from "../hooks/useBioLinkAnalytics";

type Props = {
    navigation: any;
    route?: any;
};

export default function BioLinkAnalyticsScreen({
    navigation,
    route,
}: Props) {
    const { width: windowWidth } = useWindowDimensions();
    const [trafficTab, setTrafficTab] = React.useState<"volume" | "ctr">(
        "volume"
    );

    const {
        item,
        publicUrl,
        loading,
        startDate,
        endDate,
        setStartDate,
        setEndDate,
        totalVisits,
        totalClicks,
        ctr,
        activeDays,
        chart,
        ctrChartData,
        tableRows,
        sourceAnalytics,
        fetchAnalytics,
    } = useBioLinkAnalytics({ route });

    const scrollHPad = 12 * 2;
    const chartCardPad = 14 * 2;
    const chartWidth = Math.max(280, windowWidth - scrollHPad - chartCardPad);
    const pointCount = chart.visitData.length;
    const chartSpacing =
        pointCount <= 1
            ? 48
            : Math.max(
                  4,
                  (chartWidth - 24) / Math.max(pointCount - 1, 1)
              );

    const maxVisitClick = Math.max(
        0,
        ...chart.visitData.map((x) => x.value),
        ...chart.clickData.map((x) => x.value)
    );
    const dualYMax = Math.max(5, Math.ceil(maxVisitClick * 1.12));

    const maxCtrVal =
        ctrChartData.length > 0
            ? Math.max(0, ...ctrChartData.map((x) => x.value))
            : 0;
    const ctrYMax = Math.min(100, Math.max(8, Math.ceil(maxCtrVal * 1.15)));

    const showChartEmpty =
        chart.visitData.length === 0 && chart.clickData.length === 0;

    if (!item) {
        return (
            <View style={[styles.screen, styles.center]}>
                <Text style={styles.errorText}>Không có bio link để phân tích.</Text>
            </View>
        );
    }

    return (
        <View style={styles.screen}>
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />

            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.headerGradient}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <View style={styles.headerRow}>
                        <Pressable
                            onPress={() => navigation?.goBack?.()}
                            style={({ pressed }) => [
                                styles.headerBackBtn,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
                        </Pressable>

                        <View style={styles.headerCenter}>
                            <Text numberOfLines={1} style={styles.headerTitle}>
                                {item.title}
                            </Text>
                            <Text numberOfLines={1} style={styles.headerSub}>
                                {publicUrl}
                            </Text>
                        </View>
                    </View>
                </SafeAreaView>
            </LinearGradient>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}
            >
                <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>Phân tích lưu lượng truy cập</Text>

                    <View style={styles.dateRow}>
                        <View style={styles.dateBox}>
                            <Text style={styles.dateLabel}>Ngày bắt đầu</Text>
                            <TextInput
                                value={startDate}
                                onChangeText={setStartDate}
                                placeholder="YYYY-MM-DD"
                                style={styles.dateInput}
                                autoCapitalize="none"
                            />
                        </View>

                        <View style={styles.dateBox}>
                            <Text style={styles.dateLabel}>Ngày kết thúc</Text>
                            <TextInput
                                value={endDate}
                                onChangeText={setEndDate}
                                placeholder="YYYY-MM-DD"
                                style={styles.dateInput}
                                autoCapitalize="none"
                            />
                        </View>
                    </View>

                    <Pressable
                        onPress={() => void fetchAnalytics()}
                        style={({ pressed }) => [
                            styles.reloadBtnWrap,
                            pressed && styles.pressed,
                        ]}
                    >
                        <LinearGradient
                            colors={["#8D4DF3", "#0120D4"]}
                            start={{ x: 0, y: 0.5 }}
                            end={{ x: 1, y: 0.5 }}
                            style={styles.reloadBtn}
                        >
                            <Ionicons name="refresh-outline" size={16} color="#FFFFFF" />
                            <Text style={styles.reloadBtnText}>Tải lại dữ liệu</Text>
                        </LinearGradient>
                    </Pressable>
                </View>

                <View style={styles.metricsGrid}>
                    <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>Lượt xem</Text>
                        <Text style={styles.metricValue}>{totalVisits}</Text>
                    </View>

                    <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>Lượt click</Text>
                        <Text style={styles.metricValue}>{totalClicks}</Text>
                    </View>

                    <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>Tỉ lệ click</Text>
                        <Text style={styles.metricValue}>{ctr}%</Text>
                    </View>

                    <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>Ngày có truy cập</Text>
                        <Text style={styles.metricValue}>{activeDays}</Text>
                    </View>
                </View>

                <View style={styles.chartCard}>
                    <View style={styles.chartHeaderRow}>
                        <View style={styles.chartToggleRow}>
                            <Pressable
                                onPress={() => setTrafficTab("volume")}
                                style={({ pressed }) => [
                                    styles.chartToggleBtn,
                                    trafficTab === "volume" && styles.chartToggleBtnActive,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.chartToggleText,
                                        trafficTab === "volume" &&
                                            styles.chartToggleTextActive,
                                    ]}
                                    numberOfLines={1}
                                >
                                    Lượt xem và clicks
                                </Text>
                            </Pressable>
                            <Pressable
                                onPress={() => setTrafficTab("ctr")}
                                style={({ pressed }) => [
                                    styles.chartToggleBtn,
                                    trafficTab === "ctr" && styles.chartToggleBtnActive,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.chartToggleText,
                                        trafficTab === "ctr" &&
                                            styles.chartToggleTextActive,
                                    ]}
                                    numberOfLines={1}
                                >
                                    Tỉ lệ click
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    {loading ? (
                        <View style={styles.chartLoading}>
                            <ActivityIndicator size="large" color="#4F46E5" />
                        </View>
                    ) : showChartEmpty ? (
                        <View style={styles.chartEmpty}>
                            <Text style={styles.chartEmptyText}>
                                Chưa có dữ liệu trong khoảng thời gian này.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.chartPlotWrap}>
                            {trafficTab === "volume" ? (
                                <LineChart
                                    key={`v-${pointCount}-${chartWidth}`}
                                    areaChart
                                    data={chart.visitData}
                                    data2={chart.clickData}
                                    curved
                                    color="#3B82F6"
                                    color2="#22C55E"
                                    startFillColor="#3B82F6"
                                    endFillColor="rgba(59,130,246,0.12)"
                                    startFillColor2="#22C55E"
                                    endFillColor2="rgba(34,197,94,0.12)"
                                    thickness={2.5}
                                    thickness2={2.5}
                                    hideDataPoints
                                    yAxisColor="#E5E7EB"
                                    xAxisColor="#E5E7EB"
                                    rulesColor="#EEF2F7"
                                    rulesType="solid"
                                    spacing={chartSpacing}
                                    initialSpacing={12}
                                    endSpacing={12}
                                    noOfSections={4}
                                    maxValue={dualYMax}
                                    xAxisLabelTextStyle={styles.chartAxisText}
                                    yAxisTextStyle={styles.chartAxisText}
                                    height={240}
                                    width={chartWidth}
                                    scrollToEnd={false}
                                    focusEnabled={false}
                                    isAnimated
                                    animateOnDataChange
                                />
                            ) : (
                                <LineChart
                                    key={`c-${pointCount}-${chartWidth}`}
                                    areaChart
                                    data={ctrChartData}
                                    curved
                                    color="#111827"
                                    thickness={2.5}
                                    hideDataPoints
                                    startFillColor="#6366F1"
                                    endFillColor="rgba(99,102,241,0.08)"
                                    yAxisColor="#E5E7EB"
                                    xAxisColor="#E5E7EB"
                                    rulesColor="#EEF2F7"
                                    rulesType="solid"
                                    spacing={chartSpacing}
                                    initialSpacing={12}
                                    endSpacing={12}
                                    maxValue={ctrYMax}
                                    noOfSections={4}
                                    xAxisLabelTextStyle={styles.chartAxisText}
                                    yAxisTextStyle={styles.chartAxisText}
                                    height={240}
                                    width={chartWidth}
                                    focusEnabled={false}
                                    isAnimated
                                    animateOnDataChange
                                />
                            )}

                            {trafficTab === "volume" ? (
                                <View style={styles.legendRow}>
                                    <View style={styles.legendItem}>
                                        <View
                                            style={[
                                                styles.legendDot,
                                                { backgroundColor: "#3B82F6" },
                                            ]}
                                        />
                                        <Text style={styles.legendText}>Lượt xem</Text>
                                    </View>
                                    <View style={styles.legendItem}>
                                        <View
                                            style={[
                                                styles.legendDot,
                                                { backgroundColor: "#22C55E" },
                                            ]}
                                        />
                                        <Text style={styles.legendText}>Lượt click</Text>
                                    </View>
                                </View>
                            ) : (
                                <View style={styles.legendRow}>
                                    <View style={styles.legendItem}>
                                        <View
                                            style={[
                                                styles.legendDot,
                                                { backgroundColor: "#6366F1" },
                                            ]}
                                        />
                                        <Text style={styles.legendText}>
                                            Tỉ lệ click (theo ngày)
                                        </Text>
                                    </View>
                                </View>
                            )}
                        </View>
                    )}
                </View>

                <View style={styles.tableCard}>
                    <Text style={styles.chartTitle}>Theo ngày</Text>

                    <View style={styles.tableHeader}>
                        <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>Ngày</Text>
                        <Text style={styles.tableHeaderCell}>Lượt xem</Text>
                        <Text style={styles.tableHeaderCell}>Lượt click</Text>
                        <Text style={styles.tableHeaderCell}>CTR</Text>
                    </View>

                    {tableRows.length === 0 ? (
                        <Text style={styles.emptyTableText}>Không có dữ liệu.</Text>
                    ) : (
                        tableRows.map((row) => {
                            return (
                                <View key={row.date} style={styles.tableRow}>
                                    <Text style={[styles.tableCell, { flex: 1.2 }]}>
                                        {row.date}
                                    </Text>
                                    <Text style={styles.tableCell}>{row.pageVisits}</Text>
                                    <Text style={styles.tableCell}>{row.linkClicks}</Text>
                                    <Text style={styles.tableCell}>{row.ctr}</Text>
                                </View>
                            );
                        })
                    )}
                </View>

                <View style={styles.tableCard}>
                    <Text style={styles.chartTitle}>Nguồn truy cập</Text>

                    <View style={styles.tableHeader}>
                        <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>Nguồn</Text>
                        <Text style={styles.tableHeaderCell}>View</Text>
                        <Text style={styles.tableHeaderCell}>Click</Text>
                        <Text style={styles.tableHeaderCell}>Rate</Text>
                    </View>

                    {sourceAnalytics.length === 0 ? (
                        <Text style={styles.emptyTableText}>Không có dữ liệu nguồn truy cập.</Text>
                    ) : (
                        sourceAnalytics.map((item, index) => {
                            return (
                                <View
                                    key={`${item.source}-${index}`}
                                    style={styles.tableRow}
                                >
                                    <Text style={[styles.tableCell, { flex: 1.2 }]}>
                                        {item.source || "-"}
                                    </Text>
                                    <Text style={styles.tableCell}>
                                        {item.numPageVisits || 0}
                                    </Text>
                                    <Text style={styles.tableCell}>
                                        {item.numClicks || 0}
                                    </Text>
                                    <Text style={styles.tableCell}>
                                        {Number(item.clickRate || 0).toFixed(1)}%
                                    </Text>
                                </View>
                            );
                        })
                    )}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: color.backgroud,
    },

    center: {
        alignItems: "center",
        justifyContent: "center",
    },

    errorText: {
        color: "#B91C1C",
        fontWeight: "700",
    },

    headerGradient: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    headerRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingBottom: 10,
    },

    headerBackBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(255,255,255,0.18)",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },

    headerCenter: {
        flex: 1,
        minWidth: 0,
    },

    headerTitle: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "800",
    },

    headerSub: {
        marginTop: 2,
        color: "rgba(255,255,255,0.86)",
        fontSize: 12,
    },

    content: {
        padding: 12,
        paddingBottom: 28,
    },

    sectionCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        borderColor: "rgba(99,102,241,0.08)",
        marginBottom: 12,
    },

    sectionTitle: {
        fontSize: 15,
        fontWeight: "800",
        color: "#111827",
        marginBottom: 12,
    },

    dateRow: {
        flexDirection: "row",
        gap: 10,
    },

    dateBox: {
        flex: 1,
    },

    dateLabel: {
        fontSize: 12,
        fontWeight: "700",
        color: "#374151",
        marginBottom: 6,
    },

    dateInput: {
        minHeight: 42,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#D1D5DB",
        paddingHorizontal: 12,
        backgroundColor: "#FAFAFA",
        color: "#111827",
        fontSize: 13,
    },

    reloadBtnWrap: {
        marginTop: 12,
        borderRadius: 14,
        overflow: "hidden",
        alignSelf: "flex-start",
    },

    reloadBtn: {
        minHeight: 38,
        paddingHorizontal: 14,
        borderRadius: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },

    reloadBtnText: {
        color: "#FFFFFF",
        fontWeight: "800",
    },

    metricsGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        marginBottom: 12,
    },

    metricCard: {
        width: "48.5%",
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: "rgba(99,102,241,0.08)",
        marginBottom: 10,
    },

    metricLabel: {
        fontSize: 12,
        fontWeight: "700",
        color: "#6B7280",
    },

    metricValue: {
        marginTop: 8,
        fontSize: 22,
        fontWeight: "800",
        color: "#111827",
    },

    chartCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        borderColor: "rgba(99,102,241,0.08)",
        marginBottom: 12,
    },

    chartTitle: {
        fontSize: 15,
        fontWeight: "800",
        color: "#111827",
        marginBottom: 12,
    },

    chartHeaderRow: {
        marginBottom: 12,
    },

    chartToggleRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },

    chartToggleBtn: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: "#F3F4F6",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },

    chartToggleBtnActive: {
        backgroundColor: "#111827",
        borderColor: "#111827",
    },

    chartToggleText: {
        fontSize: 13,
        fontWeight: "600",
        color: "#374151",
    },

    chartToggleTextActive: {
        color: "#FFFFFF",
    },

    chartPlotWrap: {
        width: "100%",
        overflow: "visible",
        alignItems: "center",
    },

    chartLoading: {
        minHeight: 240,
        alignItems: "center",
        justifyContent: "center",
    },

    chartEmpty: {
        minHeight: 180,
        alignItems: "center",
        justifyContent: "center",
    },

    chartEmptyText: {
        textAlign: "center",
        color: "#6B7280",
        fontWeight: "600",
    },

    chartAxisText: {
        color: "#6B7280",
        fontSize: 10,
    },

    legendRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 18,
        marginTop: 12,
    },

    legendItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },

    legendDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },

    legendText: {
        fontSize: 12,
        fontWeight: "700",
        color: "#4B5563",
    },

    tableCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        borderColor: "rgba(99,102,241,0.08)",
        marginBottom: 12,
    },

    tableHeader: {
        flexDirection: "row",
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
        marginBottom: 4,
    },

    tableHeaderCell: {
        flex: 1,
        fontSize: 12,
        fontWeight: "800",
        color: "#374151",
    },

    tableRow: {
        flexDirection: "row",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
    },

    tableCell: {
        flex: 1,
        fontSize: 12,
        color: "#4B5563",
        fontWeight: "600",
    },

    emptyTableText: {
        color: "#6B7280",
        fontSize: 13,
        fontWeight: "600",
        paddingTop: 8,
    },

    pressed: {
        opacity: 0.92,
        transform: [{ scale: 0.98 }],
    },
});