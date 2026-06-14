import React, { useMemo, useState } from "react";
import {
    View,
    Text,
    TextInput,
    Pressable,
    TextInputProps,
    StyleSheet,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

import {
    INPUT_HEIGHT,
    INPUT_FONT_SIZE,
    INPUT_ICON_SIZE,
    type InputSize,
} from "../../../theme/input";
import { color } from "../../../theme/colors";

export type TextFieldProps = TextInputProps & {
    label?: string;
    iconName?: string;
    error?: string;
    isPassword?: boolean;
    size?: InputSize;
    disabled?: boolean;
};

const TextField: React.FC<TextFieldProps> = ({
    label,
    iconName,
    error,
    isPassword = false,
    size = "md",
    disabled = false,
    style,
    editable,
    onFocus,
    onBlur,
    ...props
}) => {
    const [secure, setSecure] = useState(isPassword);
    const [focused, setFocused] = useState(false);

    const { height, fontSize, iconSize } = useMemo(() => {
        return {
            height: INPUT_HEIGHT[size],
            fontSize: INPUT_FONT_SIZE[size],
            iconSize: INPUT_ICON_SIZE[size],
        };
    }, [size]);

    return (
        <View style={{ marginBottom: 14 }}>
            {label && <Text style={styles.label}>{label}</Text>}

            <View
                style={[
                    styles.container,
                    { height },
                    focused && styles.focused,
                    !!error && styles.error,
                    disabled && styles.disabled,
                ]}
            >
                {!!iconName && (
                    <Icon
                        name={iconName}
                        size={iconSize}
                        color={disabled ? "#aaa" : "#666"}
                        style={{ marginRight: 8 }}
                    />
                )}

                <TextInput
                    {...props}
                    editable={editable ?? !disabled}
                    secureTextEntry={secure}
                    placeholderTextColor="#999"
                    style={[styles.input, { fontSize }, style]}
                    onFocus={(e) => {
                        setFocused(true);
                        onFocus?.(e);
                    }}
                    onBlur={(e) => {
                        setFocused(false);
                        onBlur?.(e);
                    }}
                />

                {isPassword && (
                    <Pressable onPress={() => setSecure((v) => !v)} hitSlop={8}>
                        <Icon
                            name={secure ? "eye-off-outline" : "eye-outline"}
                            size={iconSize}
                            color="#666"
                        />
                    </Pressable>
                )}
            </View>

            {!!error && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );
};

export default TextField;

const styles = StyleSheet.create({
    label: {
        marginBottom: 6,
        fontWeight: "500",
    },
    container: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderRadius: 5,
        paddingHorizontal: 12,
        borderColor: "#ccc",
        backgroundColor: "#fff",
        width: "100%",
    },
    input: {
        flex: 1,
        color: "#000",
    },
    focused: {
        borderColor: color.textFieldFocused,
    },
    error: {
        borderColor: "#ff4d4f",
    },
    disabled: {
        backgroundColor: "#f2f2f2",
    },
    errorText: {
        color: "#ff4d4f",
        fontSize: 12,
        marginTop: 4,
    },
});
