import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';


type StokTransaction = {
  material: string;
  qty: number;
  type: 'masuk' | 'keluar';
  keterangan?: string;
};

type StokRow = {
  material: string;
  jumlah: number;
  keterangan?: string;
};


const STOK_KEY = '@stok_transactions';

const StokTableScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [rows, setRows] = useState<StokRow[]>([]);
  const [totalMasuk, setTotalMasuk] = useState(0);
    const [totalKeluar, setTotalKeluar] = useState(0);
  

  /* ================= LOAD STOK ================= */
const loadStok = async () => {
  const data = await AsyncStorage.getItem(STOK_KEY);
  if (!data) {
    setRows([]);
    setTotalMasuk(0);
    setTotalKeluar(0);
    return;
  }

  const transactions: StokTransaction[] = JSON.parse(data);

  const result: Record<
    string,
    { jumlah: number; keterangan?: string }
  > = {};

  let masuk = 0;
  let keluar = 0;

  transactions.forEach(t => {
    if (!result[t.material]) {
      result[t.material] = { jumlah: 0, keterangan: t.keterangan };
    }

    if (t.type === 'masuk') {
      result[t.material].jumlah += t.qty;
      masuk += t.qty;
    } else {
      result[t.material].jumlah -= t.qty;
      keluar += t.qty;
    }

    if (t.keterangan) {
      result[t.material].keterangan = t.keterangan;
    }
  });

  const tableData = Object.keys(result).map(material => ({
    material,
    jumlah: result[material].jumlah,
    keterangan: result[material].keterangan,
  }));

  setRows(tableData);
  setTotalMasuk(masuk);
  setTotalKeluar(keluar);
};



  useEffect(() => {
    loadStok();
  }, []);


    useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.goBack();
        return true;
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => subscription.remove();
    }, [navigation])
  );


  /* ================= DELETE MATERIAL ================= */
  const handleDelete = async (material: string) => {
    Alert.alert(
      'Hapus Stok',
      `Yakin ingin menghapus stok "${material}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            const data = await AsyncStorage.getItem(STOK_KEY);
            if (!data) return;

            const transactions: StokTransaction[] = JSON.parse(data);
            const filtered = transactions.filter(
              t => t.material !== material
            );

            await AsyncStorage.setItem(
              STOK_KEY,
              JSON.stringify(filtered)
            );

            loadStok();
          },
        },
      ]
    );
  };

  /* ================= EXPORT PDF ================= */
const handleExportPDF = async () => {
  try {
    let rowsHtml = '';

    rows.forEach((r, i) => {
      const status = r.jumlah > 0 ? 'MASUK' : 'KELUAR';
      const statusColor = r.jumlah > 0 ? '#00B894' : '#D63031';

      rowsHtml += `
        <tr>
          <td>${i + 1}</td>
          <td>${r.material}</td>
          <td>${r.jumlah}</td>
          <td style="color:${statusColor}; font-weight:700;">
            ${status}
          </td>
          <td>${r.keterangan || '-'}</td>
        </tr>
      `;
    });

    const html = `
      <html>
      <head>
        <style>
          body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 12px;
            color: #111827;
          }
          h3 {
            text-align: center;
            margin-bottom: 16px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          th, td {
            border: 1px solid #E5E7EB;
            padding: 8px;
            text-align: center;
          }
          th {
            background-color: #F9FAFB;
            font-weight: 700;
          }
          .footer-row td {
            font-weight: 700;
            background-color: #F8FAFC;
          }
          .final-row td {
            font-weight: 800;
            background-color: #EEF2FF;
          }
        </style>
      </head>
      <body>

        <h3>TABEL STOK BARANG</h3>

        <table>
          <tr>
            <th>No</th>
            <th>Material</th>
            <th>Jumlah</th>
            <th>Status</th>
            <th>Keterangan</th>
          </tr>

          ${rowsHtml}

          <!-- FOOTER TOTAL -->
          <tr class="footer-row">
            <td colspan="4" style="text-align:left;">
              TOTAL STOK MASUK
            </td>
            <td style="color:#00B894;">
              ${totalMasuk}
            </td>
          </tr>

          <tr class="footer-row">
            <td colspan="4" style="text-align:left;">
              TOTAL STOK KELUAR
            </td>
            <td style="color:#D63031;">
              ${totalKeluar}
            </td>
          </tr>

          <tr class="final-row">
            <td colspan="4" style="text-align:left;">
              FINAL TOTAL STOK
            </td>
            <td style="color:${
              totalMasuk - totalKeluar >= 0 ? '#00B894' : '#D63031'
            };">
              ${totalMasuk - totalKeluar}
            </td>
          </tr>
        </table>

      </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  } catch (error) {
    console.error(error);
    Alert.alert('Gagal', 'Export PDF gagal');
  }
};


  /* ================= UI ================= */
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tabel Stok</Text>
      </View>

      <ScrollView>
        <ScrollView horizontal>
          <View style={styles.tableWrapper}>
            {/* HEADER ROW */}
            <View style={styles.row}>
              <Text style={[styles.headerCell, styles.noCol]}>No</Text>
              <Text style={styles.headerCell}>Material</Text>
              <Text style={styles.headerCell}>Jumlah</Text>
              <Text style={styles.headerCell}>Status</Text>
                <Text style={styles.headerCell}>Keterangan</Text>
              <Text style={styles.headerCell}>Aksi</Text>
            </View>

            {/* DATA */}
            {rows.length === 0 ? (
              <View style={styles.row}>
                <Text style={[styles.cell, styles.noCol]}>-</Text>
                <Text style={styles.cell}>Belum ada data</Text>
                <Text style={styles.cell}>-</Text>
                <Text style={styles.cell}>-</Text>
                <Text style={styles.cell}>-</Text>
              </View>
            ) : (
              rows.map((r, i) => {
                const isMasuk = r.jumlah > 0;
                return (
                  <View key={i} style={styles.row}>
                    <Text style={[styles.cell, styles.noCol]}>{i + 1}</Text>
                    <Text style={styles.cell}>{r.material}</Text>
                    <Text style={styles.cell}>{r.jumlah}</Text>

                    <Text
                    style={[
                        styles.cell,
                        { color: isMasuk ? '#00B894' : '#D63031', fontWeight: '700' },
                    ]}
                    >
                    {isMasuk ? 'MASUK' : 'KELUAR'}
                    </Text>

                    <Text style={styles.cell}>{r.keterangan || '-'}</Text>

                    <TouchableOpacity
                    style={[styles.cell, styles.deleteBtn]}
                    onPress={() => handleDelete(r.material)}
                    >
                    <Ionicons name="trash-outline" size={18} color="#D63031" />
                    </TouchableOpacity>
                    
                  </View>
                  
                );
              })
            )}
            <View style={styles.footerRow}>
  <Text style={[styles.footerCell, styles.footerLabel]}>
    TOTAL STOK MASUK
  </Text>
  <Text style={[styles.footerCell, styles.footerValue, { color: '#00B894' }]}>
    {totalMasuk}
  </Text>
