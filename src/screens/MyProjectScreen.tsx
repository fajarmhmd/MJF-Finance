// src/screens/MyProjectScreen.tsx
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Dimensions,
  TextInput,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { BackHandler } from 'react-native';

// IMPORT PROJECT DB DARI HOME
import { getMockProjectDB, updateProjectInDB } from "./HomeScreen";

const { width, height } = Dimensions.get("window");

// --- TYPE PROJECT ---
type ProjectParams = {
  id: string;
  name: string;
  nilaiKontrak?: string;
  keterangan: string;
  status: "Sedang Berjalan" | "Selesai";
};

const MyProjectScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [projects, setProjects] = useState<ProjectParams[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<ProjectParams[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "Sedang Berjalan" | "Selesai">("all");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  

  // Load projects ketika screen focus
  useFocusEffect(
    useCallback(() => {
      const loadProjects = () => {
        try {
          const projectDB = getMockProjectDB();
          // Filter out master-saldo project dan hanya tampilkan project biasa
          const regularProjects = projectDB.filter(project => 
            project.id !== 'master-saldo' && project.name !== 'Master Saldo Kas'
          );
          setProjects(regularProjects);
          setFilteredProjects(regularProjects);
          console.log('📁 MyProjectScreen - Loaded projects:', regularProjects.length);
        } catch (error) {
          console.error('Error loading projects:', error);
        }
      };

      loadProjects();
    }, [])
  );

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

      return () => {
        subscription.remove(); // ✅ cleanup
      };
    }, [navigation])
  );


  // Filter projects berdasarkan search query dan status
  const filterProjects = useCallback(() => {
    let filtered = projects;

    // Filter berdasarkan status
    if (statusFilter !== "all") {
      filtered = filtered.filter(project => project.status === statusFilter);
    }

    // Filter berdasarkan search query
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(project =>
        project.name.toLowerCase().includes(query) ||
        project.keterangan.toLowerCase().includes(query) ||
        (project.nilaiKontrak && formatRupiah(project.nilaiKontrak).toLowerCase().includes(query))
      );
    }

    setFilteredProjects(filtered);
  }, [projects, searchQuery, statusFilter]);

  // Apply filter ketika projects, searchQuery, atau statusFilter berubah
  useFocusEffect(
    useCallback(() => {
      filterProjects();
    }, [filterProjects])
  );

  const handlePress = (project: ProjectParams) => {
    navigation.navigate("ProjectDashboard", project);
  };

  const handleGoHome = () => {
    navigation.replace("Home");
  };

  // Format nilai kontrak
