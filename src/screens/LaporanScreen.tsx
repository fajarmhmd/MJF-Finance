// [file name]: LaporanScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import {
  Dimensions,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width, height } = Dimensions.get('window');

interface RouteParams {
  from?: 'saldoKas' | 'project';
  focusedProject?: any;
}

const LaporanScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const params = route.params as RouteParams | undefined;

  /* ======================================================
     🔥 FIX UTAMA: 
     1. Jika dari project → langsung ke detail project
     2. Jika dari saldoKas → langsung ke detail saldo kas
     3. Jika tanpa params → tetap tampilkan menu pilihan
  ====================================================== */
  useEffect(() => {
    // Jika dari saldoKas, langsung navigasi ke LaporanSaldoKasScreen
    if (params?.from === 'saldoKas') {
      navigation.replace('LaporanSaldoKas', {
        from: 'saldoKas',
        isSpecificReport: true,
      });
      return;
    }
    
    // Jika dari project, langsung ke LaporanProjectScreen
    if (params?.from === 'project' && params.focusedProject) {
      navigation.replace('LaporanProject', {
        focusedProject: params.focusedProject,
      });
      return;
    }
  }, [params, navigation]);

  // Jika ada redirect, tidak perlu render apa-apa
  if (params?.from === 'saldoKas' || (params?.from === 'project' && params.focusedProject)) {
    return null;
  }

  /* =========================
     HANDLER
  ========================= */
  const handleSaldoKasPress = () => {
    navigation.navigate('LaporanSaldoKas', {
      from: 'saldoKas',
      isSpecificReport: true,
    });
  };

  const handleProjectLaporanPress = () => {
    // Navigasi ke Home atau Project Selection untuk memilih project
    navigation.navigate('Home', { 
      showProjectSelection: true 
    });
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerBack}
        >
          <Ionicons name="chevron-back" size={24} color="#222" />
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <Text style={styles.headerSmall}>Laporan Keuangan</Text>
          <Text style={styles.headerTitle}>Pilih Jenis Laporan</Text>
        </View>
      </View>

      {/* CONTENT */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.menuContainer}>
          {/* LAPORAN SALDO KAS */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={handleSaldoKasPress}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#5C3EFF', '#6C56F0']}
              style={styles.menuCardGradient}
            >
              <View style={styles.menuIcon}>
                <Ionicons name="wallet" size={32} color="#FFF" />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuTitle}>Laporan Saldo Kas</Text>
                <Text style={styles.menuDescription}>
                  Lihat ringkasan dan detail transaksi saldo kas
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>

          {/* LAPORAN PROYEK */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={handleProjectLaporanPress}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#2ECC71', '#27AE60']}
              style={styles.menuCardGradient}
            >
              <View style={styles.menuIcon}>
                <Ionicons name="business" size={32} color="#FFF" />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuTitle}>Laporan Proyek</Text>
                <Text style={styles.menuDescription}>
                  Lihat laporan keuangan per proyek
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
};

/* =========================
   STYLES
========================= */
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F9FB' },
  scrollContent: { flexGrow: 1, paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7ECF3',
  },
  headerBack: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  headerTextWrap: { flex: 1, marginLeft: 12 },
  headerSmall: { color: '#666', fontSize: 13, fontWeight: '500' },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0A0A0A',
  },
  menuContainer: { padding: 20, gap: 16 },
  menuCard: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 8,
  },
  menuCardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  menuIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  menuText: { flex: 1 },
  menuTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 4,
  },
  menuDescription: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 16,
  },
});

export default LaporanScreen;