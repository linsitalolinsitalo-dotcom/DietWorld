import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Plano, Refeicao } from '../../types';

interface ChartProps {
  plan: Plano;
}

const MacrosPerMealChart: React.FC<ChartProps> = ({ plan }) => {
  const chartData = (Object.values(plan.refeicoes) as Refeicao[]).map(refeicao => ({
    name: refeicao.nome,
    Carboidratos: parseFloat(refeicao.totais.carboidratos.toFixed(2)),
    Proteínas: parseFloat(refeicao.totais.proteinas.toFixed(2)),
    Lipídios: parseFloat(refeicao.totais.lipidios.toFixed(2)),
  }));

  return (
    <div className="w-full h-80 bg-white p-4 rounded-lg shadow">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">Macronutrientes por Refeição (g)</h3>
      <ResponsiveContainer>
        <BarChart
          data={chartData}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="Carboidratos" stackId="a" fill="#3b82f6" />
          <Bar dataKey="Proteínas" stackId="a" fill="#16a34a" />
          <Bar dataKey="Lipídios" stackId="a" fill="#ef4444" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MacrosPerMealChart;