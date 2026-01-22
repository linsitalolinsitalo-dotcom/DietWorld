
import React, { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { ref, get } from 'firebase/database';
import { Alimento, Medida, Macros } from '../types';
import Spinner from './common/Spinner';
import { mapFirebaseFoodToAlimento } from '../services/foodMapper';
import { calculateNutrients } from '../services/nutritionCalculator';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectFood: (food: Alimento, medida: Medida, quantidade: number) => void;
}

const FoodSearchModal: React.FC<Props> = ({ isOpen, onClose, onSelectFood }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [foods, setFoods] = useState<Alimento[]>([]);
  const [filteredFoods, setFilteredFoods] = useState<Alimento[]>([]);
  const [loading, setLoading] = useState(false);

  // Selection State
  const [selectedFoodId, setSelectedFoodId] = useState<string | null>(null);
  const [selectedMeasure, setSelectedMeasure] = useState<Medida | null>(null);
  const [portionCount, setPortionCount] = useState<number>(1);

  // Load foods initially.
  useEffect(() => {
    if (isOpen && foods.length === 0) {
      setLoading(true);
      const foodsRef = ref(db, 'alimentos');
      get(foodsRef).then((snapshot) => {
        if (snapshot.exists()) {
          const data: Alimento[] = [];
          snapshot.forEach((child) => {
            data.push(mapFirebaseFoodToAlimento(child.key!, child.val()));
          });
          setFoods(data);
          setFilteredFoods(data);
        }
        setLoading(false);
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredFoods(foods);
      return;
    }
    const lower = searchTerm.toLowerCase();
    setFilteredFoods(foods.filter(f => 
      f.nome.toLowerCase().includes(lower) || 
      f.categoria.toLowerCase().includes(lower)
    ));
  }, [searchTerm, foods]);

  const handleFoodClick = (food: Alimento) => {
    if (selectedFoodId === food.id) {
      // Deselect if clicked again
      setSelectedFoodId(null);
    } else {
      setSelectedFoodId(food.id!);
      // Default to the first measure (usually "Gramas" or "100g" or first household measure)
      // Let's default to the first household measure if available, otherwise 100g
      const defaultMeasure = food.medidas.find(m => m.nome.includes('Unidade') || m.nome.includes('Colher')) || food.medidas[1] || food.medidas[0];
      setSelectedMeasure(defaultMeasure);
      setPortionCount(defaultMeasure.nome.includes('Gramas') ? 100 : 1);
    }
  };

  const handleConfirmAdd = (food: Alimento) => {
    if (selectedMeasure) {
      onSelectFood(food, selectedMeasure, portionCount);
      onClose();
      setSearchTerm('');
      setSelectedFoodId(null);
      setPortionCount(1);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-xl">
          <h2 className="text-xl font-bold text-gray-800">Adicionar Alimento</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <div className="p-4 border-b bg-white z-10">
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
            <input
              type="text"
              placeholder="Buscar por nome ou categoria (ex: Frutas, Carnes...)"
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 bg-gray-50">
          {loading ? (
            <Spinner />
          ) : (
            <div className="space-y-2">
              {filteredFoods.map((food) => {
                const isSelected = selectedFoodId === food.id;
                const currentMacros = isSelected && selectedMeasure 
                  ? calculateNutrients(food, selectedMeasure.gramas * portionCount)
                  : calculateNutrients(food, 100); // Preview per 100g if not selected

                return (
                  <div 
                    key={food.id} 
                    className={`bg-white rounded-lg border transition-all duration-200 ${isSelected ? 'ring-2 ring-blue-500 border-blue-500 shadow-md' : 'hover:border-blue-300 shadow-sm'}`}
                  >
                    {/* Food Header / Clickable Area */}
                    <div 
                      onClick={() => handleFoodClick(food)}
                      className="p-3 cursor-pointer flex justify-between items-center"
                    >
                      <div>
                        <div className="font-semibold text-gray-800">{food.nome}</div>
                        <div className="text-xs text-gray-500">
                          {food.categoria}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        {isSelected ? currentMacros.kcal.toFixed(0) : food.kcal.toFixed(0)} kcal
                        {!isSelected && <span className="text-[10px] font-normal text-gray-500 ml-1">/100g</span>}
                      </div>
                    </div>

                    {/* Expanded Calculator Area */}
                    {isSelected && selectedMeasure && (
                      <div className="p-4 border-t border-blue-100 bg-blue-50/30 rounded-b-lg animate-fade-in">
                        
                        <div className="flex flex-col sm:flex-row gap-4 mb-4">
                          {/* Measure Dropdown */}
                          <div className="flex-1">
                            <label className="block text-xs font-bold text-gray-600 mb-1">Medida Caseira</label>
                            <select
                              value={selectedMeasure.nome}
                              onChange={(e) => {
                                const newMeasure = food.medidas.find(m => m.nome === e.target.value);
                                if (newMeasure) {
                                    setSelectedMeasure(newMeasure);
                                    // Reset portion to 1 unless switching to "Gramas"
                                    if(newMeasure.nome.startsWith('Gramas')) setPortionCount(100);
                                    else setPortionCount(1);
                                }
                              }}
                              className="w-full p-2 border rounded-lg text-sm focus:ring-blue-500 outline-none bg-white"
                            >
                              {food.medidas.map(m => (
                                <option key={m.nome} value={m.nome}>{m.nome}</option>
                              ))}
                            </select>
                          </div>

                          {/* Portion Input */}
                          <div className="w-full sm:w-32">
                            <label className="block text-xs font-bold text-gray-600 mb-1">
                                {selectedMeasure.nome.startsWith('Gramas') ? 'Quantidade (g)' : 'Porções'}
                            </label>
                            <div className="flex items-center bg-white border rounded-lg overflow-hidden">
                                <button 
                                    onClick={() => setPortionCount(Math.max(0, portionCount - (selectedMeasure.nome.startsWith('Gramas') ? 10 : 0.5)))}
                                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 border-r"
                                >
                                    -
                                </button>
                                <input 
                                    type="number" 
                                    min="0"
                                    step={selectedMeasure.nome.startsWith('Gramas') ? "1" : "0.5"}
                                    value={portionCount}
                                    onChange={(e) => setPortionCount(parseFloat(e.target.value) || 0)}
                                    className="w-full p-2 text-center text-sm font-bold outline-none"
                                />
                                <button 
                                    onClick={() => setPortionCount(portionCount + (selectedMeasure.nome.startsWith('Gramas') ? 10 : 0.5))}
                                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 border-l"
                                >
                                    +
                                </button>
                            </div>
                          </div>
                        </div>

                        {/* Real-time Result Summary */}
                        <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-gray-200 shadow-sm mb-4">
                            <div className="text-xs text-gray-500">
                                Peso Final: <span className="font-bold text-gray-800">{(selectedMeasure.gramas * portionCount).toFixed(1)}g</span>
                            </div>
                            <div className="flex gap-3 text-xs font-bold">
                                <span className="text-blue-600">C: {currentMacros.carboidratos.toFixed(1)}</span>
                                <span className="text-green-600">P: {currentMacros.proteinas.toFixed(1)}</span>
                                <span className="text-red-600">L: {currentMacros.lipidios.toFixed(1)}</span>
                            </div>
                        </div>

                        <button
                          onClick={() => handleConfirmAdd(food)}
                          className="w-full bg-blue-600 text-white font-bold py-2 rounded-lg hover:bg-blue-700 transition-colors flex justify-center items-center"
                        >
                          <i className="fas fa-check mr-2"></i> Adicionar à Refeição
                        </button>

                      </div>
                    )}
                  </div>
                );
              })}
              
              {filteredFoods.length === 0 && (
                <div className="text-center py-10">
                    <i className="fas fa-carrot text-4xl text-gray-300 mb-3"></i>
                    <p className="text-gray-500">Nenhum alimento encontrado.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FoodSearchModal;
