// src/lib/migrationService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const MIGRATION_FLAG_KEY = '@MyApp:SupabaseMigrated';

export const migrateLocalDataToSupabase = async () => {
  try {
    // 1. Cek apakah sudah pernah migrasi
    const migrated = await AsyncStorage.getItem(MIGRATION_FLAG_KEY);
    if (migrated === 'true') {
      console.log('ℹ️ Migration skipped: already migrated');
      return;
    }

    console.log('🚀 Starting migration to Supabase...');

    // 2. Ambil data dari AsyncStorage
    const projectsRaw = await AsyncStorage.getItem('@MyApp:Projects');
    const transactionsRaw = await AsyncStorage.getItem('@MyApp:Transactions');
    const masterSaldoRaw = await AsyncStorage.getItem('@MyApp:MasterSaldo');
    const productsRaw = await AsyncStorage.getItem('PROJECT_PRODUCTS');

    const projects = projectsRaw ? JSON.parse(projectsRaw) : [];
    const transactions = transactionsRaw ? JSON.parse(transactionsRaw) : [];
    const products = productsRaw ? JSON.parse(productsRaw) : [];

    console.log('📦 Local data loaded:', {
      projects: projects.length,
      transactions: transactions.length,
      products: products.length,
      masterSaldo: masterSaldoRaw,
    });

    // 3. Insert PROJECTS
// 3. Insert PROJECTS (BERSIHKAN FIELD NON-DB)
    if (projects.length > 0) {
        const cleanedProjects = projects.map((p: any) => ({
        id: p.id,
        name: p.name,
        keterangan: p.keterangan ?? null,
        status: p.status ?? null,
        nilaiKontrak: p.nilaiKontrak ?? null,
        pengeluaran: p.pengeluaran ?? null,
        }));
    
        const { error } = await supabase
        .from('projects')
        .upsert(cleanedProjects, { onConflict: 'id' });
      
        if (error) throw error;
        console.log('✅ Projects migrated (upsert)');
      }
    

// 4. Insert TRANSACTIONS (BERSIHKAN FIELD & MAP KOLOM)
    if (transactions.length > 0) {
        const cleanedTransactions = transactions.map((t: any) => ({
        id: t.id,
        type: t.type,
        name: t.name,
        keterangan: t.keterangan ?? null,
        nominal: t.nominal,
        date: t.date,
        project_id: t.projectId,      // 🔑 MAP DI SINI
        project_name: t.projectName,
        category: t.category ?? null,
        timestamp: t.timestamp,
        }));
    
        const { error } = await supabase
        .from('transactions')
        .upsert(cleanedTransactions, { onConflict: 'id' });
    
        if (error) throw error;
        console.log('✅ Transactions migrated (upsert)');
    }
  

    // 5. Insert PRODUCTS
    if (products.length > 0) {
      const { error } = await supabase
        .from('products')
        .upsert(products, { onConflict: 'id' });
      

      if (error) throw error;
      console.log('✅ Products migrated');
    }

    // 6. Simpan flag migrasi (local)
    await AsyncStorage.setItem(MIGRATION_FLAG_KEY, 'true');

    // 7. Simpan flag migrasi (supabase)
    await supabase.from('app_meta').insert({
      key: 'migration_completed',
      value: new Date().toISOString(),
    });

    console.log('🎉 Migration completed successfully');
  } catch (error: any) {
    console.error('❌ Migration failed:', error.message);
  }
};
