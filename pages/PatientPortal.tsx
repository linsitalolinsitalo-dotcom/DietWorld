
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, get } from 'firebase/database';
import { uploadMealPhoto } from '../services/storageService';
import { savePatientDiary, savePatientHabit, getPatientActivities, saveReminderSettings } from '../services/patientActivityService';
import Spinner from '../components/common/Spinner';
import { ReminderSettings, Plano, Receita } from '../types';

interface Props {
    patientId: string;
    nutriId: string;
    patientName: string;
    onBack?: () => void;
}

const MEALS = [
    { key: 'cafe', label: 'Café da Manhã', icon: 'fa-coffee' },
    { key: 'lanche1', label: 'Lanche Manhã', icon: 'fa-apple-alt' },
    { key: 'almoco', label: 'Almoço', icon: 'fa-utensils' },
    { key: 'lanche2', label: 'Lanche Tarde', icon: 'fa-bread-slice' },
    { key: 'jantar', label: 'Jantar', icon: 'fa-moon' },
    { key: 'ceia', label: 'Ceia', icon: 'fa-cookie' },
];

const PatientPortal: React.FC<Props> = ({ patientId, nutriId, patientName, onBack }) => {
    const [activeTab, setActiveTab] = useState<'home' | 'recipes' | 'settings'>('home');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [loading, setLoading] = useState(true);
    const [diary, setDiary] = useState<any>({});
    const [habits, setHabits] = useState<any>({});
    const [recipes, setRecipes] = useState<Receita[]>([]);
    const [selectedRecipe, setSelectedRecipe] = useState<Receita | null>(null);
    const [settings, setSettings] = useState<ReminderSettings>({
        enabled: false,
        waterInterval: 60,
        meals: { cafe: "08:00", lanche1: "10:30", almoco: "12:30", lanche2: "15:30", jantar: "19:30", ceia: "21:30" }
    });
    const [uploading, setUploading] = useState<string | null>(null);

    useEffect(() => {
        loadData();
    }, [date]);

    const loadData = async () => {
        setLoading(true);
        const data = await getPatientActivities(nutriId, patientId, date);
        setDiary(data.diary);
        setHabits(data.habits);
        if (data.settings) setSettings(data.settings);

        // Load recipes associated with the last plan
        const plansSnap = await get(ref(db, `planos/${nutriId}`));
        if (plansSnap.exists()) {
            let lastPlan: Plano | null = null;
            plansSnap.forEach(p => {
                const val = p.val() as Plano;
                if (val.idPaciente === patientId) {
                    if (!lastPlan || val.dataCriacao > lastPlan.dataCriacao) lastPlan = val;
                }
            });

            if (lastPlan?.receitasIds) {
                const recipeList: Receita[] = [];
                for (const rid of lastPlan.receitasIds) {
                    const rSnap = await get(ref(db, `receitas/${nutriId}/${rid}`));
                    if (rSnap.exists()) recipeList.push(rSnap.val() as Receita);
                }
                setRecipes(recipeList);
            }
        }

        setLoading(false);
    };

    const handlePhotoUpload = async (mealKey: string, file: File) => {
        setUploading(mealKey);
        try {
            const url = await uploadMealPhoto(nutriId, patientId, file);
            const currentNote = diary[mealKey]?.note || '';
            const record = { note: currentNote, photoUrl: url, timestamp: Date.now() };
            await savePatientDiary(nutriId, patientId, date, mealKey, record);
            setDiary(prev => ({ ...prev, [mealKey]: record }));
        } catch (e) {
            alert("Erro ao enviar foto.");
        } finally {
            setUploading(null);
        }
    };

    const handleUpdateNote = async (mealKey: string, note: string) => {
        const record = { 
            note, 
            photoUrl: diary[mealKey]?.photoUrl || '', 
            timestamp: Date.now() 
        };
        await savePatientDiary(nutriId, patientId, date, mealKey, record);
        setDiary(prev => ({ ...prev, [mealKey]: record }));
    };

    const toggleHabit = async (key: string, current: any, target: number) => {
        const newValue = typeof current === 'boolean' ? !current : (Number(current) || 0) + 1;
        const checkIn = { value: newValue, target };
        await savePatientHabit(nutriId, patientId, date, key, checkIn);
        setHabits(prev => ({ ...prev, [key]: checkIn }));
    };

    // Fix: Added missing updateMealTime function
    const updateMealTime = async (mealKey: string, time: string) => {
        const newSettings = {
            ...settings,
            meals: {
                ...settings.meals,
                [mealKey]: time
            }
        };
        setSettings(newSettings);
        await saveReminderSettings(nutriId, patientId, newSettings);
    };

    const toggleNotifications = async () => {
        if (!settings.enabled) {
            if ("Notification" in window) {
                const permission = await Notification.requestPermission();
                if (permission !== "granted") {
                    alert("Autorize as notificações no navegador.");
                    return;
                }
            }
        }
        const newSettings = { ...settings, enabled: !settings.enabled };
        setSettings(newSettings);
        await saveReminderSettings(nutriId, patientId, newSettings);
    };

    return (
        <div className="max-w-md mx-auto bg-gray-50 min-h-screen pb-24">
            <header className="bg-blue-600 p-6 text-white rounded-b-3xl shadow-lg mb-6 sticky top-0 z-40">
                <div className="flex items-center justify-between mb-4">
                    {onBack && <button onClick={onBack}><i className="fas fa-chevron-left"></i></button>}
                    <h1 className="text-xl font-bold">DietWorld PWA</h1>
                    <div className="flex gap-2">
                        <button onClick={() => setActiveTab('home')} className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${activeTab === 'home' ? 'bg-white text-blue-600' : 'bg-white/20'}`}><i className="fas fa-home"></i></button>
                        <button onClick={() => setActiveTab('recipes')} className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${activeTab === 'recipes' ? 'bg-white text-blue-600' : 'bg-white/20'}`}><i className="fas fa-utensils"></i></button>
                        <button onClick={() => setActiveTab('settings')} className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${activeTab === 'settings' ? 'bg-white text-blue-600' : 'bg-white/20'}`}><i className="fas fa-cog"></i></button>
                    </div>
                </div>
                <p className="text-sm opacity-80">Olá, <b>{patientName}</b></p>
            </header>

            <main className="px-4">
                {activeTab === 'home' && (
                    <div className="space-y-8 animate-fade-in">
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full p-3 rounded-xl bg-white shadow-sm border-none font-bold text-blue-600 outline-none" />
                        
                        <section>
                            <h2 className="text-gray-400 font-black text-[10px] uppercase mb-3 tracking-widest">Minhas Metas</h2>
                            <div className="grid grid-cols-2 gap-3">
                                <HabitCard icon="fa-tint" color="text-blue-500" label="Água" value={`${habits.agua?.value || 0} / 10`} onClick={() => toggleHabit('agua', habits.agua?.value, 10)} />
                                <HabitCard icon="fa-leaf" color="text-green-500" label="Vegetais" checked={!!habits.vegetais?.value} onClick={() => toggleHabit('vegetais', habits.vegetais?.value || false, 1)} />
                                <HabitCard icon="fa-running" color="text-orange-500" label="Treino" checked={!!habits.treino?.value} onClick={() => toggleHabit('treino', habits.treino?.value || false, 1)} />
                                <HabitCard icon="fa-bed" color="text-purple-500" label="Sono" value={`${habits.sono?.value || 0}h`} onClick={() => toggleHabit('sono', habits.sono?.value, 8)} />
                            </div>
                        </section>

                        <section className="space-y-4 pb-10">
                            <h2 className="text-gray-400 font-black text-[10px] uppercase mb-3 tracking-widest">Diário de Hoje</h2>
                            {loading ? <Spinner /> : MEALS.map(meal => (
                                <div key={meal.key} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center"><i className={`fas ${meal.icon}`}></i></div>
                                            <span className="font-bold text-gray-700">{meal.label}</span>
                                        </div>
                                        <label className="cursor-pointer text-blue-600">
                                            {uploading === meal.key ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-camera text-lg"></i>}
                                            <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files && handlePhotoUpload(meal.key, e.target.files[0])} />
                                        </label>
                                    </div>
                                    {diary[meal.key]?.photoUrl && <img src={diary[meal.key].photoUrl} className="w-full h-48 object-cover rounded-xl mb-3" />}
                                    <textarea placeholder="Anotar refeição..." className="w-full text-sm p-3 bg-gray-50 rounded-xl border-none focus:ring-1 focus:ring-blue-100 outline-none" value={diary[meal.key]?.note || ''} onBlur={(e) => handleUpdateNote(meal.key, e.target.value)} onChange={(e) => setDiary({...diary, [meal.key]: { ...diary[meal.key], note: e.target.value }})} />
                                </div>
                            ))}
                        </section>
                    </div>
                )}

                {activeTab === 'recipes' && (
                    <div className="space-y-4 animate-fade-in">
                        <h2 className="text-gray-400 font-black text-[10px] uppercase mb-3 tracking-widest">Receitas do meu Plano</h2>
                        <div className="grid gap-4">
                            {recipes.map(r => (
                                <div key={r.id} onClick={() => setSelectedRecipe(r)} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between cursor-pointer active:scale-95 transition">
                                    <div>
                                        <h3 className="font-bold text-gray-800">{r.titulo}</h3>
                                        <p className="text-xs text-gray-400">{r.ingredientes.length} ingredientes</p>
                                    </div>
                                    <i className="fas fa-chevron-right text-gray-300"></i>
                                </div>
                            ))}
                            {recipes.length === 0 && (
                                <div className="py-20 text-center text-gray-400">
                                    <i className="fas fa-book text-4xl mb-4 opacity-10"></i>
                                    <p>Nenhuma receita anexada ao seu plano.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'settings' && (
                    <div className="space-y-6 animate-fade-in">
                        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                            <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2"><i className="fas fa-bell text-blue-600"></i> Lembretes PWA</h3>
                            <div className="flex items-center justify-between mb-8">
                                <div><p className="font-bold text-sm">Notificações Push</p><p className="text-[10px] text-gray-400">Alertas de refeição e água</p></div>
                                <button onClick={toggleNotifications} className={`w-12 h-6 rounded-full transition-colors relative ${settings.enabled ? 'bg-green-500' : 'bg-gray-300'}`}><div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.enabled ? 'left-7' : 'left-1'}`}></div></button>
                            </div>
                            <div className="space-y-3">
                                {MEALS.map(meal => (
                                    <div key={meal.key} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                                        <span className="text-xs font-bold text-gray-700">{meal.label}</span>
                                        <input type="time" value={settings.meals[meal.key] || ""} onChange={(e) => updateMealTime(meal.key, e.target.value)} className="bg-transparent text-xs font-black text-blue-600" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* MODAL MODO COZINHAR */}
            {selectedRecipe && (
                <div className="fixed inset-0 z-[60] bg-white overflow-y-auto animate-fade-in">
                    <header className="p-6 bg-blue-600 text-white flex justify-between items-center sticky top-0 shadow-lg">
                        <h2 className="font-black text-lg truncate">{selectedRecipe.titulo}</h2>
                        <button onClick={() => setSelectedRecipe(null)} className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center"><i className="fas fa-times"></i></button>
                    </header>
                    <div className="p-6 space-y-10">
                        <section>
                            <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest mb-4">Ingredientes</h3>
                            <ul className="space-y-3">
                                {selectedRecipe.ingredientes.map((ing, i) => (
                                    <li key={i} className="flex gap-3 items-start text-gray-700 text-sm">
                                        <div className="w-5 h-5 border-2 border-blue-200 rounded-md shrink-0 mt-0.5"></div>
                                        {ing}
                                    </li>
                                ))}
                            </ul>
                        </section>
                        <section>
                            <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest mb-4">Modo de Preparo</h3>
                            <div className="space-y-6">
                                {selectedRecipe.preparo.split('\n').filter(s => s.trim()).map((step, i) => (
                                    <div key={i} className="flex gap-4 group">
                                        <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 font-black text-xs flex items-center justify-center shrink-0">
                                            {i + 1}
                                        </div>
                                        <p className="text-gray-700 leading-relaxed text-sm py-1">{step}</p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                </div>
            )}
        </div>
    );
};

const HabitCard = ({ icon, color, label, value, checked, onClick }: any) => (
    <div onClick={onClick} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center cursor-pointer active:scale-95 transition">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${checked ? 'bg-green-500 text-white' : 'bg-gray-50 ' + color}`}>
            <i className={`fas ${checked ? 'fa-check' : icon}`}></i>
        </div>
        <span className="text-[10px] font-black text-gray-300 uppercase">{label}</span>
        {value && <span className="text-xs font-black text-gray-700 mt-1">{value}</span>}
    </div>
);

export default PatientPortal;
