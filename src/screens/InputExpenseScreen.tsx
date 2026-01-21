import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState, useEffect } from 'react';
import {
  Alert,
  Dimensions,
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
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'react-native';
import { saveImagePermanently } from '../utils/ImageStorage'; // Sesuaikan path
import {
  uploadImageToSupabase,
  syncProjectBuktiToSupabase,
  syncProjectTransactionToSupabase
} from '../lib/syncService';

import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';


import { ProjectParams } from '../navigation/AppNavigator';
import { MOCK_PROJECT_DB, addTransactionToProject, updateProjectInDB } from './HomeScreen';

const { width } = Dimensions.get('window');

/* =========================
   CATEGORY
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
   FORMAT
========================= */
const formatNumber = (num: string): string => {
  const cleaned = num.replace(/[^0-9]/g, '');
  if (!cleaned) return '';
  return parseInt(cleaned, 10).toLocaleString('id-ID');
};

/* =========================
   SCREEN
========================= */
const InputExpenseScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { projectId, project: existingProject } = route.params ?? {};
  const [imageUri, setImageUri] = useState<string | null>(null);


  // 1️⃣ NAVIGATION & ROUTE PALING ATAS


  // 2️⃣ SEMUA useState (biarkan sesuai punya Anda)
  const [name, setName] = useState('');

  // state lain BIARKAN



  const [expenseName, setExpenseName] = useState('');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [currentProject, setCurrentProject] = useState<ProjectParams | null>(null);

  const [category, setCategory] = useState<ExpenseCategory | null>(null);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);


    useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();   // ⬅️ SAMA dengan tombol "<"
        return true;           // ⛔ cegah keluar aplikasi
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => {
        subscription.remove(); // ✅ WAJIB (cleanup)
      };
    }, [navigation])
  );
     

  useEffect(() => {
    const id = projectId || existingProject?.id;
    if (!id) return;

    const projectFromDB = MOCK_PROJECT_DB.find((p: ProjectParams) => p.id === id);
    setCurrentProject(projectFromDB ?? existingProject ?? null);
  }, [projectId, existingProject]);
  
  

  const handleSave = async  ()  => {
    if (!expenseName || !nominal || !category) {
      Alert.alert('Lengkapi Data', 'Semua field wajib diisi.');
      return;
    }
    

    const nominalValue = parseInt(nominal, 10);
    if (nominalValue <= 0) {
      Alert.alert('Nominal tidak valid');
      return;
    }

    if (!currentProject) return;

    const now = new Date();

    const newTransaction = {
      id: 'trx_exp_' + Date.now(),
      type: 'pengeluaran' as const,
      name: expenseName,
      keterangan,
      nominal: String(nominalValue),
      category,
      date: now.toLocaleDateString('id-ID'),
      time: now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      projectId: currentProject.id,
      projectName: currentProject.name,
      timestamp: now.getTime(),
      imageUri: imageUri || null, // ✅ INI KUNCI
    };

    const currentPengeluaran = parseInt(currentProject.pengeluaran ?? '0', 10);
    const newTotal = currentPengeluaran + nominalValue;

    updateProjectInDB(currentProject.id, { pengeluaran: String(newTotal) });

    const added = await addTransactionToProject(
      currentProject.id,
      newTransaction
    );
    
    if (added) {
      syncProjectTransactionToSupabase({
        id: newTransaction.id,
        project_id: currentProject.id,
        project_name: currentProject.name, // ✅ TAMBAH
        type: newTransaction.type,
        name: newTransaction.name,
        nominal: newTransaction.nominal,
        date: newTransaction.date,
        timestamp: newTransaction.timestamp,
        category: newTransaction.category ?? null,
        keterangan: newTransaction.keterangan ?? '',
      });
      
      
      if (imageUri) {
        uploadImageToSupabase(
          imageUri,
          'project-bukti',
          newTransaction.id
        ).then((imageUrl) => {
          if (imageUrl) {
            syncProjectBuktiToSupabase(
              currentProject.id,
              newTransaction.id,
              imageUrl
            );
          }
        });
      }

    };
navigation.replace('SuccessInput', {
  successKey: Date.now(),

  transaction: {
    id: newTransaction.id,
    type: newTransaction.type,
    name: newTransaction.name,
    nominal: newTransaction.nominal,
    keterangan: newTransaction.keterangan,
    date: newTransaction.date,
    time: newTransaction.time,
    projectId: newTransaction.projectId,
    projectName: newTransaction.projectName,
  },

  showReceipt: true,

  returnTo: 'ProjectDashboard', // 🔥 INI KUNCI
  projectParams: {              // 🔥 INI KUNCI
    id: currentProject.id,
    name: currentProject.name,
  },
});


  };

  const pickImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
  
      if (status !== 'granted') {
        Alert.alert('Izin ditolak', 'Akses galeri diperlukan');
        return;
      }
  
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images, // ✅ FIX
        quality: 0.7,
      });
      
  
      if (result.canceled) return;
  
      const sourceUri = result.assets[0].uri;
  
      const permanentPath = await saveImagePermanently(sourceUri);
  
      setImageUri(permanentPath); // ✅ PERMANEN
    } catch (err) {
      console.log('❌ pickImage error:', err);
      Alert.alert('Gagal', 'Gambar tidak bisa disimpan');
    }
  };
  

  
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={26} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Input Pengeluaran</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.label}>Nama Pengeluaran</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Beli Material"
            value={expenseName}
            onChangeText={setExpenseName}
          />
          

          <Text style={styles.label}>Kategori</Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => setCategoryModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text style={{ color: category ? '#111' : '#999' }}>
              {category ?? 'Pilih Kategori'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.label}>Nominal</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            placeholder="0"
            value={formatNumber(nominal)}
            onChangeText={(t) => setNominal(t.replace(/[^0-9]/g, ''))}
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
                style={{ height: 180, borderRadius: 12, marginTop: 10 }}
              />
            )}


          <Text style={styles.label}>Keterangan</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            placeholder="Opsional"
            value={keterangan}
            onChangeText={setKeterangan}
          />
          <View style={[
                      styles.simpleInfoBox,
                      { 
                        backgroundColor: '#FFF0F0',
                        borderColor: '#FFA39E' 
                      }
                    ]}>
                      <Ionicons 
                       name="wallet" 
                       size={16} 
                       color={ '#FF6A6A'} 
                      />
                       <Text style={[
                        styles.simpleInfoText,
                        { color:  '#FF6A6A' }
                        ]}>
                        Transaksi ini akan dicatat dalam riwayat Project Dashboard
                        </Text>
                    </View>
        </View>
        
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <LinearGradient colors={['#FF6A6A', '#E53935']} style={styles.saveGradient}>
            <Text style={styles.saveText}>Simpan Pengeluaran</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      

      {/* ===== FLOATING DASHBOARD BUTTON (DIKEMBALIKAN) ===== */}
      {/* <View style={styles.dashboardWrap}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate('Home')}
          style={styles.dashboardButton}
        >
          <LinearGradient
            colors={['#5C3EFF', '#6C56F0']}
            style={styles.dashboardInner}
          >
            <Ionicons name="home" size={20} color="#fff" />
            <Text style={styles.dashboardText}>Dashboard</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View> */}

      {/* ===== MODAL KATEGORI ===== */}
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setCategoryModalVisible(false)}
        >
          <Pressable style={styles.bottomSheet} onPress={() => {}}>
            <Text style={styles.modalTitle}>Pilih Kategori</Text>

            {EXPENSE_CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.categoryItem}
                onPress={() => {
                  setCategory(item);
                  setCategoryModalVisible(false);
                }}
              >
                <Text style={styles.categoryText}>{item}</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setCategoryModalVisible(false)}
            >
              <Text style={styles.cancelText}>Batal</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};



