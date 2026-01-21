import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient'; 
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack'; 
import { Ionicons } from '@expo/vector-icons';
import { setOnboardingComplete } from '../utils/storage'; 

// --- DEFINISI TIPE NAVIGASI ---
type RootStackParamList = {
  Welcome: undefined; 
  Home: undefined;    
};

type WelcomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Welcome'>;

// --- KOMPONEN UTAMA ---
const { width, height } = Dimensions.get('window');

const WelcomeScreen: React.FC = () => {
  const navigation = useNavigation<WelcomeScreenNavigationProp>();

  const handlePress = async () => {
    await setOnboardingComplete(); 
    navigation.replace('Home'); 
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" /> 

      <LinearGradient
        colors={['#7B1FA2', '#4A148C']} // Ungu yang dalam dan kaya
        style={styles.backgroundGradient}
        start={{ x: 0.1, y: 0.1 }}
        end={{ x: 0.9, y: 0.9 }}
      >
        <View style={styles.topIllustration}>
          {/* Elemen Dekoratif Abstrak */}
          <View style={[styles.abstractShape, styles.shapeTopRight]} />
          <View style={[styles.abstractShape, styles.shapeBottomLeft]} />

          {/* Card Placeholder */}
          <View style={styles.cardPlaceholder}>
            
            {/* Logo MJF di posisi KIRI ATAS kartu */}
            <Text style={styles.cardLogo}>MJF</Text> 
            
            <View style={styles.cardDetailRow}>
              {/* Detail Kartu (Chip dan Garis) */}
              <View style={styles.cardChip}></View>
              <View style={styles.cardLinesContainer}>
                <View style={styles.cardLine1}></View>
                <View style={styles.cardLine2}></View>
              </View>
            </View>
          </View>
        </View>

        {/* Area teks utama */}
        <View style={styles.contentArea}>
          <Text style={styles.title}>MJF Finance</Text>
          <Text style={styles.subtitle}>Mengatur keuangan dan mengelola keuangan anda menjadi lebih mudah.</Text>
        </View>

        {/* Tombol navigasi */}
        <TouchableOpacity
          style={styles.navButton}
          onPress={handlePress}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-forward" size={30} color="#4A148C" /> 
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
};

// --- STYLING ---
const styles = StyleSheet.create({
  container: { flex: 1 },
  backgroundGradient: {
    flex: 1,
    paddingTop: height * 0.1,
    paddingHorizontal: width * 0.08,
    paddingBottom: height * 0.05,
    justifyContent: 'space-between',
  },
  
  // --- Ilustrasi Kartu dan Dekorasi ---
  topIllustration: {
    flex: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  abstractShape: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 999,
  },
  shapeTopRight: {
    width: width * 0.4, height: width * 0.4, top: '15%', right: '0%', transform: [{ translateX: width * 0.2 }],
  },
  shapeBottomLeft: {
    width: width * 0.3, height: width * 0.3, bottom: '5%', left: '0%', transform: [{ translateY: height * 0.05 }],
  },
  cardPlaceholder: {
    width: width * 0.75,
    height: width * 0.5,
    backgroundColor: 'rgba(255, 255, 255, 0.25)', 
    borderRadius: 25, 
    transform: [{ rotateZ: '-12deg' }], 
    // Diubah menjadi flex-start untuk menempatkan logo di atas
    justifyContent: 'flex-start', 
    alignItems: 'flex-start',
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 }, 
    shadowOpacity: 0.6,
    shadowRadius: 15,
    elevation: 20,
    zIndex: 10, 
  },
  cardLogo: { // Styling baru untuk teks MJF
    fontSize: 28, // Ukuran sedikit lebih besar
    fontWeight: '900', // Sangat tebal
    color: '#FFF',
    // Posisikan di kiri atas kartu, margin disesuaikan dengan padding
    marginBottom: 1,
    marginTop: 10,
    marginLeft: 10, 
    opacity: 0.9,
    // Kita tambahkan letter spacing agar terlihat lebih berkelas
    letterSpacing: 1, 
  },
  cardDetailRow: {
    // Container untuk chip dan garis agar berada di bagian tengah/bawah
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: height * 0.04, // Dorong ke bawah
  },
  cardChip: {
    width: 50, height: 40, 
    backgroundColor: '#FBC02D', 
    borderRadius: 8, 
    marginRight: 10,
    marginLeft: 10,
  },
  cardLinesContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
  },
  cardLine1: {
    width: width * 0.3, // Lebih lebar
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.8)', 
    borderRadius: 5, 
    marginBottom: 8,
  },
  cardLine2: {
    width: width * 0.2, // Lebih pendek
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 5,
  },

  // --- Area Teks dan Tombol ---
  contentArea: {
    flex: 1,
    justifyContent: 'flex-end',
    marginBottom: height * 0.03,
  },
  title: {
    fontSize: 38, 
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18, 
    color: '#FFF',
    lineHeight: 28,
  },
  navButton: {
    width: 65, height: 65, borderRadius: 32.5, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', alignSelf: 'flex-end', 
    shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8,
  },
});

export default WelcomeScreen;