</View>

<View style={styles.footerRow}>
  <Text style={[styles.footerCell, styles.footerLabel]}>
    TOTAL STOK KELUAR
  </Text>
  <Text style={[styles.footerCell, styles.footerValue, { color: '#D63031' }]}>
    {totalKeluar}
  </Text>
</View>

<View style={[styles.footerRow, styles.finalFooter]}>
  <Text style={[styles.footerCell, styles.finalLabel]}>
    FINAL TOTAL STOK
  </Text>
  <Text
    style={[
      styles.footerCell,
      styles.finalValue,
      {
        color:
          totalMasuk - totalKeluar >= 0 ? '#00B894' : '#D63031',
      },
    ]}
  >
    {totalMasuk - totalKeluar}
  </Text>
</View>

          </View>
          
        </ScrollView>
        
        

        {/* EXPORT PDF */}
        <TouchableOpacity style={styles.shareBtn} onPress={handleExportPDF}>
          <Ionicons name="document-text-outline" size={18} color="#fff" />
          <Text style={styles.shareText}>Export PDF</Text>
        </TouchableOpacity>
        
      </ScrollView>
    </View>
  );
};

export default StokTableScreen;

/* ================= STYLE ================= */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F9FB' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 45,
    paddingHorizontal: 20,
    paddingBottom: 15,
    shadowOpacity: 0.06,
    shadowColor: '#000',
    backgroundColor: '#FFF',
    elevation: 4,
    borderRadius: 29,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 8,
  },
// style jsjsj
/* ===== TABLE STYLE ===== */
tableWrapper: {
  margin: 16,
  backgroundColor: '#FFF',
  borderRadius: 16,
  overflow: 'hidden',
  elevation: 4,
},

row: {
  flexDirection: 'row',
  backgroundColor: '#FFF',
},

headerCell: {
  borderBottomWidth: 1,
  borderColor: '#E5E7EB',
  paddingVertical: 12,
  paddingHorizontal: 10,
  minWidth: 150,
  fontWeight: '700',
  backgroundColor: '#F9FAFB',
  textAlign: 'center',
  color: '#111827',
},

cell: {
  borderBottomWidth: 1,
  borderColor: '#F1F5F9',
  paddingVertical: 12,
  paddingHorizontal: 10,
  minWidth: 150,
  textAlign: 'center',
  color: '#374151',
},

noCol: {
  minWidth: 60,
},

/* ===== FOOTER TOTAL STYLE ===== */
footerRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  paddingVertical: 12,
  paddingHorizontal: 16,
  backgroundColor: '#F8FAFC',
  borderTopWidth: 1,
  borderColor: '#E5E7EB',
},

footerCell: {
  fontSize: 12,
},

footerLabel: {
  fontWeight: '600',
  color: '#475569',
},

footerValue: {
  fontWeight: '700',
  fontSize: 13,
},

finalFooter: {
  backgroundColor: '#EEF2FF',
},

finalLabel: {
  fontWeight: '800',
  fontSize: 13,
  color: '#1E3A8A',
},

finalValue: {
  fontWeight: '800',
  fontSize: 13,
},

summaryBox: {
  backgroundColor: '#FFF',
  marginHorizontal: 16,
  marginTop: 10,
  borderRadius: 16,
  padding: 16,
  elevation: 4,
},
summaryRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginBottom: 8,
},
summaryLabel: {
  fontSize: 14,
  color: '#555',
  fontWeight: '600',
},
summaryValue: {
  fontSize: 15,
  fontWeight: '700',
},
finalRow: {
  marginTop: 12,
  paddingTop: 12,
  borderTopWidth: 1,
  borderColor: '#EEE',
  flexDirection: 'row',
  justifyContent: 'space-between',
},
  deleteBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  shareBtn: {
    alignSelf: "center",
    marginVertical: 15,
    flexDirection: "row",
    backgroundColor: "#5C3EFF",
    paddingHorizontal: 26,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  shareText: {
    color: '#FFF',
    fontWeight: '700',
    marginLeft: 8,
  },
});
