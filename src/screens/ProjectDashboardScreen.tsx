// [file name]: ProjectDashboardScreen.tsx - VERSION LENGKAP DIPERBAIKI
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler } from 'react-native';

import {
  Alert,
  Animated,
  ColorValue,
  Dimensions,
  Easing,
  PanResponder,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

import { ProjectParams, TransactionType } from '../navigation/AppNavigator';
import { 
  getMockProjectDB, 
  setMockProjectDB, 
  updateProjectInDB, 
  deleteProjectFromDB,
  getProjectTransactions,
  getProjectTransactionsWithFallback,
  ensureTransactionSaved,
  debugAllData
} from './HomeScreen';

const { width, height } = Dimensions.get("window");

const saveTransactionToProjectsStorage = async (
  projectId: string,
  transaction: any
) => {
  try {
    const stored = await AsyncStorage.getItem('projects');
    const projects = stored ? JSON.parse(stored) : [];

    const index = projects.findIndex((p: any) => p.id === projectId);
    if (index === -1) return;

    projects[index].transactions = projects[index].transactions || [];
    projects[index].transactions.push(transaction);

    await AsyncStorage.setItem(
      'projects',
      JSON.stringify(projects)
    );

    console.log('✅ Transaction saved to AsyncStorage projects');
  } catch (err) {
    console.log('❌ Failed to save transaction to projects', err);
  }
};


const CARD_WIDTH = width * 0.9;
const CARD_HEIGHT = 225;
const LIST_HEIGHT = 240;
const STACK_OFFSET_Y = 10;
const FarBottomY = CARD_HEIGHT * 1.5;

type UpdateParams = ProjectParams & {
    revenueUpdate?: {
        id: string;
        amount: number;
    };
    expenseUpdate?: {
        id: string;
        amount: number;
    };
};

const formatRupiah = (v: string | number | undefined) => {
  const cleaned = String(v ?? "").replace(/[^0-9]/g, "");
  const n = parseInt(cleaned || "0", 10);
  return "Rp. " + n.toLocaleString("id-ID");
};

const getDistance = (current: number, item: number, dataLength: number): number => {
    return item - current;
};

const getTargetY = (itemIndex: number, current: number, dataLength: number): number => {
    const distance = getDistance(current, itemIndex, dataLength);
    if (distance === 0) return 0; 
    if (distance === 1) return STACK_OFFSET_Y * 1; 
    if (distance === 2) return STACK_OFFSET_Y * 2; 
    return FarBottomY; 
};

const getTargetScale = (itemIndex: number, current: number, dataLength: number): number => {
    const distance = getDistance(current, itemIndex, dataLength);
    if (distance === 0) return 1;
    if (distance === 1) return 0.96;
    if (distance === 2) return 0.92;
    return 0.8; 
};

const getTargetOpacity = (itemIndex: number, current: number, dataLength: number): number => {
    const distance = getDistance(current, itemIndex, dataLength);
    if (distance === 0) return 1;
    if (distance === 1) return 0.8;
    if (distance === 2) return 0.5;
    return 0;
};

// UPDATE: Transaction History Item Component (Tanpa onPress)
const TransactionHistoryItem: React.FC<{ transaction: TransactionType }> = ({ transaction }) => {
  const isPemasukan = transaction.type === 'pemasukan';
  const iconName = isPemasukan ? 'arrow-down-circle' : 'arrow-up-circle';
  const iconColor = isPemasukan ? '#2ECC71' : '#E74C3C';
  const bgColor = isPemasukan ? '#E8F5E9' : '#FFEBEE';
  

  return (
    <View style={styles.transactionItem}>
      <View style={[styles.transactionIcon, { backgroundColor: bgColor }]}>
        <Ionicons name={iconName} size={20} color={iconColor} />
      </View>
      
      <View style={styles.transactionInfo}>
        <Text style={styles.transactionName}>{transaction.name}</Text>
        <Text style={styles.transactionDate}>{transaction.date}</Text>
        {transaction.keterangan && (
          <Text style={styles.transactionDescription} numberOfLines={1}>
            {transaction.keterangan}
          </Text>
        )}
      </View>
      
      <View style={styles.transactionAmount}>
        <Text style={[styles.amountText, { color: iconColor }]}>
          {isPemasukan ? '+' : '-'} {formatRupiah(transaction.nominal)}
        </Text>
        <View style={[styles.typeBadge, { backgroundColor: bgColor }]}>
          <Text style={[styles.typeText, { color: iconColor }]}>
            {isPemasukan ? 'MASUK' : 'KELUAR'}
          </Text>
        </View>
      </View>
    </View>
  );
};

interface DashboardCardProps {
  label: string;
  sub: string;
  amount: string;
  colors: readonly [ColorValue, ColorValue]; // FIX: Hanya 2 color value
  isContract?: boolean;
  index: number;
  currentIndex: number;
  dataLength: number;
  animatedIndex: Animated.Value;
  inputRange: number[];
  outputRangeY: number[];
  outputRangeScale: number[];
  outputRangeOpacity: number[];
}

const DashboardCard: React.FC<DashboardCardProps> = React.memo(({
  label,
  sub,
  amount,
  colors,
  isContract = false,
  index,
  currentIndex,
  dataLength,
  animatedIndex,
  inputRange,
  outputRangeY,
  outputRangeScale,
  outputRangeOpacity,
}) => {
  const distance = getDistance(currentIndex, index, dataLength);
  let zIndex = dataLength - distance;
  if (distance > 2 || distance < 0) {
      zIndex = -1; 
  }
  const isActive = index === currentIndex;

  const cardStyle = {
    zIndex: isActive ? dataLength + 1 : zIndex, 
    transform: [{
        translateY: animatedIndex.interpolate({
            inputRange: inputRange,
            outputRange: outputRangeY,
        }),
    }, {
        scale: animatedIndex.interpolate({
            inputRange: inputRange,
            outputRange: outputRangeScale,
        }),
    }],
    opacity: animatedIndex.interpolate({
        inputRange: inputRange,
        outputRange: outputRangeOpacity,
    }),
  };

  return (
    <Animated.View style={[styles.cardWrapItem, cardStyle]}>
        <LinearGradient
            colors={colors}
            style={styles.cardInner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
        >
            <View style={styles.cardShine} />

            <View style={styles.cardHeader}>
                <View style={styles.mastercardChip}>
                  <Ionicons name="card" size={24} color="#555" />
                </View>

                <View style={styles.mastercardLogoWrap}>
                    <View style={[styles.mastercardCircle, styles.mastercardCircle1, {backgroundColor: colors[0], opacity: 0.7}]} />
                    <View style={[styles.mastercardCircle, styles.mastercardCircle2, {backgroundColor: colors[1], opacity: 0.9}]} />
                </View>
            </View>

            <View style={styles.cardBottomSection}>
                <Text style={styles.cardAmount}>
                {amount}
                </Text>

                <View style={styles.cardBottomRow}>
                    <View>
                        <Text style={styles.cardSub}>Status :</Text>
                        <Text style={styles.cardLabel} numberOfLines={1}>
                            {label}
                        </Text>
                    </View>
                    <Text style={styles.cardTagText}>
                        {isContract ? "KONTRAK" : "FINANCE"}
                    </Text>
                </View>
            </View>
        </LinearGradient>
    </Animated.View>
  );
}, (prevProps, nextProps) => prevProps.currentIndex === nextProps.currentIndex);

const ProjectDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  
  const initialProjectData = useMemo(() => {
    const p = (route.params ?? {}) as ProjectParams;
    return {
        ...p,
        nilaiKontrak: p.nilaiKontrak || '0',
        pengeluaran: p.pengeluaran || '0',
        keterangan: p.keterangan || '',
        status: p.status || 'Sedang Berjalan'
    };
  }, [route.params]);

  const [projectData, setProjectData] = useState<ProjectParams>(initialProjectData);
  const projectId = projectData.id;

  // UPDATE: State untuk transactions
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [menuVisible, setMenuVisible] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const animatedIndex = useRef(new Animated.Value(0)).current; 
  const autoSlideRef = useRef<NodeJS.Timeout | null>(null); 

  // PERBAIKAN: Handler untuk back button
  const handleGoBack = () => {
    // Kembali ke Home tanpa menumpuk stack
    navigation.navigate('Home');
  };

  // PERBAIKAN: Handler untuk home button di bottom
  const handleGoToHome = () => {
    // Gunakan replace untuk menghindari stack menumpuk
    navigation.replace('Home');
  };

  // PERBAIKAN: Load transactions ketika project berubah
  useEffect(() => {
    if (projectId) {
      console.log('🔄 ProjectDashboard useEffect - Loading transactions for:', projectId);
      const projectTransactions = getProjectTransactionsWithFallback(projectId);
      console.log('📊 ProjectDashboard - Loaded transactions:', projectTransactions.length);
      
      // Debug detail transaksi
      projectTransactions.forEach((t, index) => {
        console.log(`   📝 Transaction ${index}: ${t.type} - ${t.name} - ${t.nominal} - ${t.date}`);
      });
      
      setTransactions(projectTransactions);
      
      // Debug semua data untuk memastikan
      debugAllData();
    }
  }, [projectId]);

  // PERBAIKAN LENGKAP: useFocusEffect dengan reload data yang lebih robust
  useFocusEffect(
    useCallback(() => {

    const onBackPress = () => {
          navigation.navigate('Home');
          return true;
        };

        const backSub = BackHandler.addEventListener(
          'hardwareBackPress',
          onBackPress
        );

        

      console.log('🎯 ProjectDashboard useFocusEffect - ProjectId:', projectId);
      
      const processUpdates = async () => {
        if (projectId) {
          // Reload project data dari database
          const updatedProject = getMockProjectDB().find(p => p.id === projectId);
          if (updatedProject) {
            console.log('🔄 ProjectDashboard - Updating project data:', updatedProject.name);
            setProjectData(updatedProject);
          }
          
          
          
          // Reload transactions dengan fallback
          const projectTransactions = getProjectTransactionsWithFallback(projectId);
          console.log('🔄 ProjectDashboard focus effect - Transactions loaded:', projectTransactions.length);
          
          // Debug log untuk memastikan transaksi terbaca
          projectTransactions.forEach((t, index) => {
            console.log(`   📝 Reloaded Transaction ${index}: ${t.type} - ${t.name} - ${t.nominal}`);
          });
          
          setTransactions(projectTransactions);
          
          // Handle new transaction from params dengan approach yang lebih robust
          const newTransaction = (route.params as any)?.newTransaction;

          if (newTransaction && newTransaction.projectId === projectId) {
            console.log('🔄 ProjectDashboard - New transaction received:', newTransaction);
          
            const saved = await ensureTransactionSaved(projectId, newTransaction);
          
            if (saved) {
              const updatedTransactions = getProjectTransactionsWithFallback(projectId);
              setTransactions(updatedTransactions);
          
              const currentProject = getMockProjectDB().find(p => p.id === projectId);
              if (currentProject) {
                setProjectData(currentProject);
              }
            }
          
            await saveTransactionToProjectsStorage(
              projectData.id,
              newTransaction
            );
          
            navigation.setParams({ newTransaction: undefined });
          }
        }
      };
      
      processUpdates();
      
      return () => {
        console.log('🧹 ProjectDashboard cleanup');
        backSub.remove();
      };
    }, [projectId, route.params, navigation])
  );

  const handleGoToTableProject = useCallback(() => {
    navigation.navigate("ProjectTable", {
      projectId,
      projectName: projectData.name,
    });
  }, [navigation, projectId, projectData.name]);
  

  // PERBAIKAN: Tambah fungsi refresh manual
  const handleRefreshTransactions = useCallback(() => {
    if (projectId) {
      console.log('🔄 Manual refresh transactions for:', projectId);
      const projectTransactions = getProjectTransactionsWithFallback(projectId);
      console.log('📊 Refreshed transactions count:', projectTransactions.length);
      setTransactions(projectTransactions);
      
      // Juga refresh project data
      const updatedProject = getMockProjectDB().find(p => p.id === projectId);
      if (updatedProject) {
        setProjectData(updatedProject);
      }
      
      // Debug semua data
      debugAllData();
    }
  }, [projectId]);

  // PERBAIKAN BESAR: Hitung pemasukan hanya dari transaksi pemasukan (tanpa nominal project)
  const pemasukan = useMemo(() => {
    // Semua transaksi pemasukan
    const pemasukanTransactions = transactions.filter(t => t.type === "pemasukan");

    const totalPemasukanTransactions = pemasukanTransactions.reduce((sum, t) => {
      const nominalValue = parseInt(t.nominal.replace(/[^0-9]/g, "") || "0", 10);
      return sum + nominalValue;
    }, 0);

    // Hanya dari transaksi pemasukan saja
    const total = totalPemasukanTransactions;

    console.log("💰 FIXED pemasukan (tanpa DP):", {
      totalTransaksi: formatRupiah(totalPemasukanTransactions),
      total: formatRupiah(total),
    });

    return total;
  }, [transactions]);

  // PERBAIKAN: Hitung pengeluaran hanya dari transaksi pengeluaran
  const pengeluaran = useMemo(() => {
    const pengeluaranTransactions = transactions.filter(t => t.type === 'pengeluaran');
    const total = pengeluaranTransactions.reduce((sum, t) => {
      const nominalValue = parseInt(t.nominal.replace(/[^0-9]/g, '') || '0', 10);
      return sum + nominalValue;
    }, 0);
    
    console.log('💰 ProjectDashboard - Pengeluaran calculated:', formatRupiah(total), 'from', pengeluaranTransactions.length, 'transactions');
    return total;
  }, [transactions]);

  // PERBAIKAN: Biarkan sisa saldo menjadi minus jika pengeluaran > pemasukan
  const totalSaldo = pemasukan - pengeluaran;

  const nilaiKontrakNum = useMemo(
    () => parseInt(String(projectData.nilaiKontrak ?? "").replace(/[^0-9]/g, "") || "0", 10),
    [projectData.nilaiKontrak]
  );

  // PERBAIKAN: Dashboard data yang benar
  const dashboardData = useMemo(() => ([
  {
    key: "nilaiKontrak",
    label: "Nilai Kontrak",
    sub: "Total Kesepakatan",
    amount: formatRupiah(nilaiKontrakNum), 
    colors: ["rgba(118, 159, 255, 1)", "#000065"] as [ColorValue, ColorValue],
    iconName: "document-text",
    isContract: true,
  },
  {
    key: "pemasukan",
    label: "Pemasukan",
    sub: "DP + Transaksi Masuk",
    amount: formatRupiah(pemasukan), 
    colors: ["#0a951f", "rgb(65, 164, 65)"] as [ColorValue, ColorValue], 
    iconName: "cash",
    isContract: false,
  },
  {
    key: "pengeluaran",
    label: "Pengeluaran", 
    sub: "Realisasi Biaya",
    amount: formatRupiah(pengeluaran), 
    colors: ["#E74C3C", "#792b2b"] as [ColorValue, ColorValue],
    iconName: "cash-outline",
    isContract: false,
  },
  {
    key: "totalSaldo",
    label: "Sisa Saldo",
    sub: "Dana Tersedia",
    amount: totalSaldo < 0 
      ? `-${formatRupiah(Math.abs(totalSaldo))}` 
      : formatRupiah(totalSaldo), 
    colors: totalSaldo < 0 ? ["#FF5252", "#D32F2F"] as [ColorValue, ColorValue] : ["#d8b100", "#c17700"] as [ColorValue, ColorValue],
    iconName: "wallet",
    isContract: false,
  },
]), [pemasukan, pengeluaran, totalSaldo, nilaiKontrakNum]);

  const dataLength = dashboardData.length;
  const inputRange = useMemo(() => Array.from({ length: dataLength }, (_, i) => i), [dataLength]);

  const allCardRanges = useMemo(() => {
    return dashboardData.map((_, itemIndex: number) => {
        const rangeY: number[] = [];
        const rangeScale: number[] = [];
        const rangeOpacity: number[] = [];
        
        for (let current = 0; current < dataLength; current++) {
            rangeY.push(getTargetY(itemIndex, current, dataLength)); 
            rangeScale.push(getTargetScale(itemIndex, current, dataLength)); 
            rangeOpacity.push(getTargetOpacity(itemIndex, current, dataLength)); 
        }
        return { rangeY, rangeScale, rangeOpacity };
    });
  }, [dataLength]);

  // UPDATE: Menu Functions
  const toggleMenu = () => {
    setMenuVisible(!menuVisible);
  };
  
  const closeMenu = () => {
    setMenuVisible(false);
  };

  const handleSelesaiProject = () => {
    closeMenu();
    
    if (projectData.status === 'Selesai') {
      Alert.alert('Info', 'Project ini sudah berstatus Selesai.');
      return;
    }
  
    Alert.alert('Konfirmasi', 'Apakah Anda yakin ingin menyelesaikan project ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Ya, Selesaikan',
        onPress: () => {
          const updatedProject = {
            ...projectData,
            status: 'Selesai' as const
          };
  
          // PERBAIKAN: Tambahkan await di sini
          const updateProject = async () => {
            const updateSuccess = await updateProjectInDB(projectId, { status: 'Selesai' });
  
            if (updateSuccess) {
              setProjectData(updatedProject);
              
              Alert.alert(
                "Berhasil",
                "Project telah diselesaikan",
                [{ 
                  text: "OK", 
                  onPress: () => {
                    // Navigate back to Home
                    navigation.navigate('Home');
                  }
                }]
              );
            } else {
              Alert.alert('Error', 'Gagal menyelesaikan project');
            }
          };

          updateProject();
        },
      },
    ]);
  };
  
  const handleHapusProject = () => {
    closeMenu();
    
    Alert.alert(
      "Hapus Project",
      "Apakah Anda yakin ingin menghapus project ini? Tindakan ini tidak dapat dibatalkan.",
      [
        { text: "Batal", style: "cancel" },
        { 
          text: "Hapus", 
          style: "destructive",
          onPress: () => {
            // PERBAIKAN: Tambahkan await di sini
            const deleteProject = async () => {
              await deleteProjectFromDB(projectId);
              
              Alert.alert(
                "Berhasil",
                "Project telah dihapus",
                [{ 
                  text: "OK", 
                  onPress: () => {
                    navigation.navigate('Home');
                  }
                }]
              );
            };

            deleteProject();
          }
        }
      ]
    );
  };

  const handleNext = useCallback(() => {
    setCurrentIndex(prevIndex => Math.min(prevIndex + 1, dataLength - 1));
  }, [dataLength]);

  const handlePrev = useCallback(() => {
    setCurrentIndex(prevIndex => Math.max(prevIndex - 1, 0));
  }, [dataLength]);

  const handleGoToInputRevenue = useCallback(() => {
      if (projectId) {
          navigation.navigate("InputRevenue", { 
              projectId,
              project: projectData,
          });
      } else {
          navigation.navigate("Home"); 
      }
  }, [navigation, projectId, projectData]);

  const handleGoToInputExpense = useCallback(() => {
      if (projectId) {
          navigation.navigate("InputExpense", { 
              projectId,
              project: projectData,
          });
      } else {
          navigation.navigate("Home"); 
      }
  }, [navigation, projectId, projectData]);

  // PERBAIKAN: Navigasi ke Laporan dengan konteks project
  const handleGoToLaporan = useCallback(() => {
    navigation.navigate("LaporanScreen", { 
      from: 'project',
      focusedProject: projectData 
    });
  }, [navigation, projectData]);

  const handleGoToProduct = useCallback(() => {
    navigation.navigate("ProductScreen", {
      projectId,
    });
  }, [navigation, projectId]);
  

  useEffect(() => {
    Animated.timing(animatedIndex, {
      toValue: currentIndex,
      duration: 600,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [currentIndex]);

  useEffect(() => {
    const startAutoSlide = () => {
        if (autoSlideRef.current) {
            clearInterval(autoSlideRef.current);
            autoSlideRef.current = null;
        }
        
        if (currentIndex < dataLength - 1) {
            autoSlideRef.current = setInterval(() => {
                setCurrentIndex(prevIndex => Math.min(prevIndex + 1, dataLength - 1));
            }, 3000);
        }
    };
    
    startAutoSlide();
    
    return () => {
        if (autoSlideRef.current) {
            clearInterval(autoSlideRef.current);
        }
    };
  }, [currentIndex, dataLength]);

  const SWIPE_THRESHOLD = 50;

  const panResponder = useMemo(() => PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
          return Math.abs(gestureState.dy) > Math.abs(gestureState.dx) && Math.abs(gestureState.dy) > 5;
      },
      onPanResponderGrant: () => {
          if (autoSlideRef.current) {
              clearInterval(autoSlideRef.current);
              autoSlideRef.current = null;
          }
      },
      onPanResponderRelease: (evt, gestureState) => {
          if (gestureState.dy < -SWIPE_THRESHOLD) {
              handleNext();
          } else if (gestureState.dy > SWIPE_THRESHOLD) {
              handlePrev();
          }
      },
  }), [handleNext, handlePrev]);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* FIXED HEADER - Tidak ikut scroll */}
      <View style={styles.fixedHeader}>
        <View style={styles.header}>
          {/* PERBAIKAN: Back button menggunakan handleGoBack */}
          <TouchableOpacity 
              onPress={handleGoBack} 
              style={styles.headerBack}
          >
            <Ionicons name="chevron-back" size={24} color="#222" />
          </TouchableOpacity>

          <View style={styles.headerTextWrap}>
            <Text style={styles.headerSmall}>Project Dashboard</Text>
            <Text numberOfLines={2} style={styles.headerTitle}>
              {projectData.name ?? "—"}
            </Text>
          </View>

          {/* Menu Titik Tiga - Pojok Kanan Atas */}
          <TouchableOpacity onPress={toggleMenu} style={styles.menuButton}>
            <Ionicons name="ellipsis-vertical" size={24} color="#222" />
          </TouchableOpacity>
        </View>

        {/* Menu Options */}
        {menuVisible && (
        <View style={styles.menuOptions}>
          <TouchableOpacity 
            style={styles.menuOption}
            onPress={handleSelesaiProject}
          >
            <Ionicons name="checkmark-circle" size={20} color="#2ECC71" />
            <Text style={styles.menuOptionText}>Selesai Project</Text>
          </TouchableOpacity>
          
          <View style={styles.menuDivider} />
          
          <TouchableOpacity 
            style={styles.menuOption}
            onPress={handleHapusProject}
          >
            <Ionicons name="trash" size={20} color="#E74C3C" />
            <Text style={[styles.menuOptionText, { color: '#E74C3C' }]}>Hapus Project</Text>
          </TouchableOpacity>
        </View>
)}

        {/* Cards Container - Fixed di atas */}
        <View 
            style={styles.cardsRowContainer} 
            {...panResponder.panHandlers} 
        >
            {dashboardData.map((item, index) => {
                const { key, ...rest } = item; 
                return (
                    <DashboardCard
                        key={key} 
                        {...rest} 
                        index={index}
                        currentIndex={currentIndex}
                        dataLength={dataLength}
                        animatedIndex={animatedIndex} 
                        inputRange={inputRange}
                        outputRangeY={allCardRanges[index].rangeY}
                        outputRangeScale={allCardRanges[index].rangeScale}
                        outputRangeOpacity={allCardRanges[index].rangeOpacity}
                    />
                );
            })}
        </View>

        <View style={styles.dotIndicatorContainer}>
          {dashboardData.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => setCurrentIndex(index)}
              style={[
                styles.dot,
                {
                  backgroundColor: index === currentIndex ? "#4B7BE5" : "#DDE3EB",
                  width: index === currentIndex ? 18 : 8, 
                },
              ]}
            />
          ))}
        </View>

        <View style={styles.menuGrid}>
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.8}
            onPress={handleGoToInputRevenue}
          >
            <View style={styles.menuIconWrap}>
              <Ionicons name="wallet-outline" size={27} color="#3A5FCD" />
            </View>
            <Text style={styles.menuText}>Pemasukan</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.8}
            onPress={handleGoToInputExpense}
          >
            <View style={styles.menuIconWrap}>
              <Ionicons name="document-text-outline" size={27} color="#E74C3C" />
            </View>
            <Text style={styles.menuText}>Pengeluaran</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.8}
            onPress={handleGoToLaporan}
          >
            <View style={styles.menuIconWrap}>
              <Ionicons name="pie-chart-outline" size={27} color="#2ECC71" />
            </View>
            <Text style={styles.menuText}>Laporan</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.8}
            onPress={handleGoToProduct}
          >
            <View style={styles.menuIconWrap}>
              <Ionicons name="cube-outline" size={27} color="#5C3EFF" />
            </View>
            <Text style={styles.menuText}>Produk</Text>
          </TouchableOpacity>


          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.8}
            onPress={handleGoToTableProject}
          >
            <View style={styles.menuIconWrap}>
              <Ionicons name="grid-outline" size={27} color="#0A8FDC" />
            </View>
            <Text style={styles.menuText}>Tabel Project</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate('BuktiGambarScreen', {
                projectId: projectData.id,
                projectName: projectData.name,
              })
            }
          >
            <View style={styles.menuIconWrap}>
              <Ionicons name="images-outline" size={27} color="#FF9800" />
            </View>
            <Text style={styles.menuText}>Bukti Gambar</Text>
          </TouchableOpacity>

        </View>




        {/* PERBAIKAN: Section Header dengan Refresh Button */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Histori Transaksi</Text>
          <TouchableOpacity onPress={handleRefreshTransactions}>
            <View style={styles.refreshButton}>
              <Ionicons name="refresh" size={18} color="#5C75F0" />
              <Text style={styles.refreshText}>{transactions.length}</Text>
            </View>
          </TouchableOpacity>
        </View>

        
      </View>

      {/* SCROLLABLE CONTENT - Hanya histori yang bisa discroll */}
      <ScrollView
        style={styles.scrollableContent}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* UPDATE: Histori Section dengan data real - Hanya menampilkan 3 terakhir tanpa tombol */}
        {transactions.length === 0 ? (
          <View style={styles.histEmpty}>
            <Ionicons name="document-text-outline" size={20} color="#9AA4B2" />
            <Text style={{ color: "#9AA4B2", marginLeft: 8, fontWeight: '500' }}>
              Belum ada catatan transaksi keuangan.
            </Text>
          </View>
        ) : (
          <View style={styles.transactionsList}>
            {transactions.slice(0, 3).map((transaction) => (
              <TransactionHistoryItem
                key={transaction.id}
                transaction={transaction}
              />
            ))}
          </View>
        )}
        
        {/* Spacer untuk bottom button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Fixed Bottom Button */}
      {/* PERBAIKAN: Home button menggunakan handleGoToHome */}
      {/* <View style={styles.bottomWrap}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.9}
          onPress={handleGoToHome}
        >
          <LinearGradient colors={["#5C3EFF", "#6C56F0"]} style={styles.homeInner}>
            <Ionicons name="home" size={20} color="#fff" />
            <Text style={styles.homeLabel}>Dashboard Utama</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View> */}
    </View>
  );
};

