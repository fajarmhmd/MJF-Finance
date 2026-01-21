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
   CATEGORY
========================= */
const EXPENSE_CATEGORIES = [
  'Kasbon',
  'Konsumtif',
  'Material',
  'Gaji',
  'Transport',
  'Dana Tak Terduga',
] as const;

const REVENUE_CATEGORIES = [
  'DP',
  'Termin',
  'Dana Talang',
  'Pelunasan',
] as const;

type RevenueCategory = (typeof REVENUE_CATEGORIES)[number];
type ActiveRevenueCategory = RevenueCategory | 'all';


type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
type ActiveCategory = ExpenseCategory | 'all';

type TransactionWithCategory = TransactionType & {
  category?: ExpenseCategory | RevenueCategory;
};


const CHIP_HEIGHT = 32;

/* =========================
   SCREEN
========================= */
const LaporanProjectScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { focusedProject } = route.params;

  const [activeTab, setActiveTab] =
    useState<'pemasukan' | 'pengeluaran'>('pengeluaran');
  const [search, setSearch] = useState('');
  const [activeExpenseCategory, setActiveExpenseCategory] =
    useState<ActiveCategory>('all');

  const [activeRevenueCategory, setActiveRevenueCategory] =
    useState<ActiveRevenueCategory>('all');

  const allTransactions = useMemo(
    () => getAllTransactions() as TransactionWithCategory[],
    []
  );

  const data = useMemo(() => {
    let d = allTransactions.filter(
      t =>
        t.projectId === focusedProject.id &&
        t.type === activeTab
    );

    if (activeTab === 'pengeluaran' && activeExpenseCategory !== 'all') {
      d = d.filter(t => t.category === activeExpenseCategory);
    }

    if (activeTab === 'pemasukan' && activeRevenueCategory !== 'all') {
      d = d.filter(t => t.category === activeRevenueCategory);
    }


    if (search.trim()) {
      const q = search.toLowerCase();
      d = d.filter(t => t.name.toLowerCase().includes(q));
    }

    return d;
  }, [
  allTransactions,
  activeTab,
  activeExpenseCategory,
  activeRevenueCategory,
  search,
  focusedProject.id,
]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();   // ⬅️ sama dengan tombol "<"
        return true;           // ⛔ cegah keluar aplikasi
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => {
        subscription.remove(); // ✅ WAJIB
      };
    }, [navigation])
  );



  /* 🔑 HANDLER KE DETAIL TRANSAKSI */
  const handleOpenTransactionDetail = (
    transaction: TransactionWithCategory
  ) => {
    navigation.navigate('TransactionDetail', {
      transactions: [transaction], // 👈 bungkus array
    });
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} style={{ marginTop: 17, }} />
        </TouchableOpacity>
        <View style={{ marginLeft: 12, marginTop: 17, }}>
          <Text style={styles.headerSubtitle}>
            Detail Laporan Keuangan
          </Text>
          <Text style={styles.headerTitle}>
            {focusedProject.name}
          </Text>
        </View>
      </View>

      {/* TAB */}
      <View style={styles.tabContainer}>
        {['pemasukan', 'pengeluaran'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tabButton,
              activeTab === tab && styles.tabButtonActive,
            ]}
          onPress={() => {
            setActiveTab(tab as any);
            setActiveExpenseCategory('all');
            setActiveRevenueCategory('all');
          }}

          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab && styles.tabTextActive,
              ]}
            >
              {tab === 'pemasukan'
                ? 'Pemasukan'
                : 'Pengeluaran'}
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
        />
      </View>

      {/* CONTENT */}
      <View style={styles.contentContainer}>
        {/* CHIP FILTER */}
{activeTab === 'pengeluaran' ? (
  /* CHIP PENGELUARAN */
  <View style={styles.chipContainer}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {(['all', ...EXPENSE_CATEGORIES] as ActiveCategory[]).map(cat => {
        const active = activeExpenseCategory === cat;
        return (
          <TouchableOpacity
            key={cat}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => setActiveExpenseCategory(cat)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {cat === 'all' ? 'Semua' : cat}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
) : (
  /* CHIP PEMASUKAN */
  <View style={styles.chipContainer}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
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
              onPress={() =>
                handleOpenTransactionDetail(item)
              }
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
              {item.category && (
                <View style={styles.categoryTag}>
                <Text style={styles.categoryTagText}>
                {item.category}
                </Text>
                </View>
                )}
                  {item.keterangan && (
                    <Text style={styles.cardDescription} numberOfLines={1}>
                    {item.keterangan}
                  </Text>
                )}
                </View>
              </View>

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
                Tidak ada transaksi
              </Text>
            </View>
          }
        />
      </View>
    </View>
  );
};

export default LaporanProjectScreen;

/* =========================
   STYLES
========================= */
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F9FB' },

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
    marginBottom: 5,
  },
  headerSubtitle: { fontSize: 13, color: '#777' },
  headerTitle: { fontSize: 18, fontWeight: '800' },

  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 8,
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
  tabText: { color: '#666', fontWeight: '600' },
  tabTextActive: { color: '#FFF' },
  cardDescription: {
    fontSize: 11,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 2,
  },
  searchBox: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
    height: 44,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    paddingLeft: 8,
    fontSize: 14,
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
  contentContainer: { flex: 1 },

  chipContainer: { height: 40 },
  chipContent: {
    paddingHorizontal: 16,   // jarak kiri-kanan layar
    paddingVertical: 4,      // jarak atas-bawah
    gap: 10,                 // jarak antar chip
    alignItems: 'center',
  },

  chipPlaceholder: { height: 0 },

chip: {
  height: CHIP_HEIGHT,
  paddingHorizontal: 16,   // sebelumnya 16
  borderRadius: CHIP_HEIGHT / 2,
  backgroundColor: '#EAEAEA',
  justifyContent: 'center',
  alignItems: 'center',
  marginLeft: 6,
},

  chipActive: { backgroundColor: '#5C3EFF' },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
  },
  chipTextActive: { color: '#FFF' },

  flatListContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  flatListEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    marginTop: 8,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 2,
  },
  cardDate: { fontSize: 11, color: '#999' },
  cardAmount: {
    fontWeight: '800',
    color: '#E74C3C',
    fontSize: 14,
  },
  cardAmountIncome: { color: '#27AE60' },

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
  },
});
