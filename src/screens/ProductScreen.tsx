import React, { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { supabase } from '../lib/supabase';
import { BackHandler } from 'react-native';

import {
  updateProductStatusToSupabase,
  deleteProductFromSupabase
} from '../lib/syncService';




/* =========================
   TYPES
========================= */
export type ProductType = {
  id: string;
  name: string;
  size: string;
  material: string;
  status: "berjalan" | "selesai";
};

/* =========================
   SCREEN
========================= */
const ProductScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { projectId, projectName } = route.params;
  

  const [products, setProducts] = useState<ProductType[]>([]);

  /* =========================
     LOAD PRODUCTS FROM PROJECT
  ========================= */
  const loadProducts = async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });
  
    if (error) {
      console.log('❌ loadProducts error:', error);
      return;
    }
  
    setProducts(data || []);
  };
  

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [projectId])
  );
  
    useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();   // ⬅️ kembali ke Project Dashboard
        return true;           // ⛔ cegah keluar aplikasi
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => {
        subscription.remove(); // ✅ cleanup WAJIB
      };
    }, [navigation])
  );


  /* =========================
     UPDATE STATUS
  ========================= */
  const handleFinishProduct = (id: string) => {
    // 1️⃣ UPDATE UI LANGSUNG (OPTIMISTIC)
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: 'selesai' } : p
      )
    );
  
    // 2️⃣ SYNC SUPABASE (BACKGROUND)
    updateProductStatusToSupabase(id, 'selesai').catch(() => {
      // (OPSIONAL) rollback kalau gagal
      setProducts((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status: 'berjalan' } : p
        )
      );
    });
  };
  
  /* =========================
     DELETE PRODUCT
  ========================= */
  const handleDeleteProduct = (id: string) => {
    Alert.alert(
      "Hapus Produk",
      "Yakin ingin menghapus produk ini?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => {
            // 1️⃣ SIMPAN STATE SEBELUM DIHAPUS (UNTUK ROLLBACK)
            const backup = products;
  
            // 2️⃣ HAPUS LANGSUNG DARI UI (INSTANT)
            setProducts((prev) => prev.filter((p) => p.id !== id));
  
            // 3️⃣ HAPUS DI SUPABASE (BACKGROUND)
            deleteProductFromSupabase(id).catch(() => {
              // rollback kalau gagal
              setProducts(backup);
            });
          },
        },
      ]
    );
  };
  

  /* =========================
     RENDER ITEM
  ========================= */
  const renderItem = ({ item }: { item: ProductType }) => {
    const isDone = item.status === "selesai";

    return (
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.productName}>{item.name}</Text>
          <View
            style={[
              styles.badge,
              { backgroundColor: isDone ? "#2ECC71" : "#F39C12" },
            ]}
          >
            <Text style={styles.badgeText}>
              {isDone ? "Selesai" : "Berjalan"}
            </Text>
          </View>
        </View>

        <Text style={styles.metaText}>Ukuran: {item.size}</Text>
        <Text style={styles.metaText}>Material: {item.material}</Text>

        {!isDone && (
          <TouchableOpacity
            style={styles.finishButton}
            onPress={() => handleFinishProduct(item.id)}
          >
            <Ionicons name="checkmark-circle-outline" size={16} color="#FFF" />
            <Text style={styles.finishText}>Selesaikan Produk</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteProduct(item.id)}
        >
          <Ionicons name="trash-outline" size={16} color="#FFF" />
          <Text style={styles.deleteText}>Hapus Produk</Text>
        </TouchableOpacity>
      </View>
    );
  };

  /* =========================
     UI
  ========================= */
  return (
    <View style={styles.screen}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Produk {projectName}</Text>
      </View>

      {/* LIST */}
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Belum ada produk</Text>
        }
      />

      {/* ADD PRODUCT */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() =>
          navigation.navigate("AddProductScreen", { projectId, projectName })
        }
      >
        <Ionicons name="add" size={22} color="#FFF" />
        <Text style={styles.addText}>Tambah Produk</Text>
      </TouchableOpacity>
    </View>
  );
};

export default ProductScreen;

/* =========================
   STYLES (TIDAK DIUBAH)
========================= */
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F4F5F7",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 16,
    shadowOpacity: 0.06,
    shadowColor: '#000',
    backgroundColor: '#FFF',
    elevation: 4,
    shadowRadius: 10,
    borderRadius: 20,
    padding: 15,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    marginLeft: 12,
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    elevation: 3,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  productName: {
    fontSize: 16,
    fontWeight: "800",
  },
  metaText: {
    fontSize: 13,
    color: "#666",
    marginTop: 4,
  },
  badge: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "700",
  },
  finishButton: {
    marginTop: 12,
    backgroundColor: "#5C3EFF",
    borderRadius: 14,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  finishText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "700",
  },
  deleteButton: {
    marginTop: 10,
    backgroundColor: "#E74C3C",
    borderRadius: 14,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  deleteText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "700",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
    color: "#888",
  },
  addButton: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: "#5C3EFF",
    height: 52,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  addText: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "800",
  },
});
