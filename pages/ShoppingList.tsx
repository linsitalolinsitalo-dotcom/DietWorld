
import React, { useMemo, useState, useEffect } from 'react';
import { Plano, Refeicao, AlimentoPlano, Receita } from '../types';
import { useAuth } from '../hooks/useAuth';
import { getRecipesByNutri } from '../services/recipeService';
import Spinner from '../components/common/Spinner';

interface Props {
  onNavigate: (view: string) => void;
  data: Plano;
}

const ShoppingList: React.FC<Props> = ({ onNavigate, data }) => {
  const { user } = useAuth();
  const plan = data;
  const [loading, setLoading] = useState(true);
  const [recipes, setRecipes] = useState<Receita[]>([]);

  useEffect(() => {
    if (user) {
        getRecipesByNutri(user.uid).then(all => {
            const filtered = all.filter(r => plan.receitasIds?.includes(r.id!));
            setRecipes(filtered);
            setLoading(false);
        });
    }
  }, [user, plan]);

  // Fix: Added explicit type to groupedItems to avoid 'unknown' type issues in loops
  const groupedItems: { [key: string]: any[] } = useMemo(() => {
    const items: { [key: string]: { nome: string, qtd_g: number, categoria: string, extra?: string[] } } = {};
    
    // 1. Itens fixos do plano (Multiplicado por 7 dias)
    if (plan.refeicoes) {
        Object.values(plan.refeicoes).forEach((refeicao: Refeicao) => {
            if (refeicao.itens) {
                refeicao.itens.forEach((item: AlimentoPlano) => {
                    const key = `${item.nome}-${item.categoria}`.toLowerCase();
                    if (items[key]) {
                        items[key].qtd_g += (item.qtd_g * 7);
                    } else {
                        items[key] = { 
                            nome: item.nome, 
                            qtd_g: item.qtd_g * 7, 
                            categoria: item.categoria || 'Geral' 
                        };
                    }
                });
            }
        });
    }

    // 2. Itens das Receitas
    const recipeOnlyItems: { [key: string]: string[] } = {};
    recipes.forEach(recipe => {
        recipe.ingredientes.forEach(ing => {
            if (!recipeOnlyItems['Receitas']) recipeOnlyItems['Receitas'] = [];
            recipeOnlyItems['Receitas'].push(`${ing} (para ${recipe.titulo})`);
        });
    });

    // Grouping by Category
    const byCategory: { [key: string]: any[] } = {};
    Object.values(items).forEach(item => {
        if (!byCategory[item.categoria]) byCategory[item.categoria] = [];
        byCategory[item.categoria].push(item);
    });

    // Merge recipes
    if (recipeOnlyItems['Receitas']) {
        byCategory['Ingredientes das Receitas'] = recipeOnlyItems['Receitas'].map(text => ({ nome: text, isRaw: true }));
    }

    return byCategory;
  }, [plan, recipes]);

  const copyToWhatsApp = () => {
      let text = `*LISTA DE COMPRAS (7 DIAS)* 🛒\n_Gerada por DietWorld PRO_\n\n`;
      
      Object.entries(groupedItems).forEach(([cat, items]) => {
          text += `\n*${cat.toUpperCase()}*\n`;
          // Fix: Explicitly typed items as any[]
          (items as any[]).forEach((item: any) => {
              if (item.isRaw) {
                text += `[ ] ${item.nome}\n`;
              } else {
                const qtyText = item.qtd_g >= 1000 ? `${(item.qtd_g/1000).toFixed(2)} kg` : `${item.qtd_g.toFixed(0)} g`;
                text += `[ ] ${item.nome}: ${qtyText}\n`;
              }
          });
      });

      const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank');
  };

  if (loading) return <Spinner />;

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto print:p-0">
      <div className="flex flex-wrap justify-between items-center mb-6 print:hidden gap-4">
        <button onClick={() => onNavigate('viewPlan', plan)} className="text-blue-600 flex items-center gap-2 font-bold">
            <i className="fas fa-arrow-left"></i> Voltar ao Plano
        </button>
        <div className="flex gap-2">
            <button onClick={copyToWhatsApp} className="bg-green-500 text-white px-4 py-2 rounded-xl font-bold shadow-md hover:bg-green-600 transition flex items-center">
                <i className="fab fa-whatsapp mr-2"></i> Copiar p/ WhatsApp
            </button>
            <button onClick={() => window.print()} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold shadow-md hover:bg-blue-700 transition flex items-center">
                <i className="fas fa-print mr-2"></i> Imprimir PDF
            </button>
        </div>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 bg-blue-50 text-blue-600 rounded-bl-3xl font-black text-xs uppercase print:hidden">7 Dias Estimados</div>
        
        <header className="border-b-2 border-blue-600 pb-6 mb-8">
            <h1 className="text-3xl font-black text-gray-800">Lista de Compras 🛍️</h1>
            <p className="text-gray-500 mt-2">Paciente: <span className="font-bold text-blue-700">{plan.paciente.nome}</span></p>
        </header>

        {Object.keys(groupedItems).length === 0 ? (
            <p className="text-center text-gray-500 py-10">Plano sem itens registrados.</p>
        ) : (
            <div className="space-y-10">
                {Object.entries(groupedItems).map(([category, items]) => (
                    <div key={category}>
                        <h2 className="text-sm font-black text-blue-800 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-lg mb-4 inline-block">
                            {category}
                        </h2>
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-3">
                            {/* Fix: Explicitly cast items to any[] to use .map() */}
                            {(items as any[]).map((item, idx) => (
                                <li key={idx} className="flex items-center gap-4 py-2 border-b border-gray-50 last:border-0 group">
                                    <div className="w-5 h-5 border-2 border-gray-300 rounded-md print:border-gray-500 group-hover:border-blue-400 transition-colors"></div>
                                    <span className="flex-1 text-gray-700 font-medium text-sm">{item.nome}</span>
                                    {!item.isRaw && (
                                        <span className="text-blue-600 text-xs font-black bg-blue-50 px-2 py-1 rounded-md">
                                            {item.qtd_g >= 1000 ? `${(item.qtd_g/1000).toFixed(2)} kg` : `${item.qtd_g.toFixed(0)} g`}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        )}

        <footer className="mt-12 pt-6 border-t border-gray-100 text-center text-[10px] text-gray-400 uppercase tracking-widest font-bold">
            DietWorld PRO • Planejamento nutricional inteligente
        </footer>
      </div>
    </div>
  );
};

export default ShoppingList;
