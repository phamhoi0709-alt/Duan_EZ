import React from "react";
import { Animated, ImageStyle, StyleProp, StyleSheet, Text, View } from "react-native";

type BrandLogoProps = {
    uri?: string | null;          // url ảnh logo
    name?: string | null;         // tên hệ thống để lấy initials
    size?: number;                // đường kính
    style?: StyleProp<ImageStyle>;
};

function getInitials(name?: string | null) {
    const s = (name ?? "").trim();
    if (!s) return "A";
    // lấy chữ cái đầu của từ đầu tiên (hoặc bạn có thể lấy 2 chữ cái)
    return s[0].toUpperCase();
}

export default function BrandLogo({ uri, name, size = 100, style }: BrandLogoProps) {
    const initials = React.useMemo(() => getInitials(name), [name]);

    const opacity = React.useRef(new Animated.Value(0)).current;
    const [showImage, setShowImage] = React.useState(!!uri);
    const [failed, setFailed] = React.useState(false);

    // Khi uri thay đổi, reset fade
    React.useEffect(() => {
        opacity.setValue(0);
        setFailed(false);
        setShowImage(!!uri);
    }, [uri, opacity]);

    const onLoaded = () => {
        // fade-in khi load xong
        Animated.timing(opacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
        }).start();
    };

    const onError = () => {
        setFailed(true);
        setShowImage(false);
        opacity.setValue(0);
    };

    const radius = size / 2;

    return (
        <View style={[styles.wrap, { width: size, height: size, borderRadius: radius }]}>
            {/* Placeholder initials luôn nằm dưới */}
            <View style={[styles.initialsWrap, { borderRadius: radius }]}>
                <Text style={[styles.initialsText, { fontSize: size * 0.38 }]}>
                    {initials}
                </Text>
            </View>

            {showImage && !failed && !!uri && (
                <Animated.Image
                    source={{ uri }}
                    style={[
                        StyleSheet.absoluteFill,
                        { width: size, height: size, borderRadius: radius, opacity },
                        style,
                    ]}
                    resizeMode="cover"
                    onLoad={onLoaded}
                    onError={onError}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        overflow: "hidden",
        backgroundColor: "#fff",
    },
    initialsWrap: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f2f2f2",
    },
    initialsText: {
        fontWeight: "800",
        color: "#666",
    },
});
