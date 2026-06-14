import React from 'react';
import { View, Text, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { DomainInputScreenProps } from '../../../app/navigation/AppNavigator';
import LinearGradient from 'react-native-linear-gradient';
import { gradients } from '../../../shared/theme/gradients';
import AppButton from '../../../shared/components/ui/Button/AppButton';
import { useDomainActions } from '../hooks/useDomainActions';
import { color } from '../../../shared/theme/colors';
import TextField from '../../../shared/components/ui/TextField';
import { useBranding } from "../hooks/useBranding";

export default function DomainInput({ navigation }: DomainInputScreenProps) {
    const { domain, setDomain, loading, error, handleSave } =
        useDomainActions(() => navigation.navigate("Login"));

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.boxWrapper}>
                    <LinearGradient
                        colors={gradients.primaryVertical.colors}
                        start={gradients.primaryVertical.start}
                        end={gradients.primaryVertical.end}
                        style={styles.box}
                    />
                    <View style={styles.centerOverlay}>
                        <Image
                            style={styles.image}
                            source={require("../../../assets/images/solar_star-bold-duotone.png")}
                        />
                        <Text style={styles.title}>Chào mừng bạn đến với hệ thống!
                            Bắt đầu trải nghiệm của bạn
                            ngay bây giờ</Text>
                    </View>
                </View>
                <View style={styles.contentInput}>
                    <Text style={styles.titleInput}>Nhập hệ thống của bạn</Text>
                    <View style={styles.contentForm}>
                        <TextField
                            placeholder="Nhập domain tại đây (vd: ezsharing.vn)"
                            size="sm"
                            value={domain}
                            onChangeText={setDomain}
                            autoCapitalize="none"
                            autoCorrect={false}
                            error={error ?? undefined}
                            iconName="globe-outline"
                        />
                    </View>
                    <View style={styles.contentButton}>
                        <AppButton
                            size='sm'
                            onPress={handleSave}
                            title={loading ? "Đang lưu..." : "Tiếp tục"}
                            disabled={loading} />
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
    },

    boxWrapper: {
        width: '100%',
        height: '45%',
        position: 'relative'
    },

    box: {
        width: '100%',
        height: '100%',
    },
    centerOverlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: "center",
        alignItems: "center",
    },
    image: {
        width: 50,
        height: 50,
    },
    title: {
        width: '80%',
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: 'white',
        textAlign: 'center',
        marginTop: 16,
        fontWeight: '600',
    },
    contentInput: {
        width: "100%",
        flex: 1,
        alignItems: "center",
        backgroundColor: "#fff",
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        justifyContent: 'center',
        marginTop: -24,
        paddingTop: 20,
        paddingBottom: 24,

        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: -2 },

        elevation: 6,
    },
    titleInput: {
        fontSize: 16,
        color: color.textPrimary,
        fontWeight: 'bold',
    },
    contentForm: {
        width: '85%',
        height: '25%',
        alignItems: 'center',
        marginEnd: 16,
        marginTop: 30,
        marginStart: 16,
    },
    contentButton: {
        width: '85%',
        marginTop: 16
    }
})

