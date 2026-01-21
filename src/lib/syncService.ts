// src/lib/syncService.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase'; // sesuaikan jika path berbeda
import * as FileSystem from 'expo-file-system/legacy';


// ====== TYPE (SESUAI DATA ANDA) ======
type Transaction = {
  id: string;
  projectId: string;
  type: 'pemasukan' | 'pengeluaran';
  nominal: string;
  
};

type Project = {
  id: string;
  name: string;
  keterangan?: string;
  status?: string;
  nilaiKontrak?: string;
};

// ====== FUNGSI INI YANG KITA BUAT ======
export const syncProjectsSaldoToSupabase = async () => {
  try {
    console.log('🔄 Sync project saldo to Supabase...');

    // 1️⃣ Ambil data dari AsyncStorage
    const projectsRaw = await AsyncStorage.getItem('@MyApp:Projects');
    const transactionsRaw = await AsyncStorage.getItem('@MyApp:Transactions');

    if (!projectsRaw || !transactionsRaw) {
      console.log('ℹ️ Project atau transaksi belum ada');
      return;
    }

    const projects: Project[] = JSON.parse(projectsRaw);
    const transactions: Transaction[] = JSON.parse(transactionsRaw);

    // 2️⃣ Hitung sisa saldo per project
    const payload = projects.map((project) => {
      const projectTransactions = transactions.filter(
        (tx) => tx.projectId === project.id
      );

      const pemasukan = projectTransactions
        .filter((tx) => tx.type === 'pemasukan')
        .reduce((sum, tx) => sum + Number(tx.nominal || 0), 0);

      const pengeluaran = projectTransactions
        .filter((tx) => tx.type === 'pengeluaran')
        .reduce((sum, tx) => sum + Number(tx.nominal || 0), 0);

      const sisa_saldo = pemasukan - pengeluaran;

      return {
        id: project.id,
        name: project.name,
        keterangan: project.keterangan ?? null,
        status: project.status ?? null,
        nilaiKontrak: project.nilaiKontrak ?? null,
        sisa_saldo, // 🔑 INI TUJUAN LANGKAH 2
      };
    });

    // 3️⃣ Kirim ke Supabase (AMAN: upsert)
    const { error } = await supabase
      .from('projects')
      .upsert(payload, { onConflict: 'id' });

    if (error) throw error;

    console.log('☁️ Project saldo synced successfully');
  } catch (error: any) {
    console.error('❌ Sync project saldo failed:', error.message);
  }
};


// ====== SYNC TRANSAKSI ======
export const syncTransactionsToSupabase = async () => {
    try {
      console.log('🔄 Sync transactions to Supabase...');
  
      const transactionsRaw = await AsyncStorage.getItem('@MyApp:Transactions');
      if (!transactionsRaw) {
        console.log('ℹ️ Tidak ada transaksi untuk sync');
        return;
      }
  
      const transactions = JSON.parse(transactionsRaw);
  
      // ===============================
      // 1️⃣ TRANSAKSI PROJECT
      // ===============================
      const projectTransactions = transactions
        .filter((tx: any) => tx.projectId && tx.projectId !== 'master-saldo')
        .map((tx: any) => ({
          id: tx.id,
          project_id: tx.projectId,
          project_name: tx.projectName,
          type: tx.type, // pemasukan | pengeluaran
          name: tx.name,
          keterangan: tx.keterangan ?? null,
          nominal: tx.nominal,
          category: tx.category ?? null, // 🔥 WAJIB ADA
          date: tx.date,
          timestamp: tx.timestamp,
        }));
  
      if (projectTransactions.length > 0) {
        const { error } = await supabase
          .from('project_transactions')
          .upsert(projectTransactions, { onConflict: 'id' });
  
        if (error) throw error;
        console.log('☁️ Project transactions synced');
      }
  
      // ===============================
      // 2️⃣ TRANSAKSI SALDO KAS
      // ===============================
      const saldoKasTransactions = transactions
        .filter((tx: any) => tx.projectId === 'master-saldo')
        .map((tx: any) => ({
          id: tx.id,
          type: tx.type,
          name: tx.name,
          keterangan: tx.keterangan ?? null,
          nominal: tx.nominal,
          category: tx.category ?? null, // 🔥 WAJIB ADA
          date: tx.date,
          timestamp: tx.timestamp,
        }));
  
      if (saldoKasTransactions.length > 0) {
        const { error } = await supabase
          .from('saldo_kas')
          .upsert(saldoKasTransactions, { onConflict: 'id' });
  
        if (error) throw error;
        console.log('☁️ Saldo kas transactions synced');
      }
    } catch (error: any) {
      console.error('❌ Sync transactions failed:', error.message);
    }
  };

