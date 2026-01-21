// src/screens/TransactionDetailScreen.tsx
import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Dimensions,
  Alert,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { Image } from 'react-native';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';




// PERBAIKAN: Import fungsi untuk menghapus transaksi
import { 
  removeTransactionFromProject,
  recalculateMasterSaldo,
  updateMasterSaldo,
  decreaseMasterSaldo,
  getMockProjectDB,
  updateProjectInDB
} from './HomeScreen';

const { width } = Dimensions.get('window');



type TransactionType = {
  id: string;
  type: 'pemasukan' | 'pengeluaran';
  name: string;
  keterangan?: string;
  nominal: string;
  date: string;
  projectId: string;
  projectName: string;
  time?: string;
  timestamp?: number;
};

type RouteParams = {
  type: 'pemasukan' | 'pengeluaran';
  mode?: 'transaction' | 'project'; // ✅ TAMBAH
  transactions: TransactionType[];
  projectName: string;
  // PERBAIKAN: Tambahkan projectId untuk mendukung penghapusan
  projectId?: string;
  isMasterSaldo?: boolean;
  successKey: number;

};

const formatRupiah = (amount: string) => {
  const cleaned = amount.replace(/[^0-9]/g, '');
  if (!cleaned) return '0';
  return parseInt(cleaned, 10).toLocaleString('id-ID');
};



const TransactionDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const params = route.params as RouteParams;

  
  
  // REF UNTUK MENARGETKAN VIEW STRUK
  const receiptRef = useRef<View>(null); 

  const totalAmount = params.transactions.reduce((sum, transaction) => {
    const amount = parseInt(transaction.nominal.replace(/[^0-9]/g, '') || '0', 10);
    return transaction.type === 'pemasukan' ? sum + amount : sum - amount;
  }, 0);

  const getTypeColor = (type: 'pemasukan' | 'pengeluaran') => {
    return type === 'pemasukan' ? '#2ECC71' : '#E74C3C';
  };

  const getTypeIcon = (type: 'pemasukan' | 'pengeluaran') => {
    return type === 'pemasukan' ? 'arrow-down-circle' : 'arrow-up-circle';
  };

  // const getCurrentDateTime = () => {
  //   const now = new Date();
  //   const date = now.toLocaleDateString('id-ID', {
  //     day: '2-digit',
  //     month: '2-digit',
  //     year: 'numeric'
  //   });
  //   const time = now.toLocaleTimeString('id-ID', {
  //     hour: '2-digit',
  //     minute: '2-digit'
  //   });
  //   return { date, time };
  // };

const mainTransaction = params.transactions[0];
const projectId =
  params.projectId ||
  mainTransaction?.projectId;


const transactionTime =
  mainTransaction?.time ||
  (mainTransaction?.timestamp
    ? new Date(mainTransaction.timestamp).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '-');
const transactionDate = mainTransaction?.date ?? '-';

