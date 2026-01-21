// src/screens/SuccessInputScreen.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient'; 
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { Audio } from 'expo-av';
import { Animated, Easing } from 'react-native';
import { useEffect, useRef} from 'react';


const { width, height } = Dimensions.get('window');

// --- DEFINISI TIPE NAVIGASI ---
type ProjectParams = {
    id: string;
    name: string;
    nominal: string;
    keterangan: string;
    status: 'Sedang Berjalan';
};

type RootStackParamList = {
  Home: { newProject?: ProjectParams };
  StokDashboard: undefined;
SuccessInput: {
  transaction?: {
    id: string;
    type: 'pemasukan' | 'pengeluaran';
    name: string;
    nominal: string;
    keterangan?: string;
    date: string;
    time?: string;
    projectId: string;
    projectName: string;
  };
  showReceipt?: boolean;
    successKey: number;
  returnTo?: 'StokDashboard' | 'Home' | 'ProjectDashboard';
  
  projectParams?: {        // 🔥 TAMBAHAN PENTING
    id: string;
    name: string;
  };
};


  TransactionDetail: {
    type: 'pemasukan' | 'pengeluaran';
    transactions: any[];
    projectName: string;
    projectId: string;
  };

  DetailInputProject: ProjectParams;

  ProjectDashboard: {
    id: string;
    name: string;
  };
};



type SuccessInputScreenRouteProp = RouteProp<RootStackParamList, 'SuccessInput'>;
type SuccessInputScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'SuccessInput'>;


// --- Komponen Utama SuccessInputScreen ---
const SuccessInputScreen: React.FC = () => {
  const navigation = useNavigation<SuccessInputScreenNavigationProp>();
  const route = useRoute<SuccessInputScreenRouteProp>();
const checkScale = useRef(new Animated.Value(0)).current;
const containerAnim = useRef(new Animated.Value(0)).current;

const returnTo = route.params?.returnTo;

const particles = useRef(
  Array.from({ length: 8 }).map(() => ({
    translateX: new Animated.Value(0),
    translateY: new Animated.Value(0),
    opacity: new Animated.Value(1),
    scale: new Animated.Value(1),
  }))
).current;


const soundRef = useRef<Audio.Sound | null>(null);

useEffect(() => {
  let isMounted = true;

  const playSound = async () => {
    try {
      // pastikan audio mode
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
      });

      // unload sound lama
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sc.mp3')
      );

      if (!isMounted) return;

      soundRef.current = sound;
      await sound.playAsync();
    } catch (error) {
      console.log('🔊 Sound error:', error);
    }
  };
  Animated.timing(containerAnim, {
  toValue: 1,
  duration: 500,
  easing: Easing.out(Easing.cubic),
  useNativeDriver: true,
}).start();

  playSound();

  return () => {
    isMounted = false;
    if (soundRef.current) {
      soundRef.current.unloadAsync();
      soundRef.current = null;
    }
  };
  
}, [route.params.successKey]);





  
  // Ambil semua parameter proyek
const { transaction, showReceipt = true } = route.params;

