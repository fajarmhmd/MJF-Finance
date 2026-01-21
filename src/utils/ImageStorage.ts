import * as FileSystem from 'expo-file-system/legacy';

const IMAGE_DIR = FileSystem.documentDirectory + 'bukti_transaksi/';

export const ensureImageDir = async () => {
  const dirInfo = await FileSystem.getInfoAsync(IMAGE_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(IMAGE_DIR, {
      intermediates: true,
    });
  }
};

export const saveImagePermanently = async (
  sourceUri: string
): Promise<string> => {
  await ensureImageDir();

  const fileName =
    'bukti_' + Date.now() + '_' + sourceUri.split('/').pop();

  const destination = IMAGE_DIR + fileName;

  await FileSystem.copyAsync({
    from: sourceUri,
    to: destination,
  });

  const info = await FileSystem.getInfoAsync(destination);
  if (!info.exists) {
    throw new Error('Gagal menyimpan gambar');
  }

  return destination;
};
