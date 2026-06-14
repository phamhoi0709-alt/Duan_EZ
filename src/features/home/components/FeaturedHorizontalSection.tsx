import React, { memo, useCallback } from "react";
import { View, FlatList, StyleSheet, ListRenderItem } from "react-native";
import SectionHeader from "./SectionHeader";

type Props<T> = {
    title?: string;
    actionText?: string;
    onPressAction?: () => void;

    data: T[];
    renderItem: ListRenderItem<T>;
    keyExtractor: (item: T, index: number) => string;

    itemWidth?: number;
    gap?: number;
    contentPaddingHorizontal?: number;
};

function FeaturedHorizontalSectionBase<T>({
    title = "Nổi bật",
    actionText = "Xem thêm",
    onPressAction,

    data,
    renderItem,
    keyExtractor,

    itemWidth = 200,
    gap = 12,
    contentPaddingHorizontal = 0,
}: Props<T>) {
    const Separator = useCallback(() => <View style={{ width: gap }} />, [gap]);

    const wrappedRenderItem = useCallback<ListRenderItem<T>>(
        (info) => <View style={{ width: itemWidth }}>{renderItem(info)}</View>,
        [itemWidth, renderItem]
    );

    return (
        <View>
            <SectionHeader
                title={title}
                actionText={actionText}
                onPressAction={onPressAction}
            />

            <FlatList
                data={data}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={keyExtractor}
                renderItem={wrappedRenderItem}
                ItemSeparatorComponent={Separator}
                contentContainerStyle={[
                    styles.listContent,
                    { paddingHorizontal: contentPaddingHorizontal },
                ]}
                initialNumToRender={4}
                windowSize={5}
                removeClippedSubviews
            />
        </View>
    );
}

// memo generic: cast nhẹ để TS không kêu
export const FeaturedHorizontalSection = memo(
    FeaturedHorizontalSectionBase
) as <T>(p: Props<T>) => React.ReactElement | null;


const styles = StyleSheet.create({
    listContent: { paddingBottom: 6 },
});
