
import React, { useState } from 'react';
import { Refeicao, Medida } from '../types';
import FoodItem from './FoodItem';

interface Props {
  mealId: string;
  refeicao: Refeicao;
  onAddFoodRequest: (mealId: string) => void;
  onRemoveFood: (mealId: string, foodId: string) => void;
  onUpdateFood: (mealId: string, foodId: string, medida: Medida, quantidade: number) => void;
}

const MealSection: React.FC<Props> = ({ mealId, refeicao, onAddFoodRequest, onRemoveFood, onUpdateFood }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  
  // Safe access to items
  const items = refeicao.itens || [];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6 overflow-hidden transition-all hover:shadow-md">
      {/* Header clicável para Toggle */}
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="bg-gradient-to-r from-blue-50 to-white p-4 border-b border-blue-100 flex justify-between items-center cursor-pointer select-none group"
      >
        <div className="flex items-center gap-3">
            <div className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}>
                <i className="fas fa-chevron-down text-blue-400 group-hover:text-blue-600"></i>
            </div>
            <div className="bg-blue-100 text-blue-600 w-8 h-8 flex items-center justify-center rounded-full shadow-sm">
                <i className="fas fa-utensils text-sm"></i>
            </div>
            <h3 className="text-lg font-bold text-gray-800 group-hover:text-blue-700 transition-colors">{refeicao.nome}</h3>
        </div>
        <div className="flex items-center gap-4">
             {!isExpanded && (
                <span className="text-xs text-gray-400 font-medium hidden sm:inline-block">
                    {items.length} {items.length === 1 ? 'item' : 'itens'}
                </span>
            )}
            <div className="text-sm font-bold text-blue-700 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full shadow-sm">
            {refeicao.totais.kcal.toFixed(0)} kcal
            </div>
        </div>
      </div>

      {/* Conteúdo Expansível */}
      {isExpanded && (
        <div className="p-4 animate-fade-in-down">
            {items.length === 0 ? (
            <div className="text-center py-6 border-2 border-dashed border-gray-100 rounded-lg bg-gray-50/50">
                <p className="text-gray-400 text-sm italic mb-2">Nenhum alimento adicionado</p>
                <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onAddFoodRequest(mealId);
                        }}
                        className="text-blue-600 hover:text-blue-800 text-sm font-semibold inline-flex items-center transition-colors"
                    >
                        <i className="fas fa-plus-circle mr-2"></i> Adicionar agora
                </button>
            </div>
            ) : (
            <>
                <div className="space-y-2">
                    {items.map((item) => (
                        <FoodItem
                        key={item.id}
                        item={item}
                        onUpdate={(foodId, medida, qtd) => onUpdateFood(mealId, foodId, medida, qtd)}
                        onRemove={(foodId) => onRemoveFood(mealId, foodId)}
                        />
                    ))}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onAddFoodRequest(mealId);
                            }}
                            className="text-blue-600 hover:text-blue-800 text-sm font-bold bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors flex items-center"
                        >
                            <i className="fas fa-plus mr-2"></i> Adicionar
                        </button>
                        
                        <div className="flex gap-3 text-xs font-medium bg-gray-50 px-3 py-2 rounded-lg border border-gray-100">
                            <span className="text-blue-700">C: {refeicao.totais.carboidratos.toFixed(1)}</span>
                            <span className="text-gray-300">|</span>
                            <span className="text-green-700">P: {refeicao.totais.proteinas.toFixed(1)}</span>
                            <span className="text-gray-300">|</span>
                            <span className="text-red-700">G: {refeicao.totais.lipidios.toFixed(1)}</span>
                        </div>
                    </div>
                    
                    {/* Micronutrients Meal Summary (Compact) */}
                    <div className="text-[10px] text-gray-400 flex gap-3 justify-end mt-2">
                        <span>Fib: {(refeicao.totais.fibras || 0).toFixed(1)}</span>
                        <span>Na: {(refeicao.totais.sodio || 0).toFixed(0)}</span>
                        <span>Ca: {(refeicao.totais.calcio || 0).toFixed(0)}</span>
                        <span>Fe: {(refeicao.totais.ferro || 0).toFixed(1)}</span>
                    </div>
                </div>
            </>
            )}
        </div>
      )}
    </div>
  );
};

export default MealSection;
