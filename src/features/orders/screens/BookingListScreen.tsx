import React, { useCallback, useState } from "react";
import { View, FlatList, StyleSheet, Text, TouchableOpacity, RefreshControl, Linking, Platform, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { useBookingList } from "../hooks/useBookingList";
import { BookingItem } from "../components/BookingItem";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import { useNavigation } from "@react-navigation/native";
import { cancelBooking } from "../api/orders.api";

const statusTabs = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ xác nhận" },
  { key: "confirmed", label: "Đã xác nhận" },
  { key: "completed", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
] as const;

const BookingListScreen = () => {
  const navigation = useNavigation<any>();
  const { bookings, loading, refresh, loadMore, statusFilter, setStatusFilter } =
    useBookingList({ pageSize: 10 });
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const activeTab = statusFilter ?? "all";

  const handleSelectTab = useCallback(
    (tabKey: string) => {
      const newStatus = tabKey === "all" ? undefined : (tabKey as typeof statusFilter);
      setStatusFilter(newStatus);
    },
    [setStatusFilter]
  );

  const handleBookingPress = useCallback((bookingId: number) => {
    // Navigate to booking detail
    console.log("Open booking:", bookingId);
  }, []);

  const handleCancelBooking = useCallback(
    (bookingId: number) => {
      if (cancellingId) return;

      Alert.alert(
        "Hủy đặt lịch?",
        "Bạn có chắc chắn muốn hủy lịch này không?",
        [
          { text: "Không", style: "cancel" },
          {
            text: "Hủy lịch",
            style: "destructive",
            onPress: async () => {
              try {
                setCancellingId(bookingId);
                await cancelBooking(bookingId);
                await refresh();
                Alert.alert("Thành công", "Đã hủy lịch.");
              } catch (error: any) {
                Alert.alert(
                  "Không thể hủy lịch",
                  error?.response?.data?.message ||
                    error?.message ||
                    "Vui lòng thử lại sau."
                );
              } finally {
                setCancellingId(null);
              }
            },
          },
        ]
      );
    },
    [cancellingId, refresh]
  );

  const renderHeader = useCallback(() => (
    <View style={styles.headerContent}>
      <Text style={styles.sectionTitle}>Lịch sử đặt lịch</Text>
    </View>
  ), []);

  const renderBooking = useCallback(
    ({ item }: { item: any }) => (
      <BookingItem
        booking={item}
        onPress={() => handleBookingPress(item.id)}
        onCancel={() => handleCancelBooking(item.id)}
        cancelling={cancellingId === item.id}
      />
    ),
    [cancellingId, handleBookingPress, handleCancelBooking]
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={gradients.primaryVertical.colors} style={styles.header}>
        <SafeAreaView>
          <AppHeader
            title="Đặt lịch"
            leftMode="back"
            onPressLeft={() => navigation.goBack()}
          />
        </SafeAreaView>
      </LinearGradient>
                  <TouchableOpacity
                      style={styles.createBtn}
                      onPress={() => Linking.openURL("https://account.ezsharing.vn/appointment/over-view")}
                  >
                      <Text style={styles.createText}>Tạo đặt lịch mới</Text>
                  </TouchableOpacity>

      <View style={styles.tabsContainer}>
        {statusTabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.activeTab]}
            onPress={() => handleSelectTab(tab.key)}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={renderHeader}
        renderItem={renderBooking}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refresh} />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={24}
        windowSize={7}
        removeClippedSubviews={Platform.OS === "android"}
        ListFooterComponent={
          loading && bookings.length > 0 ? (
            <View style={styles.footerLoading}>
              <Text style={styles.footerLoadingText}>Đang tải thêm...</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          !loading && bookings.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Chưa có đơn đặt lịch nào</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.backgroud,
  },

  header: {
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },

  tabsContainer: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },

  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },

  activeTab: {
    backgroundColor: "#6D28D9",
  },

  tabText: {
    fontSize: 13,
    color: "#666",
    fontWeight: "500",
  },

  activeTabText: {
    color: "#fff",
    fontWeight: "600",
  },

  list: {
    padding: 12,
  },

  headerContent: {
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#212121",
  },

  footerLoading: {
    paddingVertical: 12,
    alignItems: "center",
  },

  footerLoadingText: {
    fontSize: 13,
    color: "#666",
  },

  emptyContainer: {
    paddingVertical: 60,
    alignItems: "center",
  },

  emptyText: {
    fontSize: 15,
    color: "#666",
  },
      createBtn: {
        margin: 12,
        padding: 14,
        borderRadius: 12,
        backgroundColor: "#4f46e5",
        alignItems: "center",
    },

    createText: {
        color: "#fff",
        fontWeight: "700",
    },
});

export default BookingListScreen;
