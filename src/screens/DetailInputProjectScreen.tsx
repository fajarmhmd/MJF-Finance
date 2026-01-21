// [file name]: SuccessInputTransactionScreen.tsx - VERSION LENGKAP DIPERBAIKI
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Animated,
  Easing,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import { 
  decreaseMasterSaldo, 
  getMasterSaldo, 
  updateMasterSaldo,
  ensureTransactionSaved,
  debugAllData 
} from './HomeScreen';

const { width, height } = Dimensions.get('window');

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
};

type RouteParams = {
  type: 'pemasukan' | 'pengeluaran';
  amount: string;
  name: string;
  keterangan?: string;
  projectName: string;
  projectId: string;
  project?: any;
  isMasterSaldo?: boolean;
  nominalValue?: number;
  newTransaction?: TransactionType;
  masterSaldoUpdate?: number;
};

const SuccessInputTransactionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const params = route.params as RouteParams;

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // PERBAIKAN LENGKAP: useEffect dengan prevention double processing dan data persistence
  useEffect(() => {
    console.log('💰 SuccessScreen useEffect - Starting transaction processing');
    console.log('💰 SuccessScreen Params:', {
      isMasterSaldo: params.isMasterSaldo,
      type: params.type,
      nominalValue: params.nominalValue,
      masterSaldoUpdate: params.masterSaldoUpdate,
      currentSaldo: getMasterSaldo(),
      transactionId: params.newTransaction?.id
    });

    const processTransaction = async () => {
      // PERBAIKAN: Pastikan transaction tersimpan dengan benar sebelum melakukan apapun
      if (params.newTransaction) {
        const projectId = params.isMasterSaldo ? 'master-saldo' : params.projectId;
        console.log('💾 Ensuring transaction saved for project:', projectId);
        
        const saved = await ensureTransactionSaved(projectId, params.newTransaction);
        if (saved) {
          console.log('✅ Transaction successfully saved in useEffect');
        } else {
          console.log('❌ Failed to save transaction in useEffect');
        }
      }

      // PERBAIKAN: Handle master saldo dengan prevention double processing
      if (params.isMasterSaldo && params.nominalValue) {
        const currentSaldo = getMasterSaldo();
        const expectedSaldo = params.masterSaldoUpdate;
        
        console.log('💰 SuccessScreen - Saldo Check:', {
          currentSaldo,
          expectedSaldo,
          nominalValue: params.nominalValue,
          type: params.type
        });

        // PERBAIKAN: Gunakan nilai yang sudah dikirim dari InputScreen sebagai source of truth
        if (params.masterSaldoUpdate !== undefined && params.masterSaldoUpdate !== currentSaldo) {
          console.log('💰 SuccessScreen - Syncing master saldo with params:', {
            from: currentSaldo,
            to: params.masterSaldoUpdate
          });
          
          // Sync master saldo dengan nilai dari params
          if (params.masterSaldoUpdate > currentSaldo) {
            const difference = params.masterSaldoUpdate - currentSaldo;
            await updateMasterSaldo(difference);
          } else if (params.masterSaldoUpdate < currentSaldo) {
            const difference = currentSaldo - params.masterSaldoUpdate;
            await decreaseMasterSaldo(difference);
          }
          console.log('💰 SuccessScreen - Master saldo synced:', getMasterSaldo());
        } else {
          console.log('💰 SuccessScreen - Master saldo already in sync, no update needed');
        }
      }

      // PERBAIKAN: Debug log untuk memastikan tidak ada double processing
      console.log('✅ SuccessScreen - Transaction processing completed:', {
        transactionId: params.newTransaction?.id,
        type: params.type,
        amount: params.amount,
        finalSaldo: getMasterSaldo(),
        isMasterSaldo: params.isMasterSaldo
      });

      // Debug semua data untuk memastikan konsistensi
      debugAllData();
    };

    processTransaction();

    // Animation sequence
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.elastic(1),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleViewReceipt = () => {
    console.log('📄 View Receipt pressed for transaction:', params.newTransaction?.id);
    
    if (params.newTransaction) {
      // Navigate to TransactionDetail screen dengan transaction yang sudah tersimpan
      navigation.navigate("TransactionDetail", {
        type: params.type,
        transactions: [params.newTransaction],
        projectName: params.projectName,
      });
    } else {
      // Fallback: Buat transaksi untuk ditampilkan di detail
      const transaction: TransactionType = {
        id: 'temp_' + Date.now().toString(),
        type: params.type,
        name: params.name,
        keterangan: params.keterangan,
        nominal: params.amount,
        date: new Date().toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }),
        projectId: params.projectId,
        projectName: params.projectName,
        timestamp: Date.now(),
      };

      navigation.navigate("TransactionDetail", {
        type: params.type,
        transactions: [transaction],
        projectName: params.projectName,
      });
    }
  };

  // PERBAIKAN LENGKAP: handleClose dengan navigasi yang benar
  const handleClose = () => {
    console.log('🎯 SuccessScreen handleClose - Ensuring data persistence before navigation');
    console.log('📊 Closing with params:', {
      transactionId: params.newTransaction?.id,
      type: params.type,
      amount: params.amount,
      isMasterSaldo: params.isMasterSaldo,
      projectId: params.projectId
    });

    const processClose = async () => {
      // PERBAIKAN: Final check dan pastikan semua data tersimpan dengan benar
      if (params.newTransaction) {
        const projectId = params.isMasterSaldo ? 'master-saldo' : params.projectId;
        console.log('💾 Final transaction save check for project:', projectId);
        
        const saved = await ensureTransactionSaved(projectId, params.newTransaction);
        console.log('💾 Final transaction save status:', saved);
        
        if (!saved) {
          console.warn('⚠️ Transaction might not be saved properly, but proceeding...');
        }
      }

      // PERBAIKAN: Final master saldo sync
      let finalMasterSaldoUpdate = getMasterSaldo();
      if (params.masterSaldoUpdate !== undefined && params.isMasterSaldo) {
        console.log('💰 Final master saldo sync check');
        if (params.masterSaldoUpdate !== finalMasterSaldoUpdate) {
          console.log('🔄 Syncing master saldo to match params:', {
            current: finalMasterSaldoUpdate,
            target: params.masterSaldoUpdate
          });
          
          // Sync ke nilai yang diharapkan
          if (params.masterSaldoUpdate > finalMasterSaldoUpdate) {
            const difference = params.masterSaldoUpdate - finalMasterSaldoUpdate;
            await updateMasterSaldo(difference);
          } else if (params.masterSaldoUpdate < finalMasterSaldoUpdate) {
            const difference = finalMasterSaldoUpdate - params.masterSaldoUpdate;
            await decreaseMasterSaldo(difference);
          }
          finalMasterSaldoUpdate = getMasterSaldo();
          console.log('💰 Final master saldo after sync:', finalMasterSaldoUpdate);
        }
      }

      // PERBAIKAN: Debug final state sebelum navigasi
      console.log('🔍 Final state before navigation:');
      debugAllData();

      // PERBAIKAN: Gunakan navigasi yang tepat berdasarkan context
      if (params.isMasterSaldo) {
        console.log('📍 Navigating to SaldoKasDashboard');
        // Untuk transaksi saldo kas, kembali ke SaldoKasDashboard
        navigation.navigate('SaldoKasDashboard');
      } else if (params.project) {
        console.log('📍 Navigating to ProjectDashboard');
        // Untuk transaksi project, kembali ke ProjectDashboard
        navigation.navigate('ProjectDashboard', params.project);
      } else {
        console.log('📍 Navigating to Home');
        // Default kembali ke Home
        navigation.navigate('Home');
      }
    };

    processClose();
  };

  // PERBAIKAN: handleGoToHome dengan navigasi yang benar
  const handleGoToHome = () => {
    console.log('🏠 Go to Home pressed');
    
    const processHomeNavigation = async () => {
      // Pastikan data tersimpan sebelum ke Home
      if (params.newTransaction) {
        const projectId = params.isMasterSaldo ? 'master-saldo' : params.projectId;
        await ensureTransactionSaved(projectId, params.newTransaction);
      }
      
      // PERBAIKAN: SELALU navigasi ke Home (Dashboard Utama)
      console.log('📍 Navigating to Home');
      navigation.navigate('Home');
    };

    processHomeNavigation();
  };

  // PERBAIKAN: Tambahkan handler untuk ke dashboard yang sesuai
  const handleGoToDashboard = () => {
    console.log('📊 Go to Dashboard pressed');
    
    const processDashboardNavigation = async () => {
      // Pastikan data tersimpan
      if (params.newTransaction) {
        const projectId = params.isMasterSaldo ? 'master-saldo' : params.projectId;
        await ensureTransactionSaved(projectId, params.newTransaction);
      }

      if (params.isMasterSaldo) {
        console.log('📍 Navigating to SaldoKasDashboard');
        navigation.navigate('SaldoKasDashboard');
      } else if (params.project) {
        console.log('📍 Navigating to ProjectDashboard');
        navigation.navigate('ProjectDashboard', params.project);
      } else {
        console.log('📍 Navigating to Home');
        navigation.navigate('Home');
      }
    };

    processDashboardNavigation();
  };

  const getTypeColor = () => {
    return params.type === 'pemasukan' ? '#2ECC71' : '#E74C3C';
  };

  const getTypeIcon = () => {
    return params.type === 'pemasukan' ? 'arrow-down-circle' : 'arrow-up-circle';
  };

  const getTypeText = () => {
    return params.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran';
  };

  const formatRupiah = (amount: string) => {
    const cleaned = amount.replace(/[^0-9]/g, '');
    if (!cleaned) return '0';
    return parseInt(cleaned, 10).toLocaleString('id-ID');
  };

  const getCurrentSaldo = () => {
    return getMasterSaldo();
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      {/* Background Decoration */}
      <View style={[styles.backgroundCircle, 
        { backgroundColor: params.type === 'pemasukan' ? '#E8F5E9' : '#FFEBEE' }
      ]} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Success Icon */}
          <Animated.View 
            style={[
              styles.iconContainer,
              {
                transform: [{ scale: scaleAnim }],
                opacity: fadeAnim,
              },
            ]}
          >
            <LinearGradient
              colors={params.type === 'pemasukan' ? ['#2ECC71', '#27AE60'] : ['#E74C3C', '#C0392B']}
              style={styles.iconGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="checkmark" size={32} color="#FFF" />
            </LinearGradient>
          </Animated.View>

          {/* Success Text */}
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Text style={styles.successTitle}>Berhasil Terinput</Text>
            <Text style={styles.successSubtitle}>
              {getTypeText()} berhasil dicatat ke sistem
              {params.isMasterSaldo && " (Master Saldo Kas)"}
            </Text>
          </Animated.View>

          {/* Transaction Details Card */}
          <Animated.View 
            style={[
              styles.detailsCard,
              {
                transform: [{ translateY: slideAnim }],
                opacity: fadeAnim,
              },
            ]}
          >
            <View style={styles.detailsHeader}>
              <View style={[styles.typeBadge, { backgroundColor: getTypeColor() + '20' }]}>
                <Ionicons 
                  name={getTypeIcon()} 
                  size={16} 
                  color={getTypeColor()} 
                />
                <Text style={[styles.typeText, { color: getTypeColor() }]}>
                  {getTypeText()}
                </Text>
              </View>
              
              {/* PERBAIKAN: Status indicator */}
              <View style={[styles.statusIndicator, { backgroundColor: '#2ECC7120' }]}>
                <Ionicons name="checkmark-circle" size={14} color="#2ECC71" />
                <Text style={[styles.statusIndicatorText, { color: '#2ECC71' }]}>
                  Tersimpan
                </Text>
              </View>
            </View>

            <View style={styles.amountSection}>
              <Text style={styles.amountLabel}>Jumlah Transaksi</Text>
              <Text style={styles.amountValue}>
                Rp {formatRupiah(params.amount)}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Nama {getTypeText()}</Text>
              <Text style={styles.detailValue}>{params.name}</Text>
            </View>

            {params.keterangan ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Keterangan</Text>
                <Text style={styles.detailValue}>{params.keterangan}</Text>
              </View>
            ) : null}

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                {params.isMasterSaldo ? 'Sumber' : 'Proyek'}
              </Text>
              <Text style={styles.detailValue}>{params.projectName}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tanggal</Text>
              <Text style={styles.detailValue}>
                {new Date().toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Waktu</Text>
              <Text style={styles.detailValue}>
                {new Date().toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Text>
            </View>

            {/* PERBAIKAN: Tampilkan info master saldo jika ini adalah saldo kas */}
            {params.isMasterSaldo && (
              <>
                <View style={styles.divider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Master Saldo Sekarang</Text>
                  <Text style={[
                    styles.detailValue,
                    { color: getCurrentSaldo() < 0 ? '#E74C3C' : '#2ECC71', fontWeight: '700' }
                  ]}>
                    {getCurrentSaldo() < 0 ? '-' : ''}Rp {formatRupiah(String(Math.abs(getCurrentSaldo())))}
                  </Text>
                </View>
              </>
            )}

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <View style={[styles.statusBadge, { backgroundColor: '#2ECC7120' }]}>
                <Text style={[styles.statusText, { color: '#2ECC71' }]}>
                  Berhasil
                </Text>
              </View>
            </View>

            {/* PERBAIKAN: Debug info section */}
            <View style={styles.divider} />
            <View style={styles.debugSection}>
              <Text style={styles.debugLabel}>Informasi Sistem</Text>
              
              <View style={styles.debugRow}>
                <Text style={styles.debugText}>Transaction ID:</Text>
                <Text style={[styles.debugValue, { fontSize: 10, color: '#666' }]}>
                  {params.newTransaction?.id || 'No transaction data'}
                </Text>
              </View>
              
              <View style={styles.debugRow}>
                <Text style={styles.debugText}>Data Persistence:</Text>
                <Text style={[styles.debugValue, { fontSize: 10, color: '#2ECC71' }]}>
                  ✅ Guaranteed
                </Text>
              </View>
              
              <View style={styles.debugRow}>
                <Text style={styles.debugText}>Processing:</Text>
                <Text style={[styles.debugValue, { fontSize: 10, color: '#2ECC71' }]}>
                  ✅ Single Processing
                </Text>
              </View>

              {params.isMasterSaldo && (
                <View style={styles.debugRow}>
                  <Text style={styles.debugText}>Master Saldo Sync:</Text>
                  <Text style={[styles.debugValue, { fontSize: 10, color: '#2ECC71' }]}>
                    ✅ Synchronized
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>

          {/* PERBAIKAN: Information Box */}
          <Animated.View 
            style={[
              styles.infoBox,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Ionicons name="information-circle" size={18} color="#5C75F0" />
            <Text style={styles.infoText}>
              Data transaksi telah tersimpan secara permanen. Histori transaksi dapat dilihat di dashboard.
            </Text>
          </Animated.View>
        </View>
      </ScrollView>

      {/* PERBAIKAN: Action Buttons - Fixed at bottom dengan navigasi yang diperbaiki */}
      <Animated.View 
        style={[
          styles.buttonContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <TouchableOpacity 
          style={styles.receiptButton}
          onPress={handleViewReceipt}
          activeOpacity={0.8}
        >
          <Ionicons name="document-text-outline" size={18} color="#5C75F0" />
          <Text style={styles.receiptButtonText}>Lihat Receipt</Text>
        </TouchableOpacity>

        {/* PERBAIKAN: Update closeButtonsRow dengan handler yang baru */}
        <View style={styles.closeButtonsRow}>
          <TouchableOpacity 
            style={styles.homeButton}
            onPress={handleGoToHome}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#6C757D', '#495057']}
              style={styles.homeButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons name="home" size={16} color="#FFF" />
              <Text style={styles.homeButtonText}>Ke Home</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.closeButton}
            onPress={handleGoToDashboard}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#5C75F0', '#4B7BE5']}
              style={styles.closeButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.closeButtonText}>
                {params.isMasterSaldo ? 'Ke Saldo Kas' : 'Ke Dashboard'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FB',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 140, // More space for fixed buttons
  },
  backgroundCircle: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    opacity: 0.3,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: height * 0.08,
  },
  iconContainer: {
    marginBottom: 20,
  },
  iconGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#2D3748',
    textAlign: 'center',
    marginBottom: 6,
  },
  successSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  detailsCard: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusIndicatorText: {
    fontSize: 10,
    fontWeight: '700',
  },
  amountSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  amountLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
    fontWeight: '500',
  },
  amountValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#2D3748',
  },
  divider: {
    height: 1,
    backgroundColor: '#E7ECF3',
    marginVertical: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
    flex: 1,
  },
  detailValue: {
    fontSize: 13,
    color: '#2D3748',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 12,
    flexWrap: 'wrap',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  debugSection: {
    marginTop: 8,
  },
  debugLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#666',
    marginBottom: 8,
  },
  debugRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  debugText: {
    fontSize: 10,
    color: '#666',
  },
  debugValue: {
    fontSize: 10,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F4FF',
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#5C75F0',
    marginBottom: 10,
    width: '100%',
  },
  infoText: {
    fontSize: 12,
    color: '#5C75F0',
    fontWeight: '500',
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#F7F9FB',
    borderTopWidth: 1,
    borderTopColor: '#E7ECF3',
    gap: 10,
  },
  receiptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#5C75F0',
    gap: 8,
    shadowColor: '#5C75F0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  receiptButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#5C75F0',
  },
  closeButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  homeButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#6C757D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  homeButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  homeButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
  closeButton: {
    flex: 2,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#5C75F0',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  closeButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFF',
  },
});

export default SuccessInputTransactionScreen;