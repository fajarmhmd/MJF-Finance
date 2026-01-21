// [file name]: HomeScreen.tsx - VERSION FIXED COMPLETE
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { Dimensions, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler } from "react-native";


import {
  syncProjectToSupabase
} from '../lib/syncService';


const { width, height } = Dimensions.get('window');

// ==================== STORAGE KEYS ====================
const PROJECT_STORAGE_KEY = '@MyApp:Projects';
const SALDO_STORAGE_KEY = '@MyApp:MasterSaldo';
const TRANSACTION_STORAGE_KEY = '@MyApp:Transactions';

// ==================== STORAGE FUNCTIONS ====================
export const saveProjectsToStorage = async (projects: ProjectParams[]) => {
  try {
    await AsyncStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projects));
    console.log('💾 Projects saved to storage:', projects.length);
  } catch (error) {
    console.error('❌ Error saving projects:', error);
  }
};

// =========================
// PRODUCT DB (GLOBAL)
// =========================
export type ProductType = {
  id: string;
  projectId: string;
  name: string;
  size: string;
  material: string;
  status: 'berjalan' | 'selesai';
};

const PRODUCT_KEY = "PROJECT_PRODUCTS";

let PRODUCT_DB: ProductType[] = [];

// Ambil produk per project
export const getProjectProducts = async (
  projectId: string
): Promise<ProductType[]> => {
  const raw = await AsyncStorage.getItem(PRODUCT_KEY);
  const products: ProductType[] = raw ? JSON.parse(raw) : [];

  return products.filter(p => p.projectId === projectId);
};


// Tambah produk
export const addProductToProject = async (product: ProductType) => {
  const raw = await AsyncStorage.getItem(PRODUCT_KEY);
  const products: ProductType[] = raw ? JSON.parse(raw) : [];

  products.push(product);

  await AsyncStorage.setItem(PRODUCT_KEY, JSON.stringify(products));
};
// Update status produk
export const updateProductStatus = async (
  id: string,
  status: "berjalan" | "selesai"
) => {
  const raw = await AsyncStorage.getItem(PRODUCT_KEY);
  if (!raw) return;

  const products: ProductType[] = JSON.parse(raw).map((p: ProductType) =>
    p.id === id ? { ...p, status } : p
  );

  await AsyncStorage.setItem(PRODUCT_KEY, JSON.stringify(products));
};

export const deleteProduct = async (id: string) => {
  const raw = await AsyncStorage.getItem(PRODUCT_KEY);
  if (!raw) return;

  const products: ProductType[] = JSON.parse(raw).filter(
    (p: ProductType) => p.id !== id
  );

  await AsyncStorage.setItem(PRODUCT_KEY, JSON.stringify(products));
};



export const saveMasterSaldoToStorage = async (saldo: number) => {
  try {
    await AsyncStorage.setItem(SALDO_STORAGE_KEY, JSON.stringify(saldo));
    console.log('💾 Master saldo saved to storage:', saldo);
  } catch (error) {
    console.error('❌ Error saving master saldo:', error);
  }
};

export const saveTransactionsToStorage = async (transactions: TransactionType[]) => {
  try {
    await AsyncStorage.setItem(TRANSACTION_STORAGE_KEY, JSON.stringify(transactions));
    console.log('💾 Transactions saved to storage:', transactions.length);
  } catch (error) {
    console.error('❌ Error saving transactions:', error);
  }
};

export const loadProjectsFromStorage = async (): Promise<ProjectParams[]> => {
  try {
    const stored = await AsyncStorage.getItem(PROJECT_STORAGE_KEY);
    if (stored) {
      const projects = JSON.parse(stored);
      console.log('📂 Projects loaded from storage:', projects.length);
      return projects;
    }
  } catch (error) {
    console.error('❌ Error loading projects:', error);
  }
  return [];
};

export const loadMasterSaldoFromStorage = async (): Promise<number> => {
  try {
    const stored = await AsyncStorage.getItem(SALDO_STORAGE_KEY);
    if (stored) {
      const saldo = JSON.parse(stored);
      console.log('💰 Master saldo loaded from storage:', saldo);
      return saldo;
    }
  } catch (error) {
    console.error('❌ Error loading master saldo:', error);
  }
  return 0;
};

export const loadTransactionsFromStorage = async (): Promise<TransactionType[]> => {
  try {
    const stored = await AsyncStorage.getItem(TRANSACTION_STORAGE_KEY);
    if (stored) {
      const transactions = JSON.parse(stored);
      console.log('📊 Transactions loaded from storage:', transactions.length);
      return transactions;
    }
  } catch (error) {
    console.error('❌ Error loading transactions:', error);
  }
  return [];
};

// ==================== FORMAT RUPIAH ====================
const formatRupiah = (amount: string | number) => {
  if (amount === null || amount === undefined) return 'Rp. 0';

  const str = amount.toString();
  const isNegative = str.trim().startsWith('-');
  const cleaned = str.replace(/[^0-9]/g, '');
  if (!cleaned) return 'Rp. 0';

  const n = parseInt(cleaned, 10);
  const formatted = 'Rp. ' + n.toLocaleString('id-ID');
  return isNegative ? `- ${formatted}` : formatted;
};

