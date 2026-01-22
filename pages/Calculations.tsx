
import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { calculateTMB, FormulaTMB, FORMULAS_OPTIONS } from '../services/formulas';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { PacienteCadastro, Calculos } from '../types';
import { savePatientCalculations } from '../services/patientService';

interface Props {
    onNavigate: (view: string) => void;
}

const Calculations: React.FC<Props> = ({ onNavigate }) => {
    const { user } = useAuth();
    
    // Inputs State
    const [gender, setGender] = useState<'male' | 'female'>('male');
    const [age, setAge] = useState<number | ''>('');
    const [weight, setWeight] = useState<number | ''>('');
    const [height, setHeight] = useState<number | ''>('');
    const [bodyFat, setBodyFat] = useState<number | ''>('');
    const [activityLevel, setActivityLevel] = useState<number>(1.2);
    const [selectedFormula, setSelectedFormula] = useState<FormulaTMB>('mifflin');
    
    // Calculation Result State
    const [results, setResults] = useState<{ tmb: number, get: number } | null>(null);

    // Patient Binding State
    const [patients, setPatients] = useState<PacienteCadastro[]>([]);
    const [selectedPatientId, setSelectedPatientId] = useState<string>('');
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);

    // Fetch Patients for Dropdown
    useEffect(() => {
        if (!user) return;
        const patientsRef = ref(db, `pacientes/${user.uid}`);
        
        const unsubscribe = onValue(patientsRef, (snapshot) => {
            const data: PacienteCadastro[] = [];
            if (snapshot.exists()) {
                snapshot.forEach((child) => {
                    data.push({ id: child.key!, ...child.val() });
                });
            }
            // Sort alphabetical
            data.sort((a, b) => a.nome.localeCompare(b.nome));
            setPatients(data);
        });

        return () => unsubscribe();
    }, [user]);

    const handlePatientSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const pId = e.target.value;
        setSelectedPatientId(pId);
        setSaveSuccess(false);

        if (pId) {
            const patient = patients.find(p => p.id === pId);
            if (patient) {
                if (patient.idade) setAge(patient.idade);
                if (patient.peso) setWeight(patient.peso);
                if (patient.altura) setHeight(patient.altura);
                if (patient.sexo) setGender(patient.sexo === 'Feminino' ? 'female' : 'male');
            }
        }
    };

    const handleCalculate = () => {
        if (!age || !weight || !height) {
            alert("Por favor, preencha Idade, Peso e Altura.");
            return;
        }

        // Validação específica para fórmulas de atletas
        if ((selectedFormula === 'cunningham' || selectedFormula === 'katch') && !bodyFat) {
            alert("Para usar as fórmulas Cunningham ou Katch-McArdle, o Percentual de Gordura é obrigatório.");
            return;
        }

        try {
            const tmb = calculateTMB(selectedFormula, {
                weight: Number(weight),
                height: Number(height),
                age: Number(age),
                gender,
                bodyFat: bodyFat === '' ? undefined : Number(bodyFat)
            });

            const get = tmb * activityLevel;
            setResults({ tmb, get });
            setSaveSuccess(false);

        } catch (error: any) {
            alert(error.message);
        }
    };

    const handleSaveToPatient = async () => {
        if (!user || !results) return;
        if (!selectedPatientId) {
            alert("Por favor, selecione um paciente para salvar os dados.");
            return;
        }

        setIsSaving(true);
        
        // Prepare inputs avoiding undefined values which Firebase rejects
        const inputsPayload: any = {
            peso: Number(weight),
            altura: Number(height),
            idade: Number(age),
            sexo: gender,
            formula: selectedFormula,
            fatorAtividade: activityLevel,
        };

        if (bodyFat !== '') {
            inputsPayload.percentualGordura = Number(bodyFat);
        }

        const calculosData: Calculos = {
            date: Date.now(),
            tmb: results.tmb,
            get: results.get,
            inputs: inputsPayload
        };

        try {
            await savePatientCalculations(user.uid, selectedPatientId, calculosData);
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (error) {
            console.error("Erro ao salvar:", error);
            alert("Erro ao salvar dados.");
        } finally {
            setIsSaving(false);
        }
    };

    // Distribuição sugerida para o gráfico
    const chartData = results ? [
        { name: 'Desjejum', value: results.get * 0.20 }, // 20%
        { name: 'Colação', value: results.get * 0.05 },  // 5%
        { name: 'Almoço', value: results.get * 0.30 },   // 30%
        { name: 'Lanche', value: results.get * 0.15 },   // 15%
        { name: 'Jantar', value: results.get * 0.25 },   // 25%
        { name: 'Ceia', value: results.get * 0.05 },     // 5%
    ] : [];

    const getFormulaLabel = (value: string) => FORMULAS_OPTIONS.find(o => o.value === value)?.label || value;

    return (
        <div className="p-4 md:p-8">
            <div className="flex items-center mb-6">
                <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                    <i className="fas fa-arrow-left text-xl"></i>
                </button>
                <h1 className="text-3xl font-bold text-gray-800">Calculadora Energética PRO</h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Form Section */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h2 className="text-xl font-semibold text-gray-700 mb-6 border-b pb-2">Dados do Paciente</h2>
                    
                    <div className="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Carregar Paciente (Opcional)</label>
                        <select 
                            value={selectedPatientId} 
                            onChange={handlePatientSelect}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                        >
                            <option value="">Preencher manualmente...</option>
                            {patients.map(p => (
                                <option key={p.id} value={p.id}>{p.nome}</option>
                            ))}
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Ao selecionar, os dados abaixo serão preenchidos automaticamente.</p>
                    </div>

                    <div className="space-y-4">
                        {/* Formula Selection */}
                         <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                            <label className="block text-sm font-bold text-blue-800 mb-2">
                                <i className="fas fa-calculator mr-1"></i> Fórmula Preditiva
                            </label>
                            <select 
                                value={selectedFormula} 
                                onChange={(e) => setSelectedFormula(e.target.value as FormulaTMB)}
                                className="w-full p-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-sm"
                            >
                                {FORMULAS_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                            {(selectedFormula === 'cunningham' || selectedFormula === 'katch') && (
                                <p className="text-xs text-blue-600 mt-2">
                                    <i className="fas fa-info-circle"></i> Estas fórmulas utilizam a Massa Livre de Gordura (LBM).
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-2">Sexo</label>
                            <div className="flex gap-4">
                                <label className={`flex-1 p-3 border rounded-lg cursor-pointer flex items-center justify-center transition-all ${gender === 'male' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'hover:bg-gray-50'}`}>
                                    <input 
                                        type="radio" 
                                        name="gender" 
                                        value="male" 
                                        checked={gender === 'male'} 
                                        onChange={() => setGender('male')}
                                        className="hidden" 
                                    />
                                    <i className="fas fa-mars mr-2"></i> Masculino
                                </label>
                                <label className={`flex-1 p-3 border rounded-lg cursor-pointer flex items-center justify-center transition-all ${gender === 'female' ? 'bg-pink-50 border-pink-500 text-pink-700 font-bold' : 'hover:bg-gray-50'}`}>
                                    <input 
                                        type="radio" 
                                        name="gender" 
                                        value="female" 
                                        checked={gender === 'female'} 
                                        onChange={() => setGender('female')}
                                        className="hidden" 
                                    />
                                    <i className="fas fa-venus mr-2"></i> Feminino
                                </label>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Idade (anos)</label>
                                <input 
                                    type="number" 
                                    value={age} 
                                    onChange={(e) => setAge(Number(e.target.value))} 
                                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
                                    placeholder="Ex: 30"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Altura (cm)</label>
                                <input 
                                    type="number" 
                                    value={height} 
                                    onChange={(e) => setHeight(Number(e.target.value))} 
                                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
                                    placeholder="Ex: 175"
                                />
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Peso (kg)</label>
                                <input 
                                    type="number" 
                                    value={weight} 
                                    onChange={(e) => setWeight(Number(e.target.value))} 
                                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
                                    placeholder="Ex: 70"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    % Gordura 
                                    <span className="text-xs text-gray-400 font-normal ml-1">(Opcional)</span>
                                </label>
                                <input 
                                    type="number" 
                                    value={bodyFat} 
                                    onChange={(e) => setBodyFat(e.target.value === '' ? '' : Number(e.target.value))} 
                                    className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${selectedFormula === 'cunningham' || selectedFormula === 'katch' ? 'bg-yellow-50 border-yellow-400' : 'bg-gray-50'}`}
                                    placeholder="Ex: 15"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">Nível de Atividade Física</label>
                            <select 
                                value={activityLevel} 
                                onChange={(e) => setActivityLevel(Number(e.target.value))}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                            >
                                <option value={1.2}>Sedentário (Pouco ou nenhum exercício)</option>
                                <option value={1.375}>Leve (Exercício leve 1-3 dias/semana)</option>
                                <option value={1.55}>Moderado (Exercício moderado 3-5 dias/semana)</option>
                                <option value={1.725}>Intenso (Exercício pesado 6-7 dias/semana)</option>
                                <option value={1.9}>Muito Intenso (Exercício pesado diário ou 2x dia)</option>
                            </select>
                        </div>

                        <button 
                            onClick={handleCalculate}
                            className="w-full mt-6 bg-teal-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-teal-700 transition duration-300 flex items-center justify-center shadow-md"
                        >
                            <i className="fas fa-calculator mr-2"></i> Calcular
                        </button>
                    </div>
                </div>

                {/* Results Section */}
                <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-blue-600 p-6 rounded-xl shadow-lg text-white relative overflow-hidden">
                            <div className="absolute top-0 right-0 bg-blue-700 px-2 py-1 rounded-bl text-[10px] font-bold opacity-75">
                                {getFormulaLabel(selectedFormula)}
                            </div>
                            <h3 className="text-sm uppercase font-bold opacity-80 mb-1">Taxa Metabólica Basal</h3>
                            <div className="text-3xl font-bold">
                                {results ? results.tmb.toFixed(0) : '--'} <span className="text-lg font-normal">kcal</span>
                            </div>
                            <p className="text-xs mt-2 opacity-70">Energia gasta em repouso</p>
                        </div>
                        <div className="bg-green-600 p-6 rounded-xl shadow-lg text-white relative overflow-hidden">
                            <h3 className="text-sm uppercase font-bold opacity-80 mb-1">GET Diário Estimado</h3>
                            <div className="text-3xl font-bold">
                                {results ? results.get.toFixed(0) : '--'} <span className="text-lg font-normal">kcal</span>
                            </div>
                            <p className="text-xs mt-2 opacity-70">Gasto Energético Total com atividade</p>
                        </div>
                    </div>

                    {/* Chart Card */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-80">
                        <h3 className="text-lg font-semibold text-gray-700 mb-4">Distribuição Sugerida (GET)</h3>
                        {results ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={chartData}
                                    margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" tick={{fontSize: 12}} />
                                    <YAxis unit="kcal" width={50} tick={{fontSize: 12}} />
                                    <Tooltip 
                                        cursor={{fill: 'transparent'}}
                                        formatter={(value: number) => [`${value.toFixed(0)} kcal`, 'Energia']}
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                    />
                                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill="#0d9488" />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-gray-400">
                                <i className="fas fa-chart-bar text-4xl mb-2 opacity-20"></i>
                                <p>Realize o cálculo para ver a distribuição</p>
                            </div>
                        )}
                    </div>

                    {/* Save to Patient Section - Only visible if results exist */}
                    {results && (
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 animate-fade-in">
                             <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                                <i className="fas fa-save text-blue-500 mr-2"></i> Salvar Dados no Paciente
                             </h3>
                             <div className="flex flex-col sm:flex-row gap-3">
                                <select 
                                    value={selectedPatientId}
                                    onChange={handlePatientSelect}
                                    className="flex-1 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                >
                                    <option value="">Selecione um Paciente...</option>
                                    {patients.map(p => (
                                        <option key={p.id} value={p.id}>{p.nome}</option>
                                    ))}
                                </select>
                                <button
                                    onClick={handleSaveToPatient}
                                    disabled={isSaving || !selectedPatientId}
                                    className={`px-6 py-2 rounded-lg font-bold text-white transition-all ${
                                        isSaving ? 'bg-gray-400 cursor-not-allowed' : 
                                        saveSuccess ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'
                                    }`}
                                >
                                    {isSaving ? <i className="fas fa-spinner fa-spin"></i> : 
                                     saveSuccess ? <><i className="fas fa-check mr-2"></i> Salvo!</> : 'Salvar'}
                                </button>
                             </div>
                             {patients.length === 0 && (
                                 <p className="text-xs text-red-400 mt-2">
                                     * Nenhum paciente cadastrado. Vá em "Pacientes" para cadastrar.
                                 </p>
                             )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Calculations;
