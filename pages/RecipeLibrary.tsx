
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { getRecipesByNutri, saveRecipe, deleteRecipe } from '../services/recipeService';
import { Receita } from '../types';
import Spinner from '../components/common/Spinner';

interface Props {
    onNavigate: (view: string) => void;
}

const RecipeLibrary: React.FC<Props> = ({ onNavigate }) => {
    const { user } = useAuth();
    const [recipes, setRecipes] = useState<Receita[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [formId, setFormId] = useState<string | undefined>();
    const [formTitle, setFormTitle] = useState('');
    const [formIngredients, setFormIngredients] = useState('');
    const [formSteps, setFormSteps] = useState('');

    useEffect(() => {
        if (user) load();
    }, [user]);

    const load = async () => {
        setLoading(true);
        const data = await getRecipesByNutri(user!.uid);
        setRecipes(data);
        setLoading(false);
    };

    const handleOpenModal = (recipe?: Receita) => {
        if (recipe) {
            setFormId(recipe.id);
            setFormTitle(recipe.titulo);
            setFormIngredients(recipe.ingredientes.join('\n'));
            setFormSteps(recipe.preparo);
        } else {
            setFormId(undefined);
            setFormTitle('');
            setFormIngredients('');
            setFormSteps('');
        }
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        if (!formTitle) return alert("Título obrigatório");
        const payload: Receita = {
            id: formId,
            nutriId: user!.uid,
            titulo: formTitle,
            ingredientes: formIngredients.split('\n').filter(i => i.trim() !== ''),
            preparo: formSteps
        };
        await saveRecipe(user!.uid, payload);
        setIsModalOpen(false);
        load();
    };

    const handleDelete = async (id: string) => {
        if (window.confirm("Excluir receita?")) {
            await deleteRecipe(user!.uid, id);
            load();
        }
    };

    if (loading) return <Spinner />;

    return (
        <div className="p-4 md:p-8">
            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center">
                    <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                        <i className="fas fa-arrow-left text-xl"></i>
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800">Minhas Receitas</h1>
                </div>
                <button 
                    onClick={() => handleOpenModal()}
                    className="bg-blue-600 text-white font-bold py-2 px-6 rounded-xl hover:bg-blue-700 transition flex items-center shadow-lg"
                >
                    <i className="fas fa-plus mr-2"></i> Criar Receita
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recipes.map(r => (
                    <div key={r.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition group">
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{r.titulo}</h3>
                        <p className="text-sm text-gray-500 line-clamp-3 mb-6">{r.ingredientes.length} ingredientes • {r.preparo.substring(0, 100)}...</p>
                        <div className="flex gap-2">
                            <button onClick={() => handleOpenModal(r)} className="flex-1 bg-gray-50 text-blue-600 py-2 rounded-lg font-bold hover:bg-blue-50 transition text-sm">Editar</button>
                            <button onClick={() => handleDelete(r.id!)} className="w-10 bg-gray-50 text-red-400 py-2 rounded-lg hover:bg-red-50 transition"><i className="fas fa-trash-alt"></i></button>
                        </div>
                    </div>
                ))}
                {recipes.length === 0 && (
                    <div className="col-span-full py-20 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-3xl">
                        <i className="fas fa-utensils text-4xl mb-4 opacity-20"></i>
                        <p>Nenhuma receita cadastrada ainda.</p>
                    </div>
                )}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fade-in-down">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h2 className="font-bold text-gray-800">{formId ? 'Editar Receita' : 'Nova Receita'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><i className="fas fa-times"></i></button>
                        </div>
                        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                            <div>
                                <label className="block text-xs font-black text-gray-400 uppercase mb-2">Nome da Receita</label>
                                <input 
                                    type="text" 
                                    value={formTitle}
                                    onChange={e => setFormTitle(e.target.value)}
                                    className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="Ex: Brownie Fit de Frigideira"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-black text-gray-400 uppercase mb-2">Ingredientes (um por linha)</label>
                                <textarea 
                                    value={formIngredients}
                                    onChange={e => setFormIngredients(e.target.value)}
                                    rows={6}
                                    className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                    placeholder="Ex: 2 ovos&#10;1 xícara de aveia&#10;Mel a gosto"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-black text-gray-400 uppercase mb-2">Modo de Preparo</label>
                                <textarea 
                                    value={formSteps}
                                    onChange={e => setFormSteps(e.target.value)}
                                    rows={6}
                                    className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                    placeholder="Passo 1: Misture os ovos...&#10;Passo 2: Leve ao fogo médio..."
                                />
                            </div>
                        </div>
                        <div className="p-6 bg-gray-50 border-t flex justify-end">
                            <button onClick={handleSave} className="bg-blue-600 text-white font-bold py-3 px-10 rounded-xl hover:bg-blue-700 shadow-lg transition">Salvar Receita</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RecipeLibrary;
