
import { db } from './firebase';
import { ref, push, set, get, remove, update } from 'firebase/database';
import { Avaliacao, Perimetros, Dobras, Diametros } from '../types';

const sanitizeNumber = (val: any): number => {
    if (val === undefined || val === null || val === '') return 0;
    const num = parseFloat(val);
    return isNaN(num) ? 0 : num;
};

const EMPTY_PERIMETROS: Perimetros = {
    pescoco: 0, ombro: 0, torax: 0, cintura: 0, abdomen: 0, quadril: 0,
    coxaDireita: 0, coxaEsquerda: 0, coxaProxDireita: 0, coxaProxEsquerda: 0,
    panturrilhaDireita: 0, panturrilhaEsquerda: 0,
    bracoRelaxadoDireito: 0, bracoRelaxadoEsquerdo: 0,
    bracoContraidoDireito: 0, bracoContraidoEsquerdo: 0,
    antebracoDireito: 0, antebracoEsquerdo: 0,
    punhoDireito: 0, punhoEsquerdo: 0
};

const EMPTY_DOBRAS: Dobras = {
    tricipital: 0, bicipital: 0, subescapular: 0, peitoral: 0,
    axilarMedia: 0, supraIliaca: 0, abdominal: 0, coxa: 0, panturrilha: 0
};

const EMPTY_DIAMETROS: Diametros = {
    punho: 0, femur: 0
};

export const createAvaliacao = async (
    idProfissional: string,
    idPaciente: string,
    dataISO: string,
    observacoes: string,
    perimetros: Partial<Perimetros>,
    dobras: Partial<Dobras>,
    diametros: Partial<Diametros>
): Promise<string> => {
    try {
        const avaliacoesRef = ref(db, `avaliacoes/${idProfissional}`);
        const newRef = push(avaliacoesRef);

        const sanitizedAvaliacao: Avaliacao = {
            id: newRef.key!,
            idProfissional,
            idPaciente,
            data: dataISO,
            dataTimestamp: new Date(dataISO).getTime(),
            observacoes: observacoes || '',
            perimetros: {
                ...EMPTY_PERIMETROS,
                ...Object.keys(perimetros).reduce((acc, key) => ({
                    ...acc, [key]: sanitizeNumber((perimetros as any)[key])
                }), {})
            } as Perimetros,
            dobras: {
                ...EMPTY_DOBRAS,
                ...Object.keys(dobras).reduce((acc, key) => ({
                    ...acc, [key]: sanitizeNumber((dobras as any)[key])
                }), {})
            } as Dobras,
            diametros: {
                ...EMPTY_DIAMETROS,
                ...Object.keys(diametros).reduce((acc, key) => ({
                    ...acc, [key]: sanitizeNumber((diametros as any)[key])
                }), {})
            } as Diametros
        };

        await set(newRef, sanitizedAvaliacao);
        return newRef.key!;
    } catch (error) {
        console.error('Erro ao criar avaliação:', error);
        throw error;
    }
};

export const updateAvaliacao = async (
    idAvaliacao: string,
    idProfissional: string, 
    dataISO: string,
    observacoes: string,
    perimetros: Partial<Perimetros>,
    dobras: Partial<Dobras>,
    diametros: Partial<Diametros>
) => {
    try {
        const avaliacaoRef = ref(db, `avaliacoes/${idProfissional}/${idAvaliacao}`);
        
        const updates: Partial<Avaliacao> = {
            data: dataISO,
            dataTimestamp: new Date(dataISO).getTime(),
            observacoes: observacoes || '',
            perimetros: {
                ...EMPTY_PERIMETROS,
                ...Object.keys(perimetros).reduce((acc, key) => ({
                    ...acc, [key]: sanitizeNumber((perimetros as any)[key])
                }), {})
            } as Perimetros,
            dobras: {
                ...EMPTY_DOBRAS,
                ...Object.keys(dobras).reduce((acc, key) => ({
                    ...acc, [key]: sanitizeNumber((dobras as any)[key])
                }), {})
            } as Dobras,
            diametros: {
                ...EMPTY_DIAMETROS,
                ...Object.keys(diametros).reduce((acc, key) => ({
                    ...acc, [key]: sanitizeNumber((diametros as any)[key])
                }), {})
            } as Diametros
        };

        await update(avaliacaoRef, updates);
    } catch (error) {
        console.error('Erro ao atualizar avaliação:', error);
        throw error;
    }
};

export const getAvaliacoesByPaciente = async (idProfissional: string, idPaciente: string): Promise<Avaliacao[]> => {
    try {
        const dbRef = ref(db, `avaliacoes/${idProfissional}`);
        const snapshot = await get(dbRef);
        
        const results: Avaliacao[] = [];
        if (snapshot.exists()) {
            snapshot.forEach((child) => {
                const val = child.val();
                if (val.idPaciente === idPaciente) {
                    results.push({
                        id: child.key!,
                        ...val,
                        perimetros: { ...EMPTY_PERIMETROS, ...val.perimetros },
                        dobras: { ...EMPTY_DOBRAS, ...val.dobras },
                        diametros: { ...EMPTY_DIAMETROS, ...val.diametros }
                    });
                }
            });
        }
        
        return results.sort((a, b) => {
            const dateA = new Date(a.data).getTime();
            const dateB = new Date(b.data).getTime();
            return dateA - dateB;
        });

    } catch (error) {
        console.error('Erro ao buscar avaliações:', error);
        throw error;
    }
};

export const deleteAvaliacao = async (idProfissional: string, idAvaliacao: string) => {
    try {
        await remove(ref(db, `avaliacoes/${idProfissional}/${idAvaliacao}`));
    } catch (error) {
        console.error('Erro ao excluir avaliação:', error);
        throw error;
    }
};
