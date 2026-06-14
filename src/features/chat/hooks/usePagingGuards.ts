// load more 
import * as React from "react";

export function usePagingGuards(args: {
    hasMore: boolean;
    loadingMore: boolean;
    nextCursor: string | null;
    loadMore: () => void;
    distanceToTopThreshold?: number;
    autoFillBuffer?: number;

    lockDelayMs?: number;
}) {
    const {
        hasMore,
        loadingMore,
        nextCursor,
        loadMore,
        distanceToTopThreshold = 120,
        autoFillBuffer = 80,
        lockDelayMs = 400,
    } = args;

    const endReachedLockRef = React.useRef(false);

    const viewportHRef = React.useRef(0);
    const contentHRef = React.useRef(0);
    const autoFillLockRef = React.useRef(false);

    React.useEffect(() => {
        if (!loadingMore) endReachedLockRef.current = false;
    }, [loadingMore]);

    const tryLoadMore = React.useCallback(() => {
        if (!hasMore || loadingMore) return;
        if (!nextCursor) return;

        if (endReachedLockRef.current) return;
        endReachedLockRef.current = true;

        loadMore();

        setTimeout(() => {
            endReachedLockRef.current = false;
        }, lockDelayMs);
    }, [hasMore, loadingMore, nextCursor, loadMore, lockDelayMs]);

    const onEndReached = React.useCallback(() => {
        tryLoadMore();
    }, [tryLoadMore]);
    const onScrollMaybeLoadMore = React.useCallback(
        (e: any) => {
            if (!hasMore || loadingMore) return;

            const ne = e?.nativeEvent;
            const contentOffset = ne?.contentOffset;
            const contentSize = ne?.contentSize;
            const layoutMeasurement = ne?.layoutMeasurement;

            if (!contentOffset || !contentSize || !layoutMeasurement) return;

            const distanceToTop =
                contentSize.height - layoutMeasurement.height - contentOffset.y;

            if (distanceToTop < distanceToTopThreshold) {
                tryLoadMore();
            }
        },
        [hasMore, loadingMore, distanceToTopThreshold, tryLoadMore]
    );

    const maybeAutoFill = React.useCallback(() => {
        if (!hasMore || loadingMore) return;
        if (!nextCursor) return;

        const viewportH = viewportHRef.current;
        const contentH = contentHRef.current;
        if (!viewportH || !contentH) return;

        if (contentH < viewportH + autoFillBuffer) {
            if (autoFillLockRef.current) return;
            autoFillLockRef.current = true;
            loadMore();
        }
    }, [hasMore, loadingMore, nextCursor, loadMore, autoFillBuffer]);

    React.useEffect(() => {
        if (!loadingMore) autoFillLockRef.current = false;
        requestAnimationFrame(maybeAutoFill);
    }, [loadingMore, maybeAutoFill]);

    const onLayout = React.useCallback(
        (e: any) => {
            viewportHRef.current = e?.nativeEvent?.layout?.height ?? 0;
            maybeAutoFill();
        },
        [maybeAutoFill]
    );

    const onContentSizeChange = React.useCallback(
        (_: any, h: number) => {
            contentHRef.current = h ?? 0;
            maybeAutoFill();
        },
        [maybeAutoFill]
    );

    return {
        // events
        onEndReached,
        onScrollMaybeLoadMore,
        onLayout,
        onContentSizeChange,

        // helpers
        tryLoadMore,
        maybeAutoFill,

        // refs (optional)
        viewportHRef,
        contentHRef,
    };
}
