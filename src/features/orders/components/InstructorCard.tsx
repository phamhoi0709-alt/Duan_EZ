import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import type { UICourseDetail } from "../hooks/useCourseDetail";

interface InstructorCardProps {
  instructor: UICourseDetail["instructor"];
}

export const InstructorCard = ({ instructor }: InstructorCardProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Giảng viên</Text>

      <View style={styles.card}>
        <Image source={{ uri: instructor.avatar }} style={styles.avatar} />

        <View style={styles.info}>
          <Text style={styles.name}>{instructor.fullName}</Text>
          <Text style={styles.bio} numberOfLines={2}>
            {instructor.bio}
          </Text>
        </View>
      </View>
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

  card: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 12,
  },

  info: {
    flex: 1,
  },

  name: {
    fontSize: 15,
    fontWeight: "600",
    color: "#212121",
    marginBottom: 4,
  },

  bio: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
  },
});