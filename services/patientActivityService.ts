
import { db } from './firebase';
import { ref, set, get, update } from 'firebase/database';
import { PatientDiaryRecord, HabitCheckIn, ReminderSettings } from '../types';

export const savePatientDiary = async (
    nutriId: string, 
    patientId: string, 
    date: string, 
    mealKey: string, 
    record: PatientDiaryRecord
) => {
    if (!nutriId || !patientId || !date || !mealKey) return;
    const path = `pacientes/${nutriId}/${patientId}/diario_paciente/${date}/${mealKey}`;
    await set(ref(db, path), record);
};

export const savePatientHabit = async (
    nutriId: string, 
    patientId: string, 
    date: string, 
    habitKey: string, 
    checkIn: HabitCheckIn
) => {
    if (!nutriId || !patientId || !date || !habitKey) return;
    const path = `pacientes/${nutriId}/${patientId}/habitos_paciente/${date}/${habitKey}`;
    await set(ref(db, path), checkIn);
};

export const saveReminderSettings = async (
    nutriId: string,
    patientId: string,
    settings: ReminderSettings
) => {
    if (!nutriId || !patientId) return;
    const path = `pacientes/${nutriId}/${patientId}/config_lembretes`;
    await set(ref(db, path), settings);
};

export const getPatientActivities = async (nutriId: string, patientId: string, date: string) => {
    if (!nutriId || !patientId || !date) return { diary: {}, habits: {}, settings: null };
    
    const diaryPath = `pacientes/${nutriId}/${patientId}/diario_paciente/${date}`;
    const habitsPath = `pacientes/${nutriId}/${patientId}/habitos_paciente/${date}`;
    const settingsPath = `pacientes/${nutriId}/${patientId}/config_lembretes`;
    
    try {
        const [diarySnap, habitsSnap, settingsSnap] = await Promise.all([
            get(ref(db, diaryPath)),
            get(ref(db, habitsPath)),
            get(ref(db, settingsPath))
        ]);

        return {
            diary: diarySnap.val() || {},
            habits: habitsSnap.val() || {},
            settings: settingsSnap.val() as ReminderSettings | null
        };
    } catch (error) {
        console.error("Erro ao buscar atividades do paciente:", error);
        return { diary: {}, habits: {}, settings: null };
    }
};
