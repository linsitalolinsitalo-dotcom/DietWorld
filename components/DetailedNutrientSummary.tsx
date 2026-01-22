
import React, { useState } from 'react';
import { Plano, Refeicao } from '../types';

interface Props {
  plan: Plano;
}

// Sub-componente para uma linha da tabela de nutrientes
const NutrientRow: React.FC<{ 
  label: string; 
  value?: number; 
  unit: string; 
  isSubItem?: boolean; 
  highlight?: boolean;
  percentage?: string;
}> = ({ label, value, unit, isSubItem = false, highlight = false, percentage }) => (
  <div className={`flex justify-between items-center py-2 border-b border-gray-100 last:border-0 ${highlight ? 'font-bold bg-blue-50 px-3 rounded' : 'hover:bg-gray-50 px-2'}`}>
    <span className={`text-gray-700 ${isSubItem ? 'pl-4 text-sm' : 'text-sm font-medium'}`}>
      {label}
    </span>
    <div className="text-right">
      <span className={`text-gray-800 ${highlight ? 'text-base' : 'text-sm font-semibold'}`}>
        {(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} {unit}
      </span>
      {percentage && (
        <span className="text-xs text-gray-500 ml-1.5 font-normal">({percentage}%)</span>
      )}
    </div>
  </div>
);

const DetailedNutrientSummary: React.FC<Props> = ({ plan }) => {
  const totals = plan.totaisDiarios;
  const [isExpanded, setIsExpanded] = useState(true);

  // Helper: Garantir que temos um array de refeições válido
  const mealsList = plan.refeicoes ? (Object.values(plan.refeicoes) as Refeicao[]) : [];

  // Calcula o peso total do plano somando todos os itens
  const totalWeight = mealsList.reduce((accRef, refeicao) => {
    const items = refeicao.itens || [];
    const mealWeight = items.reduce((accItem, item) => accItem + (item.qtd_g || 0), 0);
    return accRef + mealWeight;
  }, 0);

  // Cálculo das porcentagens energéticas aproximadas
  const totalKcal = totals.kcal || 1; 
  const getKcalPercent = (g: number, factor: number) => ((g * factor) / totalKcal * 100).toFixed(0);

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden mb-8 mt-6 animate-fade-in">
      
      {/* Cabeçalho */}
      <div 
        className="bg-white p-5 border-b border-gray-200 flex justify-between items-center cursor-pointer select-none"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <i className="fas fa-file-medical-alt text-blue-600"></i> 
          Resumo Nutricional Completo
        </h2>
        <div className="text-gray-400 hover:text-blue-600 transition-colors">
            <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'}`}></i>
        </div>
      </div>
      
      {isExpanded && (
        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* COLUNA 1: MACRONUTRIENTES */}
            <div className="bg-gray-50/50 rounded-lg p-4 border border-gray-100">
                <h3 className="text-sm font-bold text-blue-800 uppercase tracking-wider mb-4 border-b-2 border-blue-200 pb-2 flex items-center">
                    <i className="fas fa-chart-pie mr-2"></i> Macronutrientes
                </h3>
                
                <div className="space-y-0.5">
                    <NutrientRow label="Valor Energético Total" value={totals.kcal} unit="kcal" highlight />
                    <NutrientRow label="Peso Total do Plano" value={totalWeight} unit="g" />

                    <div className="mt-4 mb-2 text-xs font-bold text-gray-400 uppercase pl-2">Distribuição Energética</div>
                    
                    <NutrientRow 
                        label="Carboidratos" 
                        value={totals.carboidratos} 
                        unit="g" 
                        percentage={getKcalPercent(totals.carboidratos, 4)} 
                    />
                    <NutrientRow 
                        label="Proteínas" 
                        value={totals.proteinas} 
                        unit="g" 
                        percentage={getKcalPercent(totals.proteinas, 4)} 
                    />
                    <NutrientRow 
                        label="Lipídeos (Gorduras Totais)" 
                        value={totals.lipidios} 
                        unit="g" 
                        percentage={getKcalPercent(totals.lipidios, 9)} 
                    />

                    <div className="mt-4 mb-2 text-xs font-bold text-gray-400 uppercase pl-2">Detalhamento</div>
                    
                    <NutrientRow label="Açúcar Total" value={totals.acucar} unit="g" isSubItem />
                    <NutrientRow label="Fibras Alimentares" value={totals.fibras} unit="g" isSubItem />
                    <NutrientRow label="Colesterol" value={totals.colesterol} unit="mg" isSubItem />
                    
                    <NutrientRow label="Gordura Saturada" value={totals.gorduraSaturada} unit="g" isSubItem />
                    <NutrientRow label="Gordura Monoinsaturada" value={totals.gorduraMono} unit="g" isSubItem />
                    <NutrientRow label="Gordura Polinsaturada" value={totals.gorduraPoli} unit="g" isSubItem />
                    <NutrientRow label="Gordura Trans" value={totals.gorduraTrans} unit="g" isSubItem />
                </div>
            </div>

            {/* COLUNA 2: MICRONUTRIENTES */}
            <div className="bg-gray-50/50 rounded-lg p-4 border border-gray-100">
                <h3 className="text-sm font-bold text-green-800 uppercase tracking-wider mb-4 border-b-2 border-green-200 pb-2 flex items-center">
                    <i className="fas fa-microscope mr-2"></i> Micronutrientes
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                    
                    {/* Minerais */}
                    <div>
                        <div className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded mb-2 inline-block">MINERAIS</div>
                        <div className="space-y-0.5">
                            <NutrientRow label="Cálcio" value={totals.calcio} unit="mg" />
                            <NutrientRow label="Ferro" value={totals.ferro} unit="mg" />
                            <NutrientRow label="Magnésio" value={totals.magnesio} unit="mg" />
                            <NutrientRow label="Fósforo" value={totals.fosforo} unit="mg" />
                            <NutrientRow label="Potássio" value={totals.potassio} unit="mg" />
                            <NutrientRow label="Sódio" value={totals.sodio} unit="mg" />
                            <NutrientRow label="Zinco" value={totals.zinco} unit="mg" />
                            <NutrientRow label="Cobre" value={totals.cobre} unit="mg" />
                            <NutrientRow label="Manganês" value={totals.manganes} unit="mg" />
                            <NutrientRow label="Selênio" value={totals.selenio} unit="mcg" />
                        </div>
                    </div>

                    {/* Vitaminas */}
                    <div>
                        <div className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded mb-2 mt-4 sm:mt-0 inline-block">VITAMINAS</div>
                        <div className="space-y-0.5">
                            <NutrientRow label="Vit. A (Retinol)" value={totals.vitaminaA} unit="mcg" />
                            <NutrientRow label="Vit. C (Ác. Ascórbico)" value={totals.vitaminaC} unit="mg" />
                            <NutrientRow label="Vit. D" value={totals.vitaminaD} unit="mcg" />
                            <NutrientRow label="Vit. E (Tocoferol)" value={totals.vitaminaE} unit="mg" />
                            
                            <div className="border-t border-gray-200 my-2"></div>
                            
                            <NutrientRow label="B1 (Tiamina)" value={totals.tiamina} unit="mg" />
                            <NutrientRow label="B2 (Riboflavina)" value={totals.riboflavina} unit="mg" />
                            <NutrientRow label="B3 (Niacina)" value={totals.niacina} unit="mg" />
                            <NutrientRow label="B5 (Ác. Pantotênico)" value={totals.acidoPantotenico} unit="mg" />
                            <NutrientRow label="B6 (Piridoxina)" value={totals.piridoxina} unit="mg" />
                            <NutrientRow label="B9 (Ácido Fólico)" value={totals.acidoFolico} unit="mcg" />
                            <NutrientRow label="B12 (Cobalamina)" value={totals.cobalamina} unit="mcg" />
                        </div>
                    </div>

                </div>
            </div>

        </div>
      )}
    </div>
  );
};

export default DetailedNutrientSummary;
