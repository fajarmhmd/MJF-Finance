// src/screens/DetailInputProject.tsx
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width, height } = Dimensions.get('window');

// --- TYPE PROJECT ---
type ProjectParams = {
  id: string;
  name: string;
  nominal: string; // string angka mentah, e.g. "10000"
  keterangan: string;
  status: 'Sedang Berjalan' | 'Selesai';
};

type RootStackParamList = {
  Home: { newProject?: ProjectParams; deletedId?: string; completedProject?: ProjectParams } | undefined;
  DetailInputProject: ProjectParams;
  SuccessCompletion: Omit<ProjectParams, 'status'>;
  SuccessDeletion: { id: string } | undefined;
  FinishedProjectDetail: ProjectParams;
};

type DetailInputProjectRouteProp = RouteProp<RootStackParamList, 'DetailInputProject'>;
type DetailInputProjectNavigationProp = NativeStackNavigationProp<RootStackParamList, 'DetailInputProject'>;

// Helper format rupiah (tampilan)
const formatRupiah = (amount: string) => {
  if (!amount) return 'Rp. 0';
  const cleaned = amount.replace(/[^0-9]/g, '');
  if (!cleaned) return 'Rp. 0';
  const num = parseInt(cleaned, 10);
  return 'Rp. ' + num.toLocaleString('id-ID');
};

const DetailInputProjectScreen: React.FC = () => {
  const navigation = useNavigation<DetailInputProjectNavigationProp>();
  const route = useRoute<DetailInputProjectRouteProp>();

  const { id, name, nominal, keterangan, status } = route.params;

  const todayDate = useMemo(() => {
    const d = new Date();
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }, []);

  const formattedNominal = formatRupiah(nominal);

  const handleGoBack = () => navigation.reset({
    index: 0,
    routes: [{ name: "Home" }],
  });
  

  // Jika ingin kembali ke Home (mis. dari tombol Home di bawah)
  const handleGoHome = () => {
    const projectToSend: ProjectParams = { id, name, nominal, keterangan, status };
    navigation.replace('Home' as any, { newProject: projectToSend });
  };

  /**
   * Perubahan penting:
   * - Saat user tekan "Selesai", kita update layar DETAIL itu sendiri (replace)
   *   sehingga user tetap berada di halaman detail namun dengan status 'Selesai'.
   * - Kita juga mengirim completedProject ke Home (melalui replace Home jika diinginkan oleh flow),
   *   namun agar user tetap di detail kita lakukan replace ke DetailInputProject lagi.
   */
  const handleSelesai = () => {
    if (status === 'Selesai') {
      // Jika sudah Selesai, tidak perlu ulangi proses
      Alert.alert('Info', 'Proyek ini sudah berstatus Selesai.');
      return;
    }

    Alert.alert('Konfirmasi', 'Apakah Anda yakin ingin menyelesaikan proyek ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Ya',
        onPress: () => {
          // Buat objek completedProject dengan status 'Selesai'
          const completedProject: ProjectParams = {
            id,
            name,
            nominal,
            keterangan,
            status: 'Selesai',
          };

          // 1) Kirim completedProject ke Home agar data history/upstream terupdate
          //    (menggunakan replace sehingga Home akan menerima param dan memperbarui MOCK DB)
          navigation.replace('Home' as any, { completedProject });

          /**
           * 2) Ganti immediate route kembali ke DetailInputProject dengan status Selesai
           *    -> Dengan replace ke DetailInputProject, user tetap melihat halaman detail,
           *       namun param status sudah berubah jadi 'Selesai' sehingga tombol/tampilan menyesuaikan.
           *
           *    Catatan: beberapa navigator mungkin mengganti stack; jika navigator Anda
           *    tidak mengizinkan replace ke route yang sama, gunakan navigate sebagai fallback.
           */
          navigation.replace('DetailInputProject' as any, { ...completedProject });
        }
      }
    ]);
  };

  /**
   * Hapus dari halaman detail (baik status Sedang Berjalan atau Selesai)
   * - Pastikan kita mengirim deletedId ke Home agar Home menghapus dari DB (MOCK_PROJECT_DB)
   * - Kembalikan user ke Home setelah replace
   */
  const handleHapus = () => {
    Alert.alert('Konfirmasi', 'Apakah Anda yakin ingin menghapus proyek ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Ya',
        onPress: () => {
          // Kirim deletedId ke Home agar Home menghapus entry-nya
          navigation.replace('Home' as any, { deletedId: id });
        }
      }
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Input Project</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.cardWrapper}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Rincian</Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Name</Text>
              <Text style={styles.detailValue}>{name}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Keterangan</Text>
              <Text style={styles.detailValue}>{keterangan}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Nominal</Text>
              <Text style={styles.detailValue}>{formattedNominal}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tanggal</Text>
              <Text style={styles.detailValue}>{todayDate}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={[styles.detailValue, status === 'Selesai' ? styles.statusSelesai : styles.statusRunning]}>
                {status}
              </Text>
            </View>
          </View>

          {/* Separator visual */}
          <View style={styles.separatorContainer}>
            <View style={styles.cutoutCircleLeft} />
            <View style={styles.separator} />
            <View style={styles.cutoutCircleRight} />
          </View>

          {/* Bottom card: total & action buttons */}
          <View style={[styles.card, styles.cardBottom]}>
            <View style={styles.detailRow}>
              <Text style={styles.totalLabel}>TOTAL</Text>
              <Text style={styles.totalValue}>{formattedNominal}</Text>
            </View>

            <View style={styles.buttonContainerVertical}>
              {/* Jika status sedang berjalan, tampilkan tombol Selesai */}
              {status !== 'Selesai' ? (
                <TouchableOpacity onPress={handleSelesai} style={styles.selesaiButton}>
                  <LinearGradient colors={['#7C4DFF', '#5C75F0']} style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>Selesai</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ) : (
                // Jika sudah selesai, tampilkan teks/label disabled atau tombol nonaktif (opsional)
                <View style={[styles.selesaiButtonDisabled]}>
                  <Text style={styles.buttonTextDisabled}>Selesai</Text>
                </View>
              )}

              {/* Tombol Hapus selalu tersedia (sesuai permintaan) */}
              <TouchableOpacity onPress={handleHapus} style={styles.hapusButton}>
                <LinearGradient colors={['#FF6B6B', '#FF4757']} style={styles.buttonGradient}>
                  <Text style={styles.buttonText}>Hapus</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={{ height: height * 0.15 }} />
      </ScrollView>

      {/* Floating Home */}
      <View style={styles.bottomNavContainer}>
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
      </View>
    </View>
  );
};

