import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    Image,
    Pressable,
    Platform,
    NativeScrollEvent,
    NativeSyntheticEvent,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import Animated, {
    Extrapolation,
    interpolate,
    interpolateColor,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useSharedValue,
    SharedValue,
} from "react-native-reanimated";
import { mediaUrl } from "../../../shared/config/media";

const { width: SCREEN_W } = Dimensions.get("window");

function buildSlideImageUrl(input?: string | null) {
    if (!input) return "";

    if (input.startsWith("http://") || input.startsWith("https://")) {
        return input;
    }

    return `https://account.ezsharing.vn/${input}`;
}

export type SystemEventSlide = {
    id: string | number;
    imageUrl?: string;
    imageSlug?: string;
    title?: string;
    subtitle?: string;
    onPress?: () => void;
    displayOrder?: number;
};

type Props = {
    slides: SystemEventSlide[];
    height?: number;
    borderRadius?: number;
    autoPlayMs?: number;
    horizontalPadding?: number;
    showGradientOverlay?: boolean;
};

const AnimatedFlatList = Animated.createAnimatedComponent(
    (Animated.FlatList as any) as typeof Animated.FlatList<SystemEventSlide>
);

export function SystemEventSlideshow({
    slides,
    height = 180,
    borderRadius = 16,
    autoPlayMs = 3500,
    horizontalPadding = 0,
    showGradientOverlay = true,
}: Props) {
    const itemW = SCREEN_W - horizontalPadding * 2;

    const listRef = useRef<any>(null);
    const scrollX = useSharedValue(0);

    const [index, setIndex] = useState(0);
    const indexRef = useRef(0);

    const isInteractingRef = useRef(false);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const clampIndex = useCallback(
        (i: number) => {
            if (!slides.length) return 0;
            return (i + slides.length) % slides.length;
        },
        [slides.length]
    );

    const scrollTo = useCallback(
        (i: number, animated = true) => {
            if (!slides.length) return;
            const next = clampIndex(i);
            indexRef.current = next;
            setIndex(next);

            listRef.current?.scrollToOffset?.({
                offset: next * itemW,
                animated,
            });
        },
        [clampIndex, itemW, slides.length]
    );

    const clearTimer = useCallback(() => {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
    }, []);

    const startTimer = useCallback(() => {
        clearTimer();
        if (!slides.length) return;

        timerRef.current = setInterval(() => {
            if (isInteractingRef.current) return;
            scrollTo(indexRef.current + 1, true);
        }, autoPlayMs);
    }, [autoPlayMs, clearTimer, scrollTo, slides.length]);

    useEffect(() => {
        startTimer();
        return () => clearTimer();
    }, [startTimer, clearTimer]);

    const onScroll = useAnimatedScrollHandler({
        onScroll: (e) => {
            scrollX.value = e.contentOffset.x;
        },
    });

    const onScrollBeginDrag = useCallback(() => {
        isInteractingRef.current = true;
        clearTimer();
    }, [clearTimer]);

    const onMomentumScrollEnd = useCallback(
        (e: NativeSyntheticEvent<NativeScrollEvent>) => {
            const next = Math.round(e.nativeEvent.contentOffset.x / itemW);
            indexRef.current = clampIndex(next);
            setIndex(indexRef.current);

            isInteractingRef.current = false;
            startTimer();
        },
        [clampIndex, itemW, startTimer]
    );

    const keyExtractor = useCallback((it: SystemEventSlide) => String(it.id), []);

    const getItemLayout = useCallback(
        (_: unknown, i: number) => ({
            length: itemW,
            offset: itemW * i,
            index: i,
        }),
        [itemW]
    );

    const renderItem = useCallback(
        ({ item, index: i }: { item: SystemEventSlide; index: number }) => {
            return (
                <SlideItem
                    item={item}
                    index={i}
                    itemWidth={itemW}
                    height={height}
                    radius={borderRadius}
                    scrollX={scrollX}
                    showGradientOverlay={showGradientOverlay}
                />
            );
        },
        [borderRadius, height, itemW, scrollX, showGradientOverlay]
    );

    if (!slides.length) return null;

    return (
        <View style={[styles.wrap, { paddingHorizontal: horizontalPadding }]}>
            <View style={{ height }}>
                <AnimatedFlatList
                    ref={listRef}
                    data={slides}
                    keyExtractor={keyExtractor}
                    renderItem={renderItem}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    bounces={false}
                    decelerationRate="fast"
                    snapToInterval={itemW}
                    snapToAlignment="start"
                    disableIntervalMomentum
                    onScroll={onScroll}
                    scrollEventThrottle={16}
                    onScrollBeginDrag={onScrollBeginDrag}
                    onMomentumScrollEnd={onMomentumScrollEnd}
                    getItemLayout={getItemLayout}
                    initialNumToRender={3}
                    windowSize={5}
                    removeClippedSubviews={Platform.OS === "android"}
                    contentContainerStyle={{}}
                />

                <Dots
                    slidesCount={slides.length}
                    itemWidth={itemW}
                    scrollX={scrollX}
                />
            </View>
        </View>
    );
}