// ==================== MASTER SALDO ====================
let _MASTER_SALDO = 0;

export const getMasterSaldo = () => _MASTER_SALDO;

export const recalculateMasterSaldo = (): number => {
  const allTrx = getAllTransactions();
  const masterTransactions = allTrx.filter((t: TransactionType) => 
    t.projectId === 'master-saldo' || t.projectName === "Master Saldo Kas"
  );

  console.log('💰 recalculateMasterSaldo - Processing transactions:', masterTransactions.length);

  let calculatedMasterSaldo = 0;

  // PERBAIKAN: Ganti forEach dengan for...of
    for (const t of masterTransactions) {
      const nominalValue = parseInt(
        t.nominal?.replace(/[^0-9]/g, '') || '0',
        10
      );

      if (t.type === 'pemasukan') {
        calculatedMasterSaldo += nominalValue;   // ✅ FIX
      } else if (t.type === 'pengeluaran') {
        calculatedMasterSaldo -= nominalValue;   // ✅ FIX
      }
    }


  console.log('💰 recalculateMasterSaldo - Final result:', calculatedMasterSaldo);
  _MASTER_SALDO = calculatedMasterSaldo;
  
  // SIMPAN KE STORAGE
  saveMasterSaldoToStorage(_MASTER_SALDO);
  
  return _MASTER_SALDO;
};

export const updateMasterSaldo = async (amount: number) => {
  console.log('💰 updateMasterSaldo - Before:', _MASTER_SALDO, 'Amount:', amount);
  _MASTER_SALDO += amount;
  console.log('💰 updateMasterSaldo - After:', _MASTER_SALDO);
  
  // SIMPAN KE STORAGE
  await saveMasterSaldoToStorage(_MASTER_SALDO);
  
  return _MASTER_SALDO;
};

export const decreaseMasterSaldo = async (amount: number) => {
  console.log('💰 decreaseMasterSaldo - Before:', _MASTER_SALDO, 'Amount:', amount);
  _MASTER_SALDO -= amount;
  console.log('💰 decreaseMasterSaldo - After:', _MASTER_SALDO);
  
  // SIMPAN KE STORAGE
  await saveMasterSaldoToStorage(_MASTER_SALDO);
  
  return _MASTER_SALDO;
};

// ==================== TYPES ====================
type TransactionType = {
  id: string;
  type: 'pemasukan' | 'pengeluaran';
  name: string;
  keterangan?: string;
  nominal: string;
  date: string;
  projectId: string;
  projectName: string;
  timestamp: number;
  imageUri?: string | null; // ✅ WAJIB ADA
};

type ProjectParams = {
  id: string;
  name: string;
  nilaiKontrak?: string;
  keterangan: string;
  status: 'Sedang Berjalan' | 'Selesai';
  pengeluaran?: string;
  transactions?: TransactionType[];
};

type RootStackParamList = {
  Welcome: undefined;
  Home: {
    newProject?: ProjectParams;
    deletedId?: string;
    completedProject?: ProjectParams;
    updatedProject?: ProjectParams;
    newTransaction?: TransactionType;
    masterSaldoUpdate?: number;
  } | undefined;
  InputProject: undefined;
  NewProject: undefined;
  SuccessInput: ProjectParams;
  DetailInputProject: ProjectParams;
  SuccessCompletion: Omit<ProjectParams, 'status'>;
  FinishedProjectDetail: ProjectParams;
  SuccessDeletion: { id: string };
  MyProject: undefined;
  ProjectDashboard: ProjectParams;
  InputRevenue: { projectId: string; project: ProjectParams };
  InputExpense: { projectId: string; project: ProjectParams };
  InputSaldoKas: { type: 'pemasukan' | 'pengeluaran'; isMasterSaldo?: boolean };
  SuccessInputTransaction: {
    type: 'pemasukan' | 'pengeluaran';
    amount: string;
    name: string;
    keterangan?: string;
    projectName: string;
    projectId: string;
    project?: ProjectParams;
    isMasterSaldo?: boolean;
    nominalValue?: number;
    newTransaction?: TransactionType;
    masterSaldoUpdate?: number;
  };
  TransactionDetail: {
    type: 'pemasukan' | 'pengeluaran';
    transactions: TransactionType[];
    projectName: string;
  };
  LaporanScreen: undefined;
  SaldoKasDashboard: undefined;

      StokDashboard: undefined;
    InputStok: undefined;
    InputStokKeluar: undefined;
};

type HomeScreenRouteProp = RouteProp<RootStackParamList, 'Home'>;
type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

// ==================== MOCK DATABASE WITH STORAGE ====================
let _MOCK_PROJECT_DB: ProjectParams[] = [];

