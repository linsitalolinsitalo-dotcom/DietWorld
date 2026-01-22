
import React, { useRef, useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Plano, Refeicao } from '../types';
import MacrosPerMealChart from './charts/MacrosPerMealChart';
import DailyMacrosPieChart from './charts/DailyMacrosPieChart';
import DetailedNutrientSummary from './DetailedNutrientSummary';

interface Props {
  plan: Plano;
  onBack: () => void;
  onNavigate?: (view: string, data?: any) => void; // Adicionado prop opcional
}

// Sub-component to handle toggle state for each meal in Viewer
const MealViewerCard: React.FC<{ refeicao: Refeicao }> = ({ refeicao }) => {
    const [isOpen, setIsOpen] = useState(true);
    const items = refeicao.itens || [];

    return (
        <div className="mb-6 border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all bg-white">
            <div 
                onClick={() => setIsOpen(!isOpen)}
                className="bg-gray-50 p-4 border-b cursor-pointer flex justify-between items-center select-none"
            >
                <h2 className="text-xl font-semibold text-blue-700 flex items-center gap-2">
                    <i className={`fas fa-chevron-${isOpen ? 'down' : 'right'} text-sm text-gray-400 w-4`}></i>
                    {refeicao.nome}
                </h2>
                <span className="font-bold text-gray-600 bg-white px-3 py-1 rounded border text-sm">
                    {refeicao.totais.kcal.toFixed(0)} kcal
                </span>
            </div>
            
            {isOpen && (
                <div className="p-4 animate-fade-in">
                     <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-blue-50 text-blue-800 text-xs uppercase">
                            <tr>
                                <th className="p-3 rounded-tl-lg">Alimento</th>
                                <th className="p-3 text-right">Qtd (g)</th>
                                <th className="p-3 text-right">Carb (g)</th>
                                <th className="p-3 text-right">Prot (g)</th>
                                <th className="p-3 text-right">Lip (g)</th>
                                <th className="p-3 text-right rounded-tr-lg">Kcal</th>
                            </tr>
                            </thead>
                            <tbody className="text-sm">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="p-4 text-center text-gray-500 bg-gray-50 italic">Nenhum alimento nesta refeição.</td>
                                </tr>
                            ) : (
                                items.map((item) => (
                                <tr key={item.id} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                                    <td className="p-3">
                                        <div className="font-medium text-gray-800">{item.nome}</div>
                                        <div className="text-xs text-gray-500">{item.medidaSelecionada.nome} x {item.quantidade}</div>
                                    </td>
                                    <td className="p-3 text-right text-gray-600">{item.qtd_g.toFixed(0)}</td>
                                    <td className="p-3 text-right text-gray-600">{item.macrosCalculados.carboidratos.toFixed(1)}</td>
                                    <td className="p-3 text-right text-gray-600">{item.macrosCalculados.proteinas.toFixed(1)}</td>
                                    <td className="p-3 text-right text-gray-600">{item.macrosCalculados.lipidios.toFixed(1)}</td>
                                    <td className="p-3 text-right font-bold text-blue-600">{item.macrosCalculados.kcal.toFixed(0)}</td>
                                </tr>
                                ))
                            )}
                            </tbody>
                            <tfoot className="bg-gray-50 font-bold text-sm text-gray-700">
                            <tr>
                                <td className="p-3">Total Refeição</td>
                                <td className="p-3"></td>
                                <td className="p-3 text-right">{refeicao.totais.carboidratos.toFixed(1)}</td>
                                <td className="p-3 text-right">{refeicao.totais.proteinas.toFixed(1)}</td>
                                <td className="p-3 text-right">{refeicao.totais.lipidios.toFixed(1)}</td>
                                <td className="p-3 text-right text-blue-700">{refeicao.totais.kcal.toFixed(0)}</td>
                            </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

const PlanViewer: React.FC<Props> = ({ plan, onBack, onNavigate }) => {
  const barChartRef = useRef<HTMLDivElement>(null);
  const pieChartRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = React.useState(false);

  const getPlanDate = () => {
      return plan.dataCriacao || (plan as any).data || 0;
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    const barChartCanvas = barChartRef.current ? await html2canvas(barChartRef.current, { scale: 2 }) : null;
    const pieChartCanvas = pieChartRef.current ? await html2canvas(pieChartRef.current, { scale: 2 }) : null;

    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    let yPos = 0;

    const drawHeader = () => {
        doc.setFillColor(37, 99, 235); 
        doc.rect(0, 0, pageWidth, 30, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('DietWorld PRO', margin, 12);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Gerado em: ${new Date().toLocaleDateString()}`, margin, 20);
        doc.setTextColor(60, 60, 60);
        yPos = 40;
    };

    drawHeader();
    doc.save(`plano-${plan.paciente.nome.replace(/\s+/g, '_')}.pdf`);
    setIsExporting(false);
  };

  const safeMeals = plan.refeicoes ? (Object.values(plan.refeicoes) as Refeicao[]) : [];

  return (
    <div className="p-4 md:p-8 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <button onClick={onBack} className="text-blue-600 hover:underline flex items-center font-bold">
            <i className="fas fa-arrow-left mr-2"></i> Voltar
          </button>
          <div className="flex flex-wrap gap-2">
            <button
                onClick={() => onNavigate && onNavigate('shoppingList', plan)}
                className="bg-orange-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-orange-600 transition flex items-center shadow-sm"
            >
                <i className="fas fa-shopping-basket mr-2"></i> Lista de Compras
            </button>
            <button
                onClick={handleExportPDF}
                disabled={isExporting}
                className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition disabled:bg-gray-400 flex items-center shadow-sm"
            >
                {isExporting ? <><i className="fas fa-spinner fa-spin mr-2"></i> Gerando...</> : <><i className="fas fa-file-pdf mr-2"></i> Baixar PDF Pro</>}
            </button>
          </div>
        </div>

        <div className="bg-white p-8 rounded-xl shadow-lg mb-8">
          <header className="border-b pb-4 mb-6">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">{plan.titulo || 'Plano Alimentar'}</h1>
                    <div className="mt-2 text-gray-600 flex items-center gap-4">
                        <span>Criado em: {new Date(getPlanDate()).toLocaleDateString()}</span>
                        {plan.paciente.whatsapp && <span className="text-green-600 font-bold"><i className="fab fa-whatsapp"></i> {plan.paciente.whatsapp}</span>}
                    </div>
                </div>
            </div>
            
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
              <div>
                  <span className="block text-xs font-bold text-gray-400 uppercase">Paciente</span>
                  <span className="text-lg font-semibold text-gray-800">{plan.paciente.nome}</span>
              </div>
              <div>
                  <span className="block text-xs font-bold text-gray-400 uppercase">Idade</span>
                  <span className="text-lg font-semibold text-gray-800">{plan.paciente.idade} anos</span>
              </div>
              <div>
                  <span className="block text-xs font-bold text-gray-400 uppercase">Meta Calórica</span>
                  <span className="text-lg font-semibold text-blue-600">
                    {plan.paciente.metaCalorica ? `${plan.paciente.metaCalorica.toFixed(0)} kcal` : '-'}
                  </span>
              </div>
            </div>
          </header>

          <main className="space-y-2">
            {safeMeals.length === 0 ? (
                <p className="text-center text-gray-500 italic py-4">Nenhuma refeição encontrada.</p>
            ) : (
                safeMeals.map((refeicao) => (
                    <MealViewerCard key={refeicao.nome} refeicao={refeicao} />
                ))
            )}
          </main>
        </div>

        <DetailedNutrientSummary plan={plan} />

        <section className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div ref={barChartRef}>
                <MacrosPerMealChart plan={plan} />
            </div>
            <div ref={pieChartRef}>
                <DailyMacrosPieChart plan={plan} />
            </div>
        </section>

      </div>
    </div>
  );
};

export default PlanViewer;