const projectName =
  params.projectName ||
  mainTransaction?.projectName ||
  'Tidak ada proyek';

  // FUNGSI INI DIUBAH UNTUK MENGAMBIL GAMBAR DAN MEMBAGINYA
  const handleDownload = async () => {
    if (!receiptRef.current) {
      Alert.alert('Error', 'Gagal menemukan struk. Silakan coba lagi.');
      return;
    }

    try {
      // 1. CAPTURE VIEW MENJADI URI GAMBAR
      const uri = await captureRef(receiptRef, {
        format: 'png',
        quality: 0.9,
      });

      console.log('Image captured to URI:', uri);
      
      const shareOptions = {
        title: `Struk Transaksi - ${params.projectName}`,
        mimeType: 'image/png', // Penting untuk berbagi file gambar
        dialogTitle: 'Bagikan Struk Transaksi',
        subject: `Struk Transaksi Proyek ${params.projectName}`,
        // Tambahkan pesan yang akan menyertai gambar (Opsional)
        message: `Terlampir struk transaksi untuk proyek ${params.projectName} dari MJF Finance.`, 
      };

      // 2. MENGGUNAKAN EXPO SHARING API UNTUK BERBAGI FILE LOKAL
      const isAvailable = await Sharing.isAvailableAsync();

      if (isAvailable) {
          await Sharing.shareAsync(uri, shareOptions);
      } else {
          Alert.alert(
              'Gagal Berbagi',
              'Fungsi berbagi tidak tersedia di perangkat ini atau mode saat ini.',
              [{ text: 'OK' }]
          );
      }

    } catch (error) {
      console.error('Share error:', error);
      Alert.alert(
        'Error',
        'Gagal membagikan struk. Silakan coba lagi. (Pastikan telah memberikan izin penyimpanan)',
        [{ text: 'OK' }]
      );
    }
  };

  // PERBAIKAN: Fungsi untuk menghapus transaksi
  const handleDeleteTransaction = () => {
    if (params.transactions.length === 0) {
      Alert.alert("Error", "Tidak ada transaksi untuk dihapus.");
      return;
    }

    const transaction = params.transactions[0]; // Ambil transaksi pertama (untuk single transaction)
    const transactionName = transaction.name;
    const transactionAmount = formatRupiah(transaction.nominal);
    const transactionType = transaction.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran';

    Alert.alert(
      "Hapus Transaksi",
      `Apakah Anda yakin ingin menghapus transaksi "${transactionName}" sebesar Rp ${transactionAmount}?`,
      [
        {
          text: "Batal",
          style: "cancel"
        },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => confirmDeleteTransaction()
        }
      ]
    );
  };

  // PERBAIKAN: Fungsi konfirmasi penghapusan
  const confirmDeleteTransaction = async () => {
    if (params.transactions.length === 0) return;

    const transaction = params.transactions[0];
    const projectId = params.projectId || transaction.projectId;
    const isMasterSaldo = params.isMasterSaldo || transaction.projectId === 'master-saldo';
    const nominalValue = parseInt(transaction.nominal.replace(/[^0-9]/g, '') || '0', 10);

    console.log('🗑️ Deleting transaction:', {
      transactionId: transaction.id,
      projectId: projectId,
      nominalValue: nominalValue,
      type: transaction.type,
      isMasterSaldo: isMasterSaldo
    });

    try {
      // Hapus transaksi dari project
      const success = await removeTransactionFromProject(projectId, transaction.id);
      
      if (success) {
        console.log('✅ Transaction deleted successfully');
        
        // PERBAIKAN: Handle reversal untuk master saldo
        if (isMasterSaldo) {
          console.log('💰 Reversing master saldo for deleted transaction');
          
          if (transaction.type === 'pemasukan') {
            // Jika pemasukan dihapus, kembalikan master saldo (tambah)
            updateMasterSaldo(nominalValue);
          } else {
            // Jika pengeluaran dihapus, master saldo tetap (tidak ada perubahan)
            console.log('💰 Pengeluaran deleted - Master saldo remains unchanged');
          }
          
          // Recalculate master saldo untuk memastikan konsistensi
          recalculateMasterSaldo();
        } else {
          // PERBAIKAN: Handle reversal untuk project biasa
          if (transaction.type === 'pengeluaran') {
            // Kurangi pengeluaran project
            const currentProject = getMockProjectDB().find(p => p.id === projectId);
            if (currentProject) {
              const currentPengeluaran = parseInt(String(currentProject.pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
              const newPengeluaran = Math.max(0, currentPengeluaran - nominalValue);
              
              updateProjectInDB(projectId, {
                pengeluaran: String(newPengeluaran)
              });
              
              console.log('📊 Project pengeluaran updated after deletion:', {
                from: currentPengeluaran,
                to: newPengeluaran
              });
            }
          }
        }

        // Tampilkan pesan sukses
        Alert.alert(
          "Berhasil",
          "Transaksi berhasil dihapus",
          [
            {
              text: "OK",
              onPress: () => {
                // Navigasi kembali ke halaman sebelumnya berdasarkan jenis transaksi
                if (isMasterSaldo) {
                  navigation.replace('SaldoKasDashboard');
                } else {
                  navigation.replace('Home');
                }
              }
            }
          ]
        );
      } else {
        throw new Error("Failed to delete transaction");
      }
    } catch (error) {
      console.error('❌ Error deleting transaction:', error);
      Alert.alert("Error", "Gagal menghapus transaksi. Silakan coba lagi.");
    }
  };

useFocusEffect(
  useCallback(() => {
    const onBackPress = () => {
      navigation.goBack(); // 🔥 BALIK KE HALAMAN SEBELUMNYA
      return true;         // ⛔ cegah keluar aplikasi
    };

    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => sub.remove();
  }, [navigation])
);

  

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (params.isMasterSaldo) {
              navigation.replace('SaldoKasDashboard');
            } else {
              navigation.replace('ProjectDashboard', {
                id: projectId,
                name: projectName,
              });
            }
          }}
        >
  <Ionicons name="chevron-back" size={24} />
