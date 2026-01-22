
import { Alimento, Macros } from '../types';

export const calculateNutrients = (food: Alimento, grams: number): Macros => {
  const ratio = grams / 100; // A base de dados é sempre por 100g

  // Helper para evitar NaN e garantir número seguro
  const c = (val: number | undefined) => (val || 0) * ratio;

  return {
    kcal: c(food.kcal),
    carboidratos: c(food.carboidratos),
    proteinas: c(food.proteinas),
    lipidios: c(food.lipidios),
    
    // Detalhes
    acucar: c(food.acucar),
    fibras: c(food.fibras),
    
    // Gorduras
    gorduraSaturada: c(food.gorduraSaturada),
    gorduraMono: c(food.gorduraMono),
    gorduraPoli: c(food.gorduraPoli),
    gorduraTrans: c(food.gorduraTrans),
    colesterol: c(food.colesterol),

    // Minerais
    calcio: c(food.calcio),
    ferro: c(food.ferro),
    sodio: c(food.sodio),
    potassio: c(food.potassio),
    fosforo: c(food.fosforo),
    magnesio: c(food.magnesio),
    manganes: c(food.manganes),
    selenio: c(food.selenio),
    zinco: c(food.zinco),
    cobre: c(food.cobre),

    // Vitaminas
    vitaminaA: c(food.vitaminaA),
    tiamina: c(food.tiamina),
    riboflavina: c(food.riboflavina),
    niacina: c(food.niacina),
    acidoPantotenico: c(food.acidoPantotenico),
    piridoxina: c(food.piridoxina),
    acidoFolico: c(food.acidoFolico),
    cobalamina: c(food.cobalamina),
    vitaminaC: c(food.vitaminaC),
    vitaminaD: c(food.vitaminaD),
    vitaminaE: c(food.vitaminaE),
    vitaminaK: c(food.vitaminaK),
    biotina: c(food.biotina),
  };
};

export const sumNutrients = (items: Macros[]): Macros => {
  // Objeto inicial zerado para garantir que a soma comece limpa
  const total: Macros = {
    kcal: 0, carboidratos: 0, proteinas: 0, lipidios: 0,
    acucar: 0, fibras: 0,
    gorduraSaturada: 0, gorduraMono: 0, gorduraPoli: 0, gorduraTrans: 0, colesterol: 0,
    calcio: 0, ferro: 0, sodio: 0, potassio: 0, fosforo: 0, magnesio: 0, manganes: 0, selenio: 0, zinco: 0, cobre: 0,
    vitaminaA: 0, tiamina: 0, riboflavina: 0, niacina: 0, acidoPantotenico: 0, piridoxina: 0, acidoFolico: 0, cobalamina: 0,
    vitaminaC: 0, vitaminaD: 0, vitaminaE: 0, vitaminaK: 0, biotina: 0
  };

  items.forEach(curr => {
    total.kcal += (curr.kcal || 0);
    total.carboidratos += (curr.carboidratos || 0);
    total.proteinas += (curr.proteinas || 0);
    total.lipidios += (curr.lipidios || 0);
    
    total.acucar = (total.acucar || 0) + (curr.acucar || 0);
    total.fibras = (total.fibras || 0) + (curr.fibras || 0);
    
    total.gorduraSaturada = (total.gorduraSaturada || 0) + (curr.gorduraSaturada || 0);
    total.gorduraMono = (total.gorduraMono || 0) + (curr.gorduraMono || 0);
    total.gorduraPoli = (total.gorduraPoli || 0) + (curr.gorduraPoli || 0);
    total.gorduraTrans = (total.gorduraTrans || 0) + (curr.gorduraTrans || 0);
    total.colesterol = (total.colesterol || 0) + (curr.colesterol || 0);

    total.calcio = (total.calcio || 0) + (curr.calcio || 0);
    total.ferro = (total.ferro || 0) + (curr.ferro || 0);
    total.sodio = (total.sodio || 0) + (curr.sodio || 0);
    total.potassio = (total.potassio || 0) + (curr.potassio || 0);
    total.fosforo = (total.fosforo || 0) + (curr.fosforo || 0);
    total.magnesio = (total.magnesio || 0) + (curr.magnesio || 0);
    total.manganes = (total.manganes || 0) + (curr.manganes || 0);
    total.selenio = (total.selenio || 0) + (curr.selenio || 0);
    total.zinco = (total.zinco || 0) + (curr.zinco || 0);
    total.cobre = (total.cobre || 0) + (curr.cobre || 0);

    total.vitaminaA = (total.vitaminaA || 0) + (curr.vitaminaA || 0);
    total.tiamina = (total.tiamina || 0) + (curr.tiamina || 0);
    total.riboflavina = (total.riboflavina || 0) + (curr.riboflavina || 0);
    total.niacina = (total.niacina || 0) + (curr.niacina || 0);
    total.acidoPantotenico = (total.acidoPantotenico || 0) + (curr.acidoPantotenico || 0);
    total.piridoxina = (total.piridoxina || 0) + (curr.piridoxina || 0);
    total.acidoFolico = (total.acidoFolico || 0) + (curr.acidoFolico || 0);
    total.cobalamina = (total.cobalamina || 0) + (curr.cobalamina || 0);
    total.vitaminaC = (total.vitaminaC || 0) + (curr.vitaminaC || 0);
    total.vitaminaD = (total.vitaminaD || 0) + (curr.vitaminaD || 0);
    total.vitaminaE = (total.vitaminaE || 0) + (curr.vitaminaE || 0);
    total.vitaminaK = (total.vitaminaK || 0) + (curr.vitaminaK || 0);
    total.biotina = (total.biotina || 0) + (curr.biotina || 0);
  });

  return total;
};
