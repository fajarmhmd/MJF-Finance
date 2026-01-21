// [file name]: InputSaldoKasScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
  Pressable,
} from 'react-native';

import {
  addTransactionToProject,
} from './HomeScreen';

import * as ImagePicker from 'expo-image-picker';
import { Image } from 'react-native';
import { saveImagePermanently } from '../utils/ImageStorage';
import { BackHandler } from 'react-native';
import { useFocusEffect} from '@react-navigation/native';
import { useCallback } from 'react';


import {
  syncSaldoKasToSupabase,
  uploadImageToSupabase,
  syncSaldoKasBuktiToSupabase,
} from '../lib/syncService';


/* =========================
   CATEGORY PEMASUKAN
========================= */
type RevenueCategory =
  | 'DP'
  | 'Termin'
  | 'Dana Talang'
  | 'Pelunasan';

const REVENUE_CATEGORIES: RevenueCategory[] = [
  'DP',
  'Termin',
  'Dana Talang',
  'Pelunasan',
];



/* =========================
   CATEGORY (Hanya untuk Pengeluaran)
========================= */
type ExpenseCategory =
  | 'Kasbon'
  | 'Material'
  | 'Konsumtif'
  | 'Gaji'
  | 'Transport'
  | 'Dana Tak Terduga';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Kasbon',
  'Material',
  'Konsumtif',
  'Gaji',
  'Transport',
  'Dana Tak Terduga',
];

/* =========================
   TYPES
========================= */
type TransactionType = {
  id: string;
  type: 'pemasukan' | 'pengeluaran';
  name: string;
  keterangan?: string;
  nominal: string;
  date: string;
  projectId: string;
  time?: string; // ✅ TAMBAHKAN INI
  projectName: string;
  timestamp: number;
  category?: ExpenseCategory | RevenueCategory;
  imageUri?: string | null; // ✅ TAMBAHKAN INI
};

type RouteParams = {
  type: 'pemasukan' | 'pengeluaran';
  from?: 'saldoKasDashboard';
};

/* =========================
   FORMAT FUNCTION
========================= */
const formatNumber = (num: string): string => {
  const cleaned = num.replace(/[^0-9]/g, '');
  if (!cleaned) return '';
  return parseInt(cleaned, 10).toLocaleString('id-ID');
};

