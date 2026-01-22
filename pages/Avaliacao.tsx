
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { PacienteCadastro, Avaliacao as AvaliacaoType, Perimetros, Dobras, Diametros } from '../types';
import Spinner from '../components/common/Spinner';
import { createAvaliacao, getAvaliacoesByPaciente, deleteAvaliacao, updateAvaliacao } from '../services/avaliacaoService';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
    onNavigate: (view: string) => void;
}

const TABS = {
    PERIMETROS: 'Perímetros',
    DOBRAS: 'Dobras Cutâneas',
    DIAMETROS: 'Diâmetros Ósseos',
    HISTORICO: 'Histórico & Gráficos'
};

const INITIAL_PERIMETROS: Perimetros = {
    pescoco: 0, ombro: 0, torax: 0, cintura: 0, abdomen: 0, quadril: 0,
    coxaDireita: 0, coxaEsquerda: 0, coxaProxDireita: 0, coxaProxEsquerda: 0,
    panturrilhaDireita: 0, panturrilhaEsquerda: 0,
    bracoRelaxadoDireito: 0, bracoRelaxadoEsquerdo: 0,
    bracoContraidoDireito: 0, bracoContraidoEsquerdo: 0,
    antebracoDireito: 0, antebracoEsquerdo: 0,
    punhoDireito: 0, punhoEsquerdo: 0
};

const INITIAL_DOBRAS: Dobras = {
    tricipital: 0, bicipital: 0, subescapular: 0, peitoral: 0,
    axilarMedia: 0, supraIliaca: 0, abdominal: 0, coxa: 0, panturrilha: 0
};

const INITIAL_DIAMETROS: Diametros = {
    punho: 0, femur: 0
};