const initializeMasterSaldoProject = () => {
  const masterProjectExists = _MOCK_PROJECT_DB.some(p => p.id === 'master-saldo');
  if (!masterProjectExists) {
    const masterProject: ProjectParams = {
      id: 'master-saldo',
      name: 'Master Saldo Kas',
      keterangan: 'Virtual project untuk transaksi master saldo',
      status: 'Sedang Berjalan',
      transactions: []
    };
    _MOCK_PROJECT_DB.unshift(masterProject);
    console.log('✅ Virtual master-saldo project initialized');
  }
};

// Panggil inisialisasi saat pertama kali
initializeMasterSaldoProject();

// ==================== DATABASE FUNCTIONS WITH STORAGE ====================
export const getMockProjectDB = () => _MOCK_PROJECT_DB;
export const MOCK_PROJECT_DB = getMockProjectDB();

export const setMockProjectDB = async (newDB: ProjectParams[]) => {
  _MOCK_PROJECT_DB = newDB;
  await saveProjectsToStorage(_MOCK_PROJECT_DB);
};

export const updateProjectInDB = async (projectId: string, updates: Partial<ProjectParams>) => {
  const index = _MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
  if (index !== -1) {
    _MOCK_PROJECT_DB[index] = { ..._MOCK_PROJECT_DB[index], ...updates };
    
    // SIMPAN KE STORAGE
    await saveProjectsToStorage(_MOCK_PROJECT_DB);
    
    console.log('✅ Project updated in DB and storage:', projectId, updates);
    return true;
  }
  return false;
};

export const deleteProjectFromDB = async (projectId: string) => {
  _MOCK_PROJECT_DB = _MOCK_PROJECT_DB.filter(p => p.id !== projectId);
  
  // SIMPAN KE STORAGE
  await saveProjectsToStorage(_MOCK_PROJECT_DB);
  
  console.log('✅ Project deleted from DB and storage:', projectId);
};

export const addTransactionToProject = async (projectId: string, transaction: TransactionType) => {
  console.log('🔄 addTransactionToProject called:', { projectId, transaction });
  
  if (projectId === 'master-saldo') {
    initializeMasterSaldoProject();
  }
  
  const projectIndex = _MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
  if (projectIndex !== -1) {
    if (!_MOCK_PROJECT_DB[projectIndex].transactions) {
      _MOCK_PROJECT_DB[projectIndex].transactions = [];
    }
    
    const completeTransaction: TransactionType = {
      ...transaction,
      timestamp: transaction.timestamp || Date.now()
    };
    
    const existingIndex = _MOCK_PROJECT_DB[projectIndex].transactions!.findIndex(
      t => t.id === completeTransaction.id
    );
    
    if (existingIndex === -1) {
      _MOCK_PROJECT_DB[projectIndex].transactions!.unshift(completeTransaction);
      console.log('✅ Transaction added successfully. Total transactions:', _MOCK_PROJECT_DB[projectIndex].transactions!.length);
      
      // SIMPAN KE STORAGE
      await saveProjectsToStorage(_MOCK_PROJECT_DB);
      await saveTransactionsToStorage(getAllTransactions());
      
      return true;
    } else {
      console.log('⚠️ Transaction already exists, updating instead');
      _MOCK_PROJECT_DB[projectIndex].transactions![existingIndex] = completeTransaction;
      
      // SIMPAN KE STORAGE
      await saveProjectsToStorage(_MOCK_PROJECT_DB);
      await saveTransactionsToStorage(getAllTransactions());
      
      return true;
    }
  }
  
  console.log('❌ Project not found for transaction:', projectId);
  return false;
};

export const getProjectTransactions = (projectId: string): TransactionType[] => {
  const project = _MOCK_PROJECT_DB.find(p => p.id === projectId);
  const transactions = project?.transactions || [];
  console.log('📊 getProjectTransactions:', { projectId, projectName: project?.name, transactionCount: transactions.length });
  return transactions;
};

export const getProjectTransactionsWithFallback = (projectId: string): TransactionType[] => {
  console.log('🔄 getProjectTransactionsWithFallback called for:', projectId);
  
  const project = _MOCK_PROJECT_DB.find(p => p.id === projectId);
  
  if (project) {
    const transactions = project.transactions || [];
    console.log(`📊 Found ${transactions.length} transactions for project: ${project.name}`);
    
    // PERBAIKAN: Ganti forEach dengan for...of
    for (const [index, t] of transactions.entries()) {
      console.log(`   📝 Transaction ${index}: ${t.type} - ${t.name} - ${t.nominal} - ${t.date}`);
    }
    
    return transactions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }
  
  console.log('❌ Project not found for transactions:', projectId);
  return [];
};

