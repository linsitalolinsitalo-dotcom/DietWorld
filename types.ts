
import { User as FirebaseUser } from 'firebase/auth';

export type AppView = 
  | 'dashboard' 
  | 'myPlans' 
  | 'viewPlan' 
  | 'createPlan' 
  | 'editPlan' 
  | 'foodList' 
  | 'calculations' 
  | 'anamnese' 
  | 'patients' 
  | 'newPatient' 
  | 'diary' 
  | 'avaliacao' 
  | 'prescricao' 
  | 'agenda'
  | 'shoppingList'
  | 'patientPortal' 
  | 'patientMonitoring' 
  | 'recipeLibrary'
  | 'settings' // Nova View
  | 'addFood';

// Definição de Tema
export type ThemeID = 'light' | 'dark' | 'earth' | 'sunset' | 'custom';

export interface ThemeColors {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    textPrimary: string;
    textSecondary: string;
    border: string;
}

export interface ThemeConfig {
    id: ThemeID;
    dark: boolean;
    colors: ThemeColors;
}

// ... (Restante das interfaces mantido para não quebrar o app)
export interface RecipeIngredient {
    nome: string;
    quantidade?: string;
}

export interface Receita {
    id?: string;
    nutriId: string;
    titulo: string;
    ingredientes: string[];
    preparo: string;
    macros?: {
        kcal?: number;
        carb?: number;
        prot?: number;
        lip?: number;
    };
    categoria?: string;
}

export interface ReminderSettings {
    enabled: boolean;
    waterInterval: number;
    meals: { [key: string]: string; };
}

export interface PatientDiaryRecord {
    note: string;
    photoUrl?: string;
    timestamp: number;
}

export interface HabitCheckIn {
    value: number | boolean;
    target: number;
}

export interface PacienteCadastro {
  id?: string;
  nome: string;
  idade: number;
  sexo: 'Masculino' | 'Feminino';
  peso: number;
  altura: number;
  objetivo: string;
  criadoEm: number;
  whatsapp?: string;
  metaAgua?: number;
  config_lembretes?: ReminderSettings;
}

export interface Macros {
  kcal: number;
  carboidratos: number;
  proteinas: number;
  lipidios: number;
  acucar?: number;
  fibras?: number;
  gorduraSaturada?: number;
  gorduraMono?: number;
  gorduraPoli?: number;
  gorduraTrans?: number;
  colesterol?: number;
  calcio?: number;
  ferro?: number;
  sodio?: number;
  potassio?: number;
  fosforo?: number;
  magnesio?: number;
  manganes?: number;
  selenio?: number;
  zinco?: number;
  cobre?: number;
  vitaminaA?: number;
  tiamina?: number;
  riboflavina?: number;
  niacina?: number;
  acidoPantotenico?: number;
  piridoxina?: number;
  acidoFolico?: number;
  cobalamina?: number;
  vitaminaC?: number;
  vitaminaD?: number;
  vitaminaE?: number;
  vitaminaK?: number;
  biotina?: number;
}

export interface Medida {
  nome: string;
  gramas: number;
}

export interface Alimento extends Macros {
  id?: string;
  nome: string;
  categoria: string;
  medidaCaseira?: string; 
  medidas: Medida[]; 
  porcaoPadrao_g: number;
}

export interface AlimentoPlano extends Alimento {
  qtd_g: number; 
  medidaSelecionada: Medida; 
  quantidade: number; 
  macrosCalculados: Macros;
}

export interface Refeicao {
  nome: string;
  itens: AlimentoPlano[];
  totais: Macros;
}

export interface Paciente {
  nome: string;
  idade: number;
  obs: string;
  sexo?: 'male' | 'female';
  peso?: number;
  altura?: number;
  percentualGordura?: number;
  formulaUsada?: string;
  fatorAtividade?: number;
  tmb?: number;
  getCalculado?: number;
  metaCalorica?: number;
}