/* =========================
   SCREEN COMPONENT
========================= */
const InputSaldoKasScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const params = route.params as RouteParams;
  const type = params?.type || 'pemasukan';
  const from = params?.from;
    

  const [imageUri, setImageUri] = useState<string | null>(null);
  const pickImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
  
      if (status !== 'granted') {
        Alert.alert('Izin ditolak', 'Akses galeri diperlukan');
        return;
      }
  
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
      });
  
      if (result.canceled) return;
  
      const sourceUri = result.assets[0].uri;
      const permanentPath = await saveImagePermanently(sourceUri);
  
      setImageUri(permanentPath);
    } catch (err) {
      console.log('❌ pickImage saldo kas error:', err);
      Alert.alert('Gagal', 'Gambar tidak bisa disimpan');
    }
  };
  
  
    useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        // Kembali ke Saldo Kas Dashboard
        if (from === 'saldoKasDashboard') {
          navigation.navigate('SaldoKasDashboard');
          return true;
        }

        // fallback aman
        navigation.goBack();
        return true;
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => {
        subscription.remove();
      };
    }, [navigation, from])
  );


  const [name, setName] = useState('');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [expenseCategory, setExpenseCategory] =
  useState<ExpenseCategory | null>(null);

  const [revenueCategory, setRevenueCategory] =
  useState<RevenueCategory | null>(null);


  const handleNominalChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setNominal(cleaned);
  };
  
  const displayedNominal = formatNumber(nominal);


  
  const handleSave = async () => {
    // Validasi berdasarkan jenis transaksi
    if (type === 'pengeluaran' && !expenseCategory) {
      Alert.alert('Lengkapi Data', 'Kategori wajib diisi untuk pengeluaran.');
      return;
    }
    
    if (!name || !nominal) {
        Alert.alert("Data Belum Lengkap", `Mohon isi Nama ${type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'} dan Nominal.`);
        return;
    }

    
    const nominalValue = parseInt(nominal.replace(/[^0-9]/g, ''), 10);
    if (isNaN(nominalValue) || nominalValue <= 0) {
        Alert.alert("Nominal Invalid", "Nominal harus lebih dari nol.");
        return;
    }

    const now = new Date();

    const newTransaction: TransactionType = {
      id: 'trx_master_' + Date.now().toString(),
      type: type,
      name: name,
      nominal: String(nominalValue),
      date: now.toLocaleDateString('id-ID'),
      time: now.toLocaleTimeString('id-ID', {   // ✅ TAMBAHAN
        hour: '2-digit',
        minute: '2-digit',
      }),
      projectId: 'master-saldo',
      projectName: "Master Saldo Kas",
      timestamp: now.getTime(),
      imageUri: imageUri || null,
    };

    // Tambahkan keterangan jika ada
    if (keterangan.trim()) {
      newTransaction.keterangan = keterangan;
    }

    // PERBAIKAN: Tambahkan kategori hanya jika type adalah pengeluaran DAN category tidak null
    if (type === 'pengeluaran' && expenseCategory) {
      newTransaction.category = expenseCategory;
    }

    if (type === 'pemasukan' && revenueCategory) {
      newTransaction.category = revenueCategory;
    }


    // PERUBAHAN PENTING: Hanya simpan transaksi, TIDAK mempengaruhi Master Saldo di Home
console.log('💾 Simpan transaksi Saldo Kas:', {
  type,
  nominalValue,
  name,
  category:
    type === 'pengeluaran'
      ? expenseCategory
      : revenueCategory,
});


    const added = await addTransactionToProject(
      'master-saldo',
      newTransaction
    );
    
    if (added) {
      // sync supabase (background)
      syncSaldoKasToSupabase({
        id: newTransaction.id,
        type: newTransaction.type,
        name: newTransaction.name,
        keterangan: newTransaction.keterangan ?? '',
        nominal: newTransaction.nominal,
        category: newTransaction.category ?? null,
        date: newTransaction.date,
        timestamp: newTransaction.timestamp,
      });
    
      // upload bukti jika ada
      if (imageUri) {
        uploadImageToSupabase(
          imageUri,
          'saldo-kas-bukti',
          newTransaction.id
        ).then((url) => {
          if (url) {
            syncSaldoKasBuktiToSupabase(
              newTransaction.id,
              url
            );
          }
        });
      }    
    }
    
    
    

    console.log('✅ Transaksi Saldo Kas berhasil disimpan');

    // Navigasi ke screen success
    navigation.replace('SuccessInput', {
      successKey: Date.now(),          // ⬅️ WAJIB (trigger animasi & sound)
      showReceipt: true,               // ⬅️ ADA tombol "Lihat Struk"
      transaction: {
        id: newTransaction.id,
        type: newTransaction.type,
        name: newTransaction.name,
        nominal: newTransaction.nominal,
        keterangan: newTransaction.keterangan,
        date: newTransaction.date,
        projectId: newTransaction.projectId,
        projectName: newTransaction.projectName,
      },
      returnTo: 'SaldoKasDashboard',   // ⬅️ Close → balik ke dashboard saldo kas
    });
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F5F7" />

      {/* HEADER - Style sama dengan input pemasukan/pengeluaran proyek */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Input {type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'} 
        </Text>
      </View>

      {/* FORM */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}
      >
        <View style={styles.card}>
          <Text style={styles.label}>
            Nama {type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
          </Text>
          <TextInput
            style={styles.input}
            placeholder={type === 'pemasukan' ? "Contoh: Setoran Tunai" : "Contoh: Biaya Operasional"}
            value={name}
            onChangeText={setName}
          />
          {/* KATEGORI PEMASUKAN */}
          {type === 'pemasukan' && (
            <>
              <Text style={styles.label}>Kategori</Text>
              <TouchableOpacity
                style={styles.input}
                onPress={() => setCategoryModalVisible(true)}
              >
                <Text>
                  {revenueCategory ?? 'Pilih Kategori'}
                </Text>
              </TouchableOpacity>
            </>
          )}


          {/* KATEGORY INPUT - Hanya untuk Pengeluaran (sama seperti InputExpenseScreen) */}
          {type === 'pengeluaran' && (
            <>
              <Text style={styles.label}>Kategori</Text>
              <TouchableOpacity
                style={styles.input}
                onPress={() => setCategoryModalVisible(true)}
                activeOpacity={0.8}
              >
              <Text style={{ color: expenseCategory ? '#111' : '#999' }}>
                {expenseCategory ?? 'Pilih Kategori'}
              </Text>
              </TouchableOpacity>
            </>
          )}

          <Text style={styles.label}>Nominal</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            placeholder="0"
            value={displayedNominal}
            onChangeText={handleNominalChange}
          />

          <Text style={styles.label}>Bukti Transaksi</Text>

          <TouchableOpacity
            style={[styles.input, { alignItems: 'center', justifyContent: 'center' }]}
            onPress={pickImage}
          >
            <Ionicons name="image-outline" size={22} color="#666" />
            <Text style={{ color: '#666', marginTop: 6 }}>
              {imageUri ? 'Ganti Gambar' : 'Pilih Gambar'}
            </Text>
          </TouchableOpacity>

          {imageUri && (
            <Image
              source={{ uri: imageUri }}
              style={{
                marginTop: 12,
                width: '100%',
                height: 180,
                borderRadius: 14,
              }}
              resizeMode="cover"
            />
          )}


          <Text style={styles.label}>Keterangan</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Opsional"
            value={keterangan}
            onChangeText={setKeterangan}
            multiline
          />
          
          {/* INFO SEDERHANA - Menunjukkan ini untuk Saldo Kas */}
          <View style={[
            styles.simpleInfoBox,
            { 
              backgroundColor: type === 'pemasukan' ? '#E6F7FF' : '#FFF0F0',
              borderColor: type === 'pemasukan' ? '#91D5FF' : '#FFA39E'
            }
          ]}>
            <Ionicons 
              name="wallet" 
              size={16} 
              color={type === 'pemasukan' ? '#1890FF' : '#FF4D4F'} 
            />
            <Text style={[
              styles.simpleInfoText,
              { color: type === 'pemasukan' ? '#1890FF' : '#FF4D4F' }
            ]}>
              Transaksi ini akan dicatat dalam riwayat Saldo Kas
            </Text>
          </View>
        </View>

        {/* SAVE BUTTON - Style sesuai type */}
        <TouchableOpacity 
          style={[
            styles.saveButton, 
            { 
              backgroundColor: type === 'pemasukan' ? '#5C3EFF' : '#FF6A6A',
            }
          ]} 
          onPress={handleSave}
          disabled={
          (!name || !nominal) ||
          (type === 'pengeluaran' && !expenseCategory) ||
          (type === 'pemasukan' && !revenueCategory)
        }
        >
          <Text style={styles.saveText}>
            Simpan {type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* MODAL KATEGORI - Hanya untuk Pengeluaran (sama seperti InputExpenseScreen) */}
{categoryModalVisible && (
  <Modal
    visible={categoryModalVisible}
    transparent
    animationType="slide"
  >
    <Pressable
      style={styles.modalOverlay}
      onPress={() => setCategoryModalVisible(false)}
    >
      <View style={styles.bottomSheet}>
        <Text style={styles.modalTitle}>Pilih Kategori</Text>

        {(type === 'pengeluaran'
          ? EXPENSE_CATEGORIES
          : REVENUE_CATEGORIES
        ).map((cat) => (
          <TouchableOpacity
            key={cat}
            style={styles.categoryItem}
            onPress={() => {
              if (type === 'pengeluaran') {
                setExpenseCategory(cat as ExpenseCategory);
              } else {
                setRevenueCategory(cat as RevenueCategory);
              }
              setCategoryModalVisible(false);
            }}
          >
            <Text style={styles.categoryText}>{cat}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => setCategoryModalVisible(false)}
        >
          <Text style={styles.cancelText}>Batal</Text>
        </TouchableOpacity>
      </View>
    </Pressable>
  </Modal>
)}

    </View>
  );
};

export default InputSaldoKasScreen;

/* =========================
   STYLES
========================= */
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },

  /* HEADER */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
    marginBottom: 5,
    shadowOpacity: 0.06,
    shadowColor: '#000',
    backgroundColor: '#FFF',
    elevation: 4,
    shadowRadius: 10,
    borderRadius: 28,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 8,
    color: '#000',
  },

  /* CARD FORM */
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    marginHorizontal: 20,
    padding: 20,
    marginTop: 10,
    elevation: 4,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 6,
    marginTop: 12,
  },

  input: {
    backgroundColor: '#F7F8FA',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: '#111',
  },

  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },

  /* SIMPLE INFO BOX */
  simpleInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 16,
    gap: 8,
  },
  simpleInfoText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },

  /* SAVE BUTTON */
  saveButton: {
    marginHorizontal: 20,
    marginTop: 18,
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  saveText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },

  /* MODAL STYLES (untuk pengeluaran) */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
  },
  categoryItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  categoryText: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
  },
  cancelButton: { 
    marginTop: 16, 
    paddingVertical: 14 
  },
  cancelText: { 
    textAlign: 'center', 
    color: '#E53935', 
    fontWeight: '700' 
  },
});