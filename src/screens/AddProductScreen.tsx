import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncProductToSupabase } from '../lib/syncService';


const { width } = Dimensions.get('window');

const AddProductScreen = ({ route, navigation }: any) => {
  const { projectId } = route.params;

  const [name, setName] = useState('');
  const [sizeValue, setSizeValue] = useState('');
  const [material, setMaterial] = useState('');

  const handleSave = () => {
    if (!name || !sizeValue || !material) {
      Alert.alert('Validasi', 'Semua field wajib diisi');
      return;
    }
  
    const newProduct = {
      id: `prd_${Date.now()}`,
      project_id: projectId,
      name,
      size: `${sizeValue} meter`,
      material,
      status: 'berjalan',
    };
  
    // 1️⃣ LANGSUNG KEMBALI (UX CEPAT)
    navigation.replace('SuccessInput', {
      showReceipt: false,
      successKey: Date.now(), // 🔥 INI KUNCI UTAMA
    });  
    // 2️⃣ SUPABASE JALAN DI BACKGROUND (TANPA await)
    syncProductToSupabase(newProduct).catch((err) => {
      console.log('❌ syncProductToSupabase failed:', err);
    });
  };
  
  
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={26} color="#111" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Input Produk</Text>
      </View>

      {/* FORM */}
      <View style={styles.formCard}>
        <Text style={styles.label}>Nama Produk</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Lemari"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Ukuran</Text>
        <View style={styles.sizeRow}>
          <TextInput
            style={styles.sizeInput}
            placeholder="1"
            keyboardType="numeric"
            value={sizeValue}
            onChangeText={(text) =>
              setSizeValue(text.replace(/[^0-9]/g, ''))
            }
          />
          <Text style={styles.unitText}>meter</Text>
        </View>

        <Text style={styles.label}>Material</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Kayu Jati"
          value={material}
          onChangeText={setMaterial}
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveText}>Simpan Produk</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default AddProductScreen;

/* =========================
   STYLES
========================= */
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F9FB',
    paddingHorizontal: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 50,
    marginBottom: 20,
    gap: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111',
  },
  formCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 18,
    elevation: 4,
  },
  label: {
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 12,
    color: '#333',
  },
  input: {
    backgroundColor: '#F4F6FA',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F6FA',
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  sizeInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
  },
  unitText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#555',
    marginLeft: 6,
  },
  saveButton: {
    backgroundColor: '#5C3EFF',
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
