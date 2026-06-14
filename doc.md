# Luồng Dự Án EZSharing App

## 1. Tổng Quan Kiến Trúc

```
ezsharing_app/
├── src/
│   ├── app/                    # Cấu hình app-level
│   │   ├── navigation/         # Điều hướng chính
│   │   └── screens/            # BootScreen (màn hình khởi động)
│   │
│   ├── features/               # Các module tính năng (theo domain)
│   │   ├── auth/               # Đăng nhập, domain
│   │   ├── home/               # Trang chủ
│   │   ├── chat/               # Tin nhắn, phòng chat
│   │   ├── biolink/            # Trang cá nhân/bio link
│   │   ├── orders/             # Đơn hàng, khóa học
│   │   ├── profile/            # Hồ sơ, cài đặt
│   │   ├── roadmap/            # Lộ trình học tập
│   │   └── notifications/       # Thông báo
│   │
│   └── shared/                  # Dùng chung toàn app
│       ├── components/          # UI components dùng chung
│       ├── services/             # API clients, storage
│       ├── theme/               # Colors, gradients
│       └── types/               # Types dùng chung
```

---

## 2. Luồng Khởi Động App

```
┌─────────────────┐
│   BootScreen     │ ← Màn hình splash đầu tiên
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│  1. Kiểm tra Auth Session               │
│     ├── Có accessToken + domain?        │
│     │   └── Đi đến HomeTabs          │
│     └── Không có → DomainInput       │
│                                         │
│  2. Xử lý Deep Link (notification)      │
│     └── Nếu có roomId → Mở ChatRoom      │
│                                         │
│  3. Đăng ký thiết bị + FCM              │
│     └── Subscribe topic "all"           │
└─────────────────────────────────────────┘
```

---

## 3. Luồng Navigation

### 3.1. Cấu trúc Navigator Chính

```
RootNavigator (Native Stack)
├── BootScreen
├── DomainInputScreen      (Nhập domain)
├── LoginScreen            (Đăng nhập)
├── HomeTabs               (Bottom Tab Navigator)
│   ├── ChatStack          (Nested Stack)
│   │   ├── ChatScreens
│   │   └── ChatPageScreens
│   ├── BioLinkStack
│   ├── HomeScreen
│   ├── OrdersScreen
│   └── RoadmapScreen
├── NotificationScreen
├── ProfileStack           (Nested Stack)
│   ├── AccountSettingsScreen
│   ├── ReferralListScreen
│   └── PersonalAffiliateTransactionLogScreen
├── CourseListScreen
└── BookingListScreen
```

### 3.2. Luồng điều hướng chi tiết

```
User mở app
     │
     ▼
BootScreen kiểm tra session
     │
     ├── Có token → HomeTabs (Tab 3: Home - tab trung tâm)
     │
     └── Chưa login → DomainInput → Login → HomeTabs

Các Tab chính:
┌─────────┬─────────┬──────────┬──────────┬──────────┐
│  Chat   │   Bio   │   Home   │  Orders  │ Roadmap  │
│  (Tab1) │  (Tab2) │  (Tab3)  │  (Tab4)  │  (Tab5)  │
└─────────┴─────────┴──────────┴──────────┴──────────┘
```

### 3.3. Code mẫu Navigate

```typescript
import { useNavigation } from "@react-navigation/native";

// Navigate đến screen cùng stack
navigation.navigate("ChatPageScreens", { roomId: 123 });

// Navigate đến screen trong stack cha (ProfileStack)
navigation.navigate("ProfileStack", {
    screen: "AccountSettings"
});

// Navigate đến tab cụ thể
navigation.navigate("HomeTabs", {
    screen: "Chat",
    params: { screen: "ChatPageScreens", params: { roomId: 123 } }
});
```

---

## 4. Cấu Trúc Module Feature

Mỗi feature module có cấu trúc chuẩn:

```
feature_name/
├── api/                    # Các hàm gọi API
│   └── *.api.ts
├── components/             # Components của feature
│   └── *.tsx
├── hooks/                 # Custom hooks (logic tái sử dụng)
│   └── use*.ts
├── screens/               # Các màn hình
│   └── *.tsx
├── types/                 # TypeScript types
│   └── *.types.ts
└── services/               # Services riêng (nếu có)
    └── *.ts
```

---

## 5. Cách Gọi API

### 5.1. HTTP Client (Axios)

Dự án dùng **Axios** với 2 instance:

```typescript
// api - dùng cho authenticated requests (tự động gắn token)
import { api } from "@/shared/services/api/client";

// http - dùng cho public requests (baseURL: account.ezsharing.vn)
import { http } from "@/shared/services/api/client";
```

### 5.2. Các API đã có sẵn

```typescript
// AUTH
import { loginApi } from "@/features/auth/api/auth.api";
loginApi({ accountId, email, password, deviceId, platform, pushProvider, pushToken });

import { getEntityByDomainApi } from "@/features/auth/api/domain.api";
getEntityByDomainApi({ domain });

// HOME
import { fetchPublicCourses } from "@/features/home/api/homeApi";
fetchPublicCourses({ page: 1, pageSize: 10, accountId });

import { fetchPublicAffiliate } from "@/features/home/api/homeApi";
fetchPublicAffiliate({ page: 1, pageSize: 10 });

import { fetchPublicSlides } from "@/features/home/api/homeApi";
fetchPublicSlides();

// PROFILE
import { getDashboardOverview } from "@/features/profile/api/profileApi";
getDashboardOverview();

import { fetchMyProfileByToken } from "@/features/profile/api/profileApi";
fetchMyProfileByToken();

import { fetchMyOrders } from "@/features/profile/api/myOrdersApi";

// REFERRAL
import { fetchReferralPaginated } from "@/features/profile/api/referralApi";

// CHAT
import { fetchChatRooms } from "@/features/chat/api/chatRoomApi";
import { fetchChatMembers } from "@/features/chat/api/chatMembersApi";
import { fetchChatRoomResources } from "@/features/chat/api/chatRoomApi";

// BIO LINK
import { fetchBioLinkDetails } from "@/features/biolink/api/bioLinkApi";
import { fetchBioLinkAnalytics } from "@/features/biolink/api/bioLinkApi";

// NOTIFICATIONS
import { fetchNotifications } from "@/features/notifications/api/notification.api";
```

### 5.3. Auto Token Refresh

API client tự động refresh token khi hết hạn:

```typescript
// Interceptor đã được config sẵn:
// 1. Tự động gắn Authorization: Bearer {token}
// 2. Tự động refresh khi 401
// 3. Queue các request đang chờ refresh
```

### 5.4. Viết API mới

```typescript
// src/features/example/api/exampleApi.ts
import { api } from "@/shared/services/api/client";

// GET request
export async function fetchExampleList(params: ExampleParams) {
    const res = await api.get<ExampleResponse>("/api/example/list", { params });
    return res.data.payload;
}

// POST request
export async function createExample(body: ExampleBody) {
    const res = await api.post<ExampleResponse>("/api/example/create", body);
    return res.data.payload;
}

// Với public endpoint (không cần auth)
import { http } from "@/shared/services/api/client";
export async function fetchPublicData(body: PublicBody) {
    const res = await http.post("/api/public/endpoint", body);
    return res.data;
}
```

---

## 6. State Management

Dự án sử dụng **Custom Hooks** để quản lý state, không dùng Redux/Zustand.

### 6.1. Pattern Custom Hook

```typescript
// src/features/example/hooks/useExampleScreen.ts
import { useState, useCallback } from "react";
import { fetchExampleList } from "../api/exampleApi";

export function useExampleScreen() {
    const [data, setData] = useState<ExampleItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const result = await fetchExampleList({ page });
            setData(result);
        } finally {
            setLoading(false);
        }
    }, [page]);

    return { data, loading, loadData, page, setPage };
}
```

