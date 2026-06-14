import * as React from "react";
import {
    Modal,
    View,
    StyleSheet,
    Pressable,
    Text,
    Platform,
    useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
    withSpring,
    runOnJS,
    clamp,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

type Props = {
    visible: boolean;
    uri?: string | null;
    uris?: Array<string | null | undefined>;
    initialIndex?: number;
    onRequestClose: () => void;
    initialScale?: number;
};

const RNImage = require("react-native").Image;
const AnimatedImage = Animated.createAnimatedComponent(RNImage);

function clampIndex(index: number, total: number) {
    if (total <= 0) return 0;
    return Math.max(0, Math.min(index, total - 1));
}

export function ImageViewerModal({
    visible,
    uri = null,
    uris,
    initialIndex = 0,
    onRequestClose,
    initialScale = 1,
}: Props) {
    const insets = useSafeAreaInsets();
    const { width: screenWidth } = useWindowDimensions();

    const items = React.useMemo(() => {
        const list = Array.isArray(uris)
            ? uris.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
            : [];

        if (list.length > 0) return list;

        if (typeof uri === "string" && uri.trim().length > 0) {
            return [uri];
        }

        return [] as string[];
    }, [uri, uris]);

    const [currentIndex, setCurrentIndex] = React.useState(() =>
        clampIndex(initialIndex, items.length)
    );

    const scale = useSharedValue(initialScale);
    const savedScale = useSharedValue(initialScale);

    const tx = useSharedValue(0);
    const ty = useSharedValue(0);
    const savedTx = useSharedValue(0);
    const savedTy = useSharedValue(0);

    const swipeX = useSharedValue(0);
    const backdrop = useSharedValue(0);

    const indexSv = useSharedValue(0);
    const countSv = useSharedValue(items.length);

    // 0 = chưa lock hướng, 1 = ngang, 2 = dọc
    const panMode = useSharedValue<0 | 1 | 2>(0);

    const closeJS = React.useCallback(() => onRequestClose(), [onRequestClose]);

    React.useEffect(() => {
        countSv.value = items.length;
    }, [items.length, countSv]);

    React.useEffect(() => {
        indexSv.value = currentIndex;
    }, [currentIndex, indexSv]);

    const resetTransforms = React.useCallback(
        (animated = false) => {
            if (animated) {
                scale.value = withSpring(initialScale, { damping: 16, stiffness: 220 });
                tx.value = withSpring(0, { damping: 16, stiffness: 220 });
                ty.value = withSpring(0, { damping: 16, stiffness: 220 });
                swipeX.value = withTiming(0, { duration: 180 });
            } else {
                scale.value = initialScale;
                tx.value = 0;
                ty.value = 0;
                swipeX.value = 0;
            }

            savedScale.value = initialScale;
            savedTx.value = 0;
            savedTy.value = 0;
            panMode.value = 0;
        },
        [initialScale, scale, savedScale, tx, ty, savedTx, savedTy, swipeX, panMode]
    );

    React.useEffect(() => {
        if (!visible) return;

        const nextIndex = clampIndex(initialIndex, items.length);
        setCurrentIndex(nextIndex);
        indexSv.value = nextIndex;

        resetTransforms(false);
        backdrop.value = withTiming(1, { duration: 160 });
    }, [visible, initialIndex, items.length, backdrop, indexSv, resetTransforms]);

    React.useEffect(() => {
        if (!visible) return;
        resetTransforms(false);
    }, [currentIndex, visible, resetTransforms]);

    const animateClose = React.useCallback(() => {
        backdrop.value = withTiming(0, { duration: 150 }, (finished) => {
            if (finished) runOnJS(closeJS)();
        });
    }, [closeJS, backdrop]);

    const clampScale = (s: number) => {
        "worklet";
        return clamp(s, 1, 4);
    };

    const onDoubleTap = React.useCallback(() => {
        const next = savedScale.value > 1.01 ? 1 : 2.6;
        savedScale.value = next;
        scale.value = withSpring(next, { damping: 16, stiffness: 220 });

        if (next === 1) {
            savedTx.value = 0;
            savedTy.value = 0;
            tx.value = withSpring(0);
            ty.value = withSpring(0);
        }
    }, [savedScale, scale, savedTx, savedTy, tx, ty]);

    const animateToIndex = React.useCallback(
        (nextIndex: number, direction: -1 | 1) => {
            if (nextIndex < 0 || nextIndex >= items.length) {
                swipeX.value = withSpring(0, { damping: 16, stiffness: 220 });
                return;
            }

            if (nextIndex === currentIndex) {
                swipeX.value = withSpring(0, { damping: 16, stiffness: 220 });
                return;
            }

            const exitX = direction === -1 ? -screenWidth : screenWidth;

            swipeX.value = withTiming(exitX, { duration: 160 }, (finished) => {
                if (!finished) return;

                swipeX.value = -exitX;
                runOnJS(setCurrentIndex)(nextIndex);
                swipeX.value = withTiming(0, { duration: 180 });
            });
        },
        [currentIndex, items.length, screenWidth, swipeX]
    );

    const goPrev = React.useCallback(() => {
        if (currentIndex <= 0) return;
        animateToIndex(currentIndex - 1, 1);
    }, [currentIndex, animateToIndex]);

    const goNext = React.useCallback(() => {
        if (currentIndex >= items.length - 1) return;
        animateToIndex(currentIndex + 1, -1);
    }, [currentIndex, items.length, animateToIndex]);

    const doubleTap = Gesture.Tap()
        .numberOfTaps(2)
        .maxDuration(220)
        .onEnd((_e, success) => {
            if (!success) return;
            runOnJS(onDoubleTap)();
        });

    const pinch = Gesture.Pinch()
        .onUpdate((e) => {
            const next = clampScale(savedScale.value * e.scale);
            scale.value = next;
        })
        .onEnd(() => {
            const s = clampScale(scale.value);
            savedScale.value = s;
            scale.value = withSpring(s, { damping: 16, stiffness: 220 });

            if (s <= 1.01) {
                savedTx.value = 0;
                savedTy.value = 0;
                tx.value = withSpring(0);
                ty.value = withSpring(0);
            }
        });

    const pan = Gesture.Pan()
        .onBegin(() => {
            panMode.value = 0;
        })
        .onUpdate((e) => {
            const s = savedScale.value;

            // Khi đang zoom thì chỉ pan ảnh
            if (s > 1.01) {
                tx.value = savedTx.value + e.translationX;
                ty.value = savedTy.value + e.translationY;
                return;
            }

            const absX = Math.abs(e.translationX);
            const absY = Math.abs(e.translationY);

            // lock hướng sau khi người dùng kéo đủ xa
            if (panMode.value === 0) {
                if (absX > 12 || absY > 12) {
                    panMode.value = absX > absY ? 1 : 2;
                } else {
                    return;
                }
            }

            // Vuốt ngang => chuyển ảnh
            if (panMode.value === 1 && countSv.value > 1) {
                swipeX.value = e.translationX;
                ty.value = 0;
                backdrop.value = 1;
                return;
            }

            // Vuốt dọc => close
            if (panMode.value === 2) {
                ty.value = e.translationY;
                swipeX.value = 0;
                const a = 1 - Math.min(Math.abs(ty.value) / 420, 0.7);
                backdrop.value = a;
            }
        })
        .onEnd((e) => {
            const s = savedScale.value;

            if (s > 1.01) {
                savedTx.value = tx.value;
                savedTy.value = ty.value;
                panMode.value = 0;
                return;
            }

            // xử lý vuốt ngang
            if (panMode.value === 1 && countSv.value > 1) {
                const swipeThreshold = screenWidth * 0.2;
                const velocityThreshold = 700;
                const atIndex = indexSv.value;

                const movedLeft =
                    e.translationX < -swipeThreshold || e.velocityX < -velocityThreshold;
                const movedRight =
                    e.translationX > swipeThreshold || e.velocityX > velocityThreshold;

                backdrop.value = withTiming(1, { duration: 120 });
                ty.value = withSpring(0, { damping: 16, stiffness: 220 });
                savedTy.value = 0;

                if (movedLeft && atIndex < countSv.value - 1) {
                    runOnJS(animateToIndex)(atIndex + 1, -1);
                    panMode.value = 0;
                    return;
                }

                if (movedRight && atIndex > 0) {
                    runOnJS(animateToIndex)(atIndex - 1, 1);
                    panMode.value = 0;
                    return;
                }

                swipeX.value = withSpring(0, { damping: 16, stiffness: 220 });
                panMode.value = 0;
                return;
            }

            // xử lý vuốt dọc
            if (panMode.value === 2) {
                const shouldClose =
                    Math.abs(e.translationY) > 120 || Math.abs(e.velocityY) > 900;

                if (shouldClose) {
                    panMode.value = 0;
                    runOnJS(animateClose)();
                    return;
                }

                backdrop.value = withTiming(1, { duration: 160 });
                ty.value = withSpring(0, { damping: 16, stiffness: 220 });
                swipeX.value = withSpring(0, { damping: 16, stiffness: 220 });
                savedTy.value = 0;
                panMode.value = 0;
                return;
            }

            // fallback
            backdrop.value = withTiming(1, { duration: 160 });
            ty.value = withSpring(0, { damping: 16, stiffness: 220 });
            swipeX.value = withSpring(0, { damping: 16, stiffness: 220 });
            panMode.value = 0;
        });

    const composed = Gesture.Simultaneous(
        doubleTap,
        Gesture.Simultaneous(pinch, pan)
    );

    const backdropStyle = useAnimatedStyle(() => {
        return { opacity: backdrop.value };
    });

    const imageStyle = useAnimatedStyle(() => {
        const isZoomed = scale.value > 1.01 || savedScale.value > 1.01;

        return {
            transform: [
                { translateX: isZoomed ? tx.value : swipeX.value },
                { translateY: ty.value },
                { scale: scale.value },
            ],
        };
    });

    if (!visible) return null;

    const currentUri = items[currentIndex] ?? null;
    const showPager = items.length > 1;

    return (
        <Modal
            visible
            transparent
            statusBarTranslucent
            animationType="none"
            onRequestClose={animateClose}
        >
            <Animated.View style={[styles.backdrop, backdropStyle]} />

            <SafeAreaView style={styles.safe} edges={["top", "bottom", "left", "right"]}>
                <View style={[styles.topBar, { paddingTop: Platform.OS === "android" ? 8 : 0 }]}>
                    <View style={styles.topBarSide}>
                        <Pressable onPress={animateClose} style={styles.closeBtn} hitSlop={10}>
                            <Text style={styles.closeText}>✕</Text>
                        </Pressable>
                    </View>

                    <View style={styles.topBarCenter}>
                        {!!items.length && (
                            <Text style={styles.counterText}>
                                {currentIndex + 1}/{items.length}
                            </Text>
                        )}
                    </View>

                    <View style={styles.topBarSide} />
                </View>

                <View style={[styles.stage, { paddingBottom: insets.bottom }]}>
                    <GestureDetector gesture={composed}>
                        <Animated.View style={styles.imageWrap}>
                            {!!currentUri && (
                                <AnimatedImage
                                    source={{ uri: currentUri }}
                                    style={[styles.image, imageStyle]}
                                    resizeMode="contain"
                                />
                            )}
                        </Animated.View>
                    </GestureDetector>

                    {showPager && (
                        <>
                            <Pressable
                                onPress={goPrev}
                                style={[
                                    styles.navBtn,
                                    styles.navBtnLeft,
                                    currentIndex === 0 && styles.navBtnDisabled,
                                ]}
                                disabled={currentIndex === 0}
                                hitSlop={10}
                            >
                                <Text style={styles.navText}>‹</Text>
                            </Pressable>

                            <Pressable
                                onPress={goNext}
                                style={[
                                    styles.navBtn,
                                    styles.navBtnRight,
                                    currentIndex === items.length - 1 && styles.navBtnDisabled,
                                ]}
                                disabled={currentIndex === items.length - 1}
                                hitSlop={10}
                            >
                                <Text style={styles.navText}>›</Text>
                            </Pressable>
                        </>
                    )}
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "#000",
    },
    safe: {
        flex: 1,
    },
    topBar: {
        height: 52,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
    },
    topBarSide: {
        width: 56,
        alignItems: "flex-start",
        justifyContent: "center",
    },
    topBarCenter: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    counterText: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "700",
    },
    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.10)",
    },
    closeText: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "700",
    },
    stage: {
        flex: 1,
        justifyContent: "center",
    },
    imageWrap: {
        flex: 1,
        justifyContent: "center",
    },
    image: {
        width: "100%",
        height: "100%",
    },
    navBtn: {
        position: "absolute",
        top: "50%",
        marginTop: -24,
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.14)",
    },
    navBtnLeft: {
        left: 16,
    },
    navBtnRight: {
        right: 16,
    },
    navBtnDisabled: {
        opacity: 0.35,
    },
    navText: {
        color: "#fff",
        fontSize: 30,
        fontWeight: "600",
        lineHeight: 34,
        marginTop: -2,
    },
});