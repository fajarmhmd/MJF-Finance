// src/screens/SuccessScreen.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';

// Definisikan tipe untuk parameter navigasi di halaman ini
type SuccessRouteParams = {
  message: string;
  projectId?: string; // ID proyek yang baru saja diupdate
  projectName?: string; // Nama proyek
};

const SuccessScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { message, projectId, projectName } = route.params as SuccessRouteParams;

  const handleGoHome = () => {
    // Navigasi ke Home
    navigation.popToTop(); // Kembali ke tumpukan paling atas (asumsi Home adalah tumpukan pertama)
  };

  // Opsi: Navigasi ke Dashboard Proyek yang baru saja diupdate
  const handleGoToDashboard = () => {
    if (projectId && projectName) {
      // Menggunakan replace agar halaman success tidak menumpuk
      navigation.replace("ProjectDashboard", { id: projectId, name: projectName }); 
    }
  };


  return (
    <LinearGradient
      colors={['#8E2DE2', '#4A00E0']} // Contoh gradien warna yang cerah
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      
      <View style={styles.content}>
        <Ionicons name="checkmark-circle-outline" size={120} color="#fff" />
        <Text style={styles.title}>Berhasil!</Text>
        <Text style={styles.message}>{message}</Text>
      </View>

      <View style={styles.buttonContainer}>
        {/* Tombol ke Project Dashboard (jika ada data proyek) */}
        {projectId && (
            <TouchableOpacity style={styles.dashboardButton} onPress={handleGoToDashboard}>
                <Ionicons name="layers-outline" size={20} color="#4A00E0" style={{ marginRight: 8 }} />
                <Text style={styles.dashboardButtonText}>Lihat Dashboard Proyek</Text>
            </TouchableOpacity>
        )}

        {/* Tombol ke Home */}
        <TouchableOpacity style={styles.homeButton} onPress={handleGoHome}>
            <Ionicons name="home-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.homeButtonText}>Kembali ke Home</Text>
        </TouchableOpacity>
      </View>

    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    marginBottom: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    marginTop: 20,
  },
  message: {
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 30,
    fontWeight: '500',
  },
  buttonContainer: {
    width: '80%',
    alignItems: 'center',
  },
  dashboardButton: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 12,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  dashboardButtonText: {
    color: '#4A00E0',
    fontSize: 16,
    fontWeight: '700',
  },
  homeButton: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderColor: '#fff',
    borderWidth: 2,
    paddingVertical: 14,
    borderRadius: 12,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  homeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default SuccessScreen;