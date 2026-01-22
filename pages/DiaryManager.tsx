
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, onValue, push, set, remove } from 'firebase/database';
import { DiarioEntry, PacienteCadastro, DiarioRefeicao } from '../types';
import Spinner from '../components/common/Spinner';

interface Props {
  onNavigate: (view: string, data?: any) => void;
  data?: any; // Contains { patientId: string } if coming from Patients List
}

const MEAL_TYPES = {
    cafeDaManha: 'Café da Manhã',
    lancheManha: 'Lanche da Manhã',
    almoco: 'Almoço',
    lancheTarde: 'Lanche da Tarde',
    jantar: 'Jantar',
    ceia: 'Ceia'
};

const DiaryManager: React.FC<Props> = ({ onNavigate, data }) => {
  const { user } = useAuth();
  
  // View States
  const [view, setView] = useState<'list' | 'form' | 'details'>('list');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Data
  const [entries, setEntries] = useState<DiarioEntry[]>([]);
  const [patients, setPatients] = useState<PacienteCadastro[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<DiarioEntry[]>([]);

  // Selection
  const [selectedEntry, setSelectedEntry] = useState<DiarioEntry | null>(null);
  const [filterPatientId, setFilterPatientId] = useState<string>(data?.patientId || '');

  // Form State
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [formPatientId, setFormPatientId] = useState<string>(data?.patientId || '');
  const [formObs, setFormObs] = useState('');
  const [formMeals, setFormMeals] = useState<{ [key: string]: DiarioRefeicao }>({});
  
  // Image Viewer Modal
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Load Patients and Entries
  useEffect(() => {
    if (!user) return;

    // Load Patients
    const patientsRef = ref(db, `pacientes/${user.uid}`);
    onValue(patientsRef, (snapshot) => {
        const pData: PacienteCadastro[] = [];
        if (snapshot.exists()) {
            snapshot.forEach((c) => pData.push({ id: c.key!, ...c.val() }));
        }
        setPatients(pData);
    });

    // Load Diaries
    const diaryRef = ref(db, `diarios/${user.uid}`);
    const unsubscribe = onValue(diaryRef, (snapshot) => {
        const dData: DiarioEntry[] = [];
        if (snapshot.exists()) {
            snapshot.forEach((c) => dData.push({ id: c.key!, ...c.val() }));
        }
        dData.sort((a, b) => b.data - a.data); // Newest first
        setEntries(dData);
        setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Filter Logic
  useEffect(() => {
    if (filterPatientId) {
        setFilteredEntries(entries.filter(e => e.patientId === filterPatientId));
    } else {
        setFilteredEntries(entries);
    }
  }, [filterPatientId, entries]);

  // Handlers
  const handleNewEntry = () => {
      setSelectedEntry(null);
      setFormDate(new Date().toISOString().split('T')[0]);
      setFormPatientId(filterPatientId || '');
      setFormObs('');
      setFormMeals({});
      setView('form');
  };

  const handleEditEntry = (entry: DiarioEntry) => {
      setSelectedEntry(entry);
      setFormDate(new Date(entry.data).toISOString().split('T')[0]);
      setFormPatientId(entry.patientId);
      setFormObs(entry.observacoesGerais || '');
      setFormMeals(entry.refeicoes || {});
      setView('form');
  };

  const handleDeleteEntry = async (id: string) => {
      if (window.confirm("Tem certeza que deseja excluir este registro?")) {
          await remove(ref(db, `diarios/${user!.uid}/${id}`));
          if (selectedEntry?.id === id) setView('list');
      }
  };

  const handleViewEntry = (entry: DiarioEntry) => {
      setSelectedEntry(entry);
      setView('details');
  };

  // Form Logic
  const handleMealPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, mealKey: string) => {
      const files = e.target.files;
      if (!files) return;

      Array.from(files).forEach((file: File) => {
          if (file.size > 5 * 1024 * 1024) {
              alert(`Arquivo ${file.name} muito grande (max 5MB)`);
              return;
          }
          const reader = new FileReader();
          reader.onload = (ev) => {
              const base64 = ev.target?.result as string;
              setFormMeals(prev => {
                  const currentMeal = prev[mealKey] || { fotos: [] };
                  return {
                      ...prev,
                      [mealKey]: {
                          ...currentMeal,
                          fotos: [...(currentMeal.fotos || []), base64]
                      }
                  };
              });
          };
          reader.readAsDataURL(file);
      });
  };

  const removePhoto = (mealKey: string, index: number) => {
       setFormMeals(prev => {
          const currentMeal = prev[mealKey];
          if (!currentMeal) return prev;
          const newFotos = currentMeal.fotos.filter((_, i) => i !== index);
          return {
              ...prev,
              [mealKey]: { ...currentMeal, fotos: newFotos }
          };
      });
  };

  const handleSave = async () => {
      if (!formPatientId) {
          alert("Selecione um paciente.");
          return;
      }
      setSaving(true);
      
      const patient = patients.find(p => p.id === formPatientId);
      const entryData: DiarioEntry = {
          userId: user!.uid,
          patientId: formPatientId,
          patientName: patient?.nome || 'Desconhecido',
          data: new Date(formDate).getTime(), // Use noon to avoid timezone shift issues on simple dates if needed, but standard date input is ok
          observacoesGerais: formObs,
          refeicoes: formMeals
      };

      try {
          if (selectedEntry && selectedEntry.id) {
              await set(ref(db, `diarios/${user!.uid}/${selectedEntry.id}`), entryData);
          } else {
              await push(ref(db, `diarios/${user!.uid}`), entryData);
          }
          setView('list');
      } catch (err) {
          console.error(err);
          alert("Erro ao salvar.");
      } finally {
          setSaving(false);
      }
  };

  // --- RENDERERS ---

  if (loading) return <div className="p-10"><Spinner /></div>;

  // VIEW: LIST
  if (view === 'list') {
      const selectedPatientName = patients.find(p => p.id === filterPatientId)?.nome;

      return (
          <div className="p-4 md:p-8">
              <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                  <div className="flex items-center">
                    <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                        <i className="fas fa-arrow-left text-xl"></i>
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">Diário Alimentar</h1>
                        {filterPatientId && (
                            <p className="text-sm text-gray-500">Filtrado por: <span className="font-bold text-orange-600">{selectedPatientName}</span></p>
                        )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {filterPatientId && (
                        <button 
                            onClick={() => setFilterPatientId('')}
                            className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-300 transition"
                        >
                            Limpar Filtro
                        </button>
                    )}
                    <button 
                        onClick={handleNewEntry}
                        className="bg-orange-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-orange-600 transition shadow-sm flex items-center"
                    >
                        <i className="fas fa-plus mr-2"></i> Novo Registro
                    </button>
                  </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                   {filteredEntries.length === 0 ? (
                       <div className="text-center py-10">
                           <i className="fas fa-book-open text-4xl text-gray-300 mb-3"></i>
                           <p className="text-gray-500">Nenhum registro encontrado.</p>
                       </div>
                   ) : (
                       <div className="grid gap-4">
                           {filteredEntries.map(entry => {
                               const refeicoesList = Object.values(entry.refeicoes || {}) as DiarioRefeicao[];
                               const photoCount = refeicoesList.reduce((acc, r) => acc + (r.fotos?.length || 0), 0);
                               const mealCount = Object.keys(entry.refeicoes || {}).length;

                               return (
                                   <div key={entry.id} className="border rounded-lg p-4 hover:bg-orange-50 transition flex justify-between items-center group bg-gray-50">
                                       <div onClick={() => handleViewEntry(entry)} className="cursor-pointer flex-1">
                                           <div className="flex items-center gap-3 mb-1">
                                               <span className="font-bold text-gray-800 text-lg">
                                                   {new Date(entry.data + 10800000).toLocaleDateString()} 
                                                   {/* Adding 3 hours to compensate for potential UTC midnight shifts visually if needed, simpler is just display UTC date */}
                                               </span>
                                               <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-bold">
                                                   {entry.patientName}
                                               </span>
                                           </div>
                                           <div className="text-sm text-gray-500 flex gap-4">
                                               <span><i className="fas fa-utensils mr-1"></i> {mealCount} refeições</span>
                                               <span><i className="fas fa-camera mr-1"></i> {photoCount} fotos</span>
                                           </div>
                                            {/* Photo Preview Miniatures (First 4) */}
                                            {photoCount > 0 && (
                                                <div className="flex gap-1 mt-3">
                                                    {refeicoesList.flatMap(r => r.fotos || []).slice(0, 5).map((pic, idx) => (
                                                        <img key={idx} src={pic} className="w-10 h-10 object-cover rounded border border-gray-200" alt="mini" />
                                                    ))}
                                                    {photoCount > 5 && <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-600 font-bold">+{photoCount - 5}</div>}
                                                </div>
                                            )}
                                       </div>
                                       <div className="flex gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                                           <button onClick={() => handleEditEntry(entry)} className="p-2 text-blue-500 hover:bg-blue-100 rounded"><i className="fas fa-edit"></i></button>
                                           <button onClick={() => handleDeleteEntry(entry.id!)} className="p-2 text-red-500 hover:bg-red-100 rounded"><i className="fas fa-trash"></i></button>
                                       </div>
                                   </div>
                               );
                           })}
                       </div>
                   )}
              </div>
          </div>
      );
  }

  // VIEW: FORM (Create/Edit)
  if (view === 'form') {
      return (
          <div className="p-4 md:p-8 pb-20">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <button onClick={() => setView('list')} className="text-gray-500 hover:text-gray-700 flex items-center">
                        <i className="fas fa-arrow-left mr-2"></i> Cancelar
                    </button>
                    <h1 className="text-2xl font-bold text-gray-800">
                        {selectedEntry ? 'Editar Registro' : 'Novo Registro'}
                    </h1>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Data do Registro</label>
                            <input 
                                type="date" 
                                value={formDate}
                                onChange={e => setFormDate(e.target.value)}
                                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Paciente</label>
                            <select 
                                value={formPatientId}
                                onChange={e => setFormPatientId(e.target.value)}
                                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white"
                                disabled={!!selectedEntry} // Disable changing patient on edit to avoid corruption
                            >
                                <option value="">Selecione...</option>
                                {patients.map(p => (
                                    <option key={p.id} value={p.id}>{p.nome}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="mb-8">
                        <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Refeições</h3>
                        {Object.entries(MEAL_TYPES).map(([key, label]) => {
                            const currentMeal = formMeals[key] || { fotos: [] };
                            
                            return (
                                <div key={key} className="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200">
                                    <h4 className="font-bold text-orange-700 mb-3 flex items-center">
                                        <i className="fas fa-utensils mr-2 text-sm"></i> {label}
                                    </h4>
                                    
                                    {/* Photos Area */}
                                    <div className="flex flex-wrap gap-3 mb-3">
                                        {currentMeal.fotos?.map((foto, idx) => (
                                            <div key={idx} className="relative group">
                                                <img src={foto} alt="meal" className="w-24 h-24 object-cover rounded-lg border shadow-sm" />
                                                <button 
                                                    onClick={() => removePhoto(key, idx)}
                                                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition"
                                                >
                                                    <i className="fas fa-times"></i>
                                                </button>
                                            </div>
                                        ))}
                                        
                                        <label className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-orange-500 hover:bg-orange-50 transition text-gray-400 hover:text-orange-500">
                                            <i className="fas fa-camera text-2xl mb-1"></i>
                                            <span className="text-xs font-bold">Adicionar</span>
                                            <input 
                                                type="file" 
                                                accept="image/*" 
                                                multiple 
                                                className="hidden"
                                                onChange={(e) => handleMealPhotoUpload(e, key)}
                                            />
                                        </label>
                                    </div>
                                    
                                    <textarea 
                                        placeholder={`Observações sobre o ${label}...`}
                                        className="w-full p-2 text-sm border rounded focus:ring-1 focus:ring-orange-500 outline-none"
                                        rows={2}
                                        value={currentMeal.observacao || ''}
                                        onChange={(e) => setFormMeals(prev => ({
                                            ...prev,
                                            [key]: { ...prev[key], observacao: e.target.value, fotos: prev[key]?.fotos || [] }
                                        }))}
                                    />
                                </div>
                            );
                        })}
                    </div>

                    <div className="mb-6">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Observações Gerais do Dia</label>
                        <textarea 
                            value={formObs}
                            onChange={e => setFormObs(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                            rows={3}
                            placeholder="Como foi o dia em geral? Sentiu muita fome?..."
                        />
                    </div>

                    <div className="flex justify-end pt-4 border-t">
                        <button 
                            onClick={handleSave}
                            disabled={saving}
                            className={`bg-orange-600 text-white text-lg font-bold py-3 px-8 rounded-xl shadow-lg hover:bg-orange-700 flex items-center ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                            {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i> Salvando...</> : <><i className="fas fa-save mr-2"></i> Salvar Diário</>}
                        </button>
                    </div>
                </div>
              </div>
          </div>
      );
  }

  // VIEW: DETAILS
  if (view === 'details' && selectedEntry) {
      return (
          <div className="p-4 md:p-8 pb-20">
               <div className="max-w-4xl mx-auto">
                    <div className="flex items-center justify-between mb-6">
                        <button onClick={() => setView('list')} className="text-gray-500 hover:text-gray-700 flex items-center">
                            <i className="fas fa-arrow-left mr-2"></i> Voltar
                        </button>
                        <div className="flex gap-2">
                             <button onClick={() => handleEditEntry(selectedEntry)} className="bg-blue-100 text-blue-600 px-4 py-2 rounded-lg font-bold hover:bg-blue-200">
                                 <i className="fas fa-edit mr-2"></i> Editar
                             </button>
                             <button onClick={() => handleDeleteEntry(selectedEntry.id!)} className="bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold hover:bg-red-200">
                                 <i className="fas fa-trash mr-2"></i> Excluir
                             </button>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                        <div className="bg-orange-600 p-6 text-white">
                            <h2 className="text-2xl font-bold mb-1">Registro Alimentar</h2>
                            <p className="opacity-90 flex items-center gap-4">
                                <span><i className="fas fa-calendar mr-2"></i> {new Date(selectedEntry.data + 10800000).toLocaleDateString()}</span>
                                <span><i className="fas fa-user mr-2"></i> {selectedEntry.patientName}</span>
                            </p>
                        </div>

                        <div className="p-6">
                            {selectedEntry.observacoesGerais && (
                                <div className="mb-8 bg-yellow-50 p-4 rounded-lg border border-yellow-200 text-gray-700 italic">
                                    <i className="fas fa-comment-alt text-yellow-500 mr-2"></i>
                                    "{selectedEntry.observacoesGerais}"
                                </div>
                            )}

                            <div className="space-y-8">
                                {Object.entries(MEAL_TYPES).map(([key, label]) => {
                                    const meal = selectedEntry.refeicoes?.[key as keyof typeof selectedEntry.refeicoes];
                                    if (!meal || ((!meal.fotos || meal.fotos.length === 0) && !meal.observacao)) return null;

                                    return (
                                        <div key={key} className="border-l-4 border-orange-400 pl-4">
                                            <h3 className="text-xl font-bold text-gray-800 mb-3">{label}</h3>
                                            
                                            {meal.observacao && (
                                                <p className="text-gray-600 mb-4">{meal.observacao}</p>
                                            )}

                                            {meal.fotos && meal.fotos.length > 0 && (
                                                <div className="flex flex-wrap gap-4">
                                                    {meal.fotos.map((foto, idx) => (
                                                        <img 
                                                            key={idx} 
                                                            src={foto} 
                                                            alt={`${label} ${idx}`} 
                                                            className="w-32 h-32 object-cover rounded-lg shadow-sm cursor-zoom-in hover:opacity-90 transition"
                                                            onClick={() => setZoomedImage(foto)}
                                                        />
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                                
                                {(!selectedEntry.refeicoes || (Object.values(selectedEntry.refeicoes) as DiarioRefeicao[]).every(m => (!m.fotos?.length && !m.observacao))) && (
                                    <p className="text-center text-gray-400 italic">Nenhuma refeição registrada detalhadamente neste dia.</p>
                                )}
                            </div>
                        </div>
                    </div>
               </div>

               {/* Zoom Modal */}
               {zoomedImage && (
                   <div 
                        className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4"
                        onClick={() => setZoomedImage(null)}
                   >
                       <img src={zoomedImage} alt="Zoom" className="max-w-full max-h-screen rounded-lg shadow-2xl" />
                       <button className="absolute top-4 right-4 text-white text-3xl hover:text-gray-300">
                           <i className="fas fa-times"></i>
                       </button>
                   </div>
               )}
          </div>
      );
  }

  return null;
};

export default DiaryManager;