export const ensureTransactionSaved = async (projectId: string, transaction: TransactionType): Promise<boolean> => {
  console.log('💾 ensureTransactionSaved called:', { projectId, transactionId: transaction.id });
  
  if (projectId === 'master-saldo') {
    initializeMasterSaldoProject();
  }
  
  const projectIndex = _MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
  if (projectIndex === -1) {
    console.log('❌ Project not found for transaction saving:', projectId);
    return false;
  }
  
  if (!_MOCK_PROJECT_DB[projectIndex].transactions) {
    _MOCK_PROJECT_DB[projectIndex].transactions = [];
  }
  
  const completeTransaction: TransactionType = {
    ...transaction,
    timestamp: transaction.timestamp || Date.now()
  };
  
  const existingIndex = _MOCK_PROJECT_DB[projectIndex].transactions!.findIndex(
    t => t.id === completeTransaction.id
  );
  
  if (existingIndex === -1) {
    _MOCK_PROJECT_DB[projectIndex].transactions!.unshift(completeTransaction);
    console.log('✅ Transaction saved successfully. Total transactions:', _MOCK_PROJECT_DB[projectIndex].transactions!.length);
  } else {
    _MOCK_PROJECT_DB[projectIndex].transactions![existingIndex] = completeTransaction;
    console.log('✅ Transaction updated successfully');
  }
  
  // SIMPAN KE STORAGE
  await saveProjectsToStorage(_MOCK_PROJECT_DB);
  await saveTransactionsToStorage(getAllTransactions());
  
  return true;
};

export const removeTransactionFromProject = async (projectId: string, transactionId: string): Promise<boolean> => {
  console.log('🗑️ removeTransactionFromProject called:', { projectId, transactionId });
  
  const projectIndex = _MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
  if (projectIndex !== -1) {
    if (_MOCK_PROJECT_DB[projectIndex].transactions) {
      const initialLength = _MOCK_PROJECT_DB[projectIndex].transactions!.length;
      _MOCK_PROJECT_DB[projectIndex].transactions = _MOCK_PROJECT_DB[projectIndex].transactions!.filter(
        t => t.id !== transactionId
      );
      
      const finalLength = _MOCK_PROJECT_DB[projectIndex].transactions!.length;
      const deleted = initialLength > finalLength;
      
      if (deleted) {
        console.log('✅ Transaction deleted successfully. Remaining transactions:', finalLength);
        
        // SIMPAN KE STORAGE
        await saveProjectsToStorage(_MOCK_PROJECT_DB);
        await saveTransactionsToStorage(getAllTransactions());
      } else {
        console.log('❌ Transaction not found for deletion');
      }
      
      return deleted;
    }
  }
  
  console.log('❌ Project not found for transaction deletion:', projectId);
  return false;
};

export const getAllTransactions = (): TransactionType[] => {
  const allTransactions = _MOCK_PROJECT_DB.flatMap(project => 
    project.transactions ? project.transactions.filter(t => t !== null && t !== undefined) : []
  );
  
  console.log('📈 getAllTransactions - Total:', allTransactions.length);
  
  const masterTransactions = allTransactions.filter(t => 
    t.projectId === 'master-saldo' || t.projectName === "Master Saldo Kas"
  );
  console.log('📈 Master saldo transactions:', masterTransactions.length);
  
  const projectTransactions = allTransactions.filter(t => 
    t.projectId !== 'master-saldo' && t.projectName !== "Master Saldo Kas"
  );
  console.log('📈 Project transactions:', projectTransactions.length);
  
  return allTransactions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
};

export const debugAllData = () => {
  console.log('🐛 === DEBUG ALL DATA ===');
  console.log('💰 Master Saldo:', _MASTER_SALDO);
  console.log('📁 Total Projects:', _MOCK_PROJECT_DB.length);
  
  // PERBAIKAN: Ganti forEach dengan for...of
  for (const [index, project] of _MOCK_PROJECT_DB.entries()) {
    console.log(`   Project ${index}: ${project.name} (${project.id})`);
    console.log(`     Status: ${project.status}`);
    console.log(`     Nilai Kontrak: ${project.nilaiKontrak}`);
    console.log(`     Pengeluaran: ${project.pengeluaran}`);
    console.log(`     Transactions: ${project.transactions?.length || 0}`);
    
    if (project.transactions && project.transactions.length > 0) {
      for (const [tIndex, transaction] of project.transactions.entries()) {
        console.log(`       💰 ${tIndex}: ${transaction.type} - ${transaction.name} - ${transaction.nominal} - ${transaction.date}`);
      }
    }
  }
  console.log('🐛 === END DEBUG ===');
};