useEffect(() => {
  // reset
  checkScale.setValue(0);

  particles.forEach(p => {
    p.translateX.setValue(0);
    p.translateY.setValue(0);
    p.opacity.setValue(1);
    p.scale.setValue(1);
  });

  const particleAnimations = particles.map((p, i) => {
    const angle = (i / particles.length) * Math.PI * 2;
    const distance = 50;

    return Animated.parallel([
      Animated.timing(p.translateX, {
        toValue: Math.cos(angle) * distance,
        duration: 500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(p.translateY, {
        toValue: Math.sin(angle) * distance,
        duration: 500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(p.opacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(p.scale, {
        toValue: 0.3,
        duration: 500,
        useNativeDriver: true,
      }),
    ]);
  });

  Animated.sequence([
    Animated.spring(checkScale, {
      toValue: 1,
      friction: 5,
      tension: 140,
      useNativeDriver: true,
    }),
    Animated.stagger(40, particleAnimations),
  ]).start();

}, [route.params.successKey]);




const handleViewReceipt = () => {
  if (!transaction) return;

  navigation.navigate('TransactionDetail', {
    type: transaction.type,
    transactions: [transaction],
    projectName: transaction.projectName,
    projectId: transaction.projectId,
  });
};

const handleClose = () => {
  if (returnTo === 'ProjectDashboard' && route.params?.projectParams) {
    navigation.reset({
      index: 0,
      routes: [
        {
          name: 'ProjectDashboard',
          params: route.params.projectParams,
        },
      ],
    });
    return;
  }

  navigation.reset({
    index: 0,
    routes: [{ name: returnTo ?? 'Home' }],
  });
};







return (
  <View style={styles.container}>
    <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />

<Animated.View
  style={[
    styles.content,
    {
      opacity: containerAnim,
      transform: [
        {
          translateY: containerAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [16, 0],
          }),
        },
      ],
    },
  ]}
>
  {/* ICON + PARTICLES */}
  <View style={{ alignItems: 'center', marginBottom: 24 }}>
    {particles.map((p, index) => (
      <Animated.View
        key={index}
        style={{
          position: 'absolute',
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: '#7C4DFF',
          opacity: p.opacity,
          transform: [
            { translateX: p.translateX },
            { translateY: p.translateY },
            { scale: p.scale },
          ],
        }}
      />
    ))}

    <Animated.View style={{ transform: [{ scale: checkScale }] }}>
      <LinearGradient
        colors={['#7C4DFF', '#5C75F0']}
        style={styles.iconBackground}
      >
        <Ionicons name="checkmark" size={60} color="#fff" />
      </LinearGradient>
    </Animated.View>
  </View>

  {/* TEXT */}
  <Text style={styles.successText}>Berhasil Terinput</Text>
  <Text style={styles.subText}>
    Hasil Input telah berhasil disimpan✨.
  </Text>

  {/* VIEW RECEIPT */}
  {showReceipt && transaction && (
    <TouchableOpacity
      style={styles.secondaryButton}
      onPress={handleViewReceipt}
    >
      <Text style={styles.secondaryButtonText}>Lihat Struk</Text>
    </TouchableOpacity>
  )}

  {/* CLOSE */}
  <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
    <LinearGradient
      colors={['#5C75F0', '#7C4DFF']}
      style={styles.closeButtonGradient}
    >
      <Text style={styles.closeButtonText}>Close</Text>
    </LinearGradient>
  </TouchableOpacity>
</Animated.View>

  </View>
);
};

// Stylesheet
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        justifyContent: 'center', 
        alignItems: 'center', 
      },
      content: {
        alignItems: 'center',
        padding: 20,
        width: '80%', 
      },
secondaryButton: {
  width: '100%',
  paddingVertical: 12,
  alignItems: 'center',
  marginBottom: 0,
},

secondaryButtonText: {
  color: '#5C75F0',
  fontSize: 15,
  fontWeight: '600',
},

subText: {
  fontSize: 14,
  color: '#777',
  marginBottom: 150,
  textAlign: 'center',
},

      iconBackground: {
        width: 110,
        height: 110,
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 5,
        shadowColor: '#5C75F0',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 15,
        elevation: 10,
      },
      sparkleDot1: { position: 'absolute', top: 120, left: 100, width: 8, height: 8, borderRadius: 4, backgroundColor: '#80DEEA', opacity: 0.7 },
      sparkleDot2: { position: 'absolute', top: 60, right: 100, width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFCC80', opacity: 0.7 },
      sparkleDot3: { position: 'absolute', bottom: 150, left: 150, width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#A1887F', opacity: 0.7 },
      sparkleLine1: { position: 'absolute', top: 70, left: 80, width: 25, height: 2, backgroundColor: '#FF8A65', transform: [{ rotate: '45deg' }], opacity: 0.6 },
      sparkleLine2: { position: 'absolute', bottom: 100, right: 100, width: 20, height: 2, backgroundColor: '#4FC3F7', transform: [{ rotate: '-30deg' }], opacity: 0.6 },
    
    
      successText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10, 
        textAlign: 'center', 
      },
      viewReceiptButton: {
        marginBottom: 15, 
      },
      viewReceiptText: {
        fontSize: 16,
        color: '#5C75F0', 
        fontWeight: '600',
        textDecorationLine: 'none', 
      },
      closeButton: {
        width: '100%',
        height: 50,
        borderRadius: 10,
        overflow: 'hidden',
        shadowColor: '#5C75F0', 
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 8,
      },
      closeButtonGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
      },
      closeButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
      },
});

export default SuccessInputScreen;