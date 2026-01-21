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
  syncProjectBuktiToSupabase,
  syncProjectTransactionToSupabase,
  uploadImageToSupabase
} from '../lib/syncService';


import {
  addTransactionToProject,
  getMockProjectDB,
} from './HomeScreen';
import { Image } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { saveImagePermanently } from '../utils/ImageStorage'; // Sesuaikan path

import { BackHandler } from 'react-native';
import { useFocusEffect} from '@react-navigation/native';
import { useCallback } from 'react';

import * as ImagePicker from 'expo-image-picker';


/* =========================
   LOCAL TYPE
========================= */
type RevenueTransaction = {
  id: string;
  type: 'pemasukan';
  name: string;
  nominal: string;
  keterangan: string;
  date: string;
  projectId: string;
  projectName: string;
  time?: string;
  timestamp: number;
  imageUri?: string | null; // ✅ TAMBAHKAN INI
  category: RevenueCategory; // ✅ TAMBAHKAN


};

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


const InputRevenueScreen: React.FC = () => {
  

const [category, setCategory] = useState<RevenueCategory | null>(null);
const [categoryModalVisible, setCategoryModalVisible] = useState(false);

  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { projectId } = route.params as { projectId: string };

  const [imageUri, setImageUri] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();   // ⬅️ sama seperti tombol "<"
        return true;           // ⛔ cegah keluar aplikasi
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => {
        subscription.remove(); // ✅ CARA BENAR
      };
    }, [navigation])
  );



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
  

  const project = getMockProjectDB().find(p => p.id === projectId);

  const [name, setName] = useState('');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');

  if (!project) {
    return (
      <View style={styles.screen}>
        <Text>Project tidak ditemukan</Text>
      </View>
    );
  }


  const handleNominalChange = (text: string) => {
    setNominal(text.replace(/[^0-9]/g, ''));
  };

  const formatRupiah = (value: string) =>
    value.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  const handleSave = async () => {
    if (!name || !nominal || !category) {
      Alert.alert('Lengkapi Data', 'Nama, nominal, dan kategori wajib diisi.');
      return;
    }


    const now = new Date();

    const transaction: RevenueTransaction = {
      id: `trx_${Date.now()}`,
      type: 'pemasukan',
      name,
      category,
      nominal,
      keterangan,
      date: now.toLocaleDateString('id-ID'),
      time: now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      projectId,
      projectName: project.name,
      timestamp: Date.now(),
      imageUri: imageUri || null, // ✅ INI KUNCI
  
    };
    
    const added = await addTransactionToProject(
      project.id,
      transaction
    );
    
    if (added) {
      syncProjectTransactionToSupabase({
        id: transaction.id,
        project_id: project.id,
        project_name: project.name, // ✅ TAMBAH
        type: transaction.type,
        name: transaction.name,
        nominal: transaction.nominal,
        date: transaction.date,
        timestamp: transaction.timestamp,
        keterangan: transaction.keterangan ?? '',
      });
      
      
    
      // 🔄 UPLOAD BUKTI (BACKGROUND, TANPA AWAIT)
      if (imageUri) {
        uploadImageToSupabase(
          imageUri,
          'project-bukti',
          transaction.id
        ).then((imageUrl) => {
          if (imageUrl) {
            syncProjectBuktiToSupabase(
              project.id,
              transaction.id,
              imageUrl
            );
          }
        });
      }
    } 
navigation.replace('SuccessInput', {
  successKey: Date.now(),

  transaction: {
    id: transaction.id,
    type: transaction.type,
    name: transaction.name,
    nominal: transaction.nominal,
    keterangan: transaction.keterangan,
    date: transaction.date,
    time: transaction.time,
    projectId: transaction.projectId,
    projectName: transaction.projectName,
  },

  showReceipt: true,

  returnTo: 'ProjectDashboard', // 🔥 INI KUNCI
  projectParams: {              // 🔥 INI KUNCI
    id: project.id,
    name: project.name,
  },
});



  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F5F7" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Input Pemasukan</Text>
      </View>

      {/* FORM */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }} // ruang untuk button bawah
      >
        <View style={styles.card}>
          <Text style={styles.label}>Nama Pemasukan</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: DP Proyek"
            value={name}
            onChangeText={setName}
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

          <Modal
            visible={categoryModalVisible}
            transparent
            animationType="slide"
            onRequestClose={() => setCategoryModalVisible(false)} // 🔑 BACK HP
          >
            <Pressable
              style={styles.modalOverlay}
              onPress={() => setCategoryModalVisible(false)} // tap luar
            >
              <Pressable style={styles.bottomSheet} onPress={() => {}}>
                <Text style={styles.modalTitle}>Pilih Kategori</Text>

                {REVENUE_CATEGORIES.map((item) => (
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

     


          <Text style={styles.label}>Nominal</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            placeholder="0"
            value={nominal ? formatRupiah(nominal) : ''}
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
                style={{ height: 180, borderRadius: 12, marginTop: 10 }}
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

          <View style={[
            styles.simpleInfoBox,
            { 
              backgroundColor: '#E6F7FF',
              borderColor: '#91D5FF' 
            }
          ]}>
            <Ionicons 
             name="wallet" 
             size={16} 
             color={ '#1890FF'} 
            />
             <Text style={[
              styles.simpleInfoText,
              { color:  '#1890FF' }
              ]}>
              Transaksi ini akan dicatat dalam riwayat Project Dashboard
              </Text>
          </View>
          
        </View>



        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveText}>Simpan Pemasukan</Text>
        </TouchableOpacity>
      </ScrollView>

      

      {/* DASHBOARD — FIXED BAWAH TENGAH */}
      {/* <TouchableOpacity
        style={styles.dashboardFixed}
        onPress={() => navigation.navigate('Home')}
      >
        <Ionicons name="home" size={18} color="#FFF" />
        <Text style={styles.dashboardText}>Dashboard</Text>
      </TouchableOpacity> */}
    </View>
  );
};

export default InputRevenueScreen;

/* =========================
   STYLES
========================= */
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F5F7',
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 8,
  },
  simpleInfoText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    marginHorizontal: 20,
    padding: 20,
    marginTop: 20,
    elevation: 4,
  },
categoryButton: {
  padding: 12,
  borderWidth: 1,
  borderColor: '#CCC',
  borderRadius: 8,
  marginBottom: 12,
},

categoryButtonText: {
  fontSize: 14,
  color: '#333',
},


/* ===== MODAL (SAMA DENGAN INPUT PENGELUARAN) ===== */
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
  paddingVertical: 14,
},

cancelText: {
  textAlign: 'center',
  color: '#E53935',
  fontWeight: '700',
},

// modalOverlay: {
//   flex: 1,
//   backgroundColor: 'rgba(0,0,0,0.4)',
//   justifyContent: 'center',
//   alignItems: 'center',
// },

modalContent: {
  backgroundColor: '#FFF',
  width: '80%',
  borderRadius: 10,
  padding: 16,
},

modalItem: {
  paddingVertical: 12,
},

modalText: {
  fontSize: 16,
  textAlign: 'center',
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
  },

  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },

  saveButton: {
    backgroundColor: '#5C3EFF',
    marginHorizontal: 20,
    marginTop: 18,
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },

  /* DASHBOARD FIXED */
  dashboardFixed: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center', // ⬅️ TENGAH
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 28,
    height: 44,
    borderRadius: 22,
    elevation: 6,
  },
  dashboardText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
});
