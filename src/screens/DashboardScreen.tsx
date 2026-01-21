import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

// Mock data untuk demo
const mockProjects = [
  { id: '1', name: 'Proyek A', balance: 5000000 },
  { id: '2', name: 'Proyek B', balance: 3000000 },
  { id: '3', name: 'Proyek C', balance: 7500000 },
];

const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const formatRupiah = (amount: number) => {
    return amount.toLocaleString('id-ID');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#5C3EFF" />
      
      {/* Header */}
      <LinearGradient
        colors={['#5C3EFF', '#6C56F0']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Selamat Datang</Text>
            <Text style={styles.appName}>MJF FINANCE</Text>
          </View>
          <TouchableOpacity style={styles.settingsButton}>
            <Ionicons name="settings-outline" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Total Saldo Semua Proyek</Text>
          <Text style={styles.balanceAmount}>
            Rp {formatRupiah(15500000)}
          </Text>
          <View style={styles.balanceTrend}>
            <Ionicons name="trending-up" size={16} color="#2ECC71" />
            <Text style={styles.trendText}>Stabil dari bulan lalu</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Aksi Cepat</Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('AddTransaction', { type: 'pemasukan' })}
            >
              <LinearGradient
                colors={['#5C3EFF', '#6C56F0']}
                style={styles.actionGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Ionicons name="arrow-down-circle" size={24} color="#FFF" />
                <Text style={styles.actionText}>Pemasukan</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('AddTransaction', { type: 'pengeluaran' })}
            >
              <LinearGradient
                colors={['#E74C3C', '#C0392B']}
                style={styles.actionGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Ionicons name="arrow-up-circle" size={24} color="#FFF" />
                <Text style={styles.actionText}>Pengeluaran</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* History Card */}
        <TouchableOpacity 
          style={styles.historyCard}
          onPress={() => navigation.navigate('History')}
          activeOpacity={0.8}
        >
          <View style={styles.historyHeader}>
            <View style={styles.historyLeft}>
              <Ionicons name="time" size={20} color="#5C3EFF" />
              <Text style={styles.historyTitle}>Histori Transaksi</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#999" />
          </View>
          <Text style={styles.historyDescription}>
            Lihat 5 transaksi terakhir dari semua proyek
          </Text>
        </TouchableOpacity>

        {/* Projects Section */}
        <View style={styles.projectsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Proyek Aktif</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>Lihat Semua</Text>
            </TouchableOpacity>
          </View>

          {mockProjects.map((project) => (
            <TouchableOpacity 
              key={project.id}
              style={styles.projectCard}
              activeOpacity={0.8}
            >
              <View style={styles.projectLeft}>
                <View style={styles.projectIcon}>
                  <Ionicons name="business" size={20} color="#5C3EFF" />
                </View>
                <View>
                  <Text style={styles.projectName}>{project.name}</Text>
                  <Text style={styles.projectBalance}>
                    Rp {formatRupiah(project.balance)}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#999" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Activity */}
        <View style={styles.recentSection}>
          <Text style={styles.sectionTitle}>Aktivitas Terbaru</Text>
          <View style={styles.activityCard}>
            <View style={styles.activityItem}>
              <View style={[styles.activityIcon, { backgroundColor: '#2ECC7115' }]}>
                <Ionicons name="arrow-down-circle" size={16} color="#2ECC71" />
              </View>
              <View style={styles.activityInfo}>
                <Text style={styles.activityTitle}>Pelunasan</Text>
                <Text style={styles.activityProject}>Proyek A • Remiling</Text>
              </View>
              <Text style={[styles.activityAmount, { color: '#2ECC71' }]}>
                + Rp 200.000
              </Text>
            </View>

            <View style={styles.activityItem}>
              <View style={[styles.activityIcon, { backgroundColor: '#2ECC7115' }]}>
                <Ionicons name="arrow-down-circle" size={16} color="#2ECC71" />
              </View>
              <View style={styles.activityInfo}>
                <Text style={styles.activityTitle}>Pelunasan</Text>
                <Text style={styles.activityProject}>Proyek A • Sikkek</Text>
              </View>
              <Text style={[styles.activityAmount, { color: '#2ECC71' }]}>
                + Rp 200.000
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FB',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 16,
    color: '#FFF',
    opacity: 0.9,
    fontWeight: '500',
  },
  appName: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFF',
    marginTop: 4,
  },
  settingsButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#FFF',
    opacity: 0.9,
    fontWeight: '500',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFF',
    marginBottom: 12,
  },
  balanceTrend: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendText: {
    fontSize: 12,
    color: '#2ECC71',
    fontWeight: '600',
    marginLeft: 6,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  quickActions: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0A0A0A',
    marginBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  actionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
  historyCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 4,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0A0A0A',
  },
  historyDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  projectsSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  seeAllText: {
    fontSize: 14,
    color: '#5C3EFF',
    fontWeight: '600',
  },
  projectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  projectLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  projectIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  projectName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0A0A0A',
    marginBottom: 4,
  },
  projectBalance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5C3EFF',
  },
  recentSection: {
    paddingHorizontal: 20,
  },
  activityCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 4,
    overflow: 'hidden',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F7F9FB',
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityInfo: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0A0A0A',
    marginBottom: 2,
  },
  activityProject: {
    fontSize: 12,
    color: '#666',
  },
  activityAmount: {
    fontSize: 14,
    fontWeight: '800',
  },
});

export default DashboardScreen;