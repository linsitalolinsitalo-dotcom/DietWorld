
import { db } from './firebase';
import { ref, get, set, push, query, orderByChild, equalTo, update } from 'firebase/database';
import { Plano, Anamnese, Calculos, UnifiedPatient, PacienteCadastro } from '../types';

export const getPatient = async (userId: string, patientId: string): Promise<PacienteCadastro | null> => {
    try {
        const patientRef = ref(db, `pacientes/${userId}/${patientId}`);
        const snapshot = await get(patientRef);
        if (snapshot.exists()) {
            return { id: snapshot.key!, ...snapshot.val() } as PacienteCadastro;
        }
        return null;
    } catch (error) {
        console.error("Erro ao buscar paciente:", error);
        throw error;
    }
};

export const criarAnamneseVazia = (userId: string, patientName: string): Anamnese => {
    return {
        userId,
        pacienteNome: patientName,
        data: Date.now(),
        motivo: '',
        habitosVida: '',
        patologias: '',
        avaliacaoClinica: '',
        sintomas: '',
        rastreamentoMetabolico: '',
        habitosAlimentares: '',
        anexos: []
    };
};

export const criarCalculosVazios = (): Calculos => {
    return {
        date: Date.now(),
        tmb: 0,
        get: 0,
        inputs: {
            peso: 0,
            altura: 0,
            idade: 0,
            sexo: 'male',
            formula: 'mifflin',
            fatorAtividade: 1.2,
            percentualGordura: 0
        }
    };
};

/**
 * Busca um paciente pelo nome exato. Se não existir, cria um novo.
 * Retorna o ID do paciente.
 */
export const findOrCreatePatient = async (userId: string, patientName: string): Promise<string> => {
    const basePath = `pacientes/${userId}`;
    const pacientesRef = ref(db, basePath);
    const nomeNormalizado = patientName.trim();

    // 1. Buscar se o paciente já existe pelo nome
    const q = query(pacientesRef, orderByChild('nome'), equalTo(nomeNormalizado));
    
    const snapshot = await get(q);

    if (snapshot.exists()) {
        // Paciente existe, retorna ID do primeiro encontrado
        const data = snapshot.val();
        return Object.keys(data)[0];
    } else {
        // Paciente não existe, criar novo
        const newPatientRef = push(pacientesRef);
        const pacienteData: UnifiedPatient = {
            id: newPatientRef.key!,
            nome: nomeNormalizado,
            planos: {}
        };
        await set(newPatientRef, pacienteData);
        return newPatientRef.key!;
    }
};

export const savePatientCalculations = async (userId: string, patientId: string, calculos: Calculos) => {
    try {
        const calcRef = ref(db, `pacientes/${userId}/${patientId}/calculos`);
        await set(calcRef, calculos);
        console.log("Cálculos salvos com sucesso.");
    } catch (error) {
        console.error("Erro ao salvar cálculos:", error);
        throw error;
    }
};

export const syncPatientData = async (user: any, plan: Plano, patientId: string) => {
    if (!user || !plan.paciente.nome || !patientId) return;

    const finalPatientRef = ref(db, `pacientes/${user.uid}/${patientId}`);
    const snapshot = await get(finalPatientRef);
    
    if (!snapshot.exists()) {
        console.error("Paciente não encontrado para sync.");
        return;
    }

    const pacienteData = snapshot.val() as UnifiedPatient;

    // 2. Verificar/Criar Anamnese
    if (!pacienteData.anamnese) {
        pacienteData.anamnese = criarAnamneseVazia(user.uid, plan.paciente.nome);
    }

    // 3. Verificar/Criar Calculos
    if (!pacienteData.calculos) {
        pacienteData.calculos = criarCalculosVazios();
        
        // Se o plano já tem dados de cálculo, preencher os cálculos vazios
        if (plan.paciente.peso && plan.paciente.altura) {
            pacienteData.calculos.tmb = plan.paciente.tmb || 0;
            pacienteData.calculos.get = plan.paciente.getCalculado || 0;
            pacienteData.calculos.inputs = {
                peso: plan.paciente.peso,
                altura: plan.paciente.altura,
                idade: plan.paciente.idade,
                sexo: plan.paciente.sexo || 'male',
                formula: plan.paciente.formulaUsada || 'mifflin',
                fatorAtividade: plan.paciente.fatorAtividade || 1.2,
                percentualGordura: plan.paciente.percentualGordura || 0
            };
        }
    }

    // 4. Vincular o Plano (Adicionar ao objeto planos)
    if (!pacienteData.planos) pacienteData.planos = {};
    
    const planId = plan.id!;
    
    // Salvamos uma referência ou o plano completo dentro do histórico do paciente
    pacienteData.planos[planId] = plan;

    // 5. Atualizar Paciente Unificado
    await update(finalPatientRef, pacienteData);

    console.log("Dados do paciente sincronizados com sucesso.");
};
