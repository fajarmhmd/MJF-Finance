// [file name]: LaporanSaldoKasScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  FlatList,
  ScrollView,
  Platform,
} from 'react-native';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

import { TransactionType } from '../navigation/AppNavigator';
import { getAllTransactions } from './HomeScreen';

/* =========================
   CATEGORY (untuk Pengeluaran Saldo Kas)
========================= */
const EXPENSE_CATEGORIES = [
  'Kasbon',
  'Konsumtif',
  'Material',
  'Gaji',
  'Transport',
  'Dana Tak Terduga',
] as const;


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

type ActiveRevenueCategory = RevenueCategory | 'all';

type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
type ActiveCategory = ExpenseCategory | 'all';

type TransactionWithCategory = TransactionType & {
  category?: ExpenseCategory | RevenueCategory;
};


const CHIP_HEIGHT = 32;

/* =========================
   FORMAT RUPIAH
========================= */
const formatRupiah = (amount: string | number): string => {
  const s = typeof amount === 'number' ? String(amount) : (amount ?? '');
  const cleaned = s.toString().replace(/[^0-9]/g, '');
  if (!cleaned) return 'Rp. 0';
  const n = parseInt(cleaned, 10);
  return 'Rp. ' + n.toLocaleString('id-ID');
};

/* =========================
   SCREEN
========================= */
const LaporanSaldoKasScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  
  const [activeTab, setActiveTab] = useState<'pemasukan' | 'pengeluaran'>('pengeluaran');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<ActiveCategory>('all');
const [activeRevenueCategory, setActiveRevenueCategory] =
  useState<ActiveRevenueCategory>('all');

  // Filter transaksi untuk Saldo Kas Master
  const allTransactions = useMemo(() => {
    const all = getAllTransactions() as TransactionWithCategory[];
    return all.filter(t => 
      t.projectId === 'master-saldo' || t.projectName === "Master Saldo Kas"
    );

  }, []);

  // Filter transaksi berdasarkan tab, kategori, dan search
const data = useMemo(() => {
  let d = allTransactions.filter(t => t.type === activeTab);

  // 🔹 FILTER PENGELUARAN
  if (activeTab === 'pengeluaran' && activeCategory !== 'all') {
    d = d.filter(t => t.category === activeCategory);
  }

  // 🔹 FILTER PEMASUKAN (BARU)
  if (
    activeTab === 'pemasukan' &&
    activeRevenueCategory !== 'all'
  ) {
    d = d.filter(t => t.category === activeRevenueCategory);
  }

  // 🔹 SEARCH
  if (search.trim()) {
    const q = search.toLowerCase();
    d = d.filter(t =>
      t.name.toLowerCase().includes(q) ||
      (t.keterangan && t.keterangan.toLowerCase().includes(q))
    );
  }

  return d.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
}, [
  allTransactions,
  activeTab,
  activeCategory,
  activeRevenueCategory,
  search,
]);


  // Hitung total berdasarkan tab aktif
  const totalAmount = useMemo(() => {
    return data.reduce((sum, t) => {
      const nominalValue = parseInt(t.nominal.replace(/[^0-9]/g, '') || '0', 10);
      return sum + nominalValue;
    }, 0);
  }, [data]);

  /* 🔑 HANDLER KE DETAIL TRANSAKSI */
  const handleOpenTransactionDetail = (transaction: TransactionWithCategory) => {
    navigation.navigate('TransactionDetail', {
      transactions: [transaction],
      isMasterSaldo: true, // 🔥 WAJIB
    });
  };
  
