
export type FormulaTMB = 
  | 'mifflin'
  | 'harris1919'
  | 'harris1984'
  | 'owen'
  | 'cunningham'
  | 'katch'
  | 'schofield'
  | 'fao';

export const FORMULAS_OPTIONS = [
  { value: 'mifflin', label: 'Mifflin-St Jeor (Padrão Atual)' },
  { value: 'harris1919', label: 'Harris-Benedict (1919)' },
  { value: 'harris1984', label: 'Harris-Benedict Revisada (1984)' },
  { value: 'owen', label: 'Owen (1986)' },
  { value: 'schofield', label: 'Schofield (1985)' },
  { value: 'fao', label: 'FAO/WHO/UNU (1985)' },
  { value: 'cunningham', label: 'Cunningham (Atletas - Requer % Gordura)' },
  { value: 'katch', label: 'Katch-McArdle (Atletas - Requer % Gordura)' },
];

interface Params {
  weight: number; // kg
  height: number; // cm
  age: number;    // anos
  gender: 'male' | 'female';
  bodyFat?: number; // %
}

export const calculateTMB = (method: FormulaTMB, params: Params): number => {
  const { weight, height, age, gender, bodyFat } = params;
  const w = weight;
  const h = height;
  const a = age;

  // Helper para Lean Body Mass (Massa Magra)
  const getLBM = () => {
    if (bodyFat === undefined || bodyFat === null) return 0;
    return w * (1 - (bodyFat / 100));
  };

  switch (method) {
    case 'mifflin':
      // (10 x peso) + (6.25 x altura) - (5 x idade) + S (+5 male, -161 female)
      let tmbMifflin = (10 * w) + (6.25 * h) - (5 * a);
      return gender === 'male' ? tmbMifflin + 5 : tmbMifflin - 161;

    case 'harris1919':
      if (gender === 'male') {
        return 66.5 + (13.75 * w) + (5.003 * h) - (6.75 * a);
      } else {
        return 655.1 + (9.563 * w) + (1.850 * h) - (4.676 * a);
      }

    case 'harris1984':
      if (gender === 'male') {
        return 88.362 + (13.397 * w) + (4.799 * h) - (5.677 * a);
      } else {
        return 447.593 + (9.247 * w) + (3.098 * h) - (4.330 * a);
      }

    case 'owen':
      if (gender === 'male') {
        return 879 + (10.2 * w);
      } else {
        return 795 + (7.18 * w);
      }

    case 'cunningham':
      // 500 + (22 * LBM)
      const lbmC = getLBM();
      if (lbmC <= 0) throw new Error("Percentual de gordura necessário para Cunningham.");
      return 500 + (22 * lbmC);

    case 'katch':
      // 370 + (21.6 * LBM)
      const lbmK = getLBM();
      if (lbmK <= 0) throw new Error("Percentual de gordura necessário para Katch-McArdle.");
      return 370 + (21.6 * lbmK);

    case 'schofield':
      // Schofield (1985) - Estimativas baseadas em peso por faixa etária
      if (gender === 'male') {
        if (a < 3) return (59.512 * w) - 30.4;
        if (a < 10) return (22.706 * w) + 504.3;
        if (a < 18) return (17.686 * w) + 658.2;
        if (a < 30) return (15.057 * w) + 692.2;
        if (a < 60) return (11.472 * w) + 873.1;
        return (11.711 * w) + 587.7; // > 60
      } else {
        if (a < 3) return (58.317 * w) - 31.1;
        if (a < 10) return (20.315 * w) + 485.9;
        if (a < 18) return (13.384 * w) + 692.6;
        if (a < 30) return (14.818 * w) + 486.6;
        if (a < 60) return (8.126 * w) + 845.6;
        return (9.082 * w) + 658.5; // > 60
      }

    case 'fao':
      // FAO/WHO/UNU (1985) - Muito similar ao Schofield, usando faixas padrão
      if (gender === 'male') {
        if (a < 3) return (60.9 * w) - 54;
        if (a < 10) return (22.7 * w) + 495;
        if (a < 18) return (17.5 * w) + 651;
        if (a < 30) return (15.3 * w) + 679;
        if (a < 60) return (11.6 * w) + 879;
        return (13.5 * w) + 487; // > 60
      } else {
        if (a < 3) return (61.0 * w) - 51;
        if (a < 10) return (22.5 * w) + 499;
        if (a < 18) return (12.2 * w) + 746;
        if (a < 30) return (14.7 * w) + 496;
        if (a < 60) return (8.7 * w) + 829;
        return (10.5 * w) + 596; // > 60
      }
      
    default:
      return 0;
  }
};