function SlideItem(props: {
    item: SystemEventSlide;
    index: number;
    itemWidth: number;
    height: number;
    radius: number;
    scrollX: SharedValue<number>;
    showGradientOverlay: boolean;
}) {
    const { item, index, itemWidth, height, radius, scrollX, showGradientOverlay } = props;

    const imageUri = mediaUrl(item.imageSlug)
    const title = item.title || "";
    const subtitle = item.subtitle || "";

    const cardAnim = useAnimatedStyle(() => {
        const x = scrollX.value / itemWidth;
        const dist = x - index;

        const scale = interpolate(
            Math.abs(dist),
            [0, 1],
            [1, 0.94],
            Extrapolation.CLAMP
        );

        const opacity = interpolate(
            Math.abs(dist),
            [0, 1],
            [1, 0.7],
            Extrapolation.CLAMP
        );

        return {
            transform: [{ scale }],
            opacity,
        };
    });

    const imageAnim = useAnimatedStyle(() => {
        const x = scrollX.value / itemWidth;
        const dist = x - index;

        const translateX = interpolate(
            dist,
            [-1, 0, 1],
            [-16, 0, 16],
            Extrapolation.CLAMP
        );

        return {
            transform: [{ translateX }],
        };
    });

    return (
        <Pressable onPress={item.onPress} style={{ width: itemWidth, height }}>
            <Animated.View
                style={[
                    styles.card,
                    { borderRadius: radius, height },
                    cardAnim,
                ]}
            >
                <Animated.View style={[StyleSheet.absoluteFill, imageAnim]}>
                    <Image
                        source={{ uri: imageUri || undefined }}
                        style={[styles.image, { borderRadius: radius }]}
                        resizeMode="cover"
                    />
                </Animated.View>

                {showGradientOverlay && (
                    <LinearGradient
                        colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]}
                        start={{ x: 0.5, y: 0 }}
                        end={{ x: 0.5, y: 1 }}
                        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
                    />
                )}

                {!!title || !!subtitle ? (
                    <View style={styles.textWrap}>
                        {!!title && (
                            <Text numberOfLines={2} style={styles.title}>
                                {title}
                            </Text>
                        )}
                        {!!subtitle && (
                            <Text numberOfLines={1} style={styles.subtitle}>
                                {subtitle}
                            </Text>
                        )}
                    </View>
                ) : null}
            </Animated.View>
        </Pressable>
    );
}

function Dots(props: {
    slidesCount: number;
    itemWidth: number;
    scrollX: SharedValue<number>;
}) {
    const { slidesCount, itemWidth, scrollX } = props;

    return (
        <View style={styles.dotsWrap} pointerEvents="none">
            {Array.from({ length: slidesCount }).map((_, i) => (
                <Dot key={`dot-${i}`} index={i} itemWidth={itemWidth} scrollX={scrollX} />
            ))}
        </View>
    );
}

function Dot(props: {
    index: number;
    itemWidth: number;
    scrollX: SharedValue<number>;
}) {
    const { index, itemWidth, scrollX } = props;

    const anim = useAnimatedStyle(() => {
        const x = scrollX.value / itemWidth;

        const width = interpolate(
            x,
            [index - 1, index, index + 1],
            [6, 18, 6],
            Extrapolation.CLAMP
        );
        const opacity = interpolate(
            x,
            [index - 1, index, index + 1],
            [0.35, 1, 0.35],
            Extrapolation.CLAMP
        );
        const scale = interpolate(
            x,
            [index - 1, index, index + 1],
            [0.9, 1.0, 0.9],
            Extrapolation.CLAMP
        );

        const bg = interpolateColor(
            x,
            [index - 1, index, index + 1],
            [
                "rgba(255,255,255,0.45)",
                "rgba(255,255,255,0.95)",
                "rgba(255,255,255,0.45)",
            ]
        );

        return {
            width,
            opacity,
            transform: [{ scale }],
            backgroundColor: bg,
        };
    });

    return <Animated.View style={[styles.dot, anim]} />;
}



const styles = StyleSheet.create({
    wrap: {
        marginTop: 0,
    },

    card: {
        width: "95%",
        overflow: "hidden",
        backgroundColor: "#111827",
        ...Platform.select({
            ios: {
                shadowColor: "#000",
                shadowOpacity: 0.16,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 6 },
            },
            android: {
                elevation: 5,
            },
        }),
    },

    image: {
        width: "100%",
        height: "100%",
    },

    textWrap: {
        position: "absolute",
        left: 14,
        right: 14,
        bottom: 12,
    },

    title: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "800",
        letterSpacing: 0.2,
    },

    subtitle: {
        marginTop: 4,
        color: "rgba(255,255,255,0.85)",
        fontSize: 12,
        fontWeight: "600",
    },

    dotsWrap: {
        position: "absolute",
        bottom: 10,
        left: 0,
        right: 0,
        flexDirection: "row",
        justifyContent: "center",
        gap: 6,
    },

    dot: {
        height: 6,
        borderRadius: 999,
    },
});