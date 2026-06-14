import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type {
    BioLink,
    PaginatedBioLink,
    BioLinkPaginatedBody,
} from "../types/biolink.types";
import { fetchBioLinksPaginated } from "../api/bioLinkApi";

const EMPTY_RESPONSE = "__EMPTY_RESPONSE__";

type BioLinkState = {
    data: PaginatedBioLink;
    initialLoading: boolean;
    refreshing: boolean;
    loadingMore: boolean;
    error: string | null;
    hasMore: boolean;
    stopFetching: boolean; // thêm cờ chặn gọi tiếp
};

const initialState: BioLinkState = {
    data: {
        list: [],
        page: 1,
        pageSize: 10,
        totalCount: 0,
    },
    initialLoading: false,
    refreshing: false,
    loadingMore: false,
    error: null,
    hasMore: true,
    stopFetching: false,
};

function mergeUniqueById(oldList: BioLink[], newList: BioLink[]) {
    const map = new Map<string, BioLink>();

    [...oldList, ...newList].forEach((item) => {
        map.set(String(item.id), item);
    });

    return Array.from(map.values());
}

export const getBioLinksPaginated = createAsyncThunk<
    PaginatedBioLink,
    BioLinkPaginatedBody,
    { rejectValue: string }
>(
    "bioLink/getBioLinksPaginated",
    async (input, { rejectWithValue }) => {
        try {
            const data = await fetchBioLinksPaginated(input);
            const payload = data?.payload;
            if (!payload || !Array.isArray(payload.list)) {
                return rejectWithValue(EMPTY_RESPONSE);
            }

            return payload;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch bio links failed";
            return rejectWithValue(msg);
        }
    }
);

const bioLinkSlice = createSlice({
    name: "bioLink",
    initialState,
    reducers: {
        clearBioLinks(state) {
            state.data = {
                list: [],
                page: 1,
                pageSize: 10,
                totalCount: 0,
            };
            state.initialLoading = false;
            state.refreshing = false;
            state.loadingMore = false;
            state.error = null;
            state.hasMore = true;
            state.stopFetching = false;
        },

        allowFetchBioLinksAgain(state) {
            state.stopFetching = false;
            state.hasMore = true;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getBioLinksPaginated.pending, (state, action) => {
                const page = Number(action.meta.arg?.page ?? 1);

                state.error = null;

                if (page <= 1) {
                    if (state.data.list.length > 0) {
                        state.refreshing = true;
                    } else {
                        state.initialLoading = true;
                    }
                } else {
                    state.loadingMore = true;
                }
            })
            .addCase(getBioLinksPaginated.fulfilled, (state, action) => {
                const page = Number(action.meta.arg?.page ?? 1);
                const payload = action.payload;

                if (page <= 1) {
                    state.data = {
                        ...payload,
                        list: Array.isArray(payload.list) ? payload.list : [],
                    };
                } else {
                    const mergedList = mergeUniqueById(
                        state.data.list || [],
                        payload.list || []
                    );

                    state.data = {
                        ...payload,
                        list: mergedList,
                    };
                }

                state.initialLoading = false;
                state.refreshing = false;
                state.loadingMore = false;
                state.error = null;
                state.stopFetching = false;

                const currentCount = state.data.list.length;
                const totalCount = Number(state.data.totalCount || 0);
                state.hasMore = currentCount < totalCount;
            })
            .addCase(getBioLinksPaginated.rejected, (state, action) => {
                state.initialLoading = false;
                state.refreshing = false;
                state.loadingMore = false;

                const page = Number(action.meta.arg?.page ?? 1);
                const payloadMsg = (action.payload as string) || "Unknown error";

                if (payloadMsg === EMPTY_RESPONSE) {
                    state.error = null;
                    state.hasMore = false;
                    state.stopFetching = true;

                    if (page <= 1) {
                        state.data = {
                            list: [],
                            page: 1,
                            pageSize: Number(action.meta.arg?.pageSize ?? 10),
                            totalCount: 0,
                        };
                    }

                    return;
                }

                state.error = payloadMsg;
            });
    },
});

export const { clearBioLinks, allowFetchBioLinksAgain } = bioLinkSlice.actions;
export default bioLinkSlice.reducer;