// ----- Styles -----
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 10 : 40,
    paddingHorizontal: width * 0.05,
    paddingBottom: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: { paddingRight: 15 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  scrollContent: { paddingHorizontal: width * 0.05, paddingVertical: 20 },

  cardWrapper: { backgroundColor: '#fff', borderRadius: 15, overflow: 'hidden', borderWidth: 1, borderColor: '#eee', marginBottom: 20 },
  card: { paddingHorizontal: 20, paddingTop: 20, backgroundColor: '#fff' },
  cardBottom: { paddingVertical: 20 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 20 },

  separatorContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 15, position: 'relative', height: 1 },
  separator: { flex: 1, borderBottomWidth: 1, borderBottomColor: '#ccc', borderStyle: 'dashed' },
  cutoutCircleLeft: { position: 'absolute', left: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: '#f5f5f5' },
  cutoutCircleRight: { position: 'absolute', right: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: '#f5f5f5' },

  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  detailLabel: { fontSize: 14, color: '#666' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#333' },

  statusSelesai: { color: '#4CAF50', fontWeight: '700' },
  statusRunning: { color: '#FF4757', fontWeight: '700' },

  totalLabel: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  totalValue: { fontSize: 20, fontWeight: 'bold', color: '#333' },

  buttonContainerVertical: { marginTop: 12 },
  selesaiButton: { marginBottom: 12, borderRadius: 10, overflow: 'hidden' },
  selesaiButtonDisabled: { marginBottom: 12, borderRadius: 10, overflow: 'hidden', backgroundColor: '#EEE', paddingVertical: 12, alignItems: 'center' },
  hapusButton: { borderRadius: 10, overflow: 'hidden' },

  buttonGradient: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
  buttonTextDisabled: { color: '#888', fontWeight: '700' },

  bottomNavContainer: {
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
  homeButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default DetailInputProjectScreen;
