import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';



const InputStokKeluarScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [namaBarang, setNamaBarang] = useState('');
  const [jumlahBarang, setJumlahBarang] = useState('');
  const [keterangan, setKeterangan] = useState('');

const handleSaveStokKeluar = async () => {
  if (!namaBarang || !jumlahBarang) return;

  const newItem = {
    id: Date.now().toString(),
    material: namaBarang,
    qty: Number(jumlahBarang),
    type: 'keluar',
      keterangan: keterangan || '-', // ✅ TAMBAHKAN INI

  };

  const existing = await AsyncStorage.getItem('@stok_transactions');
  const parsed = existing ? JSON.parse(existing) : [];

  parsed.push(newItem);

  await AsyncStorage.setItem(
    '@stok_transactions',
    JSON.stringify(parsed)
  );

  const dummyProject = {
    id: 'stok-keluar',
    name: 'Stok Keluar',
    nominal: jumlahBarang,
    keterangan,
    status: 'Sedang Berjalan' as const,
  };

navigation.navigate('SuccessInput', {
  successKey: Date.now(),
  showReceipt: false,
  returnTo: 'StokDashboard', // ⬅️ INI KUNCI
});

};

useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();
        return true;
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => subscription.remove();
    }, [navigation])
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F5F7" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Input Stok Keluar</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          {/* NAMA BARANG */}
          <Text style={styles.label}>Nama Barang</Text>
          <TextInput
            style={styles.input}
            placeholder="Masukkan nama barang"
            value={namaBarang}
            onChangeText={setNamaBarang}
          />

          {/* JUMLAH BARANG */}
          <Text style={styles.label}>Jumlah Barang</Text>
          <TextInput
            style={styles.input}
            placeholder="Masukkan jumlah barang keluar"
            keyboardType="numeric"
            value={jumlahBarang}
            onChangeText={setJumlahBarang}
          />

          {/* KETERANGAN */}
          <Text style={styles.label}>Keterangan</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Masukkan keterangan (opsional)"
            multiline
            numberOfLines={4}
            value={keterangan}
            onChangeText={setKeterangan}
          />
        </View>

        {/* BUTTON SIMPAN */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            !(namaBarang && jumlahBarang) && { opacity: 0.6 },
          ]}
          onPress={handleSaveStokKeluar}
          disabled={!(namaBarang && jumlahBarang)}
        >
          <Text style={styles.saveText}>Simpan Stok</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

export default InputStokKeluarScreen;

/* ======================= STYLE ======================= */
/* COPY DARI InputRevenue / InputStok (TIDAK DIUBAH) */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F5F7',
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
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    marginHorizontal: 20,
    padding: 20,
    marginTop: 20,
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
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#E53935',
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
});
