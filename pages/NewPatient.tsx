
import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, push } from 'firebase/database';
import { PacienteCadastro } from '../types';

interface Props {
  onNavigate: (view: string) => void;
}

const NewPatient: React.FC<Props> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  const [nome, setNome] = useState('');
  const [idade, setIdade] = useState('');
  const [sexo, setSexo] = useState<'Masculino' | 'Feminino'>('Masculino');
  const [peso, setPeso] = useState('');
  const [altura, setAltura] = useState('');
  const [objetivo, setObjetivo] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!nome || !idade || !peso || !altura) {
        alert("Preencha todos os campos obrigatórios.");
        return;
    }

    setSaving(true);

    const novoPaciente: PacienteCadastro = {
        nome,
        idade: Number(idade),
        sexo,
        peso: Number(peso),
        altura: Number(altura),
        objetivo,
        whatsapp: whatsapp.replace(/\D/g, ''),
        criadoEm: Date.now()
    };

    try {
        const patientsRef = ref(db, `pacientes/${user.uid}`);
        await push(patientsRef, novoPaciente);
        onNavigate('patients');
    } catch (error) {
        console.error(error);
        alert("Erro ao salvar paciente.");
    } finally {
        setSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
            <div className="flex items-center mb-6">
                <button onClick={() => onNavigate('patients')} className="mr-4 text-gray-500 hover:text-gray-700">
                    <i className="fas fa-arrow-left text-xl"></i>
                </button>
                <h1 className="text-3xl font-bold text-gray-800">Novo Paciente</h1>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-100">
                <form onSubmit={handleSubmit} className="space-y-6">
                    
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Nome Completo <span className="text-red-500">*</span></label>
                        <input 
                            type="text" 
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-rose-500 outline-none bg-gray-50"
                            placeholder="Ex: Maria Silva"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Idade (anos) <span className="text-red-500">*</span></label>
                            <input 
                                type="number" 
                                value={idade}
                                onChange={(e) => setIdade(e.target.value)}
                                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-rose-500 outline-none bg-gray-50"
                                placeholder="Ex: 30"
                                required
                            />
                        </div>
                        <div>
                             <label className="block text-sm font-bold text-gray-700 mb-2">WhatsApp (com DDD)</label>
                             <input 
                                type="text" 
                                value={whatsapp}
                                onChange={(e) => setWhatsapp(e.target.value)}
                                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-rose-500 outline-none bg-gray-50"
                                placeholder="Ex: 11988887777"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                             <label className="block text-sm font-bold text-gray-700 mb-2">Sexo <span className="text-red-500">*</span></label>
                             <div className="flex gap-4">
                                <label className={`flex-1 p-3 border rounded-lg cursor-pointer flex items-center justify-center transition-all ${sexo === 'Masculino' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'hover:bg-gray-50'}`}>
                                    <input 
                                        type="radio" 
                                        name="sexo" 
                                        value="Masculino" 
                                        checked={sexo === 'Masculino'} 
                                        onChange={() => setSexo('Masculino')}
                                        className="hidden" 
                                    />
                                    <i className="fas fa-mars mr-2"></i> Masculino
                                </label>
                                <label className={`flex-1 p-3 border rounded-lg cursor-pointer flex items-center justify-center transition-all ${sexo === 'Feminino' ? 'bg-pink-50 border-pink-500 text-pink-700 font-bold' : 'hover:bg-gray-50'}`}>
                                    <input 
                                        type="radio" 
                                        name="sexo" 
                                        value="Feminino" 
                                        checked={sexo === 'Feminino'} 
                                        onChange={() => setSexo('Feminino')}
                                        className="hidden" 
                                    />
                                    <i className="fas fa-venus mr-2"></i> Feminino
                                </label>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Peso (kg) <span className="text-red-500">*</span></label>
                                <input 
                                    type="number" 
                                    value={peso}
                                    onChange={(e) => setPeso(e.target.value)}
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-rose-500 outline-none bg-gray-50"
                                    placeholder="70"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Altura (cm) <span className="text-red-500">*</span></label>
                                <input 
                                    type="number" 
                                    value={altura}
                                    onChange={(e) => setAltura(e.target.value)}
                                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-rose-500 outline-none bg-gray-50"
                                    placeholder="170"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Objetivo Principal</label>
                        <textarea 
                            value={objetivo}
                            onChange={(e) => setObjetivo(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-rose-500 outline-none bg-gray-50"
                            placeholder="Ex: Hipertrofia, emagrecimento, reeducação alimentar..."
                            rows={3}
                        />
                    </div>

                    <div className="flex justify-end pt-4">
                        <button 
                            type="submit"
                            disabled={saving}
                            className={`bg-rose-600 text-white text-lg font-bold py-3 px-8 rounded-xl shadow-lg hover:bg-rose-700 transform hover:-translate-y-1 transition-all flex items-center ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                            {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i> Salvando...</> : <><i className="fas fa-save mr-2"></i> Salvar Paciente</>}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    </div>
  );
};

export default NewPatient;
