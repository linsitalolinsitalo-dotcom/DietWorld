
import React, { useState, useEffect } from 'react';
import { Plano, Refeicao, Alimento, AlimentoPlano, Medida, Paciente, Receita } from '../types';
import { useAuth } from '../hooks/useAuth';
import { calculateNutrients, sumNutrients } from '../services/nutritionCalculator';
import MealSection from '../components/MealSection';
import NutrientSummary from '../components/NutrientSummary';
import FoodSearchModal from '../components/FoodSearchModal';
import { ref, push, set } from 'firebase/database';
import { db } from '../services/firebase';
import { calculateTMB, FormulaTMB, FORMULAS_OPTIONS } from '../services/formulas';
import { syncPatientData, getPatient, findOrCreatePatient } from '../services/patientService';
import { getRecipesByNutri } from '../services/recipeService';
import Spinner from '../components/common/Spinner';

interface Props {
  onNavigate: (view: string) => void;
  data?: any; 
}

const DEFAULT_MEALS = ['Desjejum', 'Colação', 'Almoço', 'Lanche', 'Jantar', 'Ceia'];

const NewPlan: React.FC<Props> = ({ onNavigate, data }) => {
  const { user } = useAuth();
  
  const planToEdit = data && data.refeicoes ? (data as Plano) : undefined;
  const initialPatientId = data && data.patientId ? (data.patientId as string) : undefined;

  const [isLoadingPatient, setIsLoadingPatient] = useState(false);
  const [allRecipes, setAllRecipes] = useState<Receita[]>([]);
  const [attachedRecipes, setAttachedRecipes] = useState<string[]>(planToEdit?.receitasIds || []);
  
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState<number | string>('');
  const [obs, setObs] = useState('');

  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [weight, setWeight] = useState<number | ''>('');
  const [height, setHeight] = useState<number | ''>('');
  const [bodyFat, setBodyFat] = useState<number | ''>('');
  const [activityLevel, setActivityLevel] = useState<number>(1.2);
  const [selectedFormula, setSelectedFormula] = useState<FormulaTMB>('mifflin');
  
  const [calculatedTMB, setCalculatedTMB] = useState<number>(0);
  const [calculatedGET, setCalculatedGET] = useState<number>(0);
  
  const [targetGET, setTargetGET] = useState<number>(0);
  const [customGETInput, setCustomGETInput] = useState<string>('');
  
  const [meals, setMeals] = useState<{ [key: string]: Refeicao }>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeMealIdForAdd, setActiveMealIdForAdd] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
        getRecipesByNutri(user.uid).then(setAllRecipes);
    }
  }, [user]);

  useEffect(() => {
    const init = async () => {
        if (planToEdit) {
            setPatientName(planToEdit.paciente.nome);
            setPatientAge(planToEdit.paciente.idade);
            setObs(planToEdit.paciente.obs || '');
            setGender(planToEdit.paciente.sexo || 'male');
            setWeight(planToEdit.paciente.peso || '');
            setHeight(planToEdit.paciente.altura || '');
            setBodyFat(planToEdit.paciente.percentualGordura || '');
            setActivityLevel(planToEdit.paciente.fatorAtividade || 1.2);
            setSelectedFormula((planToEdit.paciente.formulaUsada as FormulaTMB) || 'mifflin');
            setCalculatedTMB(planToEdit.paciente.tmb || 0);
            setCalculatedGET(planToEdit.paciente.getCalculado || 0);
            setTargetGET(planToEdit.paciente.metaCalorica || 0);
            setAttachedRecipes(planToEdit.receitasIds || []);

            if (planToEdit.paciente.metaCalorica && planToEdit.paciente.getCalculado) {
                const t = planToEdit.paciente.metaCalorica;
                const g = planToEdit.paciente.getCalculado;
                if (Math.abs(t - g) > 1 && Math.abs(t - g * 0.85) > 1 && Math.abs(t - g * 1.15) > 1) {
                    setCustomGETInput(t.toFixed(0));
                }
            }

            const sanitizedMeals: { [key: string]: Refeicao } = {};
            if (planToEdit.refeicoes) {
                Object.entries(planToEdit.refeicoes).forEach(([key, value]) => {
                    const meal = value as Refeicao;
                    sanitizedMeals[key] = {
                        ...meal,
                        itens: meal.itens || [] 
                    };
                });
            }
            setMeals(sanitizedMeals);

        } else if (initialPatientId && user) {
            setIsLoadingPatient(true);
            try {
                const patientData = await getPatient(user.uid, initialPatientId);
                if (patientData) {
                    setPatientName(patientData.nome);
                    setPatientAge(patientData.idade);
                    setGender(patientData.sexo === 'Feminino' ? 'female' : 'male');
                    setWeight(patientData.peso);
                    setHeight(patientData.altura);
                    if (patientData.objetivo) {
                        setObs(`Objetivo: ${patientData.objetivo}`);
                    }
                }
            } catch (err) {
                console.error("Error fetching patient details:", err);
                alert("Não foi possível carregar os dados do paciente.");
            } finally {
                setIsLoadingPatient(false);
                initializeEmptyMeals();
            }
        } else {
            initializeEmptyMeals();
        }
    };

    init();
  }, [planToEdit, initialPatientId, user]);

  const initializeEmptyMeals = () => {
      const initialMeals: { [key: string]: Refeicao } = {};
      DEFAULT_MEALS.forEach((name, index) => {
        const id = `meal_${Date.now()}_${index}`;
        initialMeals[id] = {
            nome: name,
            itens: [],
            totais: { kcal: 0, carboidratos: 0, proteinas: 0, lipidios: 0, fibras: 0, sodio: 0, calcio: 0, ferro: 0 }
        };
      });
      setMeals(initialMeals);
  };

  const handleCalculate = () => {
      if (!weight || !height || !patientAge) {
          alert("Por favor, preencha Idade, Peso e Altura para calcular.");
          return;
      }

       if ((selectedFormula === 'cunningham' || selectedFormula === 'katch') && !bodyFat) {
        alert("Para usar as fórmulas Cunningham ou Katch-McArdle, o Percentual de Gordura é obrigatório.");
        return;
        }

      try {
        const tmb = calculateTMB(selectedFormula, {
            weight: Number(weight),
            height: Number(height),
            age: Number(patientAge),
            gender,
            bodyFat: bodyFat === '' ? undefined : Number(bodyFat)
        });

        const get = tmb * activityLevel;

        setCalculatedTMB(tmb);
        setCalculatedGET(get);
        
        if (targetGET === 0) {
            setTargetGET(get);
        }
      } catch (error: any) {
          alert(error.message);
      }
  };

  const handleSelectTarget = (value: number) => {
      setTargetGET(value);
      setCustomGETInput(''); 
  };

  const handleCustomTargetChange = (val: string) => {
      setCustomGETInput(val);
      const num = parseFloat(val);
      if (!isNaN(num)) {
          setTargetGET(num);
      }
  };

  const openAddFoodModal = (mealId: string) => {
    setActiveMealIdForAdd(mealId);
    setIsModalOpen(true);
  };

  const handleAddFood = (food: Alimento, medida: Medida, quantidade: number) => {
    if (!activeMealIdForAdd) return;

    const gramsTotal = medida.gramas * quantidade;

    const newFoodItem: AlimentoPlano = {
      ...food,
      id: `food_${Date.now()}`,
      medidaSelecionada: medida,
      quantidade: quantidade,
      qtd_g: gramsTotal, 
      macrosCalculados: calculateNutrients(food, gramsTotal)
    };

    setMeals(prev => {
      const updatedMeal = { ...prev[activeMealIdForAdd] };
      const currentItems = updatedMeal.itens || [];
      updatedMeal.itens = [...currentItems, newFoodItem];
      updatedMeal.totais = sumNutrients(updatedMeal.itens.map(i => i.macrosCalculados));
      return { ...prev, [activeMealIdForAdd]: updatedMeal };
    });
  };

  const handleRemoveFood = (mealId: string, foodId: string) => {
    setMeals(prev => {
      const updatedMeal = { ...prev[mealId] };
      const currentItems = updatedMeal.itens || [];
      updatedMeal.itens = currentItems.filter(i => i.id !== foodId);
      updatedMeal.totais = sumNutrients(updatedMeal.itens.map(i => i.macrosCalculados));
      return { ...prev, [mealId]: updatedMeal };
    });
  };

  const handleUpdateFood = (mealId: string, foodId: string, medida: Medida, quantidade: number) => {
    setMeals(prev => {
      const updatedMeal = { ...prev[mealId] };
      const currentItems = updatedMeal.itens || [];
      updatedMeal.itens = currentItems.map(item => {
        if (item.id === foodId) {
          const gramsTotal = medida.gramas * quantidade;
          return {
            ...item,
            medidaSelecionada: medida,
            quantidade: quantidade,
            qtd_g: gramsTotal,
            macrosCalculados: calculateNutrients(item, gramsTotal)
          };
        }
        return item;
      });
      updatedMeal.totais = sumNutrients(updatedMeal.itens.map(i => i.macrosCalculados));
      return { ...prev, [mealId]: updatedMeal };
    });
  };

  const calculateDailyTotals = () => {
    const allMealTotals = (Object.values(meals) as Refeicao[]).map(m => m.totais);
    return sumNutrients(allMealTotals);
  };

  const toggleRecipe = (recipeId: string) => {
    setAttachedRecipes(prev => 
        prev.includes(recipeId) ? prev.filter(id => id !== recipeId) : [...prev, recipeId]
    );
  };

  const handleSave = async () => {
    if (!user) return;
    if (!patientName || !patientAge) {
      alert("Por favor, preencha o nome e idade do paciente.");
      return;
    }

    setSaving(true);
    
    try {
        let finalPatientId = initialPatientId || (planToEdit?.idPaciente);
        
        if (!finalPatientId) {
            finalPatientId = await findOrCreatePatient(user.uid, patientName);
        }

        const dailyTotals = calculateDailyTotals();
        
        const pacienteData: Paciente = {
            nome: patientName,
            idade: Number(patientAge),
            obs: obs || '',
            sexo: gender,
            formulaUsada: selectedFormula,
            fatorAtividade: activityLevel,
            tmb: calculatedTMB || 0,
            getCalculado: calculatedGET || 0,
            metaCalorica: targetGET || 0
        };

        if (weight !== '' && weight > 0) pacienteData.peso = Number(weight);
        if (height !== '' && height > 0) pacienteData.altura = Number(height);
        if (bodyFat !== '' && bodyFat !== undefined && bodyFat !== null) {
            const val = Number(bodyFat);
            if(!isNaN(val)) pacienteData.percentualGordura = val;
        }

        const now = Date.now();

        const fullPlan: Plano = {
            userId: user.uid,
            idProfissional: user.uid,
            idPaciente: finalPatientId,
            titulo: `Plano Alimentar - ${patientName}`,
            paciente: pacienteData,
            dataCriacao: planToEdit?.dataCriacao || now,
            refeicoes: meals,
            totaisDiarios: dailyTotals,
            receitasIds: attachedRecipes
        };

        if (planToEdit && planToEdit.id) {
            await set(ref(db, `planos/${user.uid}/${planToEdit.id}`), fullPlan);
            fullPlan.id = planToEdit.id;
        } else {
            const plansRef = ref(db, `planos/${user.uid}`);
            const newRef = push(plansRef);
            const planId = newRef.key!;
            
            await set(newRef, fullPlan);
            fullPlan.id = planId;
        }

        try {
            await syncPatientData(user, fullPlan, finalPatientId);
        } catch (syncError) {
            console.warn("Sync patient data failed:", syncError);
        }

        onNavigate('dashboard');
    } catch (error) {
      console.error("Erro ao salvar plano", error);
      alert(`Erro ao salvar plano: ${(error as any).message || 'Verifique as permissões ou a conexão.'}`);
    } finally {
      setSaving(false);
    }
  };

  const getFormulaLabel = (value: string) => FORMULAS_OPTIONS.find(o => o.value === value)?.label || value;

  if (isLoadingPatient) {
      return <div className="h-full flex items-center justify-center p-10"><Spinner /></div>;
  }

  return (
    <div className="pb-20">
      <div className="flex flex-col md:flex-row gap-8 items-start">
        
        <div className="w-full md:w-2/3">
            <div className="flex items-center mb-6">
                <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                    <i className="fas fa-arrow-left text-xl"></i>
                </button>
                <h1 className="text-3xl font-bold text-gray-800">
                    {planToEdit ? 'Editar Plano' : initialPatientId ? 'Novo Plano (Vinculado)' : 'Novo Plano Alimentar'}
                </h1>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
                <h2 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">Dados do Paciente</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Nome do Paciente</label>
                        <input 
                            type="text" 
                            value={patientName} 
                            onChange={e => setPatientName(e.target.value)} 
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
                            placeholder="Ex: João Silva"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Idade</label>
                         <input 
                            type="number" 
                            value={patientAge} 
                            onChange={e => setPatientAge(e.target.value)} 
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
                            placeholder="Ex: 30"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Observações Clínicas</label>
                    <textarea 
                        value={obs} 
                        onChange={e => setObs(e.target.value)} 
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
                        rows={3}
                        placeholder="Alergias, objetivos, restrições..."
                    />
                </div>
            </div>

            {/* ANEXAR RECEITAS */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
                <h2 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">Anexar Receitas</h2>
                {allRecipes.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">Sua biblioteca de receitas está vazia.</p>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-2">
                        {allRecipes.map(r => (
                            <div 
                                key={r.id} 
                                onClick={() => toggleRecipe(r.id!)}
                                className={`p-3 border rounded-xl cursor-pointer transition-all flex items-center justify-between ${attachedRecipes.includes(r.id!) ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : 'hover:bg-gray-50 border-gray-200'}`}
                            >
                                <span className={`text-sm font-medium ${attachedRecipes.includes(r.id!) ? 'text-blue-700' : 'text-gray-600'}`}>{r.titulo}</span>
                                {attachedRecipes.includes(r.id!) && <i className="fas fa-check-circle text-blue-500"></i>}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8 animate-fade-in">
                {/* ... (Cálculo Energético mantido igual) */}
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h2 className="text-xl font-semibold text-gray-700">Cálculo Energético</h2>
                </div>

                 <div className="mb-4">
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Fórmula Preditiva</label>
                    <select 
                        value={selectedFormula} 
                        onChange={(e) => setSelectedFormula(e.target.value as FormulaTMB)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none bg-white text-sm"
                    >
                        {FORMULAS_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                     <div>
                        <label className="block text-sm font-medium text-gray-600 mb-2">Sexo</label>
                        <div className="flex gap-2">
                            <label className={`flex-1 p-2 border rounded-lg cursor-pointer flex items-center justify-center transition-all ${gender === 'male' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'bg-white text-gray-500 hover:bg-gray-50'}`}>
                                <input type="radio" name="gender_plan" value="male" checked={gender === 'male'} onChange={() => setGender('male')} className="hidden" />
                                <i className="fas fa-mars mr-2"></i> Masc.
                            </label>
                            <label className={`flex-1 p-2 border rounded-lg cursor-pointer flex items-center justify-center transition-all ${gender === 'female' ? 'bg-pink-50 border-pink-500 text-pink-700 font-bold' : 'bg-white text-gray-500 hover:bg-gray-50'}`}>
                                <input type="radio" name="gender_plan" value="female" checked={gender === 'female'} onChange={() => setGender('female')} className="hidden" />
                                <i className="fas fa-venus mr-2"></i> Fem.
                            </label>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">Peso (kg)</label>
                            <input type="number" value={weight} onChange={(e) => setWeight(e.target.value === '' ? '' : Number(e.target.value))} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50" placeholder="Kg" />
                        </div>
                         <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">Altura (cm)</label>
                            <input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50" placeholder="Cm" />
                        </div>
                    </div>
                    
                    <div className="md:col-span-1">
                        <label className="block text-sm font-medium text-gray-600 mb-1">% Gordura</label>
                        <input type="number" value={bodyFat} onChange={(e) => setBodyFat(e.target.value === '' ? '' : Number(e.target.value))} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50" placeholder="Ex: 15" />
                    </div>

                    <div className="md:col-span-1">
                        <label className="block text-sm font-medium text-gray-600 mb-1">Nível de Atividade</label>
                        <select value={activityLevel} onChange={(e) => setActivityLevel(Number(e.target.value))} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                            <option value={1.2}>Sedentário (1.2)</option>
                            <option value={1.375}>Leve (1.375)</option>
                            <option value={1.55}>Moderado (1.55)</option>
                            <option value={1.725}>Intenso (1.725)</option>
                            <option value={1.9}>Muito Intenso (1.9)</option>
                        </select>
                    </div>
                </div>

                <button onClick={handleCalculate} className="w-full bg-teal-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-teal-700 transition duration-300 flex items-center justify-center shadow-sm mb-6">
                    <i className="fas fa-calculator mr-2"></i> Calcular TMB e GET
                </button>

                {calculatedGET > 0 && (
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <h3 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">Selecione a Meta:</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div onClick={() => handleSelectTarget(calculatedGET)} className={`cursor-pointer border rounded-lg p-3 transition-all text-center ${targetGET === calculatedGET && !customGETInput ? 'bg-teal-50 border-teal-500 ring-1 ring-teal-500' : 'bg-white hover:border-gray-400'}`}>
                                <div className="text-xs text-gray-500">Manutenção</div>
                                <div className="font-bold text-teal-700 text-lg">{calculatedGET.toFixed(0)}</div>
                            </div>
                            <div onClick={() => handleSelectTarget(calculatedGET * 0.85)} className={`cursor-pointer border rounded-lg p-3 transition-all text-center ${Math.abs(targetGET - (calculatedGET * 0.85)) < 1 && !customGETInput ? 'bg-red-50 border-red-500 ring-1 ring-red-500' : 'bg-white hover:border-gray-400'}`}>
                                <div className="text-xs text-gray-500">Déficit (-15%)</div>
                                <div className="font-bold text-red-600 text-lg">{(calculatedGET * 0.85).toFixed(0)}</div>
                            </div>
                            <div onClick={() => handleSelectTarget(calculatedGET * 1.15)} className={`cursor-pointer border rounded-lg p-3 transition-all text-center ${Math.abs(targetGET - (calculatedGET * 1.15)) < 1 && !customGETInput ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : 'bg-white hover:border-gray-400'}`}>
                                <div className="text-xs text-gray-500">Superávit (+15%)</div>
                                <div className="font-bold text-blue-600 text-lg">{(calculatedGET * 1.15).toFixed(0)}</div>
                            </div>
                        </div>
                        <div className="mt-4">
                             <input type="number" value={customGETInput} onChange={(e) => handleCustomTargetChange(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none text-center font-bold text-gray-700" placeholder="Digite as Kcal manualmente" />
                        </div>
                    </div>
                )}
            </div>

            <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Refeições</h2>
                {Object.keys(meals).map((mealId) => (
                    <MealSection 
                        key={mealId}
                        mealId={mealId}
                        refeicao={meals[mealId]}
                        onAddFoodRequest={openAddFoodModal}
                        onRemoveFood={handleRemoveFood}
                        onUpdateFood={handleUpdateFood}
                    />
                ))}
                
                <button 
                    onClick={() => {
                        const newId = `meal_${Date.now()}`;
                        setMeals(prev => ({
                            ...prev,
                            [newId]: {
                                nome: 'Nova Refeição',
                                itens: [],
                                totais: { kcal: 0, carboidratos: 0, proteinas: 0, lipidios: 0, fibras: 0, sodio: 0, calcio: 0, ferro: 0 }
                            }
                        }));
                    }}
                    className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-blue-500 hover:text-blue-600 transition-all font-semibold mb-8"
                >
                    <i className="fas fa-plus mr-2"></i> Adicionar Refeição Extra
                </button>
            </div>

        </div>

        <div className="w-full md:w-1/3">
            <div className="sticky top-6 space-y-6">
                <NutrientSummary 
                    totals={calculateDailyTotals()} 
                    targetKcal={targetGET}
                />
                
                <button 
                    onClick={handleSave}
                    disabled={saving}
                    className={`w-full bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-blue-700 transform hover:-translate-y-1 transition-all flex items-center justify-center ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                    {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i> Salvando...</> : <><i className="fas fa-save mr-2"></i> Salvar Plano</>}
                </button>
            </div>
        </div>

      </div>

      <FoodSearchModal 
        isOpen={isModalOpen} 
        onClose={() => {
            setIsModalOpen(false);
            setActiveMealIdForAdd(null);
        }} 
        onSelectFood={handleAddFood}
      />

    </div>
  );
};

export default NewPlan;
