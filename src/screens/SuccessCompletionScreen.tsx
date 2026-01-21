// src/screens/SuccessCompletionScreen.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width, height } = Dimensions.get('window');

type ProjectParams = {
  id: string;
  name: string;
  nominal: string;
  keterangan: string;
  // status not passed from previous screen; we'll set it here:
};

type RootStackParamList = {
  Home: { completedProject?: ProjectParams } | undefined;
  SuccessCompletion: ProjectParams;
  FinishedProjectDetail: ProjectParams & { status?: 'Selesai' | 'Sedang Berjalan' };
};

type SuccessCompletionRouteProp = RouteProp<RootStackParamList, 'SuccessCompletion'>;
type SuccessCompletionNavigationProp = NativeStackNavigationProp<RootStackParamList, 'SuccessCompletion'>;

const SuccessCompletionScreen: React.FC = () => {
  const navigation = useNavigation<SuccessCompletionNavigationProp>();
  const route = useRoute<SuccessCompletionRouteProp>();

  // params: project without status (from DetailInputProject)
  const params = route.params;

  // Build completedProject with status Selesai
  const completedProject = {
    ...params,
    status: 'Selesai' as const,
  };

  const handleViewReceipt = () => {
    // 1) Kirim completedProject ke Home sehingga status berubah di history
    navigation.replace('Home' as any, { completedProject });

    // 2) Navigasi ke FinishedProjectDetail untuk melihat receipt
    // Setelah replace('Home'), navigation.navigate masih bekerja (stack berubah) — kita tetap coba navigate.
    // Jika navigator Anda berbeda, sesuaikan. Ini mengikuti pola yang ada di proyek Anda.
    navigation.navigate('FinishedProjectDetail' as any, completedProject);
  };

  const handleClose = () => {
    // Cukup kembali ke Home dan kirim completedProject
    navigation.replace('Home' as any, { completedProject });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />

      <View style={styles.content}>
        <LinearGradient colors={['#7C4DFF', '#5C75F0']} style={styles.iconBackground}>
          <Ionicons name="checkmark" size={60} color="#fff" />
        </LinearGradient>

        <Text style={styles.successText}>Berhasil di Selesaikan</Text>

        <TouchableOpacity onPress={handleViewReceipt} style={styles.viewReceiptButton}>
          <Text style={styles.viewReceiptText}>View receipt</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <LinearGradient colors={['#7C4DFF', '#5C75F0']} style={styles.closeButtonGradient}>
            <Text style={styles.closeButtonText}>Close</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center' },
  content: { alignItems: 'center', padding: 20, width: '80%' },
  iconBackground: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center', marginBottom: 30 },
  successText: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 20 },
  viewReceiptButton: { marginBottom: 20 },
  viewReceiptText: { color: '#5C75F0', fontWeight: '700' },
  closeButton: { width: '100%', borderRadius: 10, overflow: 'hidden' },
  closeButtonGradient: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center' },
  closeButtonText: { color: '#fff', fontWeight: '700' },
});

export default SuccessCompletionScreen;
