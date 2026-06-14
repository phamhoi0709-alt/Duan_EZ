import React from "react";
import { ScrollView, TouchableOpacity, Text, View, StyleSheet } from "react-native";

export type HeaderTabItem = { key: string; label: string };

export function ChatHeaderTabs(props: {
    items: HeaderTabItem[];
    activeKey: string;
    onChange: (key: string) => void;
}) {
    const { items, activeKey, onChange } = props;

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.wrap}
        >
            {items.map((t) => {
                const active = t.key === activeKey;
                return (
                    <TouchableOpacity
                        key={t.key}
                        onPress={() => onChange(t.key)}
                        activeOpacity={0.85}
                        style={s.tab}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`Tab ${t.label}`}
                    >
                        <Text style={[s.text, active && s.textActive]} numberOfLines={1}>
                            {t.label}
                        </Text>
                        <View style={[s.underline, active && s.underlineActive]} />
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
}

const s = StyleSheet.create({
    wrap: {
        paddingHorizontal: 0,
        gap: 16,
        alignItems: "flex-end",
    },
    tab: {
        paddingTop: 4,
    },
    text: {
        fontSize: 14,
        color: "rgba(255,255,255,0.75)",
        fontWeight: "500",
    },
    textActive: {
        color: "#FFFFFF",
        fontWeight: "800",
    },
    underline: {
        marginTop: 6,
        height: 2,
        borderRadius: 2,
        backgroundColor: "transparent",
    },
    underlineActive: {
        backgroundColor: "#FFFFFF",
    },
});
