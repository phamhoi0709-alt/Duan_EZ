import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchContactPaginated,
  fetchContactStatistics,
} from "../api/contactApi";
import { fetchActivityHistory } from "../api/activityHistoryApi";
import type {
  ContactItem,
  ContactListParams,
  StatisticsPayload,
  ActivityHistoryParams,
  ActivityHistoryResponse,
  ActivityHistoryItem,
  User,
} from "../types/roadmap.types";

interface ContactListResponse {
  list: ContactItem[];
  page: number;
  pageSize: number;
  totalCount: number;
}

interface RoadmapState {
  // Contact / User List
  contacts: ContactItem[];
  contactPage: number;
  contactTotalCount: number;
  contactHasMore: boolean;
  contactLoading: boolean;

  // Statistics
  statistics: StatisticsPayload | null;
  statisticsLoading: boolean;

  // Activity History
  activities: ActivityHistoryItem[];
  activityPage: number;
  activityTotalCount: number;
  activityHasMore: boolean;
  activityLoading: boolean;

  // UI State
  sortKey: keyof User;
  sortDirection: "asc" | "desc";
}

const initialState: RoadmapState = {
  contacts: [],
  contactPage: 1,
  contactTotalCount: 0,
  contactHasMore: false,
  contactLoading: false,

  statistics: null,
  statisticsLoading: false,

  activities: [],
  activityPage: 1,
  activityTotalCount: 0,
  activityHasMore: false,
  activityLoading: false,

  sortKey: "email",
  sortDirection: "desc",
};

// Async Thunks
export const getContactList = createAsyncThunk(
  "roadmap/getContactList",
  async (params: ContactListParams) => {
    const res = await fetchContactPaginated(params);
    return res as ContactListResponse;
  }
);

export const getContactStatistics = createAsyncThunk(
  "roadmap/getContactStatistics",
  async () => {
    const res = await fetchContactStatistics();
    return res as StatisticsPayload;
  }
);

export const getActivityHistory = createAsyncThunk(
  "roadmap/getActivityHistory",
  async (params: ActivityHistoryParams) => {
    const res = await fetchActivityHistory(params);
    return res as ActivityHistoryResponse;
  }
);

const roadmapSlice = createSlice({
  name: "roadmap",
  initialState,
  reducers: {
    setSortConfig: (
      state,
      action: { payload: { key: keyof User; direction: "asc" | "desc" } }
    ) => {
      state.sortKey = action.payload.key;
      state.sortDirection = action.payload.direction;
    },
    resetContactList: (state) => {
      state.contacts = [];
      state.contactPage = 1;
      state.contactHasMore = false;
    },
    resetActivityHistory: (state) => {
      state.activities = [];
      state.activityPage = 1;
      state.activityHasMore = false;
    },
  },
  extraReducers: (builder) => {
    // Contact List
    builder
      .addCase(getContactList.pending, (state) => {
        state.contactLoading = true;
      })
      .addCase(getContactList.fulfilled, (state, action) => {
        state.contactLoading = false;
        state.contacts = action.payload.list;
        state.contactPage = action.payload.page;
        state.contactTotalCount = action.payload.totalCount;
        state.contactHasMore =
          action.payload.page * action.payload.pageSize <
          action.payload.totalCount;
      })
      .addCase(getContactList.rejected, (state) => {
        state.contactLoading = false;
      });

    // Statistics
    builder
      .addCase(getContactStatistics.pending, (state) => {
        state.statisticsLoading = true;
      })
      .addCase(getContactStatistics.fulfilled, (state, action) => {
        state.statisticsLoading = false;
        state.statistics = action.payload;
      })
      .addCase(getContactStatistics.rejected, (state) => {
        state.statisticsLoading = false;
      });

    // Activity History
    builder
      .addCase(getActivityHistory.pending, (state) => {
        state.activityLoading = true;
      })
      .addCase(getActivityHistory.fulfilled, (state, action) => {
        state.activityLoading = false;
        state.activities = action.payload.list;
        state.activityPage = action.payload.page;
        state.activityTotalCount = action.payload.totalCount;
        state.activityHasMore =
          action.payload.page * action.payload.pageSize <
          action.payload.totalCount;
      })
      .addCase(getActivityHistory.rejected, (state) => {
        state.activityLoading = false;
      });
  },
});

export const { setSortConfig, resetContactList, resetActivityHistory } =
  roadmapSlice.actions;

export default roadmapSlice.reducer;
