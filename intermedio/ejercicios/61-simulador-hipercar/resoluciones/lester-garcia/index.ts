export {};

// 61. Simulador de aceleracion hypercar
// Tematica: autos, autos de lujo y vehiculos hiperdeportivos

type Fase = "detenido" | "acelerando" | "frenando" | "terminado";

interface Estado {
  readonly fase: Fase;
  readonly tiempoS: number;
  readonly velocidadKmh: number;
  readonly marcha: number;
  readonly marcas: Readonly<Record<string, number>>;
  readonly error?: string;
}

type Accion =
  | { readonly tipo: "arrancar" }
  | { readonly tipo: "tick"; readonly dtS: number }
  | { readonly tipo: "subir-marcha" }
  | { readonly tipo: "frenar" }
  | { readonly tipo: "reiniciar" };

const VELOCIDAD_OBJETIVO_KMH = 300;
const MARCHAS = 7;
// Aceleracion en km/h por segundo segun la marcha: fuerte en las bajas, menor en las altas
const ACELERACION_POR_MARCHA: readonly number[] = [0, 42, 36, 30, 24, 18, 13, 9];
const VELOCIDAD_MAXIMA_POR_MARCHA: readonly number[] = [0, 75, 120, 170, 215, 255, 285, 330];
const FRENADO_KMH_S = 55;
const HITOS: readonly number[] = [100, 200, 300];

const inicial: Estado = { fase: "detenido", tiempoS: 0, velocidadKmh: 0, marcha: 1, marcas: {} };

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function registrarHitos(anterior: Estado, velocidad: number, tiempo: number): Readonly<Record<string, number>> {
  const marcas: Record<string, number> = { ...anterior.marcas };
  HITOS.forEach((hito) => {
    if (velocidad >= hito && marcas[`0-${hito}`] === undefined) marcas[`0-${hito}`] = redondear(tiempo);
  });
  return marcas;
}

function rechazar(estado: Estado, error: string): Estado {
  return { ...estado, error };
}

// Reductor puro: la transicion depende solo del estado actual y de la accion
function reductor(estado: Estado, accion: Accion): Estado {
  const limpio: Estado = { ...estado, error: undefined };
  switch (accion.tipo) {
    case "arrancar":
      return estado.fase === "detenido" ? { ...limpio, fase: "acelerando" } : rechazar(estado, `no se puede arrancar desde ${estado.fase}`);
    case "subir-marcha":
      if (estado.fase !== "acelerando") return rechazar(estado, "solo se cambia de marcha acelerando");
      return estado.marcha >= MARCHAS ? rechazar(estado, "ya estas en la ultima marcha") : { ...limpio, marcha: estado.marcha + 1 };
    case "frenar":
      return estado.fase === "acelerando" ? { ...limpio, fase: "frenando" } : rechazar(estado, "solo se frena si el auto esta acelerando");
    case "reiniciar":
      return inicial;
    case "tick": {
      if (accion.dtS <= 0) return rechazar(estado, "el intervalo debe ser positivo");
      if (estado.fase === "acelerando") {
        const tope = VELOCIDAD_MAXIMA_POR_MARCHA[estado.marcha] ?? 0;
        const velocidad = Math.min(estado.velocidadKmh + (ACELERACION_POR_MARCHA[estado.marcha] ?? 0) * accion.dtS, tope, VELOCIDAD_OBJETIVO_KMH);
        const tiempo = estado.tiempoS + accion.dtS;
        return { ...limpio, velocidadKmh: redondear(velocidad), tiempoS: redondear(tiempo), marcas: registrarHitos(estado, velocidad, tiempo), fase: velocidad >= VELOCIDAD_OBJETIVO_KMH ? "terminado" : "acelerando" };
      }
      if (estado.fase === "frenando") {
        const velocidad = Math.max(estado.velocidadKmh - FRENADO_KMH_S * accion.dtS, 0);
        return { ...limpio, velocidadKmh: redondear(velocidad), tiempoS: redondear(estado.tiempoS + accion.dtS), fase: velocidad === 0 ? "terminado" : "frenando" };
      }
      return rechazar(estado, `el tiempo no avanza en fase ${estado.fase}`);
    }
  }
}

// Piloto automatico: sube de marcha al llegar al limite de la marcha actual
function piloto(estado: Estado): Accion {
  if (estado.fase === "detenido") return { tipo: "arrancar" };
  const tope = VELOCIDAD_MAXIMA_POR_MARCHA[estado.marcha] ?? 0;
  if (estado.fase === "acelerando" && estado.velocidadKmh >= tope - 1 && estado.marcha < MARCHAS) return { tipo: "subir-marcha" };
  return { tipo: "tick", dtS: 0.5 };
}

let estado = inicial;
const registro: string[] = [];
const aplicar = (accion: Accion): void => {
  estado = reductor(estado, accion);
  if (estado.error) registro.push(`  rechazada ${accion.tipo}: ${estado.error}`);
};

console.log("=== Acciones invalidas al inicio ===");
[{ tipo: "tick", dtS: 1 }, { tipo: "frenar" }, { tipo: "subir-marcha" }].forEach((accion) => aplicar(accion as Accion));
registro.forEach((linea) => console.log(linea));
registro.length = 0;

console.log("=== Carrera automatica ===");
let pasos = 0;
while (estado.fase !== "terminado" && pasos < 2000) {
  aplicar(piloto(estado));
  pasos += 1;
}
registro.forEach((linea) => console.log(linea));
console.log(`Fase final: ${estado.fase} | velocidad ${estado.velocidadKmh} km/h | marcha ${estado.marcha} | tiempo ${estado.tiempoS} s`);
console.log(`Marcas: ${Object.entries(estado.marcas).map(([nombre, segundos]) => `${nombre} en ${segundos} s`).join(", ")}`);

console.log("=== Frenado desde una nueva carrera ===");
estado = reductor(inicial, { tipo: "arrancar" });
for (let i = 0; i < 6; i += 1) estado = reductor(estado, { tipo: "tick", dtS: 0.5 });
estado = reductor(estado, { tipo: "frenar" });
while (estado.fase === "frenando") estado = reductor(estado, { tipo: "tick", dtS: 0.5 });
console.log(`Termino en fase ${estado.fase} a ${estado.velocidadKmh} km/h tras ${estado.tiempoS} s`);
console.log(`Caso limite, reiniciar vuelve al estado inicial: ${reductor(estado, { tipo: "reiniciar" }) === inicial}`);