// ==================== INITIALIZE DATA FROM STORAGE ====================
export const initializeDataFromStorage = async () => {
  console.log('🔄 Initializing data from storage...');
  
  try {
    // Load dari storage
    const storedProjects = await loadProjectsFromStorage();
    const storedSaldo = await loadMasterSaldoFromStorage();
    const storedTransactions = await loadTransactionsFromStorage();
    
    // Update in-memory database
    if (storedProjects.length > 0) {
      _MOCK_PROJECT_DB = storedProjects;
    }
    
    _MASTER_SALDO = storedSaldo;
    
    // Rebuild transaction relationships jika ada stored transactions
    if (storedTransactions.length > 0) {
      console.log('🔗 Rebuilding transaction relationships...');
      
      // Clear existing transactions
      for (const project of _MOCK_PROJECT_DB) {
        project.transactions = [];
      }
      
      // Add transactions back to their projects
      for (const transaction of storedTransactions) {
        const projectIndex = _MOCK_PROJECT_DB.findIndex(p => p.id === transaction.projectId);
        if (projectIndex !== -1) {
          if (!_MOCK_PROJECT_DB[projectIndex].transactions) {
            _MOCK_PROJECT_DB[projectIndex].transactions = [];
          }
          _MOCK_PROJECT_DB[projectIndex].transactions!.push(transaction);
        }
      }
      
      // Sort transactions by timestamp
      for (const project of _MOCK_PROJECT_DB) {
        if (project.transactions) {
          project.transactions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        }
      }
    }
    
    // Pastikan master saldo project ada
    initializeMasterSaldoProject();
    
    console.log('✅ Data initialized from storage:', {
      projects: _MOCK_PROJECT_DB.length,
      saldo: _MASTER_SALDO,
      transactions: storedTransactions.length
    });

    // 🔄 SYNC PROJECT KE SUPABASE (BACKGROUND)
    for (const project of _MOCK_PROJECT_DB) {
      if (project.id === "master-saldo") continue;

      syncProjectToSupabase({
        id: project.id,
        name: project.name,
        keterangan: project.keterangan,
        status: project.status,
        nilaiKontrak: project.nilaiKontrak,
        pengeluaran: project.pengeluaran,
      });
    }

    
    return true;
  } catch (error) {
    console.error('❌ Error initializing data from storage:', error);
    return false;
  }
};