const Avaliacao: React.FC<Props> = ({ onNavigate }) => {
    const { user } = useAuth();
    
    // UI State
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState(TABS.PERIMETROS);
    
    // Controla se estamos editando um registro existente
    const [editingId, setEditingId] = useState<string | null>(null);

    // Data State
    const [patients, setPatients] = useState<PacienteCadastro[]>([]);
    const [history, setHistory] = useState<AvaliacaoType[]>([]);

    // Form State
    const [selectedPatientId, setSelectedPatientId] = useState<string>('');
    const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [obs, setObs] = useState('');
    
    const [formPerimetros, setFormPerimetros] = useState<Perimetros>(INITIAL_PERIMETROS);
    const [formDobras, setFormDobras] = useState<Dobras>(INITIAL_DOBRAS);
    const [formDiametros, setFormDiametros] = useState<Diametros>(INITIAL_DIAMETROS);
    
    // Chart State
    const [chartMetricPath, setChartMetricPath] = useState<string>('perimetros.cintura');
    const [chartMetricLabel, setChartMetricLabel] = useState<string>('Cintura');

    // 1. Fetch Patients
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
            data.sort((a, b) => a.nome.localeCompare(b.nome));
            setPatients(data);
            setLoading(false);
        }, (err) => {
            console.error("Error fetching patients:", err);
            setError("Erro ao carregar pacientes. Verifique sua conexão.");
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    // 2. Load History when patient selected
    useEffect(() => {
        if (!user || !selectedPatientId) {
            setHistory([]);
            handleResetForm(false); // Reset form but keep patient selection if cleared
            return;
        }
        loadHistory();
        handleResetForm(false); // Reset form to "New Mode" when patient changes
    }, [user, selectedPatientId]);

    const loadHistory = async () => {
        if (!user || !selectedPatientId) return;
        try {
            const data = await getAvaliacoesByPaciente(user.uid, selectedPatientId);
            setHistory(data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleResetForm = (clearPatient = true) => {
        setEditingId(null);
        setDate(new Date().toISOString().split('T')[0]);
        setObs('');
        setFormPerimetros(INITIAL_PERIMETROS);
        setFormDobras(INITIAL_DOBRAS);
        setFormDiametros(INITIAL_DIAMETROS);
        if (clearPatient) setSelectedPatientId('');
    };

    const handleLoadAssessment = (assessment: AvaliacaoType) => {
        setEditingId(assessment.id!);
        // Ensure date is YYYY-MM-DD
        const isoDate = new Date(assessment.data).toISOString().split('T')[0];
        setDate(isoDate);
        setObs(assessment.observacoes || '');
        setFormPerimetros(assessment.perimetros);
        setFormDobras(assessment.dobras);
        setFormDiametros(assessment.diametros);
        
        // Go to first tab to show data
        setActiveTab(TABS.PERIMETROS);
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSave = async () => {
        if (!user) return;
        if (!selectedPatientId) {
            alert("Selecione um paciente primeiro.");
            return;
        }
        
        setSaving(true);
        setError(null);

        try {
            if (editingId) {
                // UPDATE MODE
                await updateAvaliacao(
                    editingId,
                    user.uid,
                    date,
                    obs,
                    formPerimetros,
                    formDobras,
                    formDiametros
                );
                setSuccessMessage("Avaliação atualizada com sucesso!");
            } else {
                // CREATE MODE
                await createAvaliacao(
                    user.uid,
                    selectedPatientId,
                    date,
                    obs,
                    formPerimetros,
                    formDobras,
                    formDiametros
                );
                setSuccessMessage("Nova avaliação salva com sucesso!");
                handleResetForm(false); // Only reset on create, usually keep editing if update
            }
            
            // Reload history to reflect changes
            await loadHistory();
            
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (err: any) {
            console.error(err);
            setError("Erro ao salvar: " + (err.message || "Erro desconhecido"));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!user) return;
        if (window.confirm("Tem certeza que deseja excluir esta avaliação?")) {
            try {
                // Now passing user.uid for correct path
                await deleteAvaliacao(user.uid, id);
                // If we deleted the one currently being edited, reset form
                if (editingId === id) {
                    handleResetForm(false);
                }
                await loadHistory();
            } catch (err) {
                alert("Erro ao excluir.");
            }
        }
    };

    // --- Helpers for inputs ---
    
    const handlePerimetroChange = (key: keyof Perimetros, val: string) => {
        setFormPerimetros(prev => ({ ...prev, [key]: val }));
    };
    const handleDobraChange = (key: keyof Dobras, val: string) => {
        setFormDobras(prev => ({ ...prev, [key]: val }));
    };
    const handleDiametroChange = (key: keyof Diametros, val: string) => {
        setFormDiametros(prev => ({ ...prev, [key]: val }));
    };

    const renderInput = (
        value: number, 
        onChange: (val: string) => void, 
        label: string, 
        unit: string
    ) => (
        <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-600 mb-1">{label} ({unit})</label>
            <input 
                type="number" 
                min="0" 
                step="0.1" 
                value={value || ''} 
                onChange={e => onChange(e.target.value)}
                className="w-full p-2 border rounded-lg focus:ring-1 focus:ring-purple-500 outline-none text-center bg-gray-50 focus:bg-white transition-colors"
                placeholder="0"
            />
        </div>
    );

    const renderBilateralInput = (
        valD: number, onChangeD: (v: string) => void,
        valE: number, onChangeE: (v: string) => void,
        label: string
    ) => (
        <div className="mb-4 border-b border-gray-100 pb-2">
            <label className="block text-sm font-bold text-gray-700 mb-2">{label} (cm)</label>
            <div className="flex gap-4">
                <div className="flex-1 relative">
                    <span className="absolute top-2 left-2 text-xs font-bold text-gray-400">D</span>
                    <input 
                        type="number" step="0.1" min="0"
                        value={valD || ''} onChange={e => onChangeD(e.target.value)}
                        className="w-full pl-6 p-2 border rounded focus:ring-1 focus:ring-purple-500 outline-none text-right"
                    />
                </div>
                <div className="flex-1 relative">
                    <span className="absolute top-2 left-2 text-xs font-bold text-gray-400">E</span>
                    <input 
                        type="number" step="0.1" min="0"
                        value={valE || ''} onChange={e => onChangeE(e.target.value)}
                        className="w-full pl-6 p-2 border rounded focus:ring-1 focus:ring-purple-500 outline-none text-right"
                    />
                </div>
            </div>
        </div>
    );

    // Prepare chart data
    const getChartData = () => {
        return history.map(item => {
            const [category, field] = chartMetricPath.split('.');
            let value = 0;
            if (category === 'perimetros') value = (item.perimetros as any)[field];
            if (category === 'dobras') value = (item.dobras as any)[field];
            if (category === 'diametros') value = (item.diametros as any)[field];

            return {
                date: new Date(item.data).toLocaleDateString(), // String completa para tooltip
                displayDate: new Date(item.data).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit' }), // String curta para eixo X
                value: value || 0
            };
        });
    };

    const renderChart = () => (
         <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 mb-8 w-full animate-fade-in">
            <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center justify-center">
                <i className="fas fa-chart-area mr-2 text-purple-600"></i> Gráfico de Evolução
            </h2>

            <div className="mb-6 max-w-md mx-auto">
                <select 
                    value={`${chartMetricPath}|${chartMetricLabel}`}
                    onChange={(e) => {
                        const [path, label] = e.target.value.split('|');
                        setChartMetricPath(path);
                        setChartMetricLabel(label);
                    }}
                    className="w-full p-3 border rounded-lg text-sm bg-gray-50 outline-none focus:ring-2 focus:ring-purple-500 text-center font-medium text-gray-700"
                >
                    <optgroup label="Perímetros">
                        <option value="perimetros.cintura|Cintura">Cintura</option>
                        <option value="perimetros.abdomen|Abdômen">Abdômen</option>
                        <option value="perimetros.quadril|Quadril">Quadril</option>
                        <option value="perimetros.torax|Tórax">Tórax</option>
                        <option value="perimetros.bracoRelaxadoDireito|Braço Relax. D">Braço Relax. D</option>
                        <option value="perimetros.coxaDireita|Coxa D">Coxa D</option>
                    </optgroup>
                    <optgroup label="Dobras Cutâneas">
                        <option value="dobras.tricipital|DC Tricipital">DC Tricipital</option>
                        <option value="dobras.abdominal|DC Abdominal">DC Abdominal</option>
                        <option value="dobras.supraIliaca|DC Supra-ilíaca">DC Supra-ilíaca</option>
                    </optgroup>
                </select>
            </div>

            {!selectedPatientId ? (
                <div className="h-60 flex items-center justify-center text-gray-400 text-sm bg-gray-50 rounded-lg">
                    Selecione um paciente.
                </div>
            ) : history.length < 2 ? (
                 <div className="h-60 flex items-center justify-center text-gray-400 text-sm px-4 text-center bg-gray-50 rounded-lg">
                    Insira pelo menos 2 avaliações para gerar o gráfico de evolução.
                </div>
            ) : (
                <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={getChartData()} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                            <defs>
                                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.6}/>
                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                            <XAxis 
                                dataKey="displayDate" 
                                tick={{fontSize: 12, fill: '#6B7280'}} 
                                axisLine={false} 
                                tickLine={false}
                                dy={10}
                            />
                            <YAxis 
                                tick={{fontSize: 12, fill: '#6B7280'}} 
                                domain={['auto', 'auto']} 
                                axisLine={false} 
                                tickLine={false}
                                dx={-10}
                            />
                            <Tooltip 
                                contentStyle={{ 
                                    borderRadius: '12px', 
                                    border: 'none', 
                                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                                    backgroundColor: 'rgba(255, 255, 255, 0.98)',
                                    padding: '12px'
                                }}
                                labelStyle={{ color: '#4B5563', fontSize: '14px', marginBottom: '4px', fontWeight: 'bold' }}
                                itemStyle={{ color: '#7c3aed', fontWeight: 'bold', fontSize: '14px' }}
                                formatter={(val: number) => [val, chartMetricLabel]}
                                labelFormatter={(label, payload) => {
                                    if(payload && payload.length > 0) {
                                        return payload[0].payload.date;
                                    }
                                    return label;
                                }}
                            />
                            <Area 
                                type="monotone" 
                                dataKey="value" 
                                stroke="#7c3aed" 
                                strokeWidth={4}
                                fillOpacity={1} 
                                fill="url(#colorValue)" 
                                activeDot={{r: 8, strokeWidth: 2, stroke: '#fff'}}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
         </div>
    );

    if (loading) return <Spinner />;

    return (
        <div className="p-4 md:p-8 pb-24">
             <div className="flex items-center mb-6">
                <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                    <i className="fas fa-arrow-left text-xl"></i>
                </button>
                <h1 className="text-3xl font-bold text-gray-800">Avaliação Nutricional</h1>
            </div>

            {error && (
                <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded shadow-sm">
                    <p className="font-bold">Erro</p>
                    <p>{error}</p>
                </div>
            )}
            {successMessage && (
                <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 mb-6 rounded shadow-sm animate-fade-in">
                    <p className="font-bold">Sucesso</p>
                    <p>{successMessage}</p>
                </div>
            )}

            {/* Configuração Inicial */}
            <div className={`max-w-6xl mx-auto bg-white p-6 rounded-xl shadow-sm border mb-6 transition-colors ${editingId ? 'border-orange-200 bg-orange-50' : 'border-gray-100'}`}>
                 {editingId && (
                     <div className="flex justify-between items-center mb-4 pb-4 border-b border-orange-200">
                         <div className="text-orange-800 font-bold flex items-center">
                             <i className="fas fa-edit mr-2"></i> Editando Avaliação
                         </div>
                         <button 
                            onClick={() => handleResetForm(false)}
                            className="text-xs bg-white border border-orange-300 text-orange-700 px-3 py-1 rounded hover:bg-orange-100"
                         >
                             Cancelar / Nova Avaliação
                         </button>
                     </div>
                 )}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Paciente</label>
                        <select 
                            value={selectedPatientId}
                            onChange={(e) => setSelectedPatientId(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                            disabled={!!editingId}
                        >
                            <option value="">Selecione um paciente...</option>
                            {patients.map(p => (
                                <option key={p.id} value={p.id}>{p.nome}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Data da Avaliação</label>
                        <input 
                            type="date" 
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                        />
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="max-w-6xl mx-auto">
                <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 pb-1">
                    {Object.values(TABS).map(tabName => (
                        <button
                            key={tabName}
                            onClick={() => setActiveTab(tabName)}
                            className={`px-4 py-2 rounded-t-lg font-medium transition-all ${
                                activeTab === tabName 
                                ? 'bg-purple-600 text-white shadow-md' 
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {tabName}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="w-full">
                    
                    {/* Perimetros */}
                    {activeTab === TABS.PERIMETROS && (
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 animate-fade-in">
                            <h2 className="text-xl font-bold text-purple-800 mb-6">Perímetros Corporais</h2>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
                                {renderInput(formPerimetros.pescoco, v => handlePerimetroChange('pescoco', v), 'Pescoço', 'cm')}
                                {renderInput(formPerimetros.ombro, v => handlePerimetroChange('ombro', v), 'Ombro', 'cm')}
                                {renderInput(formPerimetros.torax, v => handlePerimetroChange('torax', v), 'Tórax', 'cm')}
                                {renderInput(formPerimetros.cintura, v => handlePerimetroChange('cintura', v), 'Cintura', 'cm')}
                                {renderInput(formPerimetros.abdomen, v => handlePerimetroChange('abdomen', v), 'Abdômen', 'cm')}
                                {renderInput(formPerimetros.quadril, v => handlePerimetroChange('quadril', v), 'Quadril', 'cm')}
                            </div>
                            <h3 className="text-sm font-bold text-gray-500 uppercase mb-4 border-b pb-1">Membros (Direito / Esquerdo)</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                                {renderBilateralInput(formPerimetros.bracoRelaxadoDireito, v => handlePerimetroChange('bracoRelaxadoDireito', v), formPerimetros.bracoRelaxadoEsquerdo, v => handlePerimetroChange('bracoRelaxadoEsquerdo', v), 'Braço Relaxado')}
                                {renderBilateralInput(formPerimetros.bracoContraidoDireito, v => handlePerimetroChange('bracoContraidoDireito', v), formPerimetros.bracoContraidoEsquerdo, v => handlePerimetroChange('bracoContraidoEsquerdo', v), 'Braço Contraído')}
                                {renderBilateralInput(formPerimetros.antebracoDireito, v => handlePerimetroChange('antebracoDireito', v), formPerimetros.antebracoEsquerdo, v => handlePerimetroChange('antebracoEsquerdo', v), 'Antebraço')}
                                {renderBilateralInput(formPerimetros.punhoDireito, v => handlePerimetroChange('punhoDireito', v), formPerimetros.punhoEsquerdo, v => handlePerimetroChange('punhoEsquerdo', v), 'Punho')}
                                {renderBilateralInput(formPerimetros.coxaDireita, v => handlePerimetroChange('coxaDireita', v), formPerimetros.coxaEsquerda, v => handlePerimetroChange('coxaEsquerda', v), 'Coxa Medial')}
                                {renderBilateralInput(formPerimetros.coxaProxDireita, v => handlePerimetroChange('coxaProxDireita', v), formPerimetros.coxaProxEsquerda, v => handlePerimetroChange('coxaProxEsquerda', v), 'Coxa Proximal')}
                                {renderBilateralInput(formPerimetros.panturrilhaDireita, v => handlePerimetroChange('panturrilhaDireita', v), formPerimetros.panturrilhaEsquerda, v => handlePerimetroChange('panturrilhaEsquerda', v), 'Panturrilha')}
                            </div>
                        </div>
                    )}

                    {/* Dobras */}
                    {activeTab === TABS.DOBRAS && (
                         <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 animate-fade-in">
                            <h2 className="text-xl font-bold text-blue-800 mb-6">Dobras Cutâneas</h2>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                                {renderInput(formDobras.tricipital, v => handleDobraChange('tricipital', v), 'Tricipital', 'mm')}
                                {renderInput(formDobras.bicipital, v => handleDobraChange('bicipital', v), 'Bicipital', 'mm')}
                                {renderInput(formDobras.subescapular, v => handleDobraChange('subescapular', v), 'Subescapular', 'mm')}
                                {renderInput(formDobras.peitoral, v => handleDobraChange('peitoral', v), 'Peitoral', 'mm')}
                                {renderInput(formDobras.axilarMedia, v => handleDobraChange('axilarMedia', v), 'Axilar Média', 'mm')}
                                {renderInput(formDobras.supraIliaca, v => handleDobraChange('supraIliaca', v), 'Supra-ilíaca', 'mm')}
                                {renderInput(formDobras.abdominal, v => handleDobraChange('abdominal', v), 'Abdominal', 'mm')}
                                {renderInput(formDobras.coxa, v => handleDobraChange('coxa', v), 'Coxa', 'mm')}
                                {renderInput(formDobras.panturrilha, v => handleDobraChange('panturrilha', v), 'Panturrilha', 'mm')}
                            </div>
                         </div>
                    )}

                    {/* Diametros & Obs */}
                    {activeTab === TABS.DIAMETROS && (
                        <div className="space-y-6 animate-fade-in">
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                                <h2 className="text-xl font-bold text-teal-800 mb-6">Diâmetros Ósseos</h2>
                                <div className="grid grid-cols-2 gap-6">
                                    {renderInput(formDiametros.punho, v => handleDiametroChange('punho', v), 'Punho (Biestiloide)', 'cm')}
                                    {renderInput(formDiametros.femur, v => handleDiametroChange('femur', v), 'Fêmur (Biepicondilar)', 'cm')}
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                                <h2 className="text-xl font-bold text-gray-800 mb-4">Observações Gerais</h2>
                                <textarea 
                                    value={obs}
                                    onChange={e => setObs(e.target.value)}
                                    rows={4}
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    placeholder="Detalhes adicionais sobre a avaliação..."
                                />
                            </div>
                        </div>
                    )}

                    {/* Historico e Gráficos */}
                    {activeTab === TABS.HISTORICO && (
                        <div className="animate-fade-in">
                            {renderChart()}
                            
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                                <h2 className="text-xl font-bold text-gray-800 mb-6">Histórico de Avaliações</h2>
                                
                                {!selectedPatientId ? (
                                    <p className="text-gray-500 text-center py-10">Selecione um paciente.</p>
                                ) : history.length === 0 ? (
                                    <p className="text-gray-500 text-center py-10">Nenhuma avaliação encontrada.</p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead>
                                                <tr className="bg-gray-50 text-gray-600 border-b">
                                                    <th className="p-3">Data</th>
                                                    <th className="p-3">Resumo (Cintura/Abd/Quadril)</th>
                                                    <th className="p-3 text-right">Ações</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {[...history].reverse().map(item => (
                                                    <tr key={item.id} className={`border-b hover:bg-gray-50 transition ${editingId === item.id ? 'bg-orange-50 border-orange-200' : ''}`}>
                                                        <td className="p-3 font-medium text-gray-800">
                                                            {new Date(item.data).toLocaleDateString()}
                                                        </td>
                                                        <td className="p-3 text-gray-600">
                                                            {item.perimetros.cintura} / {item.perimetros.abdomen} / {item.perimetros.quadril} cm
                                                        </td>
                                                        <td className="p-3 text-right">
                                                            <div className="flex justify-end gap-2">
                                                                <button 
                                                                    onClick={() => handleLoadAssessment(item)}
                                                                    className="text-blue-600 hover:text-blue-800 font-bold text-xs bg-blue-50 px-2 py-1 rounded border border-blue-100 flex items-center"
                                                                    title="Visualizar / Editar"
                                                                >
                                                                    <i className="fas fa-eye mr-1"></i> Ver
                                                                </button>
                                                                <button 
                                                                    onClick={() => item.id && handleDelete(item.id)}
                                                                    className="text-red-500 hover:text-red-700 font-bold text-xs px-2 py-1 rounded hover:bg-red-50"
                                                                    title="Excluir"
                                                                >
                                                                    <i className="fas fa-trash"></i>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Save Button (Visible unless in History tab) */}
                    {activeTab !== TABS.HISTORICO && (
                        <div className="mt-8">
                            <button 
                                onClick={handleSave}
                                disabled={saving}
                                className={`w-full text-white font-bold py-4 rounded-xl shadow-lg transform hover:-translate-y-1 transition-all flex items-center justify-center text-lg ${saving ? 'opacity-70 cursor-not-allowed' : ''} ${editingId ? 'bg-orange-500 hover:bg-orange-600' : 'bg-purple-600 hover:bg-purple-700'}`}
                            >
                                {saving ? (
                                    <><i className="fas fa-spinner fa-spin mr-2"></i> Salvando...</>
                                ) : editingId ? (
                                    <><i className="fas fa-sync-alt mr-2"></i> Atualizar Avaliação</>
                                ) : (
                                    <><i className="fas fa-save mr-2"></i> Salvar Avaliação</>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Avaliacao;
