export {};

// 59. Comparador de autos premium
// Tematica: autos, autos de lujo y vehiculos hiperdeportivos

interface AutoNormalizado {
  readonly modelo: string;
  readonly potenciaCv: number;
  readonly velocidadMaximaKmh: number;
  readonly precioUsd: number;
  readonly fuente: string;
}

class ErrorFuente extends Error {
  constructor(
    mensaje: string,
    readonly fuente: string,
    readonly causa: "TIMEOUT" | "FORMATO" | "SIN_DATOS",
  ) {
    super(mensaje);
    this.name = "ErrorFuente";
  }
}

// Cada fuente entrega los datos en unidades distintas
interface FuenteImperial {
  readonly modelo: string;
  readonly hp: number;
  readonly topSpeedMph: number;
  readonly msrpUsd: number;
}

interface FuenteEuropea {
  readonly nombre: string;
  readonly cv: number;
  readonly vmaxKmh: number;
  readonly precioEur: number;
}

const EUR_A_USD = 1.08;
const HP_A_CV = 1.0139;
const MPH_A_KMH = 1.60934;

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

async function fuenteImperial(modelo: string): Promise<AutoNormalizado> {
  await esperar(8);
  const catalogo: readonly FuenteImperial[] = [
    { modelo: "Porsche 911 Turbo S", hp: 640, topSpeedMph: 205, msrpUsd: 230000 },
    { modelo: "Ferrari Roma", hp: 612, topSpeedMph: 199, msrpUsd: 245000 },
  ];
  const dato = catalogo.find((item) => item.modelo === modelo);
  if (!dato) throw new ErrorFuente(`${modelo} no esta en la fuente imperial`, "imperial", "SIN_DATOS");
  return { modelo: dato.modelo, potenciaCv: Math.round(dato.hp * HP_A_CV), velocidadMaximaKmh: Math.round(dato.topSpeedMph * MPH_A_KMH), precioUsd: dato.msrpUsd, fuente: "imperial" };
}

async function fuenteEuropea(modelo: string): Promise<AutoNormalizado> {
  await esperar(4);
  const catalogo: readonly FuenteEuropea[] = [
    { nombre: "Porsche 911 Turbo S", cv: 650, vmaxKmh: 330, precioEur: 215000 },
    { nombre: "Mercedes-AMG GT", cv: 585, vmaxKmh: 318, precioEur: 160000 },
    { nombre: "Dato Roto", cv: -10, vmaxKmh: 300, precioEur: 100000 },
  ];
  const dato = catalogo.find((item) => item.nombre === modelo);
  if (!dato) throw new ErrorFuente(`${modelo} no esta en la fuente europea`, "europea", "SIN_DATOS");
  if (dato.cv <= 0) throw new ErrorFuente(`datos corruptos para ${modelo}`, "europea", "FORMATO");
  return { modelo: dato.nombre, potenciaCv: dato.cv, velocidadMaximaKmh: dato.vmaxKmh, precioUsd: Math.round(dato.precioEur * EUR_A_USD), fuente: "europea" };
}

async function fuenteLenta(modelo: string): Promise<AutoNormalizado> {
  await esperar(200);
  throw new ErrorFuente(`la fuente lenta no respondio para ${modelo}`, "lenta", "TIMEOUT");
}

function conLimite<T>(promesa: Promise<T>, milisegundos: number, fuente: string): Promise<T> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new ErrorFuente(`${fuente} supero ${milisegundos} ms`, fuente, "TIMEOUT")), milisegundos);
  });
  return Promise.race([promesa, limite]).finally(() => {
    if (temporizador) clearTimeout(temporizador);
  });
}

// Usa la primera fuente que responda bien (Promise.any) y descarta el resto
async function obtenerAuto(modelo: string): Promise<AutoNormalizado> {
  try {
    return await Promise.any([conLimite(fuenteImperial(modelo), 50, "imperial"), conLimite(fuenteEuropea(modelo), 50, "europea"), conLimite(fuenteLenta(modelo), 50, "lenta")]);
  } catch (error) {
    if (error instanceof AggregateError) {
      const causas = error.errors.map((causa) => (causa instanceof ErrorFuente ? `${causa.fuente}:${causa.causa}` : "desconocida")).join(", ");
      throw new ErrorFuente(`ninguna fuente tiene ${modelo} (${causas})`, "todas", "SIN_DATOS");
    }
    throw error;
  }
}

function puntaje(auto: AutoNormalizado): number {
  return Math.round(auto.potenciaCv * 0.5 + auto.velocidadMaximaKmh * 0.4 - auto.precioUsd / 5000);
}

function clasificar(autos: readonly AutoNormalizado[]): AutoNormalizado[] {
  return [...autos].sort((a, b) => puntaje(b) - puntaje(a) || a.modelo.localeCompare(b.modelo));
}

async function main(): Promise<void> {
  const modelos = ["Porsche 911 Turbo S", "Ferrari Roma", "Mercedes-AMG GT", "Dato Roto", "Modelo Fantasma"];
  const resultados = await Promise.allSettled(modelos.map((modelo) => obtenerAuto(modelo)));
  const autos: AutoNormalizado[] = [];

  console.log("=== Consulta de modelos ===");
  resultados.forEach((resultado, indice) => {
    if (resultado.status === "fulfilled") {
      autos.push(resultado.value);
      console.log(`OK    ${modelos[indice]} (fuente ${resultado.value.fuente})`);
    } else {
      console.log(`ERROR ${modelos[indice]}: ${resultado.reason instanceof Error ? resultado.reason.message : "desconocido"}`);
    }
  });

  console.log("=== Comparacion (unidades normalizadas a CV, km/h y USD) ===");
  clasificar(autos).forEach((auto, indice) => {
    console.log(`${indice + 1}. ${auto.modelo}: ${auto.potenciaCv} CV | ${auto.velocidadMaximaKmh} km/h | USD ${auto.precioUsd} | puntaje ${puntaje(auto)}`);
  });
  console.log(`Caso limite, comparar una lista vacia: ${clasificar([]).length} autos`);
}

await main();
