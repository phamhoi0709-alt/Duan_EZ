import { useState, useCallback } from "react";
import { fetchCourseDetail } from "../api/orders.api";
import type { CourseDetail as ApiCourseDetail } from "../types/orders.types";
import { mediaUrl } from "../../../shared/config/media";

// UI CourseDetail (internal format)
export interface UICourseDetail {
  id: number;
  title: string;
  description: string;
  thumbnail: string;
  instructor: {
    id: number;
    fullName: string;
    avatar: string;
    bio: string;
  };
  price: number;
  originalPrice?: number;
  duration: number;
  totalLessons: number;
  totalStudents: number;
  rating: number;
  reviewCount: number;
  category: string;
  level: "beginner" | "intermediate" | "advanced";
  syllabus: any[];
  createdAt: string;
  updatedAt: string;
  courseLink: string;
  waitingList: Array<{ id: string; name: string; email: string; phone: string; registeredAt: string }>;
}

// Transform API data to UI format
function transformCourseDetail(apiData: ApiCourseDetail): UICourseDetail {
  const courseSlug = apiData.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  return {
    id: apiData.id,
    title: apiData.title,
    description: apiData.description,
    thumbnail: mediaUrl(apiData.coverFile) || "",
    instructor: {
      id: apiData.userId,
      fullName: apiData.userFullName,
      avatar: mediaUrl(apiData.userAvatarSlug) || "",
      bio: "",
    },
    price: apiData.price,
    originalPrice: apiData.strikethroughPrice || undefined,
    duration: 0,
    totalLessons: 0,
    totalStudents: apiData.totalStudents,
    rating: apiData.rateValue,
    reviewCount: apiData.totalReviews,
    category: apiData.categoryNames || "",
    level: "beginner",
    syllabus: [],
    createdAt: apiData.createdTime,
    updatedAt: apiData.updatedTime,
    courseLink: `https://ezsharing.vn/course/${apiData.id}/${courseSlug}`,
    waitingList: [],
  };
}

export function useCourseDetail(courseId: number) {
  const [course, setCourse] = useState<UICourseDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCourseDetail(courseId);
      const transformed = transformCourseDetail(data);
      setCourse(transformed);
    } catch (err) {
      setError("Không thể tải thông tin khóa học");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  return { course, loading, error, loadCourse };
}