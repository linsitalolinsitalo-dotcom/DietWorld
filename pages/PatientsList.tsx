
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, onValue, remove } from 'firebase/database';
import { PacienteCadastro } from '../types';
import Spinner from '../components/common/Spinner';

interface Props {
  onNavigate: (view: string, data?: any) => void;
}

const PatientsList: React.FC<Props> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [patients, setPatients] = useState<PacienteCadastro[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const patientsRef = ref(db, `pacientes/${user.uid}`);

    const unsubscribe = onValue(patientsRef, (snapshot) => {
      const data: PacienteCadastro[] = [];
      if (snapshot.exists()) {
        snapshot.forEach((childSnapshot) => {
            data.push({ id: childSnapshot.key!, ...childSnapshot.val() });
        });
      }
      data.sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));
      setPatients(data);
      setLoading(false);
      setError(null);
    }, (err) => {
        console.error("Error fetching patients:", err);
        setError("Não foi possível carregar a lista de pacientes.");
        setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleWhatsApp = (e: React.MouseEvent, phone?: string, name?: string) => {
      e.stopPropagation();
      if (!phone) {
          alert("WhatsApp não cadastrado para este paciente.");
          return;
      }
      const message = encodeURIComponent(`Olá ${name}, aqui é do DietWorld PRO! Gostaria de conversar sobre seu planejamento.`);
      window.open(`https://wa.me/55${phone}?text=${message}`, '_blank');
  };

  const handleDelete = async (e: React.MouseEvent, patientId?: string) => {
    e.stopPropagation();
    if (!user || !patientId) return;
    if (window.confirm("Excluir este paciente?")) {
      setDeletingId(patientId);
      try {
        await remove(ref(db, `pacientes/${user.uid}/${patientId}`));
      } catch (error) {
        alert("Erro ao excluir.");
      } finally {
        setDeletingId(null);
      }
    }
  };

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
         <div className="flex items-center">
            <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                <i className="fas fa-arrow-left text-xl"></i>
            </button>
            <h1 className="text-3xl font-bold text-gray-800">Meus Pacientes</h1>
        </div>
        <button onClick={() => onNavigate('newPatient')} className="bg-rose-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-rose-700 transition duration-300 flex items-center shadow-sm">
            <i className="fas fa-user-plus mr-2"></i> Novo Paciente
        </button>
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-white p-6 rounded-lg shadow-md">
          {patients.length === 0 ? (
            <div className="text-center py-10">
                <i className="fas fa-users text-4xl text-gray-300 mb-3"></i>
                <p className="text-gray-500">Nenhum paciente cadastrado.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b bg-gray-50 text-gray-600">
                    <th className="p-4 font-semibold text-sm">Nome</th>
                    <th className="p-4 font-semibold text-sm">Monitoramento</th>
                    <th className="p-4 text-right font-semibold text-sm">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map(p => (
                    <tr key={p.id} className="border-b last:border-0 hover:bg-gray-50 transition-colors group">
                      <td className="p-4">
                          <div className="font-bold text-gray-800">{p.nome}</div>
                          {p.whatsapp && <div className="text-xs text-green-600 flex items-center gap-1 mt-1"><i className="fab fa-whatsapp"></i> {p.whatsapp}</div>}
                      </td>
                      <td className="p-4">
                          <div className="flex gap-2">
                             <button 
                                onClick={() => onNavigate('patientMonitoring', { patientId: p.id, patientName: p.nome })}
                                className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full font-bold hover:bg-indigo-100 transition"
                             >
                                 <i className="fas fa-chart-line mr-1"></i> Acompanhar
                             </button>
                             <button 
                                onClick={() => onNavigate('patientPortal', { patientId: p.id, patientName: p.nome })}
                                className="text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-bold hover:bg-blue-100 transition"
                                title="Visualizar como o paciente vê"
                             >
                                 <i className="fas fa-external-link-alt mr-1"></i> Ver App
                             </button>
                          </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex justify-end items-center space-x-2">
                            <button 
                                onClick={(e) => handleWhatsApp(e, p.whatsapp, p.nome)}
                                className="text-green-500 hover:bg-green-50 p-2 rounded-full transition-colors"
                                title="Enviar WhatsApp"
                            >
                                <i className="fab fa-whatsapp text-lg"></i>
                            </button>
                            <button 
                                onClick={(e) => { e.stopPropagation(); onNavigate('createPlan', { patientId: p.id }); }}
                                className="text-blue-500 hover:bg-blue-50 p-2 rounded-full transition-colors"
                                title="Novo Plano"
                            >
                                <i className="fas fa-file-medical"></i>
                            </button>
                            <button 
                                onClick={(e) => handleDelete(e, p.id)} 
                                disabled={deletingId === p.id}
                                className="text-gray-400 hover:text-red-600 p-2 transition-colors"
                                title="Excluir"
                            >
                                <i className={`fas ${deletingId === p.id ? 'fa-spinner fa-spin' : 'fa-trash-alt'}`}></i>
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
      )}
    </div>
  );
};

export default PatientsList;