useFocusEffect(
  useCallback(() => {
    const onBackPress = () => {
      navigation.navigate('SaldoKasDashboard');
      return true; // ⛔ cegah keluar aplikasi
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
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} style={{ marginTop: 17 }} />
        </TouchableOpacity>
        <View style={{ marginLeft: 12, marginTop: 17 }}>
          <Text style={styles.headerSubtitle}>
            Detail Laporan Keuangan
          </Text>
          <Text style={styles.headerTitle}>
            Saldo Kas
          </Text>
        </View>
      </View>

      {/* TAB */}
      <View style={styles.tabContainer}>
{(['pemasukan', 'pengeluaran'] as const).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tabButton,
              activeTab === tab && styles.tabButtonActive,
            ]}
          onPress={() => {
            setActiveTab(tab);
            setActiveRevenueCategory('all'); // reset pemasukan
            setActiveCategory('all');        // pengeluaran (yang sudah ada)
          }}

          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab && styles.tabTextActive,
              ]}
            >
              {tab === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* SEARCH */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#999" />
        <TextInput
          placeholder="Cari transaksi..."
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
          placeholderTextColor="#999"
        />
      </View>

      {/* CONTENT */}
      <View style={styles.contentContainer}>
        {/* CHIP FILTER - Hanya untuk Pengeluaran */}
        {activeTab === 'pengeluaran' ? (
          <View style={styles.chipContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipContent}
            >
              {(['all', ...EXPENSE_CATEGORIES] as ActiveCategory[]).map(
                cat => {
                  const active = activeCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.chip,
                        active && styles.chipActive,
                      ]}
                      onPress={() => setActiveCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {cat === 'all' ? 'Semua' : cat}
                      </Text>
                    </TouchableOpacity>
                  );
                }
              )}
            </ScrollView>
          </View>
        ) : (
          <View style={styles.chipPlaceholder} />
        )}
        {activeTab === 'pemasukan' && (
  <View style={styles.chipContainer}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipContent}
    >
      {(['all', ...REVENUE_CATEGORIES] as ActiveRevenueCategory[]).map(cat => {
        const active = activeRevenueCategory === cat;
        return (
          <TouchableOpacity
            key={cat}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => setActiveRevenueCategory(cat)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {cat === 'all' ? 'Semua' : cat}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
)}


        {/* LIST */}
        <FlatList
          data={data}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.flatListContent,
            data.length === 0 && styles.flatListEmpty,
          ]}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.card}
              onPress={() => handleOpenTransactionDetail(item)}
            >
              <View style={styles.cardLeft}>
                <Ionicons
                  name={
                    activeTab === 'pengeluaran'
                      ? 'arrow-up-circle'
                      : 'arrow-down-circle'
                  }
                  size={20}
                  color={
                    activeTab === 'pengeluaran'
                      ? '#E74C3C'
                      : '#27AE60'
                  }
                />
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.cardTitle}>
                    {item.name}
                  </Text>
                  <Text style={styles.cardDate}>
                    {item.date}
                  </Text>
                  {/* Tampilkan kategori untuk pengeluaran */}
                  {item.category && (
                    <View style={styles.categoryTag}>
                      <Text style={styles.categoryTagText}>
                        {item.category}
                      </Text>
                    </View>
                  )}
                  {/* Tampilkan keterangan jika ada */}
                  {item.keterangan && (
                    <Text style={styles.cardDescription} numberOfLines={1}>
                      {item.keterangan}
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.cardRight}>
                <Text
                  style={[
                    styles.cardAmount,
                    activeTab === 'pemasukan' &&
                      styles.cardAmountIncome,
                  ]}
                >
                  {activeTab === 'pengeluaran' ? '-' : '+'} Rp.{' '}
                  {Number(item.nominal).toLocaleString('id-ID')}
                </Text>
                <Text style={styles.cardProject}>
                  Saldo Kas
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name="document-text-outline"
                size={48}
                color="#CCCCCC"
              />
              <Text style={styles.emptyText}>
                {search.trim() 
                  ? 'Tidak ditemukan transaksi'
                  : `Belum ada transaksi ${activeTab} saldo kas`}
              </Text>
              {search.trim() && (
                <Text style={styles.emptySubText}>
                  Coba dengan kata kunci lain
                </Text>
              )}
            </View>
          }
        />
      </View>
    </View>
  );
};

export default LaporanSaldoKasScreen;

/* =========================
   STYLES
========================= */
const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: '#F7F9FB' 
  },

  /* HEADER */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 24,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
    shadowOpacity: 0.06,
    shadowColor: '#000',
    elevation: 4,
    shadowRadius: 10,
    borderRadius: 28,
    marginBottom: 8,
  },
  headerSubtitle: { 
    fontSize: 13, 
    color: '#777' 
  },
  headerTitle: { 
    fontSize: 18, 
    fontWeight: '800',
    color: '#0A0A0A'
  },

  /* SUMMARY */
  summaryContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  summaryCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  summaryCount: {
    fontSize: 12,
    color: '#999',
  },

  /* TAB */
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
    backgroundColor: '#ECEFF4',
    borderRadius: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#5C3EFF',
    borderRadius: 16,
  },
  tabText: { 
    color: '#666', 
    fontWeight: '600',
    fontSize: 14,
  },
  tabTextActive: { 
    color: '#FFF' 
  },

  /* SEARCH */
  searchBox: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
    height: 44,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    paddingLeft: 8,
    fontSize: 14,
    color: '#333',
  },

  /* CONTENT */
  contentContainer: { 
    flex: 1,
    marginTop: 4,
  },

  /* CHIP FILTER */
  chipContainer: { 
    height: 40,
    marginBottom: 8,
  },
  chipContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  chipPlaceholder: { 
    height: 0 
  },
  chip: {
    height: CHIP_HEIGHT,
    paddingHorizontal: 16,
    borderRadius: CHIP_HEIGHT / 2,
    backgroundColor: '#EAEAEA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: { 
    backgroundColor: '#5C3EFF' 
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
  },
  chipTextActive: { 
    color: '#FFF' 
  },

  /* FLATLIST */
  flatListContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  flatListEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* CARD ITEM */
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  cardTitle: {
    fontWeight: '700',
    fontSize: 14,
    color: '#333',
    marginBottom: 2,
  },
  cardDate: { 
    fontSize: 11, 
    color: '#999',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 11,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 2,
  },
  categoryTag: {
    backgroundColor: '#F0F4FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  categoryTagText: {
    fontSize: 10,
    color: '#5C3EFF',
    fontWeight: '600',
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  cardAmount: {
    fontWeight: '800',
    color: '#E74C3C',
    fontSize: 14,
    textAlign: 'right',
  },
  cardAmountIncome: { 
    color: '#27AE60' 
  },
  cardProject: {
    fontSize: 10,
    color: '#666',
    marginTop: 4,
    fontWeight: '500',
  },

  /* EMPTY STATE */
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    color: '#999',
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  emptySubText: {
    color: '#CCC',
    marginTop: 4,
    fontSize: 12,
  },
});