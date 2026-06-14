import React, { useState } from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity } from "react-native";
import type { Booking } from "../types/orders.types";

interface BookingItemProps {
  booking: Booking;
  onPress?: () => void;
  onCancel?: () => void;
  cancelling?: boolean;
}

const statusConfig: Record<
  Booking["status"],
  { label: string; color: string; bgColor: string }
> = {
  pending: { label: "Chờ xác nhận", color: "#F59E0B", bgColor: "#FEF3C7" },
  confirmed: { label: "Đã xác nhận", color: "#10B981", bgColor: "#D1FAE5" },
  cancelled: { label: "Đã hủy", color: "#6B7280", bgColor: "#F3F4F6" },
  completed: { label: "Hoàn thành", color: "#3B82F6", bgColor: "#DBEAFE" },
};

const paymentMethodLabels: Record<Booking["paymentMethod"], string> = {
  momo: "MoMo",
  vnpay: "VNPay",
  bank_transfer: "Chuyển khoản",
  cash: "Tiền mặt",
};

export const BookingItem = ({ booking, onPress, onCancel, cancelling = false }: BookingItemProps) => {
  const [imageError, setImageError] = useState(false);

  const formatPrice = (price: number) => {
    if (price === 0) return "Miễn phí";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatTime = (timeStr?: string | null) => {
    if (!timeStr) return "";
    try {
      return timeStr.substring(0, 5);
    } catch {
      return timeStr;
    }
  };

  const status = statusConfig[booking.status];
  const hasThumbnail = booking.courseThumbnail && booking.courseThumbnail.length > 0 && !imageError;

  const handleImageError = () => {
    console.log("📅 Image load error for:", booking.courseThumbnail);
    setImageError(true);
  };

  return (
    <View style={styles.container}>
      {hasThumbnail ? (
        <Image
          source={{ uri: booking.courseThumbnail }}
          style={styles.thumbnail}
          onError={handleImageError}
        />
      ) : (
        <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
          <Text style={styles.thumbnailPlaceholderText}>📅</Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={[styles.statusBadge, { backgroundColor: status.bgColor }]}>
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
          <Text style={styles.date}>
            {formatDate(booking.bookingDate)}
            {booking.note && formatTime(booking.note.split(" ")[1]) ? ` • ${formatTime(booking.note.split(" ")[1])}` : ""}
          </Text>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {booking.courseTitle}
        </Text>

        {booking.note && (
          <Text style={styles.note} numberOfLines={1}>
            Ghi chú: {booking.note}
          </Text>
        )}

        <View style={styles.bottomRow}>
          <View style={styles.paymentInfo}>
            <Text style={styles.price}>{formatPrice(booking.totalPrice)}</Text>
          </View>

          {booking.status === "pending" && (
            <TouchableOpacity
              style={[styles.cancelBtn, cancelling && styles.disabledBtn]}
              onPress={onCancel}
              disabled={cancelling}
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Text style={styles.cancelText}>{cancelling ? "Đang hủy..." : "Hủy"}</Text>
            </TouchableOpacity>
          )}

          {(booking.status === "confirmed" || booking.status === "completed") && (
            <TouchableOpacity style={styles.detailBtn} onPress={onPress}>
              <Text style={styles.detailText}>Chi tiết</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 12,
  },

  thumbnail: {
    width: 100,
    height: 100,
  },

  thumbnailPlaceholder: {
    width: 100,
    height: 100,
    backgroundColor: "#E0E7FF",
    alignItems: "center",
    justifyContent: "center",
  },

  thumbnailPlaceholderText: {
    fontSize: 32,
  },

  content: {
    flex: 1,
    padding: 12,
  },

  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },

  date: {
    fontSize: 11,
    color: "#999",
  },

  title: {
    fontSize: 14,
    fontWeight: "600",
    color: "#212121",
    marginBottom: 8,
    lineHeight: 18,
  },

  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },

  paymentInfo: {
    flex: 1,
  },

  note: {
    fontSize: 12,
    color: "#6B7280",
    fontStyle: "italic",
    marginBottom: 4,
  },

  paymentLabel: {
    fontSize: 11,
    color: "#666",
    marginBottom: 2,
  },

  price: {
    fontSize: 15,
    fontWeight: "700",
    color: "#212121",
  },

  cancelBtn: {
    minWidth: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#DC2626",
    alignItems: "center",
  },

  disabledBtn: {
    opacity: 0.55,
  },

  cancelText: {
    fontSize: 12,
    color: "#DC2626",
    fontWeight: "500",
  },

  detailBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#6D28D9",
  },

  detailText: {
    fontSize: 12,
    color: "#fff",
    fontWeight: "500",
  },
});