export default InputExpenseScreen;

/* =========================
   STYLES
========================= */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6FA' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    // paddingBottom: 5,
    shadowOpacity: 0.06,
    shadowColor: '#000',
    backgroundColor: '#FFF',
    elevation: 4,
    shadowRadius: 10,
    borderRadius: 28,
    padding: 12,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', marginLeft: 8 },

  content: { padding: 20, paddingBottom: 140 },

  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },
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
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 6,
    marginTop: 13,
  },

  input: {
    backgroundColor: '#F9FAFC',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#111',
  },

  textArea: { minHeight: 90, textAlignVertical: 'top' },

  saveButton: { marginTop: 20, borderRadius: 18, overflow: 'hidden' },
  saveGradient: { paddingVertical: 15, alignItems: 'center' },
  saveText: { color: '#FFF', fontSize: 16, fontWeight: '700' },

  /* DASHBOARD BUTTON */
  dashboardWrap: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  dashboardButton: {
    width: width * 0.6,
    height: 52,
    borderRadius: 26,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: '#5C3EFF',
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  dashboardInner: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  dashboardText: { color: '#FFF', fontSize: 16, fontWeight: '700' },

  /* MODAL */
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
  cancelButton: { marginTop: 16, paddingVertical: 14 },
  cancelText: { textAlign: 'center', color: '#E53935', fontWeight: '700' },
});
