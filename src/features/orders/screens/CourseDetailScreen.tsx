import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Text,
  StatusBar,
  Image,
  TextInput,
  Clipboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Icon from "react-native-vector-icons/Ionicons";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { useCourseDetail } from "../hooks/useCourseDetail";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import { useNavigation, useRoute } from "@react-navigation/native";

// Helper: Strip HTML tags from string
const stripHtml = (html: string): string => {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
};

const CourseDetailScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const courseId = route.params?.courseId;

  const { course, loading, error, loadCourse } = useCourseDetail(courseId);
  const [infoExpanded, setInfoExpanded] = useState(true);
  const [waitlistExpanded, setWaitlistExpanded] = useState(true);

  useEffect(() => {
    if (courseId) {
      loadCourse();
    }
  }, [courseId, loadCourse]);

  const handleCopyLink = useCallback(() => {
    if (course?.courseLink) {
      Clipboard.setString(course.courseLink);
    }
  }, [course]);

  const handleOpenLink = useCallback(() => {
    console.log("Open link:", course?.courseLink);
  }, [course]);

  const handleApprove = useCallback((studentId: string) => {
    console.log("Approve:", studentId);
  }, []);

  const handleReject = useCallback((studentId: string) => {
    console.log("Reject:", studentId);
  }, []);

  if (loading && !course) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={gradients.primaryVertical.colors} style={styles.header}>
          <SafeAreaView>
            <AppHeader
              title="Thông tin khoá học"
              leftMode="back"
              onPressLeft={() => navigation.goBack()}
            />
          </SafeAreaView>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <Text>Đang tải...</Text>
        </View>
      </View>
    );
  }

  if (error || !course) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={gradients.primaryVertical.colors} style={styles.header}>
          <SafeAreaView>
            <AppHeader
              title="Thông tin khoá học"
              leftMode="back"
              onPressLeft={() => navigation.goBack()}
            />
          </SafeAreaView>
        </LinearGradient>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error || "Không tìm thấy khóa học"}</Text>
        </View>
      </View>
    );
  }

  const courseLink = course.courseLink;
  const waitingList = course.waitingList || [];

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      <LinearGradient colors={gradients.primaryVertical.colors} style={styles.header}>
        <SafeAreaView>
          <AppHeader
            title="Thông tin khoá học"
            leftMode="back"
            onPressLeft={() => navigation.goBack()}
            rightActions={[
              {
                icon: "search-outline",
                onPress: () => console.log("search"),
                accessibilityLabel: "Tìm kiếm",
              },
            ]}
          />
        </SafeAreaView>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Thumbnail */}
        <View style={styles.thumbnailContainer}>
          {course.thumbnail ? (
            <Image source={{ uri: course.thumbnail }} style={styles.thumbnail} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={["#a855f7", "#7c3aed"]}
              style={styles.thumbnail}
            />
          )}
        </View>

        {/* Xem báo cáo */}
        <TouchableOpacity style={styles.reportButton} onPress={() => console.log("report")}>
          <Text style={styles.reportButtonText}>Xem báo cáo</Text>
        </TouchableOpacity>

        {/* Thông tin khoá học */}
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => setInfoExpanded(!infoExpanded)}
          >
            <Text style={styles.sectionTitle}>Thông tin khoá học</Text>
            <Icon
              name={infoExpanded ? "chevron-forward" : "chevron-down"}
              size={18}
              color="#666"
            />
          </TouchableOpacity>

          {infoExpanded && (
            <View style={styles.sectionContent}>
              <Text style={styles.courseName}>{course.title}</Text>
              <Text style={styles.courseDescription} numberOfLines={4}>
                {stripHtml(course.description)}
              </Text>

              {/* Stats row */}
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Icon name="people-outline" size={14} color="#666" />
                  <Text style={styles.statText}>{course.totalStudents ?? 19}</Text>
                </View>
                <Text style={styles.dot}>•</Text>
                <View style={styles.statItem}>
                  <Text style={styles.statText}>Đánh giá: </Text>
                  <Text style={styles.statText}>{course.rating ?? 4}</Text>
                  <Icon name="star" size={13} color="#f59e0b" />
                </View>
                <Text style={styles.dot}>•</Text>
                <View style={styles.statItem}>
                  <Icon name="logo-usd" size={13} color="#22c55e" />
                  <Text style={[styles.statText, { color: "#22c55e" }]}>
                    {course.price === 0 ? "Miễn phí" : `${course.price.toLocaleString("vi-VN")}đ`}
                  </Text>
                </View>
              </View>

              {/* Visibility & Status */}
              <View style={styles.badgeRow}>
                <View style={styles.statItem}>
                  <Icon name="eye-outline" size={14} color="#666" />
                  <Text style={styles.statText}>Công khai</Text>
                </View>
                <Text style={styles.dot}>•</Text>
                <View style={styles.publishedBadge}>
                  <Text style={styles.publishedText}>Đã xuất bản</Text>
                </View>
              </View>

              {/* Link khoá học */}
              <Text style={styles.linkLabel}>Link khoá học:</Text>
              <View style={styles.linkRow}>
                <TextInput
                  style={styles.linkInput}
                  value={courseLink}
                  editable={false}
                  numberOfLines={1}
                />
                <TouchableOpacity style={styles.linkIconBtn} onPress={handleCopyLink}>
                  <Icon name="copy-outline" size={18} color="#6D28D9" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.linkIconBtn} onPress={handleOpenLink}>
                  <Icon name="open-outline" size={18} color="#6D28D9" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Danh sách chờ xét duyệt */}
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => setWaitlistExpanded(!waitlistExpanded)}
          >
            <View style={styles.waitlistTitleRow}>
              <Text style={styles.sectionTitle}>Danh sách chờ xét duyệt</Text>
              {waitingList.length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{waitingList.length}</Text>
                </View>
              )}
            </View>
            <Icon
              name={waitlistExpanded ? "chevron-up" : "chevron-down"}
              size={18}
              color="#666"
            />
          </TouchableOpacity>

          {waitlistExpanded && (
            <View>
              {waitingList.map((student: any, index: number) => (
                <View key={student.id || index} style={styles.studentItem}>
                  <Text style={styles.studentName}>{student.name}</Text>
                  <View style={styles.studentInfoRow}>
                    <Text style={styles.studentInfo}>{student.email}</Text>
                    <Text style={styles.studentInfo}>  {student.phone}</Text>
                  </View>
                  <Text style={styles.studentDate}>
                    Đăng ký ngày {student.registeredAt}
                  </Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.rejectButton}
                      onPress={() => handleReject(student.id)}
                    >
                      <Text style={styles.rejectText}>Từ chối</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.approveButton}
                      onPress={() => handleApprove(student.id)}
                    >
                      <Text style={styles.approveText}>Phê duyệt</Text>
                    </TouchableOpacity>
                  </View>
                  {index < waitingList.length - 1 && <View style={styles.divider} />}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  header: {
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 16,
    color: "#DC2626",
  },

  // Thumbnail
  thumbnailContainer: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 12,
  },
  thumbnail: {
    width: "100%",
    height: 180,
    borderRadius: 12,
  },

  // Report button
  reportButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  reportButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },

  // Card
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 12,
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#212121",
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  // Course info
  courseName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#212121",
    marginBottom: 8,
  },
  courseDescription: {
    fontSize: 13,
    color: "#555",
    lineHeight: 20,
    marginBottom: 12,
  },

  // Stats
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 8,
    gap: 4,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 4,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  statText: {
    fontSize: 13,
    color: "#555",
  },
  dot: {
    color: "#999",
    marginHorizontal: 4,
  },
  publishedBadge: {
    backgroundColor: "#EDE9FE",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  publishedText: {
    fontSize: 12,
    color: "#7C3AED",
    fontWeight: "500",
  },

  // Link
  linkLabel: {
    fontSize: 13,
    color: "#444",
    marginBottom: 6,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 8,
    backgroundColor: "#FAFAFA",
  },
  linkInput: {
    flex: 1,
    fontSize: 13,
    color: "#555",
    paddingVertical: 8,
  },
  linkIconBtn: {
    padding: 6,
  },

  // Waitlist
  waitlistTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  badge: {
    backgroundColor: "#EF4444",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  studentItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  studentName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#212121",
    marginBottom: 4,
  },
  studentInfoRow: {
    flexDirection: "row",
    marginBottom: 2,
  },
  studentInfo: {
    fontSize: 13,
    color: "#555",
  },
  studentDate: {
    fontSize: 12,
    color: "#888",
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  rejectButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#7C3AED",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  rejectText: {
    color: "#7C3AED",
    fontSize: 14,
    fontWeight: "600",
  },
  approveButton: {
    flex: 1,
    backgroundColor: "#7C3AED",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  approveText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginTop: 12,
  },
});

export default CourseDetailScreen;