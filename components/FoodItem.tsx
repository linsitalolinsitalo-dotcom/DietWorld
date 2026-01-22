
import React, { useState } from 'react';
import { AlimentoPlano, Medida } from '../types';

interface Props {
  item: AlimentoPlano;
  onUpdate: (id: string, medida: Medida, quantidade: number) => void;
  onRemove: (id: string) => void;
}

const FoodItem: React.FC<Props> = ({ item, onUpdate, onRemove }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleMedidaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const newMedidaNome = e.target.value;
      const newMedida = item.medidas.find(m => m.nome === newMedidaNome);
      if (newMedida) {
          const newQty = newMedida.nome.startsWith('Gramas') ? item.qtd_g : 1;
          onUpdate(item.id!, newMedida, newQty);
      }
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const qty = parseFloat(e.target.value) || 0;
      onUpdate(item.id!, item.medidaSelecionada, qty);
  };

  const renderMicro = (label: string, value: number | undefined, unit: string) => {
    if (!value || value <= 0.1) return null; // Hide insignificant values
    return (
        <div className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded border border-gray-100">
            <span className="text-gray-500 mr-2">{label}</span>
            <span className="font-bold text-gray-700">{value.toFixed(unit === 'mcg' ? 0 : 1)}<span className="text-[9px] font-normal ml-0.5">{unit}</span></span>
        </div>
    );
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 mb-3 hover:shadow-md transition-all group overflow-hidden">
      
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-gray-50/30">
        
        {/* Info Section (Clickable for toggle) */}
        <div 
            className="w-full sm:w-5/12 mb-3 sm:mb-0 pr-2 cursor-pointer"
            onClick={() => setIsExpanded(!isExpanded)}
        >
            <div className="flex items-start gap-3">
                <div className={`mt-1 text-gray-400 text-xs transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                    <i className="fas fa-chevron-down"></i>
                </div>
                <div>
                    <div className="font-semibold text-gray-800 text-base leading-tight group-hover:text-blue-700 transition-colors">
                        {item.nome}
                    </div>
                    <div className="text-xs text-gray-500 mt-1 flex items-center gap-2 flex-wrap">
                        <span className="bg-gray-200 px-1.5 py-0.5 rounded text-gray-600">{item.categoria}</span>
                        {!isExpanded && (
                            <span className="text-[10px] text-blue-500 hover:underline opacity-0 group-hover:opacity-100 transition-opacity">
                                Ver detalhes
                            </span>
                        )}
                    </div>
                    
                    {/* Compact Micronutrients Mini Display (Only key ones) */}
                    {!isExpanded && (
                        <div className="text-[10px] text-gray-400 mt-2 flex gap-2 flex-wrap">
                            {(item.macrosCalculados.fibras || 0) > 0 && (
                                <span title="Fibras" className="bg-white px-1.5 py-0.5 rounded border border-gray-200 shadow-sm">Fib: {(item.macrosCalculados.fibras || 0).toFixed(1)}g</span>
                            )}
                            {(item.macrosCalculados.sodio || 0) > 0 && (
                                <span title="Sódio" className="bg-white px-1.5 py-0.5 rounded border border-gray-200 shadow-sm">Na: {(item.macrosCalculados.sodio || 0).toFixed(0)}mg</span>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Controls Section */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full sm:w-7/12 justify-between">
          
          <div className="flex items-center gap-2 flex-1">
              {/* Dropdown Medida */}
              <select 
                  value={item.medidaSelecionada?.nome || 'Gramas (g)'}
                  onChange={handleMedidaChange}
                  className="w-full sm:w-32 text-xs p-2 border rounded bg-white focus:ring-1 focus:ring-blue-500 outline-none shadow-sm"
              >
                  {item.medidas.map(m => (
                      <option key={m.nome} value={m.nome}>{m.nome}</option>
                  ))}
              </select>

              {/* Input Quantidade */}
              <div className="relative flex items-center w-20">
                  <input
                      type="number"
                      min="0"
                      step={item.medidaSelecionada?.nome.startsWith('Gramas') ? "5" : "0.5"}
                      value={item.quantidade}
                      onChange={handleQuantityChange}
                      className="w-full p-2 pr-6 text-center border rounded text-sm font-bold text-gray-700 outline-none focus:ring-1 focus:ring-blue-500 shadow-sm"
                  />
                   <span className="absolute right-2 text-[10px] text-gray-400 pointer-events-none">
                      {item.medidaSelecionada?.nome.startsWith('Gramas') ? 'g' : 'qtd'}
                   </span>
              </div>
          </div>

          {/* Macros Summary */}
          <div className="flex flex-col text-right min-w-[80px]">
            <span className="font-bold text-blue-700 text-base">{item.macrosCalculados.kcal.toFixed(0)} kcal</span>
            <div className="flex space-x-1 justify-end text-[10px] font-bold mt-0.5">
               <span className="text-blue-600 bg-blue-50 px-1 rounded">C:{item.macrosCalculados.carboidratos.toFixed(0)}</span>
               <span className="text-green-600 bg-green-50 px-1 rounded">P:{item.macrosCalculados.proteinas.toFixed(0)}</span>
               <span className="text-red-600 bg-red-50 px-1 rounded">L:{item.macrosCalculados.lipidios.toFixed(0)}</span>
            </div>
          </div>

          <button
            onClick={() => item.id && onRemove(item.id)}
            className="text-gray-300 hover:text-red-500 p-2 transition-colors rounded-full hover:bg-red-50"
            title="Remover alimento"
          >
            <i className="fas fa-trash-alt"></i>
          </button>
        </div>
      </div>

      {/* Expanded Details Section */}
      {isExpanded && (
          <div className="px-4 pb-6 pt-2 bg-white border-t border-gray-100 animate-fade-in">
             <div className="mt-2">
                 <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Micronutrientes & Detalhes</h4>
                 <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                    {renderMicro("Fibras", item.macrosCalculados.fibras, "g")}
                    {renderMicro("Cálcio", item.macrosCalculados.calcio, "mg")}
                    {renderMicro("Ferro", item.macrosCalculados.ferro, "mg")}
                    {renderMicro("Sódio", item.macrosCalculados.sodio, "mg")}
                    {renderMicro("Magnésio", item.macrosCalculados.magnesio, "mg")}
                    {renderMicro("Potássio", item.macrosCalculados.potassio, "mg")}
                    {renderMicro("Zinco", item.macrosCalculados.zinco, "mg")}
                    {renderMicro("Vit. C", item.macrosCalculados.vitaminaC, "mg")}
                    {renderMicro("Vit. A", item.macrosCalculados.vitaminaA, "mcg")}
                    {renderMicro("Vit. E", item.macrosCalculados.vitaminaE, "mg")}
                    {renderMicro("Vit. D", undefined, "mcg")} {/* Placeholder if needed */}
                    {renderMicro("B12", item.macrosCalculados.cobalamina, "mcg")}
                    {renderMicro("B9 (Folato)", item.macrosCalculados.acidoFolico, "mcg")}
                 </div>
                 
                 {/* Message if practically empty */}
                 {(!item.macrosCalculados.fibras && !item.macrosCalculados.calcio && !item.macrosCalculados.ferro && !item.macrosCalculados.vitaminaC) && (
                     <p className="text-xs text-gray-400 italic mt-2">Informações detalhadas de micronutrientes indisponíveis para este alimento.</p>
                 )}
             </div>
          </div>
      )}
    </div>
  );
};

export default FoodItem;