export default ProjectDashboardScreen;

/* styles - UPDATE: Tambahkan styles untuk fixed header dan scrollable content */
const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: "#F7F9FB" 
  },
  
  // ========== UPDATE: Backdrop style ==========
  menuBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 999,
  },
  
  // FIXED HEADER - Tidak ikut scroll
  fixedHeader: {
    backgroundColor: "#F7F9FB",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E7ECF3',
  },
  
  // SCROLLABLE CONTENT
  scrollableContent: {
    flex: 1,
  },
  
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 20,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 7,
    paddingHorizontal: 18,
    paddingBottom: 4,
  },
  headerBack: {
    marginTop: 23,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
  },
  headerTextWrap: { 
    marginTop: 35,
    // marginLeft: 5,
    flexShrink: 1, 
  },
  headerSmall: { color: "#666", fontSize: 12, fontWeight: '500' },
  headerTitle: { fontSize: 15, fontWeight: "800", color: "#0A0A0A" },
  
  // ========== UPDATE: Menu Button Style ==========
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginTop: 35,
    marginLeft: 120,
  },
  
  // ========== UPDATE: Menu Options Style ==========
  menuOptions: {
    position: 'absolute',
    top: 100, // Di bawah header
    right: 35,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1000,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    minWidth: 160,
  },
  
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderRadius: 8,
  },
  
  menuOptionText: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  
  // ========== TAMBAHKAN: Menu Divider Style ==========
  menuDivider: {
    height: 1,
    backgroundColor: '#E7ECF3',
    marginVertical: 4,
  },

  cardsRowContainer: {
    height: LIST_HEIGHT, 
    marginTop: 10,
    marginBottom: 10,
    marginHorizontal: 18,
    overflow: 'hidden', 
    position: 'relative',
    alignItems: 'center', 
  },
  
  cardWrapItem: {
    width: CARD_WIDTH, 
    height: CARD_HEIGHT,
    position: 'absolute',
    top: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 }, 
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },

  cardInner: {
    width: '100%',
    height: '100%',
    borderRadius: 22, 
    padding: 24,
    justifyContent: "space-between", 
    overflow: "hidden",
  },

  cardShine: {
    position: 'absolute',
    width: CARD_WIDTH * 1.5, 
    height: CARD_WIDTH * 1.5,
    borderRadius: CARD_WIDTH * 0.75,
    backgroundColor: 'rgba(255, 255, 255, 0.08)', 
    top: -CARD_WIDTH * 0.7, 
    right: -CARD_WIDTH * 0.7,
    transform: [{ rotate: '45deg' }], 
  },
  
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  mastercardChip: {
    width: 48,
    height: 38,
    borderRadius: 8, 
    backgroundColor: '#EAEAEA', 
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },

  mastercardLogoWrap: {
    width: 60,
    height: 40,
    position: 'relative',
  },
  mastercardCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    position: 'absolute',
    borderWidth: 1.5, 
    borderColor: 'rgba(255,255,255,0.4)',
  },
  mastercardCircle1: {
    left: 0,
    zIndex: 1,
  },
  mastercardCircle2: {
    right: 0,
    zIndex: 2,
  },

  cardBottomSection: {
    marginTop: 'auto', 
  },
  cardAmount: { 
    color: "#fff", 
    fontSize: 30, 
    fontWeight: "900", 
    marginBottom: 10,
    letterSpacing: 1.8, 
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 3,
  }, 

  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardLabel: { color: "#fff", fontSize: 16, fontWeight: "700" },
  cardSub: { color: "rgba(255,255,255,0.8)", fontSize: 12, marginBottom: 2 },
  cardTagText: { 
      color: "#fff", 
      fontWeight: "800", 
      fontSize: 13, 
      textShadowColor: 'rgba(0,0,0,0.5)',
      textShadowOffset: {width: 1, height: 1},
      textShadowRadius: 2,
  },

  dotIndicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    // marginBottom: 3,
  },
  dot: {
    height: 5,
    width: 5,
    borderRadius: 3,
    marginHorizontal: 2,
  },
  

  menuGrid: {
    paddingHorizontal: 35,
    flexDirection: "row",
    flexWrap: "wrap",          // 🔑 INI KUNCINYA
    // justifyContent: "space-evenly",
    rowGap: 2,                // jarak baris atas & bawah
    marginBottom: 7,
  },
  menuItem: {
    width: (width - 18 * 2 - 12 * 3) / 3,
    height: 100, 
    backgroundColor: "#F7F9FB",
    borderRadius: 18, 
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#A6B1C5",
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    marginBottom: -16,
  },
  menuIconWrap: {
    width: 50, 
    height: 50,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#fff',
  },
  menuText: { 
      fontSize: 11, 
      fontWeight: "700", 
      color: "#333", 
      textAlign: "center", 
      marginTop: 2 
    },

  // UPDATE: Styles untuk section header dengan refresh button
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // marginBottom: ,
    paddingHorizontal: 18,
  },
  sectionTitle: {
    fontWeight: "600",
    fontSize: 16,
    color: "#888",
    marginBottom: -12,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F4FF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
    
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5C75F0',
  },

  histEmpty: {
    paddingHorizontal: 18,
    paddingVertical: 22,
    backgroundColor: "#fff",
    borderRadius: 16, 
    borderWidth: 1,
    borderColor: "#E7ECF3",
    elevation: 3,
    flexDirection: 'row', 
    alignItems: 'center',
    shadowColor: "#00000010",
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    shadowOpacity: 0.05,
  },

  // UPDATE: Styles untuk transaction items
  transactionsList: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    overflow: 'hidden',
    shadowColor: "#00000010",
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    shadowOpacity: 0.05,
    elevation: 3,
  },

  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F7F9FB',
  },

  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  transactionInfo: {
    flex: 1,
  },

  transactionName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },

  transactionDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },

  transactionDescription: {
    fontSize: 11,
    color: '#999',
  },

  transactionAmount: {
    alignItems: 'flex-end',
  },

  amountText: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },

  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },

  typeText: {
    fontSize: 10,
    fontWeight: '700',
  },

  bottomWrap: {
    position: "absolute",
    bottom: 30, 
    left: 0,
    right: 0,
    alignItems: "center",
  },
  homeButton: {
    width: width * 0.55, 
    height: 52, 
    borderRadius: 26,
    overflow: "hidden",
    elevation: 12, 
    shadowColor: "#5C3EFF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  homeInner: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  homeLabel: { color: "#fff", fontWeight: "700", fontSize: 16 },
});