// ==================== COMPONENTS ====================
const SaldoKasCard: React.FC<{ saldo: number }> = React.memo(({ saldo }) => {
  const isNegative = saldo < 0;
  const displaySaldo = isNegative ? `- ${formatRupiah(Math.abs(saldo))}` : formatRupiah(saldo);
  
  return (
    <View style={saldoStyles.cardContainer}>
      <LinearGradient
        colors={isNegative ? ['#FF5252', '#D32F2F'] : ["#d8b100", "#c17700"]}
        style={saldoStyles.backgroundGradient}
        start={{ x: 0.1, y: 0.1 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={saldoStyles.cardContent}>
          <Text style={saldoStyles.cardTitle}>Master Saldo</Text>
          <Text style={saldoStyles.cardSubtitle}>MJF Finance</Text>
          <Text style={[
            saldoStyles.cardAmount,
            { color: isNegative ? '#FFCDD2' : '#FFF' }
          ]}>
            {displaySaldo}
          </Text>
        </View>
        <View style={saldoStyles.abstractShape1}></View>
        <View style={saldoStyles.abstractShape2}></View>
      </LinearGradient>
      <View style={[
        saldoStyles.cardBottomDecoration,
        { backgroundColor: isNegative ? '#a43737' : '#FF9800' }
      ]}></View>
    </View>
  );
});

const ProjectHistoryCard: React.FC<{ project: ProjectParams; onPress: (p: ProjectParams) => void; }> = React.memo(({ project, onPress }) => {
  const isFinished = project.status === 'Selesai';
  const statusColor = isFinished ? '#4CAF50' : '#FF3D00';
  const iconName = isFinished ? 'checkmark-circle' : 'time-outline';

  return (
    <TouchableOpacity 
        style={historyStyles.cardContainer}
        onPress={() => onPress(project)}
    >
      <View style={[historyStyles.iconCircle, { backgroundColor: (isFinished ? '#E8F5E9' : '#FFEBEE') }]}>
        <Ionicons name={iconName as any} size={24} color={statusColor} />
      </View>

      <View style={historyStyles.textContainer}>
        <Text style={historyStyles.nameText}>{project.name}</Text>
        <Text style={[historyStyles.statusText, { color: statusColor }]}>{project.status}</Text>
      </View>

      <View style={historyStyles.checkButton}>
        <Text style={historyStyles.checkButtonText}>Cek</Text>
      </View>
    </TouchableOpacity>
  );
});

const QuickActionButton: React.FC<{ 
  iconName: any; 
  label: string; 
  color: string; 
  onPress: () => void; 
}> = React.memo(({ iconName, label, color, onPress }) => {
  return (
    <TouchableOpacity style={actionStyles.buttonWrapper} onPress={onPress}>
      <View style={[actionStyles.iconContainer, { backgroundColor: color + '15', borderColor: color, borderWidth: 1 }]}>
        <Ionicons name={iconName} size={28} color={color} />
      </View>
      <Text style={actionStyles.label}>{label}</Text>
    </TouchableOpacity>
  );
});

// ==================== HOME SCREEN COMPONENT ====================
const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const route = useRoute<HomeScreenRouteProp>();

  const [projects, setProjects] = useState<ProjectParams[]>([]);
  const [masterSaldo, setMasterSaldo] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // LOAD DATA DARI STORAGE SAAT PERTAMA KALI
  useEffect(() => {
    const loadInitialData = async () => {
      console.log('🏠 HomeScreen - Loading initial data from storage...');
      setIsLoading(true);
      
      await initializeDataFromStorage();
      setProjects(_MOCK_PROJECT_DB);
      setMasterSaldo(_MASTER_SALDO);
      
      setIsLoading(false);
      console.log('🏠 HomeScreen - Initial data loaded successfully');
    };
    
    loadInitialData();
  }, []);

  // Hitung saldo total
  const saldoTotal = useMemo(() => {
    const projectSaldo = projects.reduce((acc, p) => {
      if (p.id === 'master-saldo') return acc;
      
      const pemasukanTransactions = (p.transactions || [])
        .filter(t => t.type === 'pemasukan')
        .reduce((sum, t) => sum + parseInt(t.nominal.replace(/[^0-9]/g, '') || '0', 10), 0);
      
      const pengeluaran = parseInt(String(p.pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
      
      const diff = pemasukanTransactions - pengeluaran;
      return acc + diff;
    }, 0);

    return projectSaldo + masterSaldo;
  }, [projects, masterSaldo]);

  // PERBAIKAN: useFocusEffect dengan storage sync - FIXED ASYNC ISSUE
  useFocusEffect(
    useCallback(() => {
      console.log('🏠 HomeScreen useFocusEffect - Checking for updates...');
      const onBackPress = () => {
        BackHandler.exitApp();
        return false; // blokir back default
      };
  
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );



      
      
      const processUpdates = async () => {
        const newProject = route.params?.newProject;
        const deletedId = route.params?.deletedId;
        const completedProject = route.params?.completedProject;
        const updatedProject = route.params?.updatedProject;
        const newTransaction = route.params?.newTransaction;
        const masterSaldoUpdate = route.params?.masterSaldoUpdate;

        console.log('🏠 HomeScreen - Received params:', {
          newProject: newProject?.id,
          newTransaction: newTransaction?.id,
          masterSaldoUpdate,
          deletedId
        });

        const shouldClearNewProject = !!newProject;
        const shouldClearDeletedId = !!deletedId;
        const shouldClearCompletedProject = !!completedProject;
        const shouldClearUpdatedProject = !!updatedProject;
        const shouldClearNewTransaction = !!newTransaction;
        const shouldClearMasterSaldoUpdate = masterSaldoUpdate !== undefined;

        let updatedDB = [..._MOCK_PROJECT_DB];
        let changed = false;

        // Handle new project
        if (newProject) {
          console.log('🔄 HomeScreen - Processing new project:', {
            id: newProject.id,
            name: newProject.name,
            nilaiKontrak: newProject.nilaiKontrak
          });
          
          const existingProjectIndex = updatedDB.findIndex(p => p.id === newProject.id);
          
          if (existingProjectIndex === -1) {
            updatedDB = [newProject, ...updatedDB];
            changed = true;
            console.log('✅ HomeScreen - New project added to DB:', newProject.name);
          } else {
            updatedDB[existingProjectIndex] = { ...updatedDB[existingProjectIndex], ...newProject };
            changed = true;
            console.log('✅ HomeScreen - Existing project updated:', newProject.name);
          }
        }
        

        // Handle project updates
        const projectsToProcess = [completedProject, updatedProject].filter(Boolean) as ProjectParams[];

        // PERBAIKAN: Ganti forEach dengan for...of
        for (const p of projectsToProcess) {
          if (p.id === 'master-saldo') return;
          
          const idx = updatedDB.findIndex(dbP => dbP.id === p.id);
          if (idx !== -1) {
            updatedDB[idx] = p;
            changed = true;
            console.log(`✅ HomeScreen - Updated project: ${p.name}`);
          }
        }

        if (deletedId) {
          if (deletedId !== 'master-saldo') {
            const beforeCount = updatedDB.length;
            updatedDB = updatedDB.filter(p => p.id !== deletedId);
            if (updatedDB.length < beforeCount) {
              changed = true;
              console.log(`✅ HomeScreen - Deleted project: ${deletedId}`);
            }
          }
        }

        // Handle master saldo
        if (shouldClearMasterSaldoUpdate) {
          console.log('💰 HomeScreen - Processing masterSaldoUpdate:', masterSaldoUpdate);
          _MASTER_SALDO = masterSaldoUpdate || 0;
          setMasterSaldo(_MASTER_SALDO);
          changed = true;
        } else if (newTransaction && (newTransaction.projectId === 'master-saldo' || newTransaction.projectName === "Master Saldo Kas")) {
          console.log('💰 HomeScreen - Recalculating master saldo due to new transaction');
          const recalculated = recalculateMasterSaldo();
          setMasterSaldo(recalculated);
          changed = true;
        }

        // Handle new transaction
        if (newTransaction) {
          console.log('🔄 HomeScreen - Processing new transaction:', {
            id: newTransaction.id,
            type: newTransaction.type,
            projectId: newTransaction.projectId,
            amount: newTransaction.nominal
          });
          
          const isAlreadyProcessed = _MOCK_PROJECT_DB.some(project => 
            project.transactions?.some(t => 
              t.id === newTransaction.id || 
              (t.name === newTransaction.name && 
              t.nominal === newTransaction.nominal && 
              t.date === newTransaction.date)
            )
          );
          
          if (!isAlreadyProcessed) {
            console.log('✅ HomeScreen - New transaction, processing...');
            
            if (newTransaction.projectId === 'master-saldo' || newTransaction.projectName === "Master Saldo Kas") {
              console.log('💰 HomeScreen - Master saldo transaction detected');
              
              initializeMasterSaldoProject();
              
              let masterProjectIndex = updatedDB.findIndex(p => p.id === 'master-saldo');
              
              if (masterProjectIndex === -1) {
                const masterProject: ProjectParams = {
                  id: 'master-saldo',
                  name: 'Master Saldo Kas',
                  keterangan: 'Virtual project untuk transaksi master saldo',
                  status: 'Sedang Berjalan',
                  transactions: []
                };
                updatedDB.unshift(masterProject);
                masterProjectIndex = 0;
                changed = true;
                console.log('✅ HomeScreen - Created virtual master-saldo project');
              }
              
              if (!updatedDB[masterProjectIndex].transactions) {
                updatedDB[masterProjectIndex].transactions = [];
              }
              
              const existingIndex = updatedDB[masterProjectIndex].transactions!.findIndex(
                t => t.id === newTransaction.id
              );
              
              if (existingIndex === -1) {
                updatedDB[masterProjectIndex].transactions!.unshift(newTransaction);
                changed = true;
                console.log('✅ HomeScreen - Master saldo transaction added to virtual project');
                
                const recalculated = recalculateMasterSaldo();
                setMasterSaldo(recalculated);
              } else {
                console.log('⚠️ HomeScreen - Master saldo transaction already exists in virtual project, skipping');
              }
            } else if (newTransaction.projectId) {
              console.log('🔄 HomeScreen - Processing project transaction:', newTransaction.projectId);
              
              const projectExists = updatedDB.some(p => p.id === newTransaction.projectId);
              if (projectExists) {
                // PERBAIKAN: await di dalam if statement - ini yang menyebabkan error
                const transactionAdded = await ensureTransactionSaved(newTransaction.projectId, newTransaction);
                
                if (transactionAdded) {
                  changed = true;
                  console.log('✅ HomeScreen - Project transaction processed successfully');
                } else {
                  console.log('❌ HomeScreen - Failed to process project transaction');
                }
              } else {
                console.log('❌ HomeScreen - Project not found for transaction:', newTransaction.projectId);
              }
            }
          } else {
            console.log('⚠️ HomeScreen - Transaction already processed, skipping:', newTransaction.id);
          }
        }
        

        if (changed) {
          _MOCK_PROJECT_DB = updatedDB;
          setProjects(_MOCK_PROJECT_DB);
          
          // SIMPAN KE STORAGE SETIAP PERUBAHAN
          await saveProjectsToStorage(_MOCK_PROJECT_DB);
          await saveMasterSaldoToStorage(_MASTER_SALDO);
          await saveTransactionsToStorage(getAllTransactions());
          
          console.log('🔄 HomeScreen - Data updated and saved to storage');
          
          debugAllData();
        } else {
          if (projects.length !== _MOCK_PROJECT_DB.length) {
            setProjects(_MOCK_PROJECT_DB);
          }
          console.log('ℹ️ HomeScreen - No changes detected');
        }

        // Clear params setelah diproses
        if (shouldClearNewProject || shouldClearDeletedId || shouldClearCompletedProject || shouldClearUpdatedProject || shouldClearNewTransaction || shouldClearMasterSaldoUpdate) {
          const paramsToClear: Partial<RootStackParamList['Home']> = {};
          if (shouldClearNewProject) paramsToClear.newProject = undefined;
          if (shouldClearDeletedId) paramsToClear.deletedId = undefined;
          if (shouldClearCompletedProject) paramsToClear.completedProject = undefined;
          if (shouldClearUpdatedProject) paramsToClear.updatedProject = undefined;
          if (shouldClearNewTransaction) paramsToClear.newTransaction = undefined;
          if (shouldClearMasterSaldoUpdate) paramsToClear.masterSaldoUpdate = undefined;
          
          navigation.setParams(paramsToClear as any);
          
          console.log('🧹 HomeScreen cleanup - Cleared params');
        }
      };


      
      processUpdates();

    }, [route.params, navigation, projects])
  );

  // Handler functions dengan navigasi yang diperbaiki
  const handleProjectPress = () => {
    navigation.navigate('InputProject');
  };

  const handleSaldoKasPress = () => {
    navigation.navigate('SaldoKasDashboard' as any);
  };

const handleStokPress = () => {
  navigation.navigate('StokDashboard');
};


  const handleProjectCardPress = (project: ProjectParams) => {
    if (project.id === 'master-saldo') {
      navigation.navigate('SaldoKasDashboard');
    } else {
      navigation.replace('ProjectDashboard', project);
    }
  };

  // Filter projects untuk exclude virtual master-saldo project
  const displayProjects = useMemo(() => {
    return projects.filter(project => project.id !== 'master-saldo');
  }, [projects]);

  const PADDING_H = width * 0.05;

  // Tampilkan loading indicator
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      <View style={[styles.fixedTopContainer, { paddingHorizontal: PADDING_H }]}>
        <View style={styles.header}>
          <Text style={styles.greetingText}>Welcome,</Text>
          <Text style={styles.titleText}>MJF Finance</Text>
        </View>

        <SaldoKasCard saldo={saldoTotal} />

        <View style={styles.quickActionContainer}>
          <QuickActionButton 
            iconName="folder-open" 
            label="Project" 
            color="#469FEF" 
            onPress={handleProjectPress}
          />
          <QuickActionButton 
            iconName="wallet" 
            label="Saldo Kas" 
            color="#E74C3C" 
            onPress={handleSaldoKasPress}
          />
          <QuickActionButton 
            iconName="cube-outline" 
            label="Stok" 
            color="#4CAF50" 
            onPress={handleStokPress}
          />
        </View>

        <Text style={styles.historyTitle}>HISTORI PROJECT</Text>
      </View>

      <ScrollView 
        style={styles.historyVerticalScroll} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: PADDING_H }} 
      >
        {displayProjects.length > 0 ? (
            displayProjects.map(p => (
              <ProjectHistoryCard 
                key={p.id} 
                project={p} 
                onPress={handleProjectCardPress} 
              />
            ))
        ) : (
            <View style={historyStyles.placeholderContainerFullWidth}>
                <Text style={styles.historyPlaceholderText}>Belum ada project. Tap "Project" untuk membuat project baru.</Text>
            </View>
        )}
      </ScrollView>
    </View>
  );
};