export interface Plano {
  id?: string;
  userId: string;
  idProfissional: string;
  idPaciente?: string; 
  titulo?: string;
  paciente: Paciente;
  dataCriacao: number;
  refeicoes: {
    [key: string]: Refeicao;
  };
  totaisDiarios: Macros;
  receitasIds?: string[];
}

export interface AnamneseFile {
  name: string;
  data: string;
  type: string;
}

export interface Anamnese {
  id?: string;
  userId: string;
  pacienteNome: string;
  data: number;
  motivo: string;
  habitosVida?: string;
  patologias?: string;
  avaliacaoClinica?: string;
  sintomas?: string;
  rastreamentoMetabolico?: string;
  habitosAlimentares?: string;
  anexos?: AnamneseFile[];
}

export interface Calculos {
    id?: string;
    date: number;
    tmb: number;
    get: number;
    inputs: {
        peso: number;
        altura: number;
        idade: number;
        sexo: 'male' | 'female';
        formula: string;
        fatorAtividade: number;
        percentualGordura?: number;
    };
}

export interface DiarioRefeicao {
    fotos: string[];
    observacao?: string;
}

export interface DiarioEntry {
    id?: string;
    userId: string;
    patientId: string;
    patientName: string;
    data: number;
    observacoesGerais?: string;
    refeicoes: {
        cafeDaManha?: DiarioRefeicao;
        lancheManha?: DiarioRefeicao;
        almoco?: DiarioRefeicao;
        lancheTarde?: DiarioRefeicao;
        jantar?: DiarioRefeicao;
        ceia?: DiarioRefeicao;
    };
}

export interface Perimetros {
    pescoco: number;
    torax: number;
    cintura: number;
    abdomen: number;
    quadril: number;
    coxaDireita: number;
    coxaEsquerda: number;
    panturrilhaDireita: number;
    panturrilhaEsquerda: number;
    bracoRelaxadoDireito: number;
    bracoRelaxadoEsquerdo: number;
    bracoContraidoDireito: number;
    bracoContraidoEsquerdo: number;
    antebracoDireito: number;
    antebracoEsquerdo: number;
    punhoDireito: number;
    punhoEsquerdo: number;
    ombro: number;
    coxaProxDireita: number;
    coxaProxEsquerda: number;
}

export interface Dobras {
    tricipital: number;
    bicipital: number;
    subescapular: number;
    peitoral: number;
    axilarMedia: number;
    supraIliaca: number;
    abdominal: number;
    coxa: number;
    panturrilha: number;
}

export interface Diametros {
    punho: number;
    femur: number;
}

export interface Avaliacao {
    id?: string;
    idPaciente: string;
    idProfissional: string;
    data: string;
    dataTimestamp?: number;
    observacoes: string;
    perimetros: Perimetros;
    dobras: Dobras;
    diametros: Diametros;
}

export interface PrescricaoItem {
    id: string;
    nome: string;
    dosagem: string;
    unidade: 'mg' | 'g' | 'mcg' | 'UI' | 'ml' | 'gotas' | 'cp';
    instrucoes: string;
}

export interface Prescricao {
    id?: string;
    idProfissional: string;
    idPaciente: string;
    pacienteNome: string;
    data: number;
    itens: PrescricaoItem[];
}

export type AppointmentStatus = 'pendente' | 'confirmado' | 'concluido' | 'cancelado';
export type AppointmentType = 'presencial' | 'online' | 'acompanhamento' | 'retorno' | 'avaliacao';

export interface Agendamento {
    id?: string;
    idProfissional: string;
    idPaciente: string;
    nomePaciente: string;
    dataHora: number;
    motivo: string;
    tipo: AppointmentType;
    status: AppointmentStatus;
    observacoes?: string;
}

export interface UnifiedPatient {
    id: string;
    nome: string;
    anamnese?: Anamnese;
    calculos?: Calculos;
    planos?: { [key: string]: Plano };
    avaliacoes?: { [key: string]: Avaliacao };
}

export interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
}