// ====== SYNC PRODUCTS (FROM PROJECTS) ======
export const syncProductsToSupabase = async () => {
    try {
      console.log('🔄 Sync products to Supabase (from projects)...');
  
      const projectsRaw = await AsyncStorage.getItem('@MyApp:Projects');
      if (!projectsRaw) {
        console.log('ℹ️ Tidak ada project untuk sync produk');
        return;
      }
  
      const projects = JSON.parse(projectsRaw);

      console.log(
        '🧪 DEBUG PROJECT SAMPLE:',
        JSON.stringify(projects[0], null, 2)
      );
      
  
      // 🔥 Ambil semua produk dari semua project
      const allProducts = projects.flatMap((project: any) =>
        (project.products || []).map((p: any) => ({
          id: p.id,
          project_id: project.id,
          name: p.name,
          size: p.size,
          material: p.material,
          status: p.status,
        }))
      );
  
      if (allProducts.length === 0) {
        console.log('ℹ️ Tidak ada produk di dalam project');
        return;
      }
  
      const { error } = await supabase
        .from('products')
        .upsert(allProducts, { onConflict: 'id' });
  
      if (error) throw error;
  
      console.log('☁️ Products synced successfully');
    } catch (error: any) {
      console.error('❌ Sync products failed:', error.message);
    } 
  };

  export const syncSaldoKasToSupabase = async (payload: {
    id: string;
    type: string;
    name: string;
    keterangan: string;
    nominal: string;
    category: string | null;
    date: string;
    timestamp: number; // ✅ TAMBAH
  }) => {
    const { error } = await supabase.from('saldo_kas').insert([
      {
        id: payload.id,
        type: payload.type,
        name: payload.name,
        keterangan: payload.keterangan,
        nominal: payload.nominal,
        category: payload.category,
        date: payload.date,
        timestamp: payload.timestamp, // ✅ WAJIB
      },
    ]);
  
    if (error) {
      console.error('❌ Supabase saldo_kas insert error:', error);
    }
  };
  
  
  
  
  export const uploadImageToSupabase = async (
    localUri: string,
    bucket: 'saldo-kas-bukti' | 'project-bukti',
    fileName: string
  ): Promise<string | null> => {
    try {
      const base64 = await FileSystem.readAsStringAsync(localUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
  
      const filePath = `${fileName}.jpg`;
  
      const byteArray = Uint8Array.from(
        atob(base64),
        (c) => c.charCodeAt(0)
      );
      
      const { error } = await supabase.storage
        .from(bucket)
        .upload(filePath, byteArray, {
          contentType: 'image/jpeg',
          upsert: true,
        });
      
  
      if (error) {
        console.error('❌ Upload error:', error);
        return null;
      }
  
      const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
      return data.publicUrl;
    } catch (err) {
      console.error('❌ uploadImageToSupabase failed:', err);
      return null;
    }
  };

  export const syncSaldoKasBuktiToSupabase = async (
    saldoKasId: string,
    imageUrl: string
  ) => {
    await supabase.from('saldo_kas_bukti').insert([
      {
        saldo_kas_id: saldoKasId,
        image_url: imageUrl,
      },
    ]);
  };

  export const syncProjectBuktiToSupabase = async (
    projectId: string,
    transactionId: string,
    imageUrl: string
  ) => {
    await supabase.from('project_bukti').insert([
      {
        project_id: projectId,
        transaction_id: transactionId,
        image_url: imageUrl,
      },
    ]);
  };

  export const syncProjectTransactionToSupabase = async (payload: {
    id: string;
    project_id: string;
    project_name: string; // ✅ WAJIB
    type: string;
    name: string;
    nominal: string;
    date: string;
    timestamp: number;
    category?: string | null;
    keterangan?: string;
  }) => {
    const { error } = await supabase
      .from('project_transactions')
      .upsert([
        {
          id: payload.id,
          project_id: payload.project_id,
          project_name: payload.project_name, // ✅ TAMBAH
          type: payload.type,
          name: payload.name,
          nominal: payload.nominal,
          date: payload.date,
          timestamp: payload.timestamp,
          category: payload.category ?? null,
          keterangan: payload.keterangan ?? '',
        },
      ]);
  
    if (error) {
      console.error(
        '❌ syncProjectTransactionToSupabase error:',
        error
      );
    }
  };

  export const syncProjectToSupabase = async (project: {
  id: string;
  name: string;
  keterangan?: string;
  status?: string;
  nilaiKontrak?: string;
  pengeluaran?: string;
}) => {
  const { error } = await supabase
    .from("projects")
    .upsert([
      {
        id: project.id,
        name: project.name,
        keterangan: project.keterangan ?? null,
        status: project.status ?? null,
        nilai_kontrak: project.nilaiKontrak ?? null,
        pengeluaran: project.pengeluaran ?? null,
      },
    ]);

  if (error) {
    console.error("❌ syncProjectToSupabase error:", error);
  }
};

// ===============================
// PRODUCTS → SUPABASE
// ===============================
export const syncProductToSupabase = async (product: {
  id: string;
  project_id: string;
  name: string;
  size: string;
  material: string;
  status: string;
}) => {
  try {
    const { error } = await supabase
      .from('products')
      .upsert(product);

    if (error) {
      console.log('❌ syncProductToSupabase error:', error);
      return false;
    }

    console.log('✅ Product synced to Supabase:', product.name);
    return true;
  } catch (err) {
    console.log('❌ syncProductToSupabase exception:', err);
    return false;
  }
};


// ===============================
// UPDATE PRODUCT STATUS
// ===============================
// ===============================
// PRODUCT SYNC
// ===============================
export const updateProductStatusToSupabase = async (
  productId: string,
  status: 'berjalan' | 'selesai'
) => {
  try {
    const { error } = await supabase
      .from('products')
      .update({ status })
      .eq('id', productId);

    if (error) {
      console.log('❌ updateProductStatusToSupabase error:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.log('❌ updateProductStatusToSupabase exception:', err);
    return false;
  }
};

export const deleteProductFromSupabase = async (productId: string) => {
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (error) {
      console.log('❌ deleteProductFromSupabase error:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.log('❌ deleteProductFromSupabase exception:', err);
    return false;
  }
};
