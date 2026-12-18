export {};

// 27. Validador de formulas quimicas
// Tematica: formulas quimicas

type Conteo = Map<string, number>;

const MASA_ATOMICA: Readonly<Record<string, number>> = {
  H: 1.008,
  C: 12.011,
  N: 14.007,
  O: 15.999,
  Na: 22.99,
  Mg: 24.305,
  P: 30.974,
  S: 32.06,
  Cl: 35.45,
  K: 39.098,
  Ca: 40.078,
  Fe: 55.845,
};

type ResultadoFormula =
  | { readonly valida: true; readonly formula: string; readonly atomos: Conteo; readonly masaMolar: number }
  | { readonly valida: false; readonly formula: string; readonly error: string };

function sumarConteo(destino: Conteo, origen: Conteo, factor: number): void {
  origen.forEach((cantidad, elemento) => destino.set(elemento, (destino.get(elemento) ?? 0) + cantidad * factor));
}

// Lee un numero a partir de la posicion indicada; devuelve 1 si no hay digitos
function leerNumero(formula: string, inicio: number): { valor: number; siguiente: number } {
  let fin = inicio;
  while (fin < formula.length && /\d/.test(formula.charAt(fin))) fin += 1;
  return fin === inicio ? { valor: 1, siguiente: inicio } : { valor: Number(formula.slice(inicio, fin)), siguiente: fin };
}

// Analiza el grupo desde "inicio" hasta cerrar un parentesis o terminar el texto
function analizarGrupo(formula: string, inicio: number, anidado: boolean): { conteo: Conteo; siguiente: number } {
  const conteo: Conteo = new Map();
  let i = inicio;
  while (i < formula.length) {
    const caracter = formula.charAt(i);
    if (caracter === "(") {
      const interno = analizarGrupo(formula, i + 1, true);
      const multiplicador = leerNumero(formula, interno.siguiente);
      if (multiplicador.valor === 0) throw new Error("el subindice no puede ser cero");
      sumarConteo(conteo, interno.conteo, multiplicador.valor);
      i = multiplicador.siguiente;
    } else if (caracter === ")") {
      if (!anidado) throw new Error("parentesis de cierre sin apertura");
      return { conteo, siguiente: i + 1 };
    } else if (/[A-Z]/.test(caracter)) {
      const simbolo = /[a-z]/.test(formula.charAt(i + 1)) ? formula.slice(i, i + 2) : caracter;
      if (!(simbolo in MASA_ATOMICA)) throw new Error(`elemento desconocido: ${simbolo}`);
      const cantidad = leerNumero(formula, i + simbolo.length);
      if (cantidad.valor === 0) throw new Error("el subindice no puede ser cero");
      conteo.set(simbolo, (conteo.get(simbolo) ?? 0) + cantidad.valor);
      i = cantidad.siguiente;
    } else {
      throw new Error(`caracter no valido: "${caracter}"`);
    }
  }
  if (anidado) throw new Error("parentesis de apertura sin cierre");
  return { conteo, siguiente: i };
}

function validarFormula(formula: string): ResultadoFormula {
  if (formula.trim() === "") return { valida: false, formula, error: "la formula esta vacia" };
  try {
    const { conteo } = analizarGrupo(formula, 0, false);
    const masaMolar = [...conteo].reduce((total, [elemento, cantidad]) => total + (MASA_ATOMICA[elemento] ?? 0) * cantidad, 0);
    return { valida: true, formula, atomos: conteo, masaMolar: Math.round(masaMolar * 100) / 100 };
  } catch (error) {
    return { valida: false, formula, error: error instanceof Error ? error.message : "error desconocido" };
  }
}

function describirAtomos(atomos: Conteo): string {
  return [...atomos].map(([elemento, cantidad]) => `${elemento}${cantidad}`).join(" ");
}

const entradas: readonly string[] = ["H2O", "CO2", "C6H12O6", "Ca(OH)2", "Fe2(SO4)3", "NaCl", "Xx2", "H2(O", "H2O)", "h2o", "", "H0"];
const resultados = entradas.map(validarFormula);

console.log("=== Validacion de formulas ===");
resultados.forEach((resultado) => {
  if (resultado.valida) {
    console.log(`OK    ${resultado.formula.padEnd(10)} atomos: ${describirAtomos(resultado.atomos).padEnd(16)} masa molar ${resultado.masaMolar} g/mol`);
  } else {
    console.log(`ERROR ${(resultado.formula || "(vacia)").padEnd(10)} ${resultado.error}`);
  }
});

const validas = resultados.filter((resultado): resultado is Extract<ResultadoFormula, { valida: true }> => resultado.valida);
const elementosUsados = new Set(validas.flatMap((resultado) => [...resultado.atomos.keys()]));
const mayor = validas.reduce<(typeof validas)[number] | undefined>((max, actual) => (max === undefined || actual.masaMolar > max.masaMolar ? actual : max), undefined);
console.log(`Formulas validas: ${validas.length} de ${entradas.length}`);
console.log(`Elementos distintos: ${[...elementosUsados].sort().join(", ")}`);
console.log(mayor ? `Mayor masa molar: ${mayor.formula} (${mayor.masaMolar} g/mol)` : "Sin formulas validas");
