import React from "react";
import {
    Pressable,
    Text,
    ActivityIndicator,
    StyleSheet,
    ViewStyle,
    TextStyle,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import { gradients } from "../../../theme/gradients";
import LinearGradient from "react-native-linear-gradient";

type ButtonSize = "sm" | "md" | "lg";
type ButtonVariant = "primary" | "outline" | "ghost";

export type AppButtonProps = {
    title: string;
    onPress: () => void;

    size?: ButtonSize;
    variant?: ButtonVariant;

    loading?: boolean;
    disabled?: boolean;

    leftIcon?: string;
    rightIcon?: string;

    containerStyle?: ViewStyle;
    textStyle?: TextStyle;
};

const HEIGHT_MAP: Record<ButtonSize, number> = {
    sm: 40,
    md: 46,
    lg: 52,
};

const FONT_MAP: Record<ButtonSize, number> = {
    sm: 13,
    md: 14,
    lg: 16,
};

const ICON_MAP: Record<ButtonSize, number> = {
    sm: 16,
    md: 18,
    lg: 20,
};

const AppButton: React.FC<AppButtonProps> = ({
    title,
    onPress,
    size = "md",
    variant = "primary",
    loading = false,
    disabled = false,
    leftIcon,
    rightIcon,
    containerStyle,
    textStyle,
}) => {
    const height = HEIGHT_MAP[size];
    const fontSize = FONT_MAP[size];
    const iconSize = ICON_MAP[size];

    const isDisabled = disabled || loading;
    return (
        <Pressable
            onPress={onPress}
            disabled={isDisabled}
            style={({ pressed }) => [
                containerStyle,
                pressed && !isDisabled && styles.pressed,
                isDisabled && styles.disabled,
            ]}
        >
            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={[
                    styles.base,
                    { height },
                    variant !== "primary" && styles[variant],
                ]}
            >
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <>
                        {leftIcon && (
                            <Icon
                                name={leftIcon}
                                size={iconSize}
                                color="#fff"
                                style={{ marginRight: 6 }}
                            />
                        )}

                        <Text style={[styles.text, { fontSize, color: "#fff" }, textStyle]}>
                            {title}
                        </Text>

                        {rightIcon && (
                            <Icon
                                name={rightIcon}
                                size={iconSize}
                                color="#fff"
                                style={{ marginLeft: 6 }}
                            />
                        )}
                    </>
                )}
            </LinearGradient>
        </Pressable>
    );
};

export default AppButton;

const styles = StyleSheet.create({
    base: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 10,
        width: '100%',
    },

    /* VARIANT */
    primary: {
        backgroundColor: "#2979ff",
    },
    outline: {
        borderWidth: 1,
        borderColor: "#2979ff",
        backgroundColor: "transparent",
    },
    ghost: {
        backgroundColor: "transparent",
    },
    text: {
        fontWeight: "600",
    },
    text_primary: {
        color: "#fff",
    },
    text_outline: {
        color: "#2979ff",
    },
    text_ghost: {
        color: "#2979ff",
    },

    /* STATE */
    pressed: {
        opacity: 0.85,
    },
    disabled: {
        opacity: 0.5,
    },
});
