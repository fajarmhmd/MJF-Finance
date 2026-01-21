import AsyncStorage from '@react-native-async-storage/async-storage';

export const ONBOARDING_KEY = 'hasOnboarded';

/**
 * Menyimpan status bahwa pengguna sudah melewati onboarding.
 */
export const setOnboardingComplete = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
  } catch (e) {
    console.error("Gagal menyimpan status onboarding:", e);
  }
};

/**
 * Memeriksa apakah pengguna sudah melewati onboarding.
 */
export const getOnboardingStatus = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_KEY);
    return value === 'true';
  } catch (e) {
    console.error("Gagal membaca status onboarding:", e);
    return false; // Anggap belum selesai jika terjadi error
  }
};