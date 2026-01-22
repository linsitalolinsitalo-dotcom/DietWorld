
import { db } from './firebase';
import { ref, push, set, get, remove } from 'firebase/database';
import { Prescricao, PrescricaoItem } from '../types';

export const savePrescricao = async (
    idProfissional: string,
    idPaciente: string,
    pacienteNome: string,
    itens: PrescricaoItem[]
): Promise<string> => {
    if (!idProfissional) throw new Error("ID do profissional inválido (vazio).");
    if (!idPaciente) throw new Error("ID do paciente inválido (vazio).");

    try {
        const prescricoesRef = ref(db, `prescricoes/${idProfissional}`);
        const newRef = push(prescricoesRef);

        const novaPrescricao: Prescricao = {
            id: newRef.key!,
            idProfissional,
            idPaciente,
            pacienteNome,
            data: Date.now(),
            itens
        };

        await set(newRef, novaPrescricao);
        return newRef.key!;
    } catch (error) {
        console.error('Erro detalhado ao salvar prescrição:', error);
        throw error;
    }
};

export const getPrescricoesByPaciente = async (idProfissional: string, idPaciente: string): Promise<Prescricao[]> => {
    if (!idProfissional) return [];

    try {
        const dbRef = ref(db, `prescricoes/${idProfissional}`);
        const snapshot = await get(dbRef);
        
        const results: Prescricao[] = [];
        if (snapshot.exists()) {
            snapshot.forEach((child) => {
                const val = child.val();
                if (val.idPaciente === idPaciente) {
                    results.push({
                        id: child.key!,
                        ...val,
                        itens: val.itens || []
                    });
                }
            });
        }
        
        return results.sort((a, b) => b.data - a.data);

    } catch (error) {
        console.error('Erro detalhado ao buscar prescrições:', error);
        throw error;
    }
};

export const deletePrescricao = async (idProfissional: string, idPrescricao: string) => {
    if (!idPrescricao || !idProfissional) return;
    try {
        const path = `prescricoes/${idProfissional}/${idPrescricao}`;
        await remove(ref(db, path));
    } catch (error) {
        console.error('Erro detalhado ao excluir prescrição:', error);
        throw error;
    }
};