const formatRupiah = (amount: any) => {
  const safeAmount = String(amount ?? '');
  const cleaned = safeAmount.replace(/[^0-9]/g, '');

  if (!cleaned) return 'Rp. 0';

  const n = parseInt(cleaned, 10);
  if (isNaN(n)) return 'Rp. 0';

  return 'Rp. ' + n.toLocaleString('id-ID');
};


  // Handle perubahan status project
  const handleStatusChange = async (
    project: ProjectParams,
    newStatus: "Sedang Berjalan" | "Selesai"
  ) => {
    if (project.status === newStatus) return;
  
    Alert.alert(
      `Ubah Status ke ${newStatus}`,
      `Apakah Anda yakin ingin mengubah status project "${project.name}" menjadi "${newStatus}"?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Ya, Ubah",
          onPress: async () => {
            const updateSuccess = await updateProjectInDB(project.id, { status: newStatus });
  
            if (updateSuccess) {
              const updatedProjects = projects.map(p =>
                p.id === project.id ? { ...p, status: newStatus } : p
              );
              setProjects(updatedProjects);
  
              Alert.alert("Berhasil", `Status project berhasil diubah menjadi "${newStatus}"`);
            } else {
              Alert.alert("Error", "Gagal mengubah status project");
            }
          },
        },
      ]
    );
  };
  

  // Clear search
  const handleClearSearch = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  // Get search results count
  // const getSearchResultsText = () => {
  //   if (searchQuery.trim() === "" && statusFilter === "all") {
  //     return `${filteredProjects.length} project`;
  //   }
    
  //   let text = `${filteredProjects.length}`;
  //   if (searchQuery.trim() !== "") {
  //     text += ` untuk "${searchQuery}"`;
  //   }
  //   if (statusFilter !== "all") {
  //     text += ` - Status: ${statusFilter}`;
  //   }
  //   return text;
  // };

  return (
    <View style={styles.container}>
      <StatusBar/>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            navigation.reset({
              index: 0,
              routes: [{ name: 'Home' }],
            });
          }}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={25} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Project</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={[
          styles.searchInputContainer,
          { borderColor: isSearchFocused ? '#5C75F0' : '#E7ECF3' }
        ]}>
          <Ionicons name="search" size={20} color="#999" />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari project..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={handleClearSearch} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>
      </View>

<View style={styles.filterContainer}>
  <TouchableOpacity
    style={[
      styles.filterButton,
      statusFilter === "Sedang Berjalan" && styles.filterButtonActive
    ]}
    onPress={() => setStatusFilter(statusFilter === "Sedang Berjalan" ? "all" : "Sedang Berjalan")}
  >
    <Ionicons 
      name="time" 
      size={16} 
      color={statusFilter === "Sedang Berjalan" ? "#FFF" : "#FF3D00"} 
    />
    <Text style={[
      styles.filterButtonText,
      statusFilter === "Sedang Berjalan" && styles.filterButtonTextActive
    ]}>
      Sedang Berjalan
    </Text>
  </TouchableOpacity>

  <TouchableOpacity
    style={[
      styles.filterButton,
      statusFilter === "Selesai" && styles.filterButtonActive
    ]}
    onPress={() => setStatusFilter(statusFilter === "Selesai" ? "all" : "Selesai")}
  >
    <View style={styles.filterButtonContent}>
          <Ionicons 
            name="checkmark-circle" 
            size={16} 
            color={statusFilter === "Selesai" ? "#FFF" : "#4CAF50"} 
          />
          <Text style={[
            styles.filterButtonText,
            statusFilter === "Selesai" && styles.filterButtonTextActive
          ]}>
            Selesai
          </Text>
        </View>
      </TouchableOpacity>
    </View>

      {/* Search Results Info */}
      {(searchQuery.trim() !== "" || statusFilter !== "all") && (
        <View style={styles.resultsInfo}>
          {/* <Text style={styles.resultsText}>{getSearchResultsText()}</Text> */}
          <TouchableOpacity onPress={handleClearSearch}>
            <Text style={styles.clearResultsText}>Hapus Filter</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* LIST */}
      <ScrollView 
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      >
        {filteredProjects.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons 
              name={searchQuery || statusFilter !== "all" ? "search-outline" : "folder-open-outline"} 
              size={60} 
              color="#ccc" 
            />
            <Text style={styles.emptyText}>
              {searchQuery || statusFilter !== "all" 
                ? "Tidak ada project yang sesuai" 
                : "Belum ada project"}
            </Text>
            <Text style={styles.emptySubtext}>
              {searchQuery || statusFilter !== "all" 
                ? "Coba ubah kata kunci pencarian atau filter status" 
                : "Buat project baru untuk memulai"}
            </Text>
            {(searchQuery || statusFilter !== "all") && (
              <TouchableOpacity style={styles.clearFilterButton} onPress={handleClearSearch}>
                <Text style={styles.clearFilterButtonText}>Hapus Pencarian & Filter</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredProjects.map((project) => (
            <View key={project.id} style={styles.projectCard}>
              {/* Icon kiri (Mastercard style) */}
              <View style={styles.iconWrapper}>
                <View style={[
                  styles.circleRed,
                  { backgroundColor: project.status === 'Selesai' ? '#4CAF50' : '#FF3D00' }
                ]} />
                <View style={[
                  styles.circleOrange,
                  { backgroundColor: project.status === 'Selesai' ? '#66BB6A' : '#FF6D00' }
                ]} />
              </View>

              {/* Nama + status */}
              <View style={styles.textWrapper}>
                <Text style={styles.projectName} numberOfLines={1}>
                  {project.name}
                </Text>
                <Text style={styles.projectKeterangan} numberOfLines={1}>
                  {project.keterangan}
                </Text>
                {project.nilaiKontrak && (
                  <Text style={styles.nilaiKontrak}>
                    {formatRupiah(project.nilaiKontrak)}
                  </Text>
                )}
                <View style={styles.statusContainer}>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: project.status === 'Selesai' ? '#E8F5E9' : '#FFEBEE' }
                  ]}>
                    <Ionicons 
                      name={project.status === 'Selesai' ? 'checkmark-circle' : 'time'} 
                      size={12} 
                      color={project.status === 'Selesai' ? '#4CAF50' : '#FF3D00'} 
                    />
                    <Text style={[
                      styles.projectStatus,
                      { color: project.status === 'Selesai' ? '#4CAF50' : '#FF3D00' }
                    ]}>
                      {project.status}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[
                    styles.statusActionButton,
                    project.status === 'Sedang Berjalan' 
                      ? styles.activeStatusButton 
                      : styles.inactiveStatusButton
                  ]}
                  onPress={() => handleStatusChange(project, 'Sedang Berjalan')}
                >
                  <Ionicons 
                    name="time" 
                    size={14} 
                    color={project.status === 'Sedang Berjalan' ? '#FFF' : '#FF3D00'} 
                  />
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.statusActionButton,
                    project.status === 'Selesai' 
                      ? styles.activeStatusButton 
                      : styles.inactiveStatusButton
                  ]}
                  onPress={() => handleStatusChange(project, 'Selesai')}
                >
                  <Ionicons 
                    name="checkmark-circle" 
                    size={14} 
                    color={project.status === 'Selesai' ? '#FFF' : '#4CAF50'} 
                  />
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.detailButton}
                  onPress={() => handlePress(project)}
                >
                  <Ionicons name="chevron-forward" size={18} color="#777" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* <View style={styles.bottomArea}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.8}
          onPress={handleGoHome}
        >
          <LinearGradient
            colors={['#5C3EFF', '#6C56F0']}
            style={styles.homeButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="home" size={18} color="#fff" />
            <Text style={styles.homeButtonText}>Home</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View> */}
    </View>
  );
};

export default MyProjectScreen;

// --------------------------------------------------------
// STYLE
// --------------------------------------------------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },


  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 20,
    paddingBottom: 10,
    shadowOpacity: 0.06,
    shadowColor: '#000',
    backgroundColor: '#FFF',
    elevation: 4,
    shadowRadius: 10,
    borderRadius: 29,
    padding: 12,
  },

  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0A0A0A",
    textAlign: 'left',
    flex: 1,
  },

  headerPlaceholder: {
    width: 40,
    height: 40,
  },

  

  // Search Styles
  searchContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },

  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F9FB',
    borderRadius: 60,
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#E7ECF3',
  },

  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#333',
  },

  clearButton: {
    padding: 4,
  },

  // Filter Styles - DIUBAH: Hanya 2 button
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 15,
    gap: 12, // Lebih besar gap karena hanya 2 button
  },

  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center', // Tambahkan ini untuk pusatkan konten
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F7F9FB',
    borderWidth: 1,
    borderColor: '#E7ECF3',
    gap: 6,
    flex: 1, // Membuat kedua button sama lebar
  },

  // TAMBAHKAN: Style untuk konten button (khusus untuk button Selesai)
  filterButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minWidth: 80, // Atur lebar minimal agar konsisten
  },

  filterButtonActive: {
    backgroundColor: '#5C75F0',
    borderColor: '#5C75F0',
  },

  filterButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    textAlign: 'center', // Pastikan text rata tengah
  },

  filterButtonTextActive: {
    color: '#FFF',
  },


  // Results Info
  resultsInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },

  resultsText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },

  clearResultsText: {
    fontSize: 12,
    color: '#5C75F0',
    fontWeight: '600',
  },

  listContainer: {
    paddingHorizontal: 20,
    paddingTop: 5,
    paddingBottom: 120,
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },

  emptyText: {
    fontSize: 18,
    color: '#666',
    marginTop: 16,
    fontWeight: '600',
  },

  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },

  clearFilterButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#5C75F0',
    borderRadius: 8,
  },

  clearFilterButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },

  projectCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    // padding: 10,
    paddingBottom: 10,
    paddingLeft: 10,
    paddingRight: 10,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E7ECF3",
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },

  // ICON MASTERCARD STYLE
  iconWrapper: {
    width: 48,
    height: 48,
    marginRight: 16,
    justifyContent: "center",
    alignItems: "center",
    position: 'relative',
  },

  circleRed: {
    width: 25,
    height: 25,
    borderRadius: 14,
    position: "absolute",
    left: 6,
  },

  circleOrange: {
    width: 25,
    height: 25,
    borderRadius: 14,
    position: "absolute",
    right: 6,
  },

  textWrapper: {
    flex: 1,
  },

  projectName: {
    fontSize: 12,
    marginTop: 10,
    fontWeight: "700",
    color: "#333",
    // marginBottom: ,
  },

  projectKeterangan: {
    fontSize: 12,
    color: '#666',
    // marginBottom: 4,
  },

  nilaiKontrak: {
    fontSize: 12,
    color: '#5C75F0',
    fontWeight: '600',
    marginBottom: 5,
  },

  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    alignSelf: 'flex-start',
  },

  projectStatus: {
    fontSize: 10,
    fontWeight: "700",
  },

  // Action Buttons
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  statusActionButton: {
    width: 28,
    height: 28,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },

  activeStatusButton: {
    backgroundColor: '#5C75F0',
    borderColor: '#5C75F0',
  },

  inactiveStatusButton: {
    backgroundColor: 'transparent',
    borderColor: '#E7ECF3',
  },

  detailButton: {
    width: 28,
    height: 28,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7F9FB',
    borderWidth: 1,
    borderColor: '#E7ECF3',
  },

  bottomArea: {
    position: "absolute",
    bottom: 20,
    width: "100%",
    alignItems: "center",
    paddingHorizontal: 20,
  },

  homeButton: {
    width: width * 0.5,
    height: 50,
    borderRadius: 25,
    overflow: "hidden",
    shadowColor: '#5C3EFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },

  homeButtonGradient: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },

  homeButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
});