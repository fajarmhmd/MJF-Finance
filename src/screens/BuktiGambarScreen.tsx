import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';




type Transaction = {
  id: string;
  type: 'pemasukan' | 'pengeluaran';
  name: string;
  nominal: string;
  date: string;
  projectId: string;
  imageUri?: string;
};

export default function BuktiGambarScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  

  // PARAM DARI PROJECT DASHBOARD
  const { projectId, projectName } = route.params;

  const [data, setData] = useState<Transaction[]>([]);

  useEffect(() => {
    loadBuktiGambar();
  }, []);

    useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();
        return true; // ⛔ cegah keluar aplikasi
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => {
        subscription.remove();
      };
    }, [navigation])
  );


  const loadBuktiGambar = async () => {
    try {
      const stored = await AsyncStorage.getItem('@MyApp:Transactions');
      const transactions = stored ? JSON.parse(stored) : [];
  
      const validImages = [];
  
      for (const trx of transactions) {
        if (trx.projectId !== projectId) continue;
        if (!trx.imageUri) continue;
      
        const info = await FileSystem.getInfoAsync(trx.imageUri);
        if (info.exists) {
          validImages.push(trx);
        }
      }
      
  
      setData(validImages);
    } catch (err) {
      console.log('❌ Gagal load bukti gambar:', err);
    }
  };
  
  

  const renderItem = ({ item }: { item: Transaction }) => (
    <View style={styles.card}>
      {/* THUMBNAIL (KLIK GAMBAR) */}
      <TouchableOpacity
        onPress={() => {
            if (!item.imageUri) return; // ✅ SAFETY CHECK
            navigation.navigate('ImagePreviewScreen', {
            uri: item.imageUri,
            });
        }}
        >
        <Image source={{ uri: item.imageUri }} style={styles.thumbnail} />
        </TouchableOpacity>


      {/* INFO TRANSAKSI */}
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.type}>
          {item.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
        </Text>
        <Text style={styles.nominal}>Rp {item.nominal}</Text>
        <Text style={styles.date}>{item.date}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
        <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={20} color="#000" />
        </TouchableOpacity>

        <Text style={styles.title}>
            Bukti Gambar: {projectName}
        </Text>
        </View>

      {data.length === 0 ? (
        <Text style={styles.empty}>
          Tidak ada bukti gambar untuk project ini
        </Text>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F7FB',
    // padding: 12
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 25,
    marginTop: 25,
    paddingHorizontal: 5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 20,
    paddingHorizontal: 20,
    // paddingBottom: 15,
    shadowOpacity: 0.06,
    shadowColor: '#000',
    backgroundColor: '#FFF',
    elevation: 4,
    shadowRadius: 10,
    borderRadius: 28,
    // padding: 12,
    marginBottom: 15
  },
  
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 10,
    marginBottom: 12,
    paddingLeft: 20,
    shadowRadius: 10,
    shadowOpacity: 0.06,
    elevation: 2,

  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  info: {
    marginLeft: 12,
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
  },
  type: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  nominal: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  date: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  empty: {
    marginTop: 40,
    textAlign: 'center',
    color: '#999',
  },
});
