import AsyncStorage from '@react-native-async-storage/async-storage';

const STOK_KEY = '@APP_STOK_DATA';

export type StockItem = {
  id: string;
  material: string;
  jumlah: number; // + masuk | - keluar
  keterangan?: string;
  date: string;
  timestamp: number;
};

export const getAllStock = async (): Promise<StockItem[]> => {
  const raw = await AsyncStorage.getItem(STOK_KEY);
  return raw ? JSON.parse(raw) : [];
};

export const addStock = async (item: StockItem) => {
  const all = await getAllStock();
  all.unshift(item);
  await AsyncStorage.setItem(STOK_KEY, JSON.stringify(all));
};
