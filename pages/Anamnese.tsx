
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, onValue, push, set, remove } from 'firebase/database';
import { Anamnese as AnamneseType, AnamneseFile } from '../types';
import Spinner from '../components/common/Spinner';

interface Props {
  onNavigate: (view: string) => void;
}

// Componente Auxiliar: Seção Recolhível
const CollapsibleSection: React.FC<{
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, isOpen, onToggle, children }) => {
  return (
    <div className="mb-4 bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      <div 
        className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center cursor-pointer hover:bg-gray-100 transition-colors"
        onClick={onToggle}
      >
        <div>
            <h3 className="font-bold text-gray-700">{title}</h3>
            {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        <button 
            className="text-blue-600 text-sm font-medium hover:text-blue-800 flex items-center focus:outline-none"
        >
            {isOpen ? 'Ocultar' : 'Exibir'} 
            <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'} ml-2`}></i>
        </button>
      </div>
      {isOpen && (
        <div className="p-4 animate-fade-in">
            {children}
        </div>
      )}
    </div>
  );
};

const Anamnese: React.FC<Props> = ({ onNavigate }) => {
  const { user } = useAuth();
  
  // View States
  const [view, setView] = useState<'list' | 'form'>('list');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Data States
  const [anamneses, setAnamneses] = useState<AnamneseType[]>([]);
  const [currentAnamneseId, setCurrentAnamneseId] = useState<string | null>(null);
  
  // Form Field States
  const [pacienteNome, setPacienteNome] = useState('');
  const [motivo, setMotivo] = useState('');
  const [habitosVida, setHabitosVida] = useState('');
  const [patologias, setPatologias] = useState('');
  const [avaliacaoClinica, setAvaliacaoClinica] = useState('');
  const [sintomas, setSintomas] = useState('');
  const [rastreamentoMetabolico, setRastreamentoMetabolico] = useState('');
  const [habitosAlimentares, setHabitosAlimentares] = useState('');
  const [anexos, setAnexos] = useState<AnamneseFile[]>([]);

  // Accordion States
  const [openSections, setOpenSections] = useState<{ [key: string]: boolean }>({});

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Load Data
  useEffect(() => {
    if (!user) return;
    const anamneseRef = ref(db, `anamneses/${user.uid}`);
    
    const unsubscribe = onValue(anamneseRef, (snapshot) => {
      const data: AnamneseType[] = [];
      if (snapshot.exists()) {
        snapshot.forEach((child) => {
          data.push({ id: child.key!, ...child.val() });
        });
      }
      // Ordenar por data (mais recente primeiro)
      data.sort((a, b) => b.data - a.data);
      setAnamneses(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleNewAnamnese = () => {
    setCurrentAnamneseId(null);
    resetForm();
    setView('form');
    // Reset accordions to collapsed by default except maybe first one? Or all collapsed as per standard
    setOpenSections({}); 
  };

  const handleEditAnamnese = (anamnese: AnamneseType) => {
    setCurrentAnamneseId(anamnese.id!);
    setPacienteNome(anamnese.pacienteNome);
    setMotivo(anamnese.motivo);
    setHabitosVida(anamnese.habitosVida || '');
    setPatologias(anamnese.patologias || '');
    setAvaliacaoClinica(anamnese.avaliacaoClinica || '');
    setSintomas(anamnese.sintomas || '');
    setRastreamentoMetabolico(anamnese.rastreamentoMetabolico || '');
    setHabitosAlimentares(anamnese.habitosAlimentares || '');
    setAnexos(anamnese.anexos || []);
    
    setView('form');
    // Open all sections when editing to see data easily
    setOpenSections({
        'habitosVida': true,
        'patologias': true,
        'avaliacao': true,
        'sintomas': true,
        'rastreamento': true,
        'habitosAlimentares': true,
        'anexos': true
    });
  };

  const handleDeleteAnamnese = async (id: string) => {
    if (!user || !window.confirm("Tem certeza que deseja excluir esta anamnese?")) return;
    try {
        await remove(ref(db, `anamneses/${user.uid}/${id}`));
    } catch (error) {
        alert("Erro ao excluir.");
    }
  };

  const resetForm = () => {
    setPacienteNome('');
    setMotivo('');
    setHabitosVida('');
    setPatologias('');
    setAvaliacaoClinica('');
    setSintomas('');
    setRastreamentoMetabolico('');
    setHabitosAlimentares('');
    setAnexos([]);
  };

  // File Upload Handler (Base64)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      const file = files[0];
      // 8MB Limit Check
      if (file.size > 8 * 1024 * 1024) {
          alert("O arquivo excede o limite de 8MB.");
          return;
      }

      const reader = new FileReader();
      reader.onload = (loadEvent) => {
          const base64 = loadEvent.target?.result as string;
          setAnexos(prev => [...prev, {
              name: file.name,
              type: file.type,
              data: base64
          }]);
      };
      reader.readAsDataURL(file);
      
      // Reset input
      e.target.value = '';
  };

  const removeAnexo = (index: number) => {
      setAnexos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!user) return;
    if (!pacienteNome.trim()) {
        alert("O nome do paciente é obrigatório.");
        return;
    }
    if (!motivo.trim()) {
        alert("O campo 'Motivo, observações e objetivos' é obrigatório.");
        return;
    }

    setSaving(true);

    const anamneseData: AnamneseType = {
        userId: user.uid,
        pacienteNome,
        data: Date.now(),
        motivo,
        habitosVida,
        patologias,
        avaliacaoClinica,
        sintomas,
        rastreamentoMetabolico,
        habitosAlimentares,
        anexos
    };

    try {
        if (currentAnamneseId) {
            await set(ref(db, `anamneses/${user.uid}/${currentAnamneseId}`), anamneseData);
        } else {
            await push(ref(db, `anamneses/${user.uid}`), anamneseData);
        }
        setView('list');
    } catch (error) {
        console.error(error);
        alert("Erro ao salvar anamnese. Verifique sua conexão.");
    } finally {
        setSaving(false);
    }
  };

  // --- RENDER: LIST VIEW ---
  if (view === 'list') {
    return (
      <div className="p-4 md:p-8">
        <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
                 <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                    <i className="fas fa-arrow-left text-xl"></i>
                </button>
                <h1 className="text-3xl font-bold text-gray-800">Anamneses</h1>
            </div>
            <button 
                onClick={handleNewAnamnese} 
                className="bg-purple-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-purple-700 transition duration-300 flex items-center"
            >
                <i className="fas fa-plus mr-2"></i> Nova Anamnese
            </button>
        </div>

        {loading ? <Spinner /> : (
            <div className="bg-white p-6 rounded-lg shadow-md">
                {anamneses.length === 0 ? (
                    <div className="text-center py-10">
                        <i className="fas fa-clipboard-list text-4xl text-gray-300 mb-3"></i>
                        <p className="text-gray-500">Nenhuma anamnese registrada.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b bg-gray-50">
                                    <th className="p-3">Paciente</th>
                                    <th className="p-3">Data</th>
                                    <th className="p-3">Motivo Principal</th>
                                    <th className="p-3 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {anamneses.map(item => (
                                    <tr key={item.id} className="border-b hover:bg-gray-50 transition-colors">
                                        <td className="p-3 font-medium text-gray-800">{item.pacienteNome}</td>
                                        <td className="p-3 text-gray-600">{new Date(item.data).toLocaleDateString()}</td>
                                        <td className="p-3 text-gray-600 truncate max-w-xs">{item.motivo}</td>
                                        <td className="p-3 text-right space-x-2">
                                            <button 
                                                onClick={() => handleEditAnamnese(item)} 
                                                className="text-green-600 hover:text-green-800 p-2 rounded hover:bg-green-50" 
                                                title="Editar"
                                            >
                                                <i className="fas fa-edit"></i>
                                            </button>
                                            <button 
                                                onClick={() => handleDeleteAnamnese(item.id!)} 
                                                className="text-red-600 hover:text-red-800 p-2 rounded hover:bg-red-50"
                                                title="Excluir"
                                            >
                                                <i className="fas fa-trash"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        )}
      </div>
    );
  }

  // --- RENDER: FORM VIEW ---
  return (
    <div className="p-4 md:p-8 pb-20">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
             <button onClick={() => setView('list')} className="text-gray-500 hover:text-gray-700 flex items-center">
                <i className="fas fa-arrow-left mr-2"></i> Voltar para Lista
            </button>
            <h1 className="text-2xl font-bold text-gray-800">
                {currentAnamneseId ? 'Editar Anamnese' : 'Nova Anamnese'}
            </h1>
        </div>

        {/* Identificação do Paciente */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6">
            <label className="block text-sm font-bold text-gray-700 mb-2">Nome do Paciente <span className="text-red-500">*</span></label>
            <input 
                type="text" 
                value={pacienteNome}
                onChange={(e) => setPacienteNome(e.target.value)}
                placeholder="Nome completo"
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
            />
        </div>

        {/* 1. Motivo (Obrigatório) */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6">
             <label className="block text-sm font-bold text-gray-700 mb-2">Motivo, observações gerais e objetivos <span className="text-red-500">*</span></label>
             <textarea 
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Descreva objetivo, queixas, histórico..."
                rows={5}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
             ></textarea>
        </div>

        {/* 2. Hábitos de vida */}
        <CollapsibleSection 
            title="2. Hábitos de vida" 
            isOpen={openSections['habitosVida']} 
            onToggle={() => toggleSection('habitosVida')}
        >
            <textarea 
                value={habitosVida}
                onChange={(e) => setHabitosVida(e.target.value)}
                rows={4}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                placeholder="Sono, atividade física, fumo, álcool, rotina..."
            />
        </CollapsibleSection>

        {/* 3. Patologias */}
        <CollapsibleSection 
            title="3. Patologias" 
            isOpen={openSections['patologias']} 
            onToggle={() => toggleSection('patologias')}
        >
             <textarea 
                value={patologias}
                onChange={(e) => setPatologias(e.target.value)}
                rows={4}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                placeholder="Doenças diagnosticadas, medicações em uso, histórico familiar..."
            />
        </CollapsibleSection>

        {/* 4. Avaliação clínica */}
        <CollapsibleSection 
            title="4. Avaliação clínica" 
            isOpen={openSections['avaliacao']} 
            onToggle={() => toggleSection('avaliacao')}
        >
             <textarea 
                value={avaliacaoClinica}
                onChange={(e) => setAvaliacaoClinica(e.target.value)}
                rows={4}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                placeholder="Sinais clínicos (pele, unhas, cabelos), funcionamento intestinal..."
            />
        </CollapsibleSection>

        {/* 5. Sintomas */}
        <CollapsibleSection 
            title="5. Sintomas" 
            subtitle="(análise de nutrientes e teia de inter-relações metabólica)"
            isOpen={openSections['sintomas']} 
            onToggle={() => toggleSection('sintomas')}
        >
             <textarea 
                value={sintomas}
                onChange={(e) => setSintomas(e.target.value)}
                rows={4}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                placeholder="Dores de cabeça, fadiga, digestão, humor..."
            />
        </CollapsibleSection>

        {/* 6. Rastreamento metabólico */}
        <CollapsibleSection 
            title="6. Rastreamento metabólico" 
            isOpen={openSections['rastreamento']} 
            onToggle={() => toggleSection('rastreamento')}
        >
             <textarea 
                value={rastreamentoMetabolico}
                onChange={(e) => setRastreamentoMetabolico(e.target.value)}
                rows={4}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                placeholder="Pontuação de rastreamento ou notas específicas..."
            />
        </CollapsibleSection>

        {/* 7. Hábitos alimentares */}
        <CollapsibleSection 
            title="7. Hábitos alimentares" 
            isOpen={openSections['habitosAlimentares']} 
            onToggle={() => toggleSection('habitosAlimentares')}
        >
             <textarea 
                value={habitosAlimentares}
                onChange={(e) => setHabitosAlimentares(e.target.value)}
                rows={4}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                placeholder="Recordatório 24h, preferências, aversões, alergias alimentares..."
            />
        </CollapsibleSection>

        {/* 8. Anexos */}
        <CollapsibleSection 
            title="8. Anexos" 
            isOpen={openSections['anexos']} 
            onToggle={() => toggleSection('anexos')}
        >
             <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center bg-gray-50">
                <input 
                    type="file" 
                    id="fileUpload"
                    onChange={handleFileUpload}
                    className="hidden"
                    accept="image/*,.pdf,.doc,.docx"
                />
                <label htmlFor="fileUpload" className="cursor-pointer">
                    <i className="fas fa-cloud-upload-alt text-3xl text-gray-400 mb-2"></i>
                    <p className="text-sm text-gray-600 font-medium">Clique para enviar exames ou fotos</p>
                    <p className="text-xs text-gray-400 mt-1">(Máx 8MB)</p>
                </label>
             </div>

             {anexos.length > 0 && (
                 <div className="mt-4 space-y-2">
                     {anexos.map((anexo, idx) => (
                         <div key={idx} className="flex items-center justify-between bg-white p-3 rounded border shadow-sm">
                             <div className="flex items-center overflow-hidden">
                                 <i className="fas fa-paperclip text-gray-400 mr-3"></i>
                                 <span className="text-sm text-gray-700 truncate">{anexo.name}</span>
                             </div>
                             <div className="flex items-center">
                                 <a 
                                    href={anexo.data} 
                                    download={anexo.name}
                                    className="text-blue-600 hover:text-blue-800 text-sm mr-3"
                                 >
                                     Baixar
                                 </a>
                                 <button 
                                    onClick={() => removeAnexo(idx)}
                                    className="text-red-500 hover:text-red-700"
                                 >
                                     <i className="fas fa-times"></i>
                                 </button>
                             </div>
                         </div>
                     ))}
                 </div>
             )}
        </CollapsibleSection>

        {/* Botão Salvar */}
        <div className="flex justify-end mt-6">
            <button 
                onClick={handleSave}
                disabled={saving}
                className={`bg-purple-600 text-white text-lg font-bold py-3 px-8 rounded-xl shadow-lg hover:bg-purple-700 transform hover:-translate-y-1 transition-all flex items-center ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i> Salvando...</> : <><i className="fas fa-save mr-2"></i> Salvar Anamnese</>}
            </button>
        </div>

      </div>
    </div>
  );
};

export default Anamnese;