import { StyleSheet, Text, View } from "react-native";
import { color } from "../../../shared/theme/colors";

function SectionHeader({
    title,
    actionText,
    onPressAction,
}: {
    title: string;
    actionText?: string;
    onPressAction?: () => void;
}) {
    return (
        <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{title}</Text>
            {!!actionText && (
                <Text onPress={onPressAction} style={styles.sectionAction}>
                    {actionText}
                </Text>
            )}
        </View>
    );
}

export default SectionHeader;
const styles = StyleSheet.create({
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: 14,
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: "700",
        color: color.textPrimary,
    },
    sectionAction: {
        fontSize: 12,
        fontWeight: "600",
        color: "#9CA3AF",
        textDecorationLine: 'underline'
    },
})