</TouchableOpacity>


        <View style={styles.headerTextWrap}>
          <Text style={styles.headerSmall}>Struk Transaksi</Text>
            <Text numberOfLines={1} style={styles.headerTitle}>
          </Text>
        </View>

        {/* Empty space untuk balance layout */}
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Receipt Container - REF DITEMPATKAN DI SINI */}
        <View 
          ref={receiptRef} // <-- TARGET VIEW UNTUK DI-SCREENSHOT
          style={styles.receiptContainer}
        >
          {/* Receipt Header */}
          <View style={styles.receiptHeader}>
            <View style={styles.companyLogo}>
              <Ionicons name="business" size={32} color="#5C3EFF" />
            </View>
            <Text style={styles.companyName}>MJF FINANCE</Text>
            <Text style={styles.companyAddress}>Management System</Text>
            
            <View style={styles.receiptDivider} />
            
            <Text style={styles.receiptTitle}>STRUK TRANSAKSI</Text>
            <Text style={styles.receiptNumber}>TRX-{Date.now().toString().slice(-6)}</Text>
          </View>

          {/* Receipt Content */}
          <View style={styles.receiptContent}>
            {/* Transaction Details */}
            <View style={styles.detailSection}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Tanggal</Text>
                <Text style={styles.detailValue}>{transactionDate}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Waktu</Text>
                <Text style={styles.detailValue}>{transactionTime}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Proyek</Text>
                <Text style={styles.detailValue}>{projectName}</Text>
              </View>
            </View>

            <View style={styles.receiptDivider} />

            {/* Transaction Items */}
            <View style={styles.itemsSection}>
              <Text style={styles.itemsTitle}>DETAIL TRANSAKSI</Text>
              
              {params.transactions.map((transaction, index) => (
                <View key={transaction.id} style={styles.transactionItem}>
                  <View style={styles.itemLeft}>
                    <View style={[
                      styles.typeIndicator,
                      { backgroundColor: getTypeColor(transaction.type) }
                    ]} />
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{transaction.name}</Text>
                      {transaction.keterangan && (
                        <Text style={styles.itemDescription}>
                          {transaction.keterangan}
                        </Text>
                      )}
                      <Text style={styles.itemDate}>{transaction.date}</Text>
                    </View>
                  </View>
                  
                  
                  <View style={styles.itemRight}>
                    <Text style={[
                      styles.itemAmount,
                      { color: getTypeColor(transaction.type) }
                    ]}>
                      {transaction.type === 'pemasukan' ? '+' : '-'} Rp {formatRupiah(transaction.nominal)}
                    </Text>
                    <View style={[
                      styles.typeBadge,
                      { backgroundColor: getTypeColor(transaction.type) + '15' }
                    ]}>
                      <Ionicons 
                        name={getTypeIcon(transaction.type)} 
                        size={12} 
                        color={getTypeColor(transaction.type)} 
                      />
                      <Text style={[
                        styles.typeText,
                        { color: getTypeColor(transaction.type) }
                      ]}>
                        {transaction.type === 'pemasukan' ? 'MASUK' : 'KELUAR'}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.receiptDivider} />

            {/* Total Section */}
            <View style={styles.totalSection}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>SUBTOTAL</Text>
                <Text style={styles.totalValue}>
                  Rp {formatRupiah(String(Math.abs(totalAmount)))}
                </Text>
              </View>
              
              <View style={[styles.receiptDivider, styles.thinDivider]} />
              
              <View style={styles.grandTotalRow}>
                <Text style={styles.grandTotalLabel}>TOTAL SALDO</Text>
                <Text style={[
                  styles.grandTotalValue,
                  { color: totalAmount >= 0 ? '#2ECC71' : '#E74C3C' }
                ]}>
                  Rp {formatRupiah(String(Math.abs(totalAmount)))}
                </Text>
              </View>
            </View>

            {/* Status Section */}
            <View style={styles.statusSection}>
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>STATUS</Text>
                <View style={styles.statusBadge}>
                  <Ionicons name="checkmark-circle" size={14} color="#2ECC71" />
                  <Text style={styles.statusText}>BERHASIL</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Receipt Footer */}
          <View style={styles.receiptFooter}>
            <View style={styles.footerDivider}>
              <View style={styles.dividerCircle} />
              <View style={styles.dividerDashed} />
              <View style={styles.dividerCircle} />
            </View>
            
            <Text style={styles.footerText}>
              Terima kasih telah menggunakan MJF Finance
            </Text>
            <Text style={styles.footerNote}>
              Struk ini merupakan bukti transaksi yang sah
            </Text>
            
            <View style={styles.contactInfo}>
              <Text style={styles.contactText}>Support: mjffinance@gmai.com</Text>
              <Text style={styles.contactText}>Wa: +62858-9221-6157</Text>
            </View>
          </View>
        </View>

        {/* PERBAIKAN: Action Buttons - Tambah tombol hapus di samping share */}
        <View style={styles.actionButtons}>
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={styles.deleteButton}
              activeOpacity={0.8}
              onPress={handleDeleteTransaction}
            >
              <Ionicons name="trash-outline" size={20} color="#FFF" />
              <Text style={styles.deleteButtonText}>Hapus</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.downloadButton}
              activeOpacity={0.8}
              onPress={handleDownload}
            >
              <Ionicons name="share-outline" size={20} color="#FFF" />
              <Text style={styles.downloadButtonText}>Share Struk</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Info untuk user */}
        {/* <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={20} color="#5C3EFF" />
          <Text style={styles.infoText}>
            • "Hapus" untuk menghapus transaksi ini dari sistem{'\n'}
            • "Share Struk" untuk membagikan struk sebagai gambar (PNG) melalui WhatsApp, Email, atau aplikasi lainnya
          </Text>
        </View> */}
      </ScrollView>

      {/* Bottom Navigation */}
      {/* <View style={styles.bottomNavigation}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('Home')}
        >
          <LinearGradient 
            colors={['#5C3EFF', '#6C56F0']} 
            style={styles.homeButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="home" size={18} color="#FFF" />
            <Text style={styles.homeButtonText}>Dashboard Utama</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View> */}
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
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 30,
    paddingHorizontal: 20,
    // paddingBottom: 0,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7ECF3',
  },
  headerBack: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  headerTextWrap: {
    flex: 1,
    marginLeft: 3,
    marginBottom: 'auto',
  },
  headerSmall: {
    color: '#666',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 25,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0A0A0A',
    // marginTop: 50,

  },
  headerPlaceholder: {
    width: 40,
    height: 40,
  },
  receiptContainer: {
    margin: 20,
    backgroundColor: '#FFF', // Penting agar gambar tidak transparan
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E7ECF3',
  },
  receiptHeader: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8FAFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7ECF3',
  },
  companyLogo: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F0F2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#5C3EFF',
  },
  companyName: {
    fontSize: 20,
    fontWeight: '900',
    color: '#5C3EFF',
    marginBottom: 4,
  },
  companyAddress: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginBottom: 16,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: '#E7ECF3',
    width: '100%',
    marginVertical: 16,
  },
  thinDivider: {
    marginVertical: 8,
  },
  receiptTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  receiptNumber: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  receiptContent: {
    padding: 24,
  },
  detailSection: {
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12,
    color: '#333',
    fontWeight: '600',
  },
  itemsSection: {
    marginBottom: 8,
  },
  itemsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#FAFBFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F0F2FF',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  typeIndicator: {
    width: 4,
    height: '100%',
    borderRadius: 2,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    lineHeight: 16,
  },
  itemDate: {
    fontSize: 11,
    color: '#999',
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  itemAmount: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 6,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  totalSection: {
    marginBottom: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  totalValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#333',
  },
  grandTotalValue: {
    fontSize: 16,
    fontWeight: '900',
  },
  statusSection: {
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2ECC71',
  },
  receiptFooter: {
    padding: 24,
    backgroundColor: '#F8FAFF',
    borderTopWidth: 1,
    borderTopColor: '#E7ECF3',
    alignItems: 'center',
  },
  footerDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  dividerCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E7ECF3',
  },
  dividerDashed: {
    flex: 1,
    height: 1,
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: '#E7ECF3',
    borderStyle: 'dashed',
    marginHorizontal: 8,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5C3EFF',
    marginBottom: 4,
  },
  footerNote: {
    fontSize: 10,
    color: '#666',
    marginBottom: 12,
  },
  contactInfo: {
    alignItems: 'center',
  },
  contactText: {
    fontSize: 10,
    color: '#999',
    marginBottom: 2,
  },
  // PERBAIKAN: Styles untuk action buttons dengan layout baru
  actionButtons: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E74C3C',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
    shadowColor: '#E74C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  downloadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#5C3EFF',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
    shadowColor: '#5C3EFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  downloadButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F2FF',
    padding: 16,
    marginHorizontal: 20,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#5C3EFF',
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#5C3EFF',
    fontWeight: '500',
    lineHeight: 20,
  },
  bottomNavigation: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E7ECF3',
  },
  homeButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#5C3EFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  homeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  homeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFF',
  },
});

export default TransactionDetailScreen;