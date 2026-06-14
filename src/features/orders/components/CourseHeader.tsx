import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import type { UICourseDetail } from "../hooks/useCourseDetail";

interface CourseHeaderProps {
  course: UICourseDetail;
}

export const CourseHeader = ({ course }: CourseHeaderProps) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}p`;
    }
    return `${mins} phút`;
  };

  return (
    <View style={styles.container}>
      <Image source={{ uri: course.thumbnail }} style={styles.thumbnail} />

      <View style={styles.content}>
        <Text style={styles.category}>{course.category}</Text>
        <Text style={styles.title}>{course.title}</Text>

        <View style={styles.metaRow}>
          <View style={styles.rating}>
            <Text style={styles.ratingStar}>⭐</Text>
            <Text style={styles.ratingText}>
              {course.rating} ({course.reviewCount} đánh giá)
            </Text>
          </View>
          <View style={styles.students}>
            <Text style={styles.studentsText}>👨‍🎓 {course.totalStudents} học viên</Text>
          </View>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatPrice(course.price)}</Text>
          {course.originalPrice && (
            <Text style={styles.originalPrice}>{formatPrice(course.originalPrice)}</Text>
          )}
          {course.originalPrice && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>
                -{Math.round((1 - course.price / course.originalPrice) * 100)}%
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 12,
  },

  thumbnail: {
    width: "100%",
    height: 180,
  },

  content: {
    padding: 16,
  },

  category: {
    fontSize: 12,
    color: "#6D28D9",
    fontWeight: "600",
    marginBottom: 4,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#212121",
    marginBottom: 8,
    lineHeight: 24,
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  rating: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
  },

  ratingStar: {
    fontSize: 14,
    marginRight: 4,
  },

  ratingText: {
    fontSize: 13,
    color: "#666",
  },

  students: {
    flexDirection: "row",
    alignItems: "center",
  },

  studentsText: {
    fontSize: 13,
    color: "#666",
  },

  priceRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  price: {
    fontSize: 22,
    fontWeight: "700",
    color: "#DC2626",
  },

  originalPrice: {
    fontSize: 14,
    color: "#999",
    textDecorationLine: "line-through",
    marginLeft: 8,
  },

  discountBadge: {
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },

  discountText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#DC2626",
  },
});