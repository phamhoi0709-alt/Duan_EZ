// Type trùng với API response thật
export interface CourseDetail {
  id: number;
  userFullName: string;
  userAvatarSlug: string;
  userId: number;
  totalStudents: number;
  title: string;
  description: string;
  categoryIds: number[];
  categoryNames: string;
  thumbnailFile: string;
  coverFile: string;
  strikethroughPrice: number;
  price: number;
  community: boolean;
  allowComment: boolean;
  sequentialVideo: boolean;
  classify: number;
  status: number;
  active: boolean;
  bookmark: number;
  rateValue: number;
  totalReviews: number;
  createdTime: string;
  updatedTime: string;
  syllabus?: CourseSyllabusChapter[];
}

export type CourseSyllabusLesson = {
  id: number;
  title: string;
  duration: number;
  isPreview?: boolean;
};

export type CourseSyllabusChapter = {
  id: number;
  title: string;
  duration: number;
  lessons: CourseSyllabusLesson[];
};

export interface Booking {
  id: number;
  courseId: number;
  courseTitle: string;
  courseThumbnail: string;
  bookingDate: string;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  totalPrice: number;
  paymentMethod: "momo" | "vnpay" | "bank_transfer" | "cash";
  transactionId?: string;
  note?: string;
}

export type BookingListParams = {
  page: number;
  pageSize: number;
  status?: Booking["status"];
};
