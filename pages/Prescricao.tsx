
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { PacienteCadastro, PrescricaoItem, Prescricao as PrescricaoType } from '../types';
import Spinner from '../components/common/Spinner';
import { savePrescricao, getPrescricoesByPaciente, deletePrescricao } from '../services/prescricaoService';
import jsPDF from 'jspdf';

interface Props {
    onNavigate: (view: string) => void;
}

const Prescricao: React.FC<Props> = ({ onNavigate }) => {
    const { user } = useAuth();
    
    // UI State
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [error, setError] = useState<string | null>(null);

    // Data State
    const [patients, setPatients] = useState<PacienteCadastro[]>([]);
    const [history, setHistory] = useState<PrescricaoType[]>([]);

    // Form State
    const [selectedPatientId, setSelectedPatientId] = useState<string>('');
    const [items, setItems] = useState<PrescricaoItem[]>([
        { id: '1', nome: '', dosagem: '', unidade: 'mg', instrucoes: '' }
    ]);

    // Load Patients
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
            setError("Erro ao carregar pacientes.");
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    // Load History
    useEffect(() => {
        // SECURITY GUARD: Não tente carregar se o usuário ou paciente não estiverem definidos
        if (!user || !selectedPatientId) {
            setHistory([]);
            return;
        }
        loadHistory();
    }, [user, selectedPatientId]);

    const loadHistory = async () => {
        if (!user || !selectedPatientId) return;
        try {
            const data = await getPrescricoesByPaciente(user.uid, selectedPatientId);
            setHistory(data);
        } catch (err) {
            console.error("Erro no loadHistory:", err);
            // Não exibir alerta visual aqui para não poluir a UI caso seja um erro transitório
        }
    };

    // Item Management
    const addItem = () => {
        setItems([...items, { id: Date.now().toString(), nome: '', dosagem: '', unidade: 'mg', instrucoes: '' }]);
    };

    const removeItem = (id: string) => {
        if (items.length === 1) return;
        setItems(items.filter(item => item.id !== id));
    };

    const updateItem = (id: string, field: keyof PrescricaoItem, value: string) => {
        setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
    };

    // Actions
    const handleSaveAndGeneratePDF = async () => {
        if (!user || !selectedPatientId) {
            alert("Selecione um paciente.");
            return;
        }

        // Validate items
        const validItems = items.filter(i => i.nome.trim() !== '');
        if (validItems.length === 0) {
            alert("Adicione pelo menos um medicamento ou suplemento.");
            return;
        }

        setSaving(true);
        const patientName = patients.find(p => p.id === selectedPatientId)?.nome || 'Paciente';

        try {
            // 1. Save to Firebase
            await savePrescricao(user.uid, selectedPatientId, patientName, validItems);
            
            // 2. Generate PDF
            generatePDF(patientName, validItems);

            setSuccessMessage("Prescrição salva e PDF gerado!");
            await loadHistory();
            
            // Reset form (keep patient selected)
            setItems([{ id: Date.now().toString(), nome: '', dosagem: '', unidade: 'mg', instrucoes: '' }]);
            setTimeout(() => setSuccessMessage(''), 3000);

        } catch (err: any) {
            console.error("Erro ao salvar:", err);
            setError(`Erro ao salvar prescrição: ${err.message || 'Erro desconhecido'}`);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!user) return;
        if (window.confirm("Excluir esta prescrição do histórico?")) {
            try {
                // Now passing user.uid as required by the new service structure
                await deletePrescricao(user.uid, id);
                await loadHistory();
            } catch (err) {
                console.error("Erro ao excluir:", err);
                alert("Erro ao excluir.");
            }
        }
    };

    const generatePDF = (patientName: string, prescItems: PrescricaoItem[]) => {
        const doc = new jsPDF();
        
        // Header
        doc.setFillColor(13, 148, 136); // Teal-600
        doc.rect(0, 0, 210, 30, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text('Prescrição Nutricional', 105, 18, { align: 'center' });

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`DietWorld PRO`, 10, 40);
        doc.text(`Data: ${new Date().toLocaleDateString()}`, 190, 40, { align: 'right' });

        // Patient Info
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(`Paciente: ${patientName}`, 10, 50);
        
        doc.setLineWidth(0.5);
        doc.line(10, 55, 200, 55);

        // Items
        let yPos = 70;
        
        prescItems.forEach((item, index) => {
            // Check page break
            if (yPos > 250) {
                doc.addPage();
                yPos = 20;
            }

            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text(`${index + 1}. ${item.nome}`, 15, yPos);
            
            doc.setFont('helvetica', 'normal');
            doc.text(`${item.dosagem} ${item.unidade}`, 150, yPos, { align: 'right' });
            
            yPos += 7;

            if (item.instrucoes) {
                doc.setFontSize(10);
                doc.setTextColor(80, 80, 80);
                const splitInst = doc.splitTextToSize(`Modo de uso: ${item.instrucoes}`, 170);
                doc.text(splitInst, 20, yPos);
                yPos += (splitInst.length * 5) + 5;
            } else {
                yPos += 5;
            }

            // Separator for clarity
            doc.setDrawColor(220, 220, 220);
            doc.line(15, yPos, 195, yPos);
            yPos += 10;
            doc.setTextColor(0, 0, 0);
        });

        // Footer / Signature
        const pageHeight = doc.internal.pageSize.height;
        doc.setLineWidth(0.5);
        doc.setDrawColor(0, 0, 0);
        doc.line(60, pageHeight - 40, 150, pageHeight - 40);
        doc.setFontSize(10);
        doc.text('Assinatura / Carimbo do Profissional', 105, pageHeight - 35, { align: 'center' });

        doc.save(`prescricao-${patientName.replace(/\s+/g, '_')}.pdf`);
    };

    const handlePrintHistory = (presc: PrescricaoType) => {
        generatePDF(presc.pacienteNome, presc.itens);
    };

    if (loading) return <Spinner />;

    return (
        <div className="p-4 md:p-8 pb-24">
             <div className="flex items-center mb-6">
                <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                    <i className="fas fa-arrow-left text-xl"></i>
                </button>
                <h1 className="text-3xl font-bold text-gray-800">Prescrição</h1>
            </div>

            {error && (
                <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded shadow-sm">
                    <p>{error}</p>
                </div>
            )}
            {successMessage && (
                <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 mb-6 rounded shadow-sm animate-fade-in">
                    <p>{successMessage}</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* FORM AREA */}
                <div className="lg:col-span-2 space-y-6">
                    
                    {/* Patient Select */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Selecione o Paciente</label>
                        <select 
                            value={selectedPatientId}
                            onChange={(e) => setSelectedPatientId(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none bg-white"
                        >
                            <option value="">Selecione...</option>
                            {patients.map(p => (
                                <option key={p.id} value={p.id}>{p.nome}</option>
                            ))}
                        </select>
                    </div>

                    {/* Prescription Items */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <div className="flex justify-between items-center mb-4 border-b pb-2">
                             <h2 className="text-xl font-bold text-teal-800">Itens da Prescrição</h2>
                             <span className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded">Medicamentos ou Suplementos</span>
                        </div>
                        
                        {items.map((item, index) => (
                            <div key={item.id} className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200 relative animate-fade-in">
                                <div className="absolute top-2 right-2 text-xs font-bold text-gray-400">#{index + 1}</div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-bold text-gray-600 mb-1">Nome do Medicamento/Suplemento</label>
                                        <input 
                                            type="text" 
                                            value={item.nome}
                                            onChange={(e) => updateItem(item.id, 'nome', e.target.value)}
                                            placeholder="Ex: Vitamina C, Omega 3..."
                                            className="w-full p-2 border rounded focus:ring-1 focus:ring-teal-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-600 mb-1">Dosagem</label>
                                        <input 
                                            type="text" 
                                            value={item.dosagem}
                                            onChange={(e) => updateItem(item.id, 'dosagem', e.target.value)}
                                            placeholder="Ex: 500"
                                            className="w-full p-2 border rounded focus:ring-1 focus:ring-teal-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-600 mb-1">Unidade</label>
                                        <select 
                                            value={item.unidade}
                                            onChange={(e) => updateItem(item.id, 'unidade', e.target.value as any)}
                                            className="w-full p-2 border rounded focus:ring-1 focus:ring-teal-500 outline-none bg-white"
                                        >
                                            <option value="mg">mg (Miligramas)</option>
                                            <option value="g">g (Gramas)</option>
                                            <option value="mcg">mcg (Microgramas)</option>
                                            <option value="UI">UI (Unid. Internacional)</option>
                                            <option value="ml">ml (Mililitros)</option>
                                            <option value="gotas">Gotas</option>
                                            <option value="cp">Comprimido(s)</option>
                                        </select>
                                    </div>
                                </div>
                                
                                <div className="mb-3">
                                    <label className="block text-xs font-bold text-gray-600 mb-1">Instruções de Uso (Opcional)</label>
                                    <textarea 
                                        value={item.instrucoes}
                                        onChange={(e) => updateItem(item.id, 'instrucoes', e.target.value)}
                                        placeholder="Ex: Tomar 1 cápsula após o almoço..."
                                        rows={2}
                                        className="w-full p-2 border rounded focus:ring-1 focus:ring-teal-500 outline-none"
                                    />
                                </div>

                                <div className="flex justify-end">
                                    <button 
                                        onClick={() => removeItem(item.id)}
                                        className="text-red-500 text-xs font-bold hover:text-red-700 flex items-center bg-white px-2 py-1 rounded border border-red-100"
                                        disabled={items.length === 1}
                                    >
                                        <i className="fas fa-trash mr-1"></i> Remover Item
                                    </button>
                                </div>
                            </div>
                        ))}

                        <button 
                            onClick={addItem}
                            className="w-full py-2 border-2 border-dashed border-teal-200 text-teal-600 font-bold rounded-lg hover:bg-teal-50 transition-colors"
                        >
                            <i className="fas fa-plus mr-2"></i> Adicionar Outro Item
                        </button>
                    </div>

                    <button 
                        onClick={handleSaveAndGeneratePDF}
                        disabled={saving}
                        className={`w-full bg-teal-600 text-white font-bold py-4 rounded-xl shadow-lg transform hover:-translate-y-1 transition-all flex items-center justify-center text-lg ${saving ? 'opacity-70 cursor-not-allowed' : 'hover:bg-teal-700'}`}
                    >
                        {saving ? (
                            <><i className="fas fa-spinner fa-spin mr-2"></i> Processando...</>
                        ) : (
                            <><i className="fas fa-file-pdf mr-2"></i> Salvar Prescrição & Gerar PDF</>
                        )}
                    </button>

                </div>

                {/* HISTORY SIDEBAR */}
                <div className="lg:col-span-1">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 sticky top-6">
                        <h3 className="font-bold text-gray-800 text-lg mb-4 flex items-center">
                            <i className="fas fa-history text-gray-400 mr-2"></i> Histórico Recente
                        </h3>
                        
                        {!selectedPatientId ? (
                            <p className="text-gray-400 text-sm text-center py-8 bg-gray-50 rounded">Selecione um paciente para ver o histórico.</p>
                        ) : history.length === 0 ? (
                            <p className="text-gray-400 text-sm text-center py-8 bg-gray-50 rounded">Nenhuma prescrição anterior.</p>
                        ) : (
                            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                                {history.map(h => (
                                    <div key={h.id} className="p-3 border rounded-lg hover:bg-gray-50 transition-colors bg-white">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <div className="font-bold text-gray-700 text-sm">{new Date(h.data).toLocaleDateString()}</div>
                                                <div className="text-xs text-gray-500">{h.itens.length} itens prescritos</div>
                                            </div>
                                            <button 
                                                onClick={() => handleDelete(h.id!)}
                                                className="text-gray-300 hover:text-red-500"
                                            >
                                                <i className="fas fa-trash-alt"></i>
                                            </button>
                                        </div>
                                        <button 
                                            onClick={() => handlePrintHistory(h)}
                                            className="w-full bg-teal-50 text-teal-700 text-xs font-bold py-2 rounded hover:bg-teal-100 flex items-center justify-center"
                                        >
                                            <i className="fas fa-download mr-1"></i> Baixar PDF
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Prescricao;