// ==================== STYLES ====================
const PADDING_H = width * 0.05;

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f5f5f5' 
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  fixedTopContainer: {
    paddingTop: height * 0.05,
    backgroundColor: '#f5f5f5',
  },
  historyVerticalScroll: {
    flex: 1,
  },
  header: { 
    marginBottom: 15, 
    marginTop: 5 
  },
  greetingText: { 
    fontSize: 24, 
    color: '#333' 
  },
  titleText: { 
    fontSize: 26, 
    fontWeight: '800', 
    color: '#333'
  },
  quickActionContainer: { 
    flexDirection: 'row', 
  justifyContent: 'space-between', // ⬅️ BIAR RAPI
    marginVertical: 20, 
  },
  historyTitle: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: '#888', 
    marginTop: 10, 
    marginBottom: 7 
  },
  historyPlaceholderText: { 
    color: '#aaa', 
    fontSize: 16,
    textAlign: 'center',
  },
});

const saldoStyles = StyleSheet.create({
  cardContainer: { 
    width: '100%', 
    height: 200, 
    borderRadius: 20, 
    overflow: 'hidden', 
    elevation: 8 
  },
  backgroundGradient: { 
    flex: 1, 
    padding: 20, 
    position: 'relative', 
    justifyContent: 'space-between' 
  },
  cardContent: { 
    zIndex: 10 
  },
  cardTitle: { 
    fontSize: 20, 
    color: '#fff',
    fontWeight: '800', 
  },
  cardSubtitle: { 
    fontSize: 12, 
    color: '#505050', 
    fontWeight: '800', 
    // marginTop: 5 
  },
  cardAmount: { 
    fontSize: 30, 
    color: '#fff', 
    fontWeight: '800', 
    marginTop: 70
  },
  abstractShape1: { 
    position: 'absolute', 
    width: 150, 
    height: 150, 
    borderRadius: 75, 
    backgroundColor: '#ffe23e', 
    top: -50, 
    right: -50, 
    opacity: 0.6 
  },
  abstractShape2: { 
    position: 'absolute', 
    width: 100, 
    height: 100, 
    borderRadius: 50, 
    backgroundColor: '#e4c92f', 
    bottom: -30, 
    right: 50, 
    opacity: 0.8 
  },
  cardBottomDecoration: { 
    height: 10, 
    backgroundColor: '#FF9800' 
  },
});

const actionStyles = StyleSheet.create({
  buttonWrapper: { 
    alignItems: 'center', 
    width: width * 0.25, 
    marginRight: 20 
  }, 
  iconContainer: { 
    width: 70, 
    height: 70, 
    borderRadius: 15, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 8 
  },
  label: { 
    fontSize: 12, 
    fontWeight: '500', 
    color: '#555', 
    textAlign: 'center' 
  },
});

const historyStyles = StyleSheet.create({
    cardContainer: {
        width: '100%', 
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        paddingVertical: 15,
        paddingHorizontal: 10,
        borderRadius: 12,
        marginBottom: 10, 
        borderWidth: 1,
        borderColor: '#EEE',
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    textContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    nameText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    statusText: {
        fontSize: 13,
        marginTop: 2,
    },
    checkButton: {
        backgroundColor: '#1ee52f',
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 10,
    },
    checkButtonText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '700',
    },
    placeholderContainerFullWidth: {
        height: 150,
        width: '100%', 
        backgroundColor: '#fff',
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#eee',
        padding: 20,
    },
});

export default HomeScreen;