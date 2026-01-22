
import { Alimento, Medida } from '../types';

export const mapFirebaseFoodToAlimento = (key: string, data: any): Alimento => {
  
  // Helper para limpar e converter números com segurança
  const parseNum = (val: any): number => {
    if (val === undefined || val === null) return 0;
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      // Corrige formatos como "1.200,50", "1,5" ou "1,200.50"
      let normalized = val.trim();
      if (normalized === '' || normalized === 'NA' || normalized === '*' || normalized === 'Tr' || normalized === 'tr') return 0;
      
      // Se tiver vírgula e ponto, assume formato brasileiro/europeu (1.000,00) -> remove ponto, troca virgula
      if (normalized.includes(',') && normalized.includes('.')) {
          normalized = normalized.replace(/\./g, '').replace(',', '.');
      } else if (normalized.includes(',')) {
          // Apenas virgula (1,5) -> troca por ponto
          normalized = normalized.replace(',', '.');
      }
      
      const parsed = parseFloat(normalized);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };

  // Helper para buscar valores em múltiplas chaves possíveis (prioridade para snake_case da TACO)
  const findValue = (possibleKeys: string[]): number => {
    // Lugares onde os dados podem estar no JSON (raiz ou aninhados)
    const sources = [
      data, 
      data.attributes, 
      data.attrs, 
      data.minerals, 
      data.minerais, 
      data.micronutrientes, 
      data.vitamins, 
      data.vitaminas,
      data.nutrients,
      data.nutrientes
    ].filter(s => !!s && typeof s === 'object');

    for (const source of sources) {
      for (const key of possibleKeys) {
         // Verifica a chave exata
         if (source[key] !== undefined && source[key] !== null) {
             return parseNum(source[key]);
         }
         // Verifica chave lowercase (caso o banco esteja inconsistente)
         const lowerKey = key.toLowerCase();
         if (source[lowerKey] !== undefined && source[lowerKey] !== null) {
            return parseNum(source[lowerKey]);
         }
      }
    }
    return 0;
  };

  // --- MAPPING LOGIC ---

  // Identidade
  const nome = data.description ?? data.nome ?? data.name ?? 'Alimento sem nome';
  const categoria = data.category ?? data.categoria ?? 'Geral';

  // 1. Energia e Macronutrientes Principais
  const kcal = findValue(['energia_kcal', 'kcal', 'energy_kcal', 'calorias']);
  const carboidratos = findValue(['carboidrato_g', 'carboidratos', 'carbohydrate_g', 'cho']);
  const proteinas = findValue(['proteina_g', 'proteinas', 'protein_g', 'ptn']);
  const lipidios = findValue(['lipideo_g', 'lipidios', 'total_fat', 'gorduras_totais', 'lipideos']); // "lipideo_g" é o padrão TACO

  // 2. Detalhes de Carboidratos
  const acucar = findValue(['acucar_g', 'acucar', 'sugar_g', 'sugars']);
  const fibras = findValue(['fibra_g', 'fibras', 'fiber_g', 'dietary_fiber']);

  // 3. Detalhes de Gorduras
  const gorduraSaturada = findValue(['gordura_saturada_g', 'saturada', 'saturated_fat', 'gordura_saturada']);
  const gorduraMono = findValue(['gordura_mono_g', 'mono', 'monounsaturated_fat', 'gordura_mono']);
  const gorduraPoli = findValue(['gordura_poli_g', 'poli', 'polyunsaturated_fat', 'gordura_poli']);
  const gorduraTrans = findValue(['gordura_trans_g', 'trans', 'trans_fat', 'gordura_trans']);
  const colesterol = findValue(['colesterol_mg', 'colesterol', 'cholesterol_mg']);

  // 4. Minerais
  const calcio = findValue(['calcio_mg', 'calcio', 'calcium_mg']);
  const ferro = findValue(['ferro_mg', 'ferro', 'iron_mg']);
  const sodio = findValue(['sodio_mg', 'sodio', 'sodium_mg']);
  const potassio = findValue(['potassio_mg', 'potassio', 'potassium_mg']);
  const fosforo = findValue(['fosforo_mg', 'fosforo', 'phosphorus_mg']);
  const magnesio = findValue(['magnesio_mg', 'magnesio', 'magnesium_mg']);
  const manganes = findValue(['manganes_mg', 'manganes', 'manganese_mg']);
  const selenio = findValue(['selenio_mcg', 'selenio', 'selenium_mcg']);
  const zinco = findValue(['zinco_mg', 'zinco', 'zinc_mg']);
  const cobre = findValue(['cobre_mg', 'cobre', 'copper_mg']);

  // 5. Vitaminas
  const vitaminaA = findValue(['vitamina_a_mcg', 'vitamina_a', 'retinol_mcg']);
  const vitaminaC = findValue(['vitamina_c_mg', 'vitamina_c', 'ascorbic_acid']);
  const vitaminaD = findValue(['vitamina_d_mcg', 'vitamina_d']);
  const vitaminaE = findValue(['vitamina_e_mg', 'vitamina_e']);
  const vitaminaK = findValue(['vitamina_k_mcg', 'vitamina_k']); // Menos comum na TACO básica, mas incluído

  // Complexo B
  const tiamina = findValue(['vitamina_b1_mg', 'tiamina_mg', 'tiamina', 'b1']);
  const riboflavina = findValue(['vitamina_b2_mg', 'riboflavina_mg', 'riboflavina', 'b2']);
  const niacina = findValue(['vitamina_b3_mg', 'niacina_mg', 'niacina', 'b3']);
  const acidoPantotenico = findValue(['vitamina_b5_mg', 'acido_pantotenico_mg', 'acido_pantotenico', 'b5']);
  const piridoxina = findValue(['vitamina_b6_mg', 'piridoxina_mg', 'piridoxina', 'b6']);
  const acidoFolico = findValue(['vitamina_b9_mcg', 'acido_folico_mcg', 'folato', 'b9']);
  const cobalamina = findValue(['vitamina_b12_mcg', 'cobalamina_mcg', 'cobalamina', 'b12']);
  const biotina = findValue(['biotina_mcg', 'biotina', 'b7']);

  // --- MEDIDAS CASEIRAS ---
  const medidas: Medida[] = [];
  
  // 1. Medidas Padrão
  medidas.push({ nome: 'Gramas (g)', gramas: 1 });
  medidas.push({ nome: 'Porção Padrão (100g)', gramas: 100 });

  // 2. Parse medidas do banco
  const rawMedidas = data.medidasCaseiras || data.medidas || data.measures || data.units;

  if (rawMedidas && typeof rawMedidas === 'object') {
    if (Array.isArray(rawMedidas)) {
        rawMedidas.forEach((m: any) => {
            const nomeMedida = m.label || m.nome || m.unit || 'Unidade';
            const peso = parseNum(m.weight || m.peso || m.gramas || m.qty);
            if (peso > 0) {
                medidas.push({ nome: `${nomeMedida} (${peso}g)`, gramas: peso });
            }
        });
    } else {
      for (const [k, v] of Object.entries(rawMedidas)) {
          const weight = parseNum(v);
          if (weight > 0) {
              const niceName = k.replace(/_/g, ' ');
              const label = niceName.charAt(0).toUpperCase() + niceName.slice(1);
              medidas.push({ nome: `${label} (${weight}g)`, gramas: weight });
          }
      }
    }
  }

  return {
    id: key,
    nome,
    categoria,
    porcaoPadrao_g: 100,
    medidaCaseira: '', 
    medidas, 
    
    // Macros e Energia
    kcal,
    carboidratos,
    proteinas,
    lipidios,
    
    // Gorduras e Outros
    acucar,
    fibras,
    gorduraSaturada,
    gorduraMono,
    gorduraPoli,
    gorduraTrans,
    colesterol,

    // Minerais
    calcio,
    ferro,
    sodio,
    potassio,
    fosforo,
    magnesio,
    manganes,
    selenio,
    zinco,
    cobre,

    // Vitaminas
    vitaminaA,
    tiamina,
    riboflavina,
    niacina,
    acidoPantotenico,
    piridoxina,
    acidoFolico,
    cobalamina,
    vitaminaC,
    vitaminaD,
    vitaminaE,
    vitaminaK,
    biotina
  };
};
