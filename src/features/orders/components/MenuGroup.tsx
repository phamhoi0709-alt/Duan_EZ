import React from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { MenuSection } from "../hooks/useOrderScreen";

const MenuGroupBase = ({ section }: { section: MenuSection }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{section.title}</Text>

        <View style={styles.cardGroup}>
            {section.items.map((item, idx) => (
                <TouchableOpacity
                    key={item.label}
                    style={[
                        styles.menuItem,
                        idx < section.items.length - 1 && styles.menuItemDivider,
                    ]}
                    onPress={item.onPress}
                >
                    <Ionicons name={item.icon} size={21} color="#555" />

                    <Text style={styles.menuLabel}>{item.label}</Text>

                    {item.badge !== undefined && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{item.badge}</Text>
                        </View>
                    )}

                    <Ionicons name="chevron-forward" size={16} color="#ccc" />
                </TouchableOpacity>
            ))}
        </View>
    </View>
);

export const MenuGroup = React.memo(MenuGroupBase);

const styles = StyleSheet.create({
    section: { marginTop: 12 },

    sectionTitle: {
        fontSize: 13,
        color: "#666",
        fontWeight: "600",
        paddingHorizontal: 16,
        paddingBottom: 8,
    },

    cardGroup: {
        backgroundColor: "#fff",
        marginHorizontal: 12,
        borderRadius: 12,
        overflow: "hidden",
    },

    menuItem: {
        flexDirection: "row",
        alignItems: "center",
        padding: 16,
    },

    menuItemDivider: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: "#eee",
    },

    menuLabel: {
        flex: 1,
        marginLeft: 12,
        fontSize: 15,
    },

    badge: {
        backgroundColor: "red",
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginRight: 8,
        minWidth: 20,
        alignItems: "center",
    },

    badgeText: {
        color: "#fff",
        fontSize: 11,
        fontWeight: "600",
    },
});
