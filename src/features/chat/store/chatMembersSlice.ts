import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import type {
    ChatRoomParticipant,
    ChatRoomParticipantsQuery,
    ChatRoomParticipantsResponse,
} from "../types/member.types";
import {
    fetchChatRoomParticipants,
    fetchChatRoomParticipantsWithCursor,
} from "../api/chatMembersApi";

type ChatMembersState = {
    data: ChatRoomParticipantsResponse | null;
    loading: boolean;
    loadingMore: boolean;
    error: string | null;
    lastQuery: ChatRoomParticipantsQuery | null;
};

const initialState: ChatMembersState = {
    data: null,
    loading: false,
    loadingMore: false,
    error: null,
    lastQuery: null,
};

export const getChatRoomParticipants = createAsyncThunk(
    "chatMembers/getParticipants",
    async (input: ChatRoomParticipantsQuery, { rejectWithValue }) => {
        try {
            const data = await fetchChatRoomParticipants({
                id: input.id,
                page: input.page ?? 1,
                pageSize: input.pageSize ?? 10,
                keyWord: input.keyword,
            });
            return data as ChatRoomParticipantsResponse;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch chat members failed";
            return rejectWithValue(msg);
        }
    }
);

export const loadMoreChatMembers = createAsyncThunk(
    "chatMembers/loadMore",
    async (_: void, { getState, rejectWithValue }) => {
        try {

            const state: any = getState();
            const chatMembers: ChatMembersState = state.chatMembers;

            const lastQuery = chatMembers.lastQuery;
            const currentData = chatMembers.data;

            if (!lastQuery) {
                return {
                    list: [],
                    hasMore: false,
                    page: 1,
                    pageSize: 10,
                    totalCount: 0,
                } as ChatRoomParticipantsResponse;
            }

            const currentPage = Number(currentData?.page ?? 1);
            const pageSize = Number(currentData?.pageSize ?? 10);
            const totalCount = Number(currentData?.totalCount ?? 0);
            const currentListLength = (currentData?.list ?? []).length;
            const hasMore = !!currentData?.hasMore;


            if (!hasMore) {
                return {
                    list: [],
                    hasMore: false,
                    page: currentPage,
                    pageSize,
                    totalCount,
                } as ChatRoomParticipantsResponse;
            }

            const nextPage = currentPage + 1;
            const expectedItemsAtNextPage = nextPage * pageSize;


            const data = await fetchChatRoomParticipants({
                id: lastQuery.id,
                page: nextPage,
                pageSize: pageSize,
                keyWord: lastQuery.keyword,
            });


            return data as ChatRoomParticipantsResponse;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Load more chat members failed";
            return rejectWithValue(msg);
        }
    }
);
function getMembersArray(
    data: ChatRoomParticipantsResponse | null
): ChatRoomParticipant[] {
    if (!data) return [];
    const arr = (data as any)?.list;
    return Array.isArray(arr) ? (arr as ChatRoomParticipant[]) : [];
}

function setMembersArray(
    data: ChatRoomParticipantsResponse,
    members: ChatRoomParticipant[]
) {
    (data as any).list = members;
}

function mergeMembers(
    prev: ChatRoomParticipant[],
    next: ChatRoomParticipant[]
) {
    if (!next.length) return prev;
    const seen = new Set(prev.map((m) => String(m.id)));
    const out = prev.slice();
    for (const m of next) {
        const k = String(m.id);
        if (!seen.has(k)) {
            seen.add(k);
            out.push(m);
        }
    }
    return out;
}

const chatMembersSlice = createSlice({
    name: "chatMembers",
    initialState,
    reducers: {
        clearChatMembers(state) {
            state.data = null;
            state.loading = false;
            state.loadingMore = false;
            state.error = null;
            state.lastQuery = null;
        },

        addChatMember(state, action: PayloadAction<ChatRoomParticipant>) {
            if (!state.data) return;

            const members = getMembersArray(state.data);
            const exists = members.find((m) => Number(m.id) === Number(action.payload.id));

            if (!exists) {
                members.unshift(action.payload);
                setMembersArray(state.data, members);

                if (state.data.totalCount !== undefined) {
                    state.data.totalCount += 1;
                }
            }
        },

        removeChatMember(state, action: PayloadAction<{ memberId: number }>) {
            if (!state.data) return;

            const memberId = Number(action.payload.memberId);
            const members = getMembersArray(state.data);
            const filtered = members.filter((m) => Number(m.id) !== memberId);

            setMembersArray(state.data, filtered);

            if (state.data.totalCount !== undefined && members.length > filtered.length) {
                state.data.totalCount -= 1;
            }
        },

        updateChatMember(state, action: PayloadAction<ChatRoomParticipant>) {
            if (!state.data) return;

            const members = getMembersArray(state.data);
            const idx = members.findIndex(
                (m) => Number(m.id) === Number(action.payload.id)
            );

            if (idx >= 0) {
                members[idx] = { ...members[idx], ...action.payload };
                setMembersArray(state.data, members);
            }
        },
    },

    extraReducers: (builder) => {
        builder
            .addCase(getChatRoomParticipants.pending, (state, action) => {
                state.loading = true;
                state.error = null;
                state.lastQuery = action.meta.arg;
            })
            .addCase(getChatRoomParticipants.fulfilled, (state, action) => {
                state.loading = false;
                state.data = action.payload;
            })
            .addCase(getChatRoomParticipants.rejected, (state, action) => {
                state.loading = false;
                state.error = (action.payload as string) || "Unknown error";
            })

            .addCase(loadMoreChatMembers.pending, (state) => {
                state.loadingMore = true;
                state.error = null;
            })
            .addCase(loadMoreChatMembers.fulfilled, (state, action) => {
                state.loadingMore = false;

                if (!state.data) {
                    state.data = action.payload;
                    return;
                }

                const newList = Array.isArray(action.payload?.list)
                    ? action.payload.list
                    : [];

                if (!newList.length) {
                    state.data.hasMore = !!action.payload?.hasMore;
                    state.data.page = action.payload?.page ?? state.data.page;
                    return;
                }

                const prev = getMembersArray(state.data);

                const merged = mergeMembers(prev, newList);
                setMembersArray(state.data, merged);

                state.data.page = action.payload?.page ?? state.data.page;
                state.data.pageSize =
                    action.payload?.pageSize ?? state.data.pageSize;
                state.data.totalCount =
                    action.payload?.totalCount ?? state.data.totalCount;
                state.data.hasMore = !!action.payload?.hasMore;

            })
            .addCase(loadMoreChatMembers.rejected, (state, action) => {
                state.loadingMore = false;
                state.error = (action.payload as string) || "Unknown error";
            });
    }
});

export const {
    clearChatMembers,
    addChatMember,
    removeChatMember,
    updateChatMember,
} = chatMembersSlice.actions;

export default chatMembersSlice.reducer;