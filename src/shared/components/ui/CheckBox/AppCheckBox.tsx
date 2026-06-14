import React from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle, TextStyle } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

export type AppCheckBoxProps = {
    label: string;
    checked: boolean;
    onChange: (next: boolean) => void;

    disabled?: boolean;
    error?: string;

    containerStyle?: ViewStyle;
    labelStyle?: TextStyle;
};

const AppCheckBox: React.FC<AppCheckBoxProps> = ({
    label,
    checked,
    onChange,
    disabled = false,
    error,
    containerStyle,
    labelStyle,
}) => {
    const toggle = () => {
        if (disabled) return;
        onChange(!checked);
    };

    return (
        <View style={[styles.wrapper, containerStyle]}>
            <Pressable onPress={toggle} style={styles.row} hitSlop={8}>
                <View
                    style={[
                        styles.box,
                        checked && styles.boxChecked,
                        !!error && styles.boxError,
                        disabled && styles.boxDisabled,
                    ]}
                >
                    {checked && <Icon name="checkmark" size={16} color="#fff" />}
                </View>

                <Text
                    style={[
                        styles.label,
                        disabled && styles.labelDisabled,
                        labelStyle,
                    ]}
                >
                    {label}
                </Text>
            </Pressable>

            {!!error && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );
};

export default AppCheckBox;

const styles = StyleSheet.create({
    wrapper: {
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
    },
    box: {
        width: 18,
        height: 18,
        borderRadius: 2,
        borderWidth: 1,
        borderColor: "#030303ff",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#fff",
    },
    boxChecked: {
        borderColor: "#2979ff",
        backgroundColor: "#2979ff",
    },
    boxError: {
        borderColor: "#ff4d4f",
    },
    boxDisabled: {
        backgroundColor: "#f2f2f2",
        borderColor: "#ddd",
    },
    label: {
        marginLeft: 10,
        fontSize: 14,
        color: "#111",
        flexShrink: 1,
    },
    labelDisabled: {
        color: "#999",
    },
    errorText: {
        marginTop: 4,
        fontSize: 12,
        color: "#ff4d4f",
    },
});
