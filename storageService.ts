// storageService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  PROJECTS: '@mjf_finance_projects',
  MASTER_SALDO: '@mjf_finance_master_saldo',
  TRANSACTIONS: '@mjf_finance_transactions'
};

export const StorageService = {
  // Save projects to storage
  saveProjects: async (projects: any[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
      console.log('💾 Projects saved to storage');
    } catch (error) {
      console.error('❌ Error saving projects:', error);
    }
  },

  // Load projects from storage
  loadProjects: async (): Promise<any[]> => {
    try {
      const projectsJson = await AsyncStorage.getItem(STORAGE_KEYS.PROJECTS);
      return projectsJson ? JSON.parse(projectsJson) : [];
    } catch (error) {
      console.error('❌ Error loading projects:', error);
      return [];
    }
  },

  // Save master saldo
  saveMasterSaldo: async (saldo: number) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.MASTER_SALDO, saldo.toString());
      console.log('💾 Master saldo saved:', saldo);
    } catch (error) {
      console.error('❌ Error saving master saldo:', error);
    }
  },

  // Load master saldo
  loadMasterSaldo: async (): Promise<number> => {
    try {
      const saldo = await AsyncStorage.getItem(STORAGE_KEYS.MASTER_SALDO);
      return saldo ? parseInt(saldo, 10) : 0;
    } catch (error) {
      console.error('❌ Error loading master saldo:', error);
      return 0;
    }
  },

  // Clear all data (for debugging)
  clearAllData: async () => {
    try {
      await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
      console.log('🗑️ All data cleared');
    } catch (error) {
      console.error('❌ Error clearing data:', error);
    }
  }
};