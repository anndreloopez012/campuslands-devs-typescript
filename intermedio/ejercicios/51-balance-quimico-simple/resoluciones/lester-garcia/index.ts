export {};

// 51. Balance quimico simple
// Tematica: formulas quimicas

type Conteo = Map<string, number>;

interface Especie {
  readonly formula: string;
  coeficiente: number;
}

interface Reaccion {
  readonly id: string;
  readonly reactivos: readonly string[];
  readonly productos: readonly string[];
}

interface ReaccionBalanceada {
  readonly id: string;
  readonly ecuacion: string;
}

class ErrorQuimico extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "FORMULA_INVALIDA" | "SIN_BALANCE" | "NO_ENCONTRADA" | "SERVICIO_NO_DISPONIBLE",
  ) {
    super(mensaje);
    this.name = "ErrorQuimico";
  }
}

const COEFICIENTE_MAXIMO = 6;

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

// Cuenta atomos de formulas simples como H2O o CO2 (sin parentesis)
function contarAtomos(formula: string): Conteo {
  const conteo: Conteo = new Map();
  const coincidencias = [...formula.matchAll(/([A-Z][a-z]?)(\d*)/g)];
  if (coincidencias.map((m) => m[0]).join("") !== formula || formula === "") {
    throw new ErrorQuimico(`Formula invalida: "${formula}"`, "FORMULA_INVALIDA");
  }
  coincidencias.forEach(([, simbolo, cantidad]) => {
    const clave = simbolo as string;
    conteo.set(clave, (conteo.get(clave) ?? 0) + (cantidad === "" ? 1 : Number(cantidad)));
  });
  return conteo;
}

function atomosTotales(especies: readonly Especie[]): Conteo {
  const total: Conteo = new Map();
  especies.forEach((especie) => {
    contarAtomos(especie.formula).forEach((cantidad, simbolo) => total.set(simbolo, (total.get(simbolo) ?? 0) + cantidad * especie.coeficiente));
  });
  return total;
}

function estaBalanceada(reactivos: readonly Especie[], productos: readonly Especie[]): boolean {
  const izquierda = atomosTotales(reactivos);
  const derecha = atomosTotales(productos);
  if (izquierda.size !== derecha.size) return false;
  return [...izquierda].every(([simbolo, cantidad]) => derecha.get(simbolo) === cantidad);
}

// Busca los coeficientes enteros mas pequenos que balancean la ecuacion
function balancear(reaccion: Reaccion): ReaccionBalanceada {
  const especies: Especie[] = [...reaccion.reactivos, ...reaccion.productos].map((formula) => ({ formula, coeficiente: 1 }));
  const cantidadReactivos = reaccion.reactivos.length;
  especies.forEach((especie) => contarAtomos(especie.formula));

  const probar = (indice: number): boolean => {
    if (indice === especies.length) return estaBalanceada(especies.slice(0, cantidadReactivos), especies.slice(cantidadReactivos));
    const especie = especies[indice] as Especie;
    for (let coeficiente = 1; coeficiente <= COEFICIENTE_MAXIMO; coeficiente += 1) {
      especie.coeficiente = coeficiente;
      if (probar(indice + 1)) return true;
    }
    return false;
  };

  if (!probar(0)) throw new ErrorQuimico(`No se pudo balancear ${reaccion.id} con coeficientes hasta ${COEFICIENTE_MAXIMO}`, "SIN_BALANCE");
  const texto = (lista: readonly Especie[]): string => lista.map((e) => `${e.coeficiente === 1 ? "" : e.coeficiente}${e.formula}`).join(" + ");
  return { id: reaccion.id, ecuacion: `${texto(especies.slice(0, cantidadReactivos))} -> ${texto(especies.slice(cantidadReactivos))}` };
}

// API simulada con latencia y una falla transitoria en la primera llamada
class ApiReacciones {
  private llamadas = 0;

  constructor(private readonly datos: readonly Reaccion[]) {}

  async obtener(id: string): Promise<Reaccion> {
    this.llamadas += 1;
    await esperar(5);
    if (this.llamadas === 1) throw new ErrorQuimico("El servicio de reacciones no responde", "SERVICIO_NO_DISPONIBLE");
    const reaccion = this.datos.find((item) => item.id === id);
    if (!reaccion) throw new ErrorQuimico(`La reaccion ${id} no existe`, "NO_ENCONTRADA");
    return reaccion;
  }
}

async function conReintentos<T>(operacion: () => Promise<T>, intentos: number): Promise<T> {
  let ultimoError: unknown;
  for (let intento = 1; intento <= intentos; intento += 1) {
    try {
      return await operacion();
    } catch (error) {
      ultimoError = error;
      if (!(error instanceof ErrorQuimico) || error.codigo !== "SERVICIO_NO_DISPONIBLE") throw error;
      console.log(`  intento ${intento} fallo (${error.message}), reintentando...`);
      await esperar(5);
    }
  }
  throw ultimoError;
}

const api = new ApiReacciones([
  { id: "agua", reactivos: ["H2", "O2"], productos: ["H2O"] },
  { id: "combustion-metano", reactivos: ["CH4", "O2"], productos: ["CO2", "H2O"] },
  { id: "amoniaco", reactivos: ["N2", "H2"], productos: ["NH3"] },
  { id: "formula-rota", reactivos: ["h2", "O2"], productos: ["H2O"] },
  { id: "imposible", reactivos: ["H2"], productos: ["O2"] },
]);

async function main(): Promise<void> {
  console.log("=== Balance de reacciones ===");
  for (const id of ["agua", "combustion-metano", "amoniaco", "formula-rota", "imposible", "no-existe"]) {
    try {
      const reaccion = await conReintentos(() => api.obtener(id), 3);
      console.log(`${id}: ${balancear(reaccion).ecuacion}`);
    } catch (error) {
      console.log(error instanceof ErrorQuimico ? `${id}: ERROR [${error.codigo}] ${error.message}` : `${id}: error inesperado`);
    }
  }
}

await main();
