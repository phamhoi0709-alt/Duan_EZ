import { useState, useCallback, useEffect, useRef } from "react";
import { fetchBookings } from "../api/orders.api";
import type { Booking, BookingListParams } from "../types/orders.types";

export function useBookingList(initialParams?: Partial<BookingListParams>) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(initialParams?.page ?? 1);
  const [pageSize] = useState(initialParams?.pageSize ?? 10);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<Booking["status"] | undefined>(
    initialParams?.status
  );

  // Keep refs for stable callbacks
  const statusFilterRef = useRef(statusFilter);
  const loadingRef = useRef(false);

  // Update ref when statusFilter changes
  useEffect(() => {
    statusFilterRef.current = statusFilter;
  }, [statusFilter]);

  const loadBookings = useCallback(
    async (pageNum: number = 1, refresh: boolean = false) => {
      if (loadingRef.current) return;

      loadingRef.current = true;
      setLoading(true);
      try {
        const params: BookingListParams = {
          page: pageNum,
          pageSize,
        };
        const currentStatus = statusFilterRef.current;
        if (currentStatus) {
          params.status = currentStatus;
        }

        const result = await fetchBookings(params);
        console.log("📅 Bookings loaded:", result.items.length, "total:", result.total);

        if (refresh || pageNum === 1) {
          setBookings(result.items);
        } else {
          setBookings((prev) => [...prev, ...result.items]);
        }

        setTotal(result.total);
        setHasMore(result.hasMore);
        setPage(pageNum);
      } catch (error) {
        console.error("❌ Error loading bookings:", error);
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [pageSize]
  );

  // Load on mount and when filter changes
  useEffect(() => {
    loadBookings(1, true);
  }, [loadBookings, statusFilter]);

  const refresh = useCallback(() => loadBookings(1, true), [loadBookings]);

  const loadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadBookings(page + 1);
    }
  }, [hasMore, loading, page, loadBookings]);

  return {
    bookings,
    loading,
    page,
    pageSize,
    total,
    hasMore,
    statusFilter,
    setStatusFilter,
    refresh,
    loadMore,
  };
}