### 6.2. Các hooks có sẵn

```typescript
// Home
import { useHomeScreen } from "@/features/home/hooks/useHomeScreen";
import { useHomeHeader } from "@/features/home/hooks/useHomeHeader";

// Chat
import { useChatScreen } from "@/features/chat/hooks/useChatScreen";
import { useChatListHeader } from "@/features/chat/hooks/useChatListHeader";
import { usePagingGuards } from "@/features/chat/hooks/usePagingGuards";

// Orders
import { useCourseList } from "@/features/orders/hooks/useCourseList";
import { useOrderScreen } from "@/features/orders/hooks/useOrderScreen";
```

---

## 7. Authentication Flow

```
┌─────────────────────────────────────────────────────────┐
│                    AUTHENTICATION FLOW                   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  1. Nhập Domain                                         │
│     └── /api/entity/get-by-domain                       │
│                                                         │
│  2. Đăng nhập                                           │
│     └── /authen/user/login                              │
│         └── Lưu: accessToken, refreshToken, accountInfo │
│                                                         │
│  3. Lưu trữ credentials                                  │
│     └── AsyncStorage (auth.storage)                    │
│                                                         │
│  4. Boot kiểm tra                                       │
│     └── getAuthSession() → có token?                    │
│                                                         │
│  5. Token refresh (auto)                                │
│     └── Khi 401 → /authen/user/refresh                 │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Storage Keys

```typescript
import { STORAGE_KEYS } from "@/shared/services/storage/keys";

// Các keys:
// ACCESS_TOKEN, REFRESH_TOKEN, ACCOUNT_ID
// USER_INFO, APP_DOMAIN, INPUT_DOMAIN
// DEVICE_ID, PLATFORM, PUSH_PROVIDER, PUSH_TOKEN
```

---

## 8. Các Thành Phần UI Chung

```typescript
// Components trong src/shared/components/ui/

// Header
import AppHeader from "@/shared/components/ui/Header/AppHeader";
import ChatHeaderTabs from "@/shared/components/ui/Header/ChatHeaderTabs";

// Button
import AppButton from "@/shared/components/ui/Button/AppButton";

// Input
import TextField from "@/shared/components/ui/TextField/TextField";

// Dialog
import DialogComponent from "@/shared/components/ui/dialog/DialogComponent";

// Profile Side Sheet
import ProfileSideSheetContainer from "@/shared/components/ui/ProfileSideSheet";
```

---

## 9. Theme & Styling

```typescript
// Colors
import { color } from "@/shared/theme/colors";
// color.backgroud, color.textPrimary, color.ACTIVE, color.INACTIVE...

// Gradients
import { gradients } from "@/shared/theme/gradients";
// gradients.primaryVertical, gradients.primaryHorizontal...
```

---

## 10. Quick Reference

### Import Path Alias

```typescript
// @/ trỏ đến src/
import { api } from "@/shared/services/api/client";
import { color } from "@/shared/theme/colors";
import AppHeader from "@/shared/components/ui/Header/AppHeader";
```

### Type định nghĩa Navigation

```typescript
// Kiểu props của screen
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/app/navigation/types/RootStackParamList";

type Props = NativeStackScreenProps<RootStackParamList, "HomeTabs">;
```

### Socket (Chat Real-time)

```typescript
import { useChatSocket } from "@/features/chat/socket/ChatSocketProvider";
const { currentUserId, sendMessage, onMessage } = useChatSocket();
```

---

## 11. Checklist khi thêm feature mới

1. Tạo thư mục trong `src/features/`
2. Tạo `api/*.api.ts` - gọi API
3. Tạo `types/*.types.ts` - định nghĩa types
4. Tạo `hooks/use*.ts` - logic state
5. Tạo `screens/*.tsx` - UI screens
6. Thêm route vào Navigator tương ứng
7. Thêm type vào `RootStackParamList`