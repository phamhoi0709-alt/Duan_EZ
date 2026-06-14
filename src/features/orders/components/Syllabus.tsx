import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import type { CourseDetail } from "../types/orders.types";

interface SyllabusProps {
  syllabus?: CourseDetail["syllabus"];
}

export const Syllabus = ({ syllabus }: SyllabusProps) => {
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
      <Text style={styles.sectionTitle}>Nội dung khóa học</Text>

      {(syllabus ?? []).map((chapter) => (
        <View key={chapter.id} style={styles.chapter}>
          <View style={styles.chapterHeader}>
            <Text style={styles.chapterTitle}>{chapter.title}</Text>
            <Text style={styles.chapterDuration}>{formatDuration(chapter.duration)}</Text>
          </View>

          <View style={styles.lessonList}>
            {chapter.lessons.map((lesson) => (
              <TouchableOpacity key={lesson.id} style={styles.lessonItem}>
                <View style={styles.lessonLeft}>
                  <Text style={styles.lessonIcon}>{lesson.isPreview ? "▶️" : "🔒"}</Text>
                  <Text style={styles.lessonTitle}>{lesson.title}</Text>
                </View>
                <Text style={styles.lessonDuration}>{formatDuration(lesson.duration)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#212121",
    marginBottom: 12,
  },

  chapter: {
    marginBottom: 16,
  },

  chapterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },

  chapterTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#212121",
    flex: 1,
  },

  chapterDuration: {
    fontSize: 13,
    color: "#666",
    marginLeft: 12,
  },

  lessonList: {
    paddingLeft: 8,
  },

  lessonItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
  },

  lessonLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  lessonIcon: {
    fontSize: 16,
    marginRight: 8,
  },

  lessonTitle: {
    fontSize: 14,
    color: "#212121",
  },

  lessonDuration: {
    fontSize: 13,
    color: "#999",
  },
});
