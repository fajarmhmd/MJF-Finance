import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient'; 
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';


const { width, height } = Dimensions.get('window');

// --- DEFINISI TIPE NAVIGASI ---
// PASTIKAN NAMA RUTE INI SAMA PERSIS DENGAN YANG ADA DI AppNavigator.tsx
type RootStackParamList = {
  Home: undefined; 
  InputProject: undefined;
  NewProject: undefined; // <<-- PASTIKAN ADA
  MyProject: undefined; 
  SuccessInput: undefined; // Ditambahkan agar lengkap
};

type InputProjectScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'InputProject'>;


// --- Komponen Kartu Aksi ---
interface ActionCardProps {
  title: string;
  subtitle: string;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  onPress: () => void;
}


const ActionCard: React.FC<ActionCardProps> = ({
  title,
  subtitle,
  iconName,
  iconColor,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={cardStyles.cardContainer}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={cardStyles.textContainer}>
        <Text style={cardStyles.title}>{title}</Text>
        <Text style={cardStyles.subtitle}>{subtitle}</Text>
      </View>

      <Ionicons name={iconName} size={28} color={iconColor} />
    </TouchableOpacity>
  );
};


// --- Komponen Utama InputProjectScreen ---
const InputProjectScreen: React.FC = () => {
  const navigation = useNavigation<InputProjectScreenNavigationProp>(); 


  // 2️⃣ useState (biarkan sesuai kode Anda)

  const handleGoBack = () => {
    navigation.navigate('Home');
  };

  const handleGoHome = () => {
    navigation.replace('Home'); 
  };
  
  // Fungsi navigasi yang memanggil rute dari ActionCard

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();   // ⬅️ sama dengan tombol "<"
        return true;           // ⛔ cegah keluar aplikasi
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => {
        subscription.remove(); // ✅ cleanup WAJIB
      };
    }, [navigation])
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      
      {/* Header dengan Tombol Back */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Dashboard Project</Text>
      </View>
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* Tombol New Project >> Navigasi ke NewProjectScreen */}

        
        {/* Tombol My Project >> Navigasi ke MyProjectScreen (belum dibuat) */}
<ActionCard
  title="New Project"
  subtitle="Buat kategori Project"
  iconName="add-circle-outline"
  iconColor="#5C75F0"
  onPress={() => navigation.navigate('NewProject')}
/>

<ActionCard
  title="My Project"
  subtitle="Daftar Project"
  iconName="folder-open-outline"
  iconColor="#00B894"
  onPress={() => navigation.navigate('MyProject')}
/>


        
        <View style={{ height: height * 0.15 }} />
        
      </ScrollView>

      {/* Tombol Floating Home */}
      {/* <View style={styles.bottomButtonContainer}>
        <TouchableOpacity style={styles.homeButton} onPress={handleGoHome}>
          <LinearGradient
            colors={['#469FEF', '#5C75F0', '#6C56F0']} 
            style={styles.homeButtonGradient}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
          >
            <Ionicons name="home" size={24} color="#fff" />
            <Text style={styles.homeButtonText}>Home</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View> */}
    </View>
  );
};

// --- Stylesheet ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5', 
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 20,
    paddingBottom: 15,
    shadowOpacity: 0.06,
    shadowColor: '#000',
    backgroundColor: '#FFF',
    elevation: 4,
    shadowRadius: 10,
    borderRadius: 29,
    padding: 12,
  },
  backButton: {
    paddingRight: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  scrollContent: {
    paddingHorizontal: width * 0.05,
    paddingVertical: 20,
  },
  
  // Bottom Floating Button Container
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    alignItems: 'center',
    paddingBottom: height * 0.03, 
    backgroundColor: 'transparent',
  },
  homeButton: {
    width: width * 0.4, 
    height: 50,
    borderRadius: 25,
    overflow: 'hidden', 
    shadowColor: '#5C75F0', 
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 10,
  },
  homeButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  homeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  }
});

const cardStyles = StyleSheet.create({
  cardContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    backgroundColor: '#fff', 
    height: height * 0.1, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 12,
    color: '#666',
  },
  illustrationContainer: {
    width: width * 0.25,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  moneyIcon: { 
    width: 35,
    height: 20,
    backgroundColor: '#80CBC4',
    borderRadius: 5,
    marginRight: -10,
    transform: [{ translateY: 15 }, { rotateZ: '-10deg' }],
    zIndex: 10,
  },
  phoneMockup: {
    width: 35,
    height: 70,
    backgroundColor: '#333',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
    zIndex: 15,
    position: 'absolute', 
    right: 0, 
    top: '50%',
    transform: [{ translateY: -35 }],
  },
  screenArea: {
      width: 31,
      height: 66,
      backgroundColor: 'white',
      borderRadius: 6,
      justifyContent: 'center',
      alignItems: 'center',
  },
  cardIcon: { 
    width: 25,
    height: 40,
    backgroundColor: '#FF7043',
    borderRadius: 5,
    borderBottomColor: '#FFCC80',
    borderBottomWidth: 5,
  }
});

export default InputProjectScreen;