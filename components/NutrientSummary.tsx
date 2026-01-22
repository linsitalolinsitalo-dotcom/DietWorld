
import React, { useState } from 'react';
import { Macros } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface Props {
  totals: Macros;
  targetKcal?: number; // Nova prop opcional para a meta
}

const NutrientSummary: React.FC<Props> = ({ totals, targetKcal }) => {
  const [isMicrosExpanded, setIsMicrosExpanded] = useState(false);

  const macroData = [
    { name: 'Carboidratos', value: totals.carboidratos, color: '#3b82f6' }, // blue-500
    { name: 'Proteínas', value: totals.proteinas, color: '#22c55e' }, // green-500
    { name: 'Gorduras', value: totals.lipidios, color: '#ef4444' }, // red-500
  ];

  const percentage = targetKcal ? Math.min((totals.kcal / targetKcal) * 100, 100) : 0;
  const remaining = targetKcal ? targetKcal - totals.kcal : 0;

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 sticky top-4">
      <div className="p-4 border-b bg-gray-50 rounded-t-xl">
        <h3 className="font-bold text-gray-800 text-lg text-center">Resumo Diário</h3>
      </div>
      
      <div className="p-6">
        {/* Kcal Big Display */}
        <div className="text-center mb-6">
          <div className="text-4xl font-extrabold text-gray-800">{totals.kcal.toFixed(0)}</div>
          <div className="text-sm text-gray-500 uppercase tracking-wide font-semibold">kcal Totais</div>
        </div>

        {/* Target Visualization */}
        {targetKcal && targetKcal > 0 && (
            <div className="mb-6">
                <div className="flex justify-between text-xs mb-1 font-medium">
                    <span className="text-gray-600">Meta: {targetKcal.toFixed(0)} kcal</span>
                    <span className={`${remaining < 0 ? 'text-red-500' : 'text-green-600'}`}>
                        {remaining < 0 ? `+${Math.abs(remaining).toFixed(0)} exc.` : `${remaining.toFixed(0)} rest.`}
                    </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                    <div 
                        className={`h-2.5 rounded-full transition-all duration-500 ${remaining < 0 ? 'bg-red-500' : 'bg-blue-600'}`} 
                        style={{ width: `${percentage}%` }}
                    ></div>
                </div>
            </div>
        )}

        {/* Pie Chart Mini */}
        <div className="h-40 w-full mb-6">
             <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={macroData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {macroData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}g`} />
                </PieChart>
              </ResponsiveContainer>
        </div>

        {/* Macros Details */}
        <div className="space-y-3 mb-6">
          <div className="flex justify-between items-center text-sm">
            <span className="flex items-center text-gray-600"><div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div> Carboidratos</span>
            <span className="font-bold text-gray-800">{totals.carboidratos.toFixed(1)}g</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="flex items-center text-gray-600"><div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div> Proteínas</span>
            <span className="font-bold text-gray-800">{totals.proteinas.toFixed(1)}g</span>
          </div>
          <div className="flex justify-between items-center text-sm">
             <span className="flex items-center text-gray-600"><div className="w-3 h-3 rounded-full bg-red-500 mr-2"></div> Gorduras</span>
            <span className="font-bold text-gray-800">{totals.lipidios.toFixed(1)}g</span>
          </div>
        </div>

        <div className="border-t pt-4">
            <div 
                className="flex justify-between items-center cursor-pointer mb-3"
                onClick={() => setIsMicrosExpanded(!isMicrosExpanded)}
            >
                <h4 className="text-xs font-bold text-gray-500 uppercase">Micronutrientes</h4>
                <i className={`fas fa-chevron-${isMicrosExpanded ? 'up' : 'down'} text-gray-400`}></i>
            </div>
            
            {/* Summary shown when collapsed */}
            {!isMicrosExpanded && (
                 <div className="grid grid-cols-2 gap-2 text-xs opacity-75">
                    <div className="flex justify-between">
                        <span>Fibras</span>
                        <span className="font-bold">{(totals.fibras || 0).toFixed(1)}g</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Sódio</span>
                        <span className="font-bold">{(totals.sodio || 0).toFixed(0)}mg</span>
                    </div>
                 </div>
            )}

            {/* Full List shown when expanded */}
            {isMicrosExpanded && (
                <div className="grid grid-cols-2 gap-2 text-xs animate-fade-in">
                    <MicroItem label="Fibras" value={totals.fibras} unit="g" />
                    <MicroItem label="Sódio" value={totals.sodio} unit="mg" />
                    <MicroItem label="Cálcio" value={totals.calcio} unit="mg" />
                    <MicroItem label="Ferro" value={totals.ferro} unit="mg" />
                    <MicroItem label="Magnésio" value={totals.magnesio} unit="mg" />
                    <MicroItem label="Potássio" value={totals.potassio} unit="mg" />
                    <MicroItem label="Zinco" value={totals.zinco} unit="mg" />
                    <MicroItem label="Fósforo" value={totals.fosforo} unit="mg" />
                    <MicroItem label="Cobre" value={totals.cobre} unit="mg" />
                    <MicroItem label="Manganês" value={totals.manganes} unit="mg" />
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

const MicroItem = ({ label, value, unit }: { label: string, value?: number, unit: string }) => (
    <div className="bg-gray-50 p-2 rounded border border-gray-100">
        <div className="text-gray-500">{label}</div>
        <div className="font-bold text-gray-800">{(value || 0).toFixed(unit === 'g' ? 1 : 0)}{unit}</div>
    </div>
);

export default NutrientSummary;
