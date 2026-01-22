
import { storage } from './firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

/**
 * Redimensiona e comprime uma imagem usando Canvas
 */
export const compressImage = (file: File, maxWidth = 1000, quality = 0.7): Promise<Blob> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = (maxWidth / width) * height;
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    if (blob) resolve(blob);
                    else reject(new Error('Canvas to Blob failed'));
                }, 'image/jpeg', quality);
            };
        };
        reader.onerror = (e) => reject(e);
    });
};

/**
 * Upload de imagem comprimida para o Storage
 */
export const uploadMealPhoto = async (nutriId: string, patientId: string, file: File): Promise<string> => {
    try {
        const compressedBlob = await compressImage(file);
        const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
        const storageRef = ref(storage, `patients/${nutriId}/${patientId}/meals/${fileName}`);
        
        const snapshot = await uploadBytes(storageRef, compressedBlob);
        return await getDownloadURL(snapshot.ref);
    } catch (error) {
        console.error("Storage upload error:", error);
        throw error;
    }
};
