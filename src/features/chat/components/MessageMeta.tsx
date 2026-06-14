import * as React from "react";
import { View, Text, StyleSheet } from "react-native";

export function MessageMeta({ text }: { text: string }) {
    const content = String(text ?? "").trim();
    if (!content) return null;

    return (
        <View style={styles.wrap}>
            <View style={styles.pill}>
                <Text style={styles.txt}>{content}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        alignItems: "center",
        paddingHorizontal: 24,
        paddingVertical: 8,
    },

    pill: {
        maxWidth: "92%",
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 999,
        backgroundColor: "rgba(15,23,42,0.05)",
    },

    txt: {
        fontSize: 12,
        lineHeight: 17,
        color: "rgba(15,23,42,0.58)",
        textAlign: "center",
        fontWeight: "600",
    },
});