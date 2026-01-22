
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, onValue, remove } from 'firebase/database';
import { Plano } from '../types';
import Spinner from './common/Spinner';

interface Props {
  onNavigate: (view: string, data?: any) => void;
}

const MyPlans: React.FC<Props> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [plans, setPlans] = useState<Plano[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    
    // Busca direta no nó do profissional para evitar erros de permissão no root
    const plansRef = ref(db, `planos/${user.uid}`);

    const unsubscribe = onValue(plansRef, (snapshot) => {
      const plansData: Plano[] = [];
      if (snapshot.exists()) {
        snapshot.forEach((childSnapshot) => {
            const val = childSnapshot.val();
            plansData.push({ 
                id: childSnapshot.key!, 
                ...val,
                dataCriacao: val.dataCriacao || val.data || 0 
            });
        });
      }
      plansData.sort((a, b) => (b.dataCriacao || 0) - (a.dataCriacao || 0));
      setPlans(plansData);
      setLoading(false);
      setError(null);
    }, (error) => {
      console.error("Error fetching plans:", error);
      setError("Não foi possível carregar os planos.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (e: React.MouseEvent, planId?: string) => {
      e.stopPropagation();
      if (!planId || !user) return;
      
      if (window.confirm("Tem certeza que deseja excluir este plano?")) {
          setDeletingId(planId);
          try {
              await remove(ref(db, `planos/${user.uid}/${planId}`));
          } catch (error) {
              console.error("Erro ao excluir plano: ", error);
              alert("Erro ao excluir o plano.");
          } finally {
              setDeletingId(null);
          }
      }
  };

  const countMeals = (plan: Plano) => {
      return plan.refeicoes ? Object.keys(plan.refeicoes).length : 0;
  };

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div className="flex items-center">
            <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                <i className="fas fa-arrow-left text-xl"></i>
            </button>
            <h1 className="text-3xl font-bold text-gray-800">Meus Planos</h1>
        </div>
        <button 
            onClick={() => onNavigate('createPlan')} 
            className="bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-300 flex items-center shadow-sm"
        >
            <i className="fas fa-plus mr-2"></i> Novo Plano
        </button>
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-white p-6 rounded-lg shadow-md">
            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-4 flex items-center border border-red-100">
                    <i className="fas fa-exclamation-triangle mr-2"></i>
                    {error}
                </div>
            )}
            
            {!error && plans.length === 0 ? (
                <div className="text-center py-10">
                    <i className="fas fa-clipboard text-4xl text-gray-300 mb-3"></i>
                    <p className="text-gray-500">Você ainda não tem planos criados.</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b bg-gray-50 text-gray-600">
                                <th className="p-4 font-semibold text-sm">Paciente</th>
                                <th className="p-4 font-semibold text-sm">Data</th>
                                <th className="p-4 font-semibold text-sm text-center">Refeições</th>
                                <th className="p-4 font-semibold text-sm text-right">Kcal</th>
                                <th className="p-4 font-semibold text-sm text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {plans.map(plan => (
                                <tr 
                                    key={plan.id} 
                                    onClick={() => onNavigate('viewPlan', plan)}
                                    className="border-b last:border-0 hover:bg-blue-50 transition-colors cursor-pointer group"
                                >
                                    <td className="p-4">
                                        <div className="font-bold text-gray-800">{plan.paciente.nome}</div>
                                        <div className="text-xs text-gray-500">{plan.titulo || 'Plano sem título'}</div>
                                    </td>
                                    <td className="p-4 text-gray-600 text-sm">
                                        {new Date(plan.dataCriacao || 0).toLocaleDateString()}
                                    </td>
                                    <td className="p-4 text-center text-gray-600">
                                        <span className="bg-gray-100 text-gray-600 py-1 px-2 rounded text-xs font-bold">
                                            {countMeals(plan)}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right font-bold text-blue-600">
                                        {plan.totaisDiarios.kcal.toFixed(0)}
                                    </td>
                                    <td className="p-4 text-right">
                                        <div className="flex justify-end items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); onNavigate('editPlan', plan); }}
                                                className="text-blue-500 hover:text-blue-700 p-2 rounded hover:bg-blue-100 transition-colors"
                                                title="Editar"
                                            >
                                                <i className="fas fa-edit"></i>
                                            </button>
                                            <button 
                                                onClick={(e) => handleDelete(e, plan.id)}
                                                disabled={deletingId === plan.id}
                                                className="text-red-400 hover:text-red-600 p-2 rounded hover:bg-red-100 transition-colors"
                                                title="Excluir"
                                            >
                                                {deletingId === plan.id ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-trash-alt"></i>}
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

export default MyPlans;
