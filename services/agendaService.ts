
import { db } from './firebase';
import { ref, push, set, get, remove, update } from 'firebase/database';
import { Agendamento, AppointmentStatus } from '../types';

export const saveAgendamento = async (agendamento: Agendamento): Promise<string> => {
    const professionalId = agendamento.idProfissional;
    if (!professionalId) throw new Error("ID do profissional não fornecido.");

    try {
        if (agendamento.id) {
            // Atualizar existente
            const agendaRef = ref(db, `agendamentos/${professionalId}/${agendamento.id}`);
            await set(agendaRef, agendamento);
            return agendamento.id;
        } else {
            // Criar novo
            const agendaRef = ref(db, `agendamentos/${professionalId}`);
            const newRef = push(agendaRef);
            const newAgendamento = { ...agendamento, id: newRef.key! };
            await set(newRef, newAgendamento);
            return newRef.key!;
        }
    } catch (error) {
        console.error('Erro detalhado ao salvar agendamento:', error);
        throw error;
    }
};

export const getAgendamentosByProfissional = async (idProfissional: string): Promise<Agendamento[]> => {
    if (!idProfissional) return [];
    
    try {
        const agendaRef = ref(db, `agendamentos/${idProfissional}`);
        const snapshot = await get(agendaRef);
        
        const results: Agendamento[] = [];
        if (snapshot.exists()) {
            snapshot.forEach((child) => {
                results.push({ id: child.key!, ...child.val() });
            });
        }
        
        return results.sort((a, b) => a.dataHora - b.dataHora);
    } catch (error) {
        console.error('Erro detalhado ao buscar agendamentos:', error);
        throw error;
    }
};

export const updateAgendamentoStatus = async (id: string, professionalId: string, status: AppointmentStatus) => {
    if (!id || !professionalId) return;
    try {
        const agendaRef = ref(db, `agendamentos/${professionalId}/${id}`);
        await update(agendaRef, { status });
    } catch (error) {
        console.error('Erro ao atualizar status:', error);
        throw error;
    }
};

export const deleteAgendamento = async (id: string, professionalId: string) => {
    if (!id || !professionalId) return;
    try {
        await remove(ref(db, `agendamentos/${professionalId}/${id}`));
    } catch (error) {
        console.error('Erro ao excluir agendamento:', error);
        throw error;
    }
};
