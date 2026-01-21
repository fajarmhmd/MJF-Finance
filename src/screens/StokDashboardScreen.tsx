import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';


const StokDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();

    useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
    navigation.reset({
        index: 0,
        routes: [{ name: 'Home' }],
    });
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
    <View style={styles.container}>
      <View style={styles.header}>
<TouchableOpacity
  onPress={() =>
    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    })
  }
>
            <Ionicons name="chevron-back" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Dashboard Stok</Text>
        </View>

<View style={styles.container}>

  {/* CEK STOK */}
  <TouchableOpacity
    style={styles.menuCard}
    onPress={() => navigation.navigate('StokTable')}
  >
    <View style={styles.menuRow}>
  <View style={styles.menuText}>
    <Text style={styles.menuTitle}>Cek Stok</Text>
    <Text style={styles.menuSubtitle}>Lihat daftar stok barang</Text>
  </View>

  <Ionicons name="cube-outline" size={26} color="#4a90e2" />
</View>


  </TouchableOpacity>

  {/* STOK MASUK */}
  <TouchableOpacity
    style={styles.menuCard}
    onPress={() => navigation.navigate('InputStok')}
  >
    <View style={styles.menuRow}>
      <View style={styles.menuText}>
        <Text style={styles.menuTitle}>Stok Masuk</Text>
        <Text style={styles.menuSubtitle}>Input stok masuk</Text>
      </View>
      <Ionicons name="add-circle-outline" size={26} color="#27ae60" />
    </View>
  </TouchableOpacity>

  {/* STOK KELUAR */}
  <TouchableOpacity
    style={styles.menuCard}
    onPress={() => navigation.navigate('InputStokKeluar')}
  >
    <View style={styles.menuRow}>
      <View style={styles.menuText}>
        <Text style={styles.menuTitle}>Stok Keluar</Text>
        <Text style={styles.menuSubtitle}>Input stok keluar</Text>
      </View>
      <Ionicons name="remove-circle-outline" size={26} color="#e74c3c" />
    </View>
  </TouchableOpacity>

</View>


    </View>
  );
};

export default StokDashboardScreen;

const MenuCard = ({ icon, label, color, onPress }: any) => (
  <TouchableOpacity style={styles.card} onPress={onPress}>
    <Ionicons name={icon} size={28} color={color} />
    <Text style={styles.label}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F5F7',
},
  title: { fontSize: 22, fontWeight: '700', marginBottom: 20 },
  menuContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  header: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingTop: 45,
shadowOpacity: 0.06,
    shadowColor: '#000',
  paddingHorizontal: 20,
  paddingBottom: 15,
  backgroundColor: '#FFF',
  elevation: 4,
  borderRadius: 29,
  marginBottom: 15,
},
headerTitle: {
  fontSize: 20,
  fontWeight: '600',
  marginLeft: 8,
},

  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 14,
    marginLeft: 15,
    marginRight: 15,
    elevation: 2,
  },

  menuTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },

  menuSubtitle: {
    marginTop: 6,
    fontSize: 13,
    color: '#777',
  },

  menuRow: {
  flexDirection: 'row',
  alignItems: 'center',
},

menuText: {
  marginLeft: 5,
  flex: 1,
},
  card: {
    marginHorizontal: 15,
    width: '25%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 10,
    elevation: 4,
  },
  label: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
  },
});


