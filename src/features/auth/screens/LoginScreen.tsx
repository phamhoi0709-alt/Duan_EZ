import React from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Platform,
    StatusBar,
    KeyboardAvoidingView,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
} from "react-native-reanimated";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import TextField from "../../../shared/components/ui/TextField";
import AppCheckBox from "../../../shared/components/ui/CheckBox/AppCheckBox";
import AppButton from "../../../shared/components/ui/Button/AppButton";
import { useLoginActions } from "../hooks/useLoginActions";
import { useBranding } from "../hooks/useBranding";

const HEADER_HEIGHT = 160;

export default function LoginScreen() {
    const navigation = useNavigation<any>();
    const { email, setEmail, password, setPassword, loading, handleLogin } =
        useLoginActions();

    const { hasCustomDomain, displayDomain, reloadBranding } = useBranding();

    const [agree, setAgree] = React.useState(false);

    const floatY = useSharedValue(0);
    const pulse = useSharedValue(1);
    const formOpacity = useSharedValue(0);
    const formTranslateY = useSharedValue(18);

    useFocusEffect(
        React.useCallback(() => {
            reloadBranding();
        }, [reloadBranding])
    );

    React.useEffect(() => {
        floatY.value = withRepeat(
            withSequence(
                withTiming(-6, {
                    duration: 1500,
                    easing: Easing.inOut(Easing.quad),
                }),
                withTiming(0, {
                    duration: 1500,
                    easing: Easing.inOut(Easing.quad),
                })
            ),
            -1,
            false
        );

        pulse.value = withRepeat(
            withSequence(
                withTiming(1.05, {
                    duration: 1400,
                    easing: Easing.inOut(Easing.quad),
                }),
                withTiming(1, {
                    duration: 1400,
                    easing: Easing.inOut(Easing.quad),
                })
            ),
            -1,
            false
        );

        formOpacity.value = withTiming(1, {
            duration: 320,
            easing: Easing.out(Easing.quad),
        });

        formTranslateY.value = withTiming(0, {
            duration: 320,
            easing: Easing.out(Easing.quad),
        });
    }, [floatY, pulse, formOpacity, formTranslateY]);

    const heroAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: floatY.value }, { scale: pulse.value }],
    }));

    const formAnimatedStyle = useAnimatedStyle(() => ({
        opacity: formOpacity.value,
        transform: [{ translateY: formTranslateY.value }],
    }));

    const titleHint = hasCustomDomain
        ? `Hệ thống đã chọn: ${displayDomain}`
        : "Chưa chọn domain • đang dùng mặc định ezsharing.vn";

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.header}
            >
                {/* <TouchableOpacity
                    style={styles.domainBtn}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate("DomainInput")}
                >
                    <Ionicons name="globe-outline" size={18} color="#2979ff" />
                    <Text style={styles.domainBtnText}>
                        {hasCustomDomain ? "Đổi domain" : "Chọn domain"}
                    </Text>
                </TouchableOpacity> */}

                <View style={styles.heroWrap}>
                    <Animated.View style={[styles.heroCircle, heroAnimatedStyle]}>
                        <Ionicons name="globe-outline" size={34} color="#4F46E5" />
                    </Animated.View>
                </View>
            </LinearGradient>

            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={styles.flex}
            >
                <Animated.View style={[styles.sheet, formAnimatedStyle]}>
                    <View style={styles.form}>
                        <TextField
                            label="Email"
                            placeholder="Nhập email"
                            iconName="person-outline"
                            keyboardType="email-address"
                            size="sm"
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />

                        <TextField
                            label="Password"
                            placeholder="Nhập mật khẩu"
                            iconName="lock-closed-outline"
                            size="sm"
                            isPassword={true}
                            value={password}
                            onChangeText={setPassword}
                        />
                    </View>

                    <View style={styles.row}>
                        <AppCheckBox
                            label="Lưu thông tin"
                            checked={agree}
                            onChange={setAgree}
                        />
                        <TouchableOpacity activeOpacity={0.8}>
                            <Text style={styles.forgotText}>Quên mật khẩu</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.buttonWrap}>
                        <AppButton
                            size="sm"
                            title={loading ? "Đang đăng nhập..." : "Đăng nhập"}
                            onPress={handleLogin}
                            disabled={loading}
                        />
                    </View>
                </Animated.View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    container: {
        flex: 1,
        backgroundColor: "#F4F6FA",
    },
    header: {
        height: HEADER_HEIGHT,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    domainBtn: {
        position: "absolute",
        top:
            Platform.OS === "android"
                ? (StatusBar.currentHeight ?? 0) + 12
                : 54,
        right: 16,
        zIndex: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: "rgba(255,255,255,0.96)",
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 999,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },
    domainBtnText: {
        color: "#2979ff",
        fontSize: 15,
        fontWeight: "700",
    },
    heroWrap: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: -38,
        alignItems: "center",
        justifyContent: "center",
    },
    heroCircle: {
        width: 76,
        height: 76,
        borderRadius: 38,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOpacity: 0.12,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
    },
    sheet: {
        flex: 1,
        marginTop: 34,
        paddingTop: 54,
        paddingHorizontal: 24,
    },
    titleBox: {
        alignItems: "center",
        marginBottom: 22,
    },
    title: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
    },
    hint: {
        marginTop: 8,
        fontSize: 13,
        color: "#6B7280",
        textAlign: "center",
        lineHeight: 19,
        paddingHorizontal: 12,
    },
    form: {
        gap: 14,
    },
    row: {
        marginTop: 18,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    forgotText: {
        textDecorationLine: "underline",
        color: "#2979ff",
        fontSize: 15,
    },
    buttonWrap: {
        marginTop: 24,
    },
});
