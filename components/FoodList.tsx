
import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { Alimento } from '../types';
import Spinner from './common/Spinner';
import { mapFirebaseFoodToAlimento } from '../services/foodMapper';
import { formatNumber, formatKcal } from '../utils/formatters';

interface Props {
  onNavigate: (view: string, data?: any) => void;
}

const FoodList: React.FC<Props> = ({ onNavigate }) => {
  const [allFoods, setAllFoods] = useState<Alimento[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const foodsRef = ref(db, 'alimentos');
    const unsubscribe = onValue(foodsRef, (snapshot) => {
      try {
        const foodsData: Alimento[] = [];
        snapshot.forEach((childSnapshot) => {
          foodsData.push(mapFirebaseFoodToAlimento(childSnapshot.key!, childSnapshot.val()));
        });
        setAllFoods(foodsData);
        setLoading(false);
        setError(null);
      } catch (err) {
        console.error("Mapping error:", err);
        setError("Erro ao processar base de alimentos.");
        setLoading(false);
      }
    }, (err) => {
      console.error(err);
      setError("Falha na conexão com o banco de dados.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Performance: Filtro memorizado para evitar cálculos em re-renders desnecessários
  const filteredFoods = useMemo(() => {
    if (!searchTerm.trim()) return allFoods;
    const lower = searchTerm.toLowerCase();
    return allFoods.filter(food =>
      food.nome.toLowerCase().includes(lower) || 
      food.categoria.toLowerCase().includes(lower)
    );
  }, [searchTerm, allFoods]);

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-gray-800">Base de Alimentos</h1>
        
        <div className="flex gap-2 flex-wrap justify-center">
            <button 
                onClick={() => onNavigate('addFood')} 
                className="bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-300 flex items-center shadow-sm"
            >
                <i className="fas fa-plus mr-2"></i> Novo Alimento
            </button>
        </div>
      </div>

      {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 flex items-center">
              <i className="fas fa-exclamation-triangle mr-3"></i>
              {error}
          </div>
      )}
      
      <div className="mb-6">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3">
            <i className="fas fa-search text-gray-400"></i>
          </span>
          <input
            type="text"
            placeholder="Buscar alimento ou categoria..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 border-gray-200 transition-all"
            aria-label="Buscar alimento"
          />
        </div>
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
          {filteredFoods.length === 0 ? (
            <div className="text-center py-20 bg-gray-50">
              <i className="fas fa-search text-4xl text-gray-200 mb-4"></i>
              <p className="text-gray-500 font-medium">
                {searchTerm ? 'Nenhum resultado para sua busca.' : 'Base de dados vazia.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-gray-600">
                    <th className="p-4 min-w-[200px] font-bold">Nome</th>
                    <th className="p-4 font-bold">Categoria</th>
                    <th className="p-4 text-right bg-blue-50 text-blue-800 font-bold">Kcal (100g)</th>
                    <th className="p-4 text-right font-bold">Carb (g)</th>
                    <th className="p-4 text-right font-bold">Prot (g)</th>
                    <th className="p-4 text-right font-bold">Lip (g)</th>
                    <th className="p-4 text-right border-l border-gray-200 font-bold" title="Sódio (mg)">Na</th>
                    <th className="p-4 text-right font-bold" title="Fibras (g)">Fib</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredFoods.map(food => (
                    <tr key={food.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="p-4 font-semibold text-gray-800">{food.nome}</td>
                      <td className="p-4">
                          <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-md text-xs font-medium uppercase tracking-wider">
                              {food.categoria}
                          </span>
                      </td>
                      <td className="p-4 font-bold text-blue-700 text-right bg-blue-50/20">{formatKcal(food.kcal)}</td>
                      <td className="p-4 text-gray-600 text-right">{formatNumber(food.carboidratos)}</td>
                      <td className="p-4 text-gray-600 text-right">{formatNumber(food.proteinas)}</td>
                      <td className="p-4 text-gray-600 text-right">{formatNumber(food.lipidios)}</td>
                      <td className="p-4 text-gray-500 text-right border-l border-gray-50">{formatNumber(food.sodio, 0)}</td>
                      <td className="p-4 text-gray-500 text-right">{formatNumber(food.fibras)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-4 bg-gray-50 border-t text-xs text-gray-400 text-center">
                  Mostrando {filteredFoods.length} de {allFoods.length} alimentos disponíveis na base.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FoodList;
