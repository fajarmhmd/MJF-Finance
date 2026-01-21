import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { BackHandler } from 'react-native';



const BuktiGambarListScreen = () => {
const navigation = useNavigation<any>();
  const [images, setImages] = useState<any[]>([]);
  

  // ✅ AMBIL DARI "transactions" (INI YANG BENAR)
  const loadData = async () => {
    try {
      const storedTransactions = await AsyncStorage.getItem('@MyApp:Transactions');
      if (!storedTransactions) {
        setImages([]);
        return;
      }
  
      const transactions = JSON.parse(storedTransactions);
      const validImages = [];
  
      for (const trx of transactions) {
        if (!trx.imageUri) continue;
  
        const info = await (FileSystem as any).getInfoAsync(trx.imageUri);
        if (info.exists) {
          validImages.push(trx);
        }
      }
  
      setImages(validImages);
    } catch (error) {
      console.error('❌ Failed to load bukti gambar:', error);
    }
  };

  
  

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

    useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();   // ⬅️ kembali, bukan keluar app
        return true;           // ⛔ cegah exit aplikasi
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



  const renderItem = ({ item }: any) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate(
          'BuktiGambarScreen' as never,
          {
            imageUri: item.imageUri,
            name: item.name,
            nominal: item.nominal,
            projectName: item.projectName,
            date: item.date,
          } as never
        )
      }
    >
      <Image source={{ uri: item.imageUri }} style={styles.image} />
      <Text style={styles.title}>{item.name}</Text>
      <Text style={styles.subtitle}>{item.projectName}</Text>
      <Text style={styles.subtitle}>{item.date}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {images.length === 0 ? (
        <Text style={styles.empty}>Belum ada bukti gambar</Text>
      ) : (
        <FlatList
          data={images}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
        />
      )}
    </View>
  );
};

export default BuktiGambarListScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  card: {
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#fff',
    elevation: 2,
  },
  image: {
    width: '100%',
    height: 200,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    padding: 8,
  },
  subtitle: {
    fontSize: 13,
    color: '#666',
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    color: '#888',
  },
});
