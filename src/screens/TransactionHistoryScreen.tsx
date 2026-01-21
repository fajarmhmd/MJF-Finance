// src/screens/TransactionDetailScreen.tsx
import React, { useRef } from 'react';
import { // <-- Tambahkan useRef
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
import { captureRef } from 'react-native-view-shot'; // <-- IMPOR DIPERBAIKI
import * as Sharing from 'expo-sharing'; // <-- IMPOR DIPERBAIKI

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
};

type RouteParams = {
  type: 'pemasukan' | 'pengeluaran';
  transactions: TransactionType[];
  projectName: string;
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

  const getCurrentDateTime = () => {
    const now = new Date();
    const date = now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    const time = now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    });
    return { date, time };
  };

  const { date, time } = getCurrentDateTime();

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

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()} 
          style={styles.headerBack}
        >
          <Ionicons name="chevron-back" size={24} color="#222" />
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <Text style={styles.headerSmall}>Struk Transaksi</Text>
          <Text numberOfLines={1} style={styles.headerTitle}>
            {params.projectName}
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
                <Text style={styles.detailValue}>{date}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Waktu</Text>
                <Text style={styles.detailValue}>{time}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Proyek</Text>
                <Text style={styles.detailValue}>{params.projectName}</Text>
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
              <Text style={styles.contactText}>Telp: +62858-9221-6157</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons - Hanya Share */}
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.downloadButton}
            activeOpacity={0.8}
            onPress={handleDownload} // <-- Memanggil fungsi yang sudah diubah
          >
            <Ionicons name="share-outline" size={20} color="#FFF" />
            <Text style={styles.downloadButtonText}>Share Struk (Image)</Text>
          </TouchableOpacity>
        </View>

        {/* Info untuk user */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={20} color="#5C3EFF" />
          <Text style={styles.infoText}>
            Tekan "Share Struk" untuk membagikan struk transaksi sebagai gambar (PNG) melalui WhatsApp, Email, atau aplikasi lainnya
          </Text>
        </View>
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
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 20,
    paddingHorizontal: 20,
    // paddingBottom: 20,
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
    marginLeft: 12,
  },
  headerSmall: {
    color: '#666',
    fontSize: 13,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0A0A0A',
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
  actionButtons: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  downloadButton: {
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