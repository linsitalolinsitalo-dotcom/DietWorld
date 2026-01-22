
import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Plano } from '../../types';

interface ChartProps {
  plan: Plano;
}

const COLORS = {
  Carboidratos: '#3b82f6',
  Proteínas: '#16a34a',
  Lipídios: '#ef4444',
};

const DailyMacrosPieChart: React.FC<ChartProps> = ({ plan }) => {
  const { carboidratos, proteinas, lipidios } = plan.totaisDiarios;
  const totalMacros = carboidratos + proteinas + lipidios;

  const data = [
    { name: 'Carboidratos', value: parseFloat(carboidratos.toFixed(2)) },
    { name: 'Proteínas', value: parseFloat(proteinas.toFixed(2)) },
    { name: 'Lipídios', value: parseFloat(lipidios.toFixed(2)) },
  ].filter(d => d.value > 0);

  if (totalMacros === 0) {
    return (
      <div className="w-full h-80 bg-white p-4 rounded-lg shadow flex items-center justify-center">
        <p className="text-gray-500">Adicione alimentos para ver o gráfico.</p>
      </div>
    );
  }

  const RADIAN = Math.PI / 180;
  const renderCustomizedLabel = <T extends { cx: number; cy: number; midAngle: number; innerRadius: number; outerRadius: number; percent: number; index: number; }>({ cx, cy, midAngle, innerRadius, outerRadius, percent }: T) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };
  
  return (
    <div className="w-full h-80 bg-white p-4 rounded-lg shadow">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">Distribuição de Macros Diários (%)</h3>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={renderCustomizedLabel}
            outerRadius={110}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry) => (
              <Cell key={`cell-${entry.name}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => `${value}g`} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DailyMacrosPieChart;
