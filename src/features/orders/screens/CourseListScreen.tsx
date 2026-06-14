import React from "react";
import {
    View,
    FlatList,
    StyleSheet,
    RefreshControl,
    TouchableOpacity,
    Text,
    Linking,
    Platform,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { useCourseList } from "../hooks/useCourseList";
import { CourseCard } from "../../home/components/CourseCard";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import { useNavigation } from "@react-navigation/native";

const CourseListScreen = () => {
    const navigation = useNavigation<any>();

    const { courses, refresh, loading } = useCourseList();

    const renderCourse = React.useCallback(
        ({ item }: { item: any }) => (
            <View style={styles.cardWrap}>
                <CourseCard
                    course={item}
                    onPress={(course) => {
                        navigation.navigate("CourseDetail", {
                            courseId: course.id,
                        });
                    }}
                />
            </View>
        ),
        [navigation]
    );

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={gradients.primaryVertical.colors}
                style={styles.header}
            >

                <SafeAreaView>
                    <AppHeader
                        title="Danh sách khoá học"
                        leftMode="back"
                        onPressLeft={() => navigation.goBack()}
                        rightActions={[
                            {
                                icon: "search-outline",
                                onPress: () => { },
                                accessibilityLabel: "Tìm kiếm",
                            }
                        ]}
                    />
                </SafeAreaView>
            </LinearGradient>
            <TouchableOpacity
                style={styles.createBtn}
                onPress={() => Linking.openURL("https://account.ezsharing.vn/academy/courses-created")}
            >
                <Text style={styles.createText}>Tạo khoá học mới</Text>
            </TouchableOpacity>

            <FlatList
                data={courses}
                numColumns={2}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.list}
                columnWrapperStyle={styles.row}
                renderItem={renderCourse}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                updateCellsBatchingPeriod={24}
                windowSize={7}
                removeClippedSubviews={Platform.OS === "android"}
                refreshControl={
                    <RefreshControl refreshing={loading} onRefresh={refresh} />
                }
            />
        </View>
    );
};

export default CourseListScreen;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: color.backgroud },

    header: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
    },

    list: {
        padding: 12,
    },

    row: {
        justifyContent: "space-between",
    },

    cardWrap: {
        width: "48%",
        marginBottom: 12,
    },
    createBtn: {
        margin: 12,
        padding: 14,
        borderRadius: 12,
        backgroundColor: "#4f46e5",
        alignItems: "center",
    },

    createText: {
        color: "#fff",
        fontWeight: "700",
    },
});
