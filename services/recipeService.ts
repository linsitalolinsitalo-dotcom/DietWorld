
import { db } from './firebase';
import { ref, push, set, get, remove, update } from 'firebase/database';
import { Receita } from '../types';

export const saveRecipe = async (nutriId: string, recipe: Receita): Promise<string> => {
    try {
        if (recipe.id) {
            await update(ref(db, `receitas/${nutriId}/${recipe.id}`), recipe);
            return recipe.id;
        } else {
            const newRef = push(ref(db, `receitas/${nutriId}`));
            const newRecipe = { ...recipe, id: newRef.key! };
            await set(newRef, newRecipe);
            return newRef.key!;
        }
    } catch (error) {
        console.error("Erro ao salvar receita:", error);
        throw error;
    }
};

export const getRecipesByNutri = async (nutriId: string): Promise<Receita[]> => {
    try {
        const snap = await get(ref(db, `receitas/${nutriId}`));
        const data: Receita[] = [];
        if (snap.exists()) {
            snap.forEach(child => {
                data.push({ id: child.key!, ...child.val() });
            });
        }
        return data;
    } catch (error) {
        console.error("Erro ao buscar receitas:", error);
        return [];
    }
};

export const deleteRecipe = async (nutriId: string, recipeId: string) => {
    await remove(ref(db, `receitas/${nutriId}/${recipeId}`));
};
