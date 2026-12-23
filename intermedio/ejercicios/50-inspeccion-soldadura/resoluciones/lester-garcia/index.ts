export {};

// 50. Inspeccion visual soldadura
// Tematica: soldadura

type TipoDefecto = "porosidad" | "grieta" | "socavado" | "falta-de-fusion" | "salpicaduras";
type Severidad = "leve" | "moderada" | "critica";
type Dictamen = "aceptada" | "reparar" | "rechazada";

interface Defecto {
  readonly tipo: TipoDefecto;
  readonly severidad: Severidad;
  readonly longitudMm: number;
}

interface Inspeccion {
  readonly id: string;
  readonly soldador: string;
  readonly junta: string;
  readonly fecha: string;
  readonly defectos: readonly Defecto[];
}

interface ResultadoInspeccion {
  readonly inspeccion: Inspeccion;
  readonly dictamen: Dictamen;
  readonly motivo: string;
}

const LIMITE_LEVES_ACEPTABLES = 2;
const LIMITE_LONGITUD_REPARABLE_MM = 25;

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function esInspeccionValida(inspeccion: Inspeccion): boolean {
  return (
    inspeccion.id.trim() !== "" &&
    inspeccion.soldador.trim() !== "" &&
    esFechaValida(inspeccion.fecha) &&
    inspeccion.defectos.every((defecto) => defecto.longitudMm > 0)
  );
}

// Criterios: toda grieta o defecto critico rechaza; defectos moderados se reparan si son cortos
function dictaminar(inspeccion: Inspeccion): ResultadoInspeccion {
  const { defectos } = inspeccion;
  const grieta = defectos.find((defecto) => defecto.tipo === "grieta");
  if (grieta) return { inspeccion, dictamen: "rechazada", motivo: "presenta grieta" };
  const critico = defectos.find((defecto) => defecto.severidad === "critica");
  if (critico) return { inspeccion, dictamen: "rechazada", motivo: `defecto critico: ${critico.tipo}` };
  const moderados = defectos.filter((defecto) => defecto.severidad === "moderada");
  if (moderados.length > 0) {
    const largo = moderados.some((defecto) => defecto.longitudMm > LIMITE_LONGITUD_REPARABLE_MM);
    return largo
      ? { inspeccion, dictamen: "rechazada", motivo: `defecto moderado mayor a ${LIMITE_LONGITUD_REPARABLE_MM} mm` }
      : { inspeccion, dictamen: "reparar", motivo: `${moderados.length} defecto(s) moderado(s) reparable(s)` };
  }
  const leves = defectos.filter((defecto) => defecto.severidad === "leve").length;
  return leves > LIMITE_LEVES_ACEPTABLES
    ? { inspeccion, dictamen: "reparar", motivo: `${leves} defectos leves (maximo ${LIMITE_LEVES_ACEPTABLES})` }
    : { inspeccion, dictamen: "aceptada", motivo: leves === 0 ? "sin defectos" : `${leves} defecto(s) leve(s) dentro del limite` };
}

class ServicioInspeccion {
  private readonly resultados: ResultadoInspeccion[] = [];

  inspeccionar(inspeccion: Inspeccion): ResultadoInspeccion | undefined {
    if (!esInspeccionValida(inspeccion)) return undefined;
    const resultado = dictaminar(inspeccion);
    this.resultados.push(resultado);
    return resultado;
  }

  tasaAprobacion(): number {
    if (this.resultados.length === 0) return 0;
    return Math.round((this.resultados.filter((resultado) => resultado.dictamen === "aceptada").length / this.resultados.length) * 100);
  }

  porSoldador(): Map<string, Record<Dictamen, number>> {
    const reporte = new Map<string, Record<Dictamen, number>>();
    this.resultados.forEach(({ inspeccion, dictamen }) => {
      const actual = reporte.get(inspeccion.soldador) ?? { aceptada: 0, reparar: 0, rechazada: 0 };
      reporte.set(inspeccion.soldador, { ...actual, [dictamen]: actual[dictamen] + 1 });
    });
    return reporte;
  }

  defectosFrecuentes(): Array<[TipoDefecto, number]> {
    const conteo = new Map<TipoDefecto, number>();
    this.resultados.forEach(({ inspeccion }) => inspeccion.defectos.forEach((defecto) => conteo.set(defecto.tipo, (conteo.get(defecto.tipo) ?? 0) + 1)));
    return [...conteo].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
}

const servicio = new ServicioInspeccion();
const inspecciones: readonly Inspeccion[] = [
  { id: "I-01", soldador: "Marcos", junta: "J-10", fecha: "2026-12-14", defectos: [] },
  { id: "I-02", soldador: "Marcos", junta: "J-11", fecha: "2026-12-14", defectos: [{ tipo: "salpicaduras", severidad: "leve", longitudMm: 5 }, { tipo: "porosidad", severidad: "leve", longitudMm: 2 }] },
  { id: "I-03", soldador: "Elena", junta: "J-12", fecha: "2026-12-15", defectos: [{ tipo: "socavado", severidad: "moderada", longitudMm: 12 }] },
  { id: "I-04", soldador: "Elena", junta: "J-13", fecha: "2026-12-15", defectos: [{ tipo: "falta-de-fusion", severidad: "moderada", longitudMm: 40 }] },
  { id: "I-05", soldador: "Elena", junta: "J-14", fecha: "2026-12-16", defectos: [{ tipo: "grieta", severidad: "leve", longitudMm: 3 }] },
  { id: "I-06", soldador: "Marcos", junta: "J-15", fecha: "2026-12-17", defectos: [{ tipo: "porosidad", severidad: "leve", longitudMm: 1 }, { tipo: "porosidad", severidad: "leve", longitudMm: 1 }, { tipo: "salpicaduras", severidad: "leve", longitudMm: 4 }] },
  { id: "I-07", soldador: "Rita", junta: "J-16", fecha: "2026-12-18", defectos: [{ tipo: "socavado", severidad: "critica", longitudMm: 8 }] },
  { id: "", soldador: "Sin id", junta: "J-17", fecha: "2026-12-18", defectos: [] },
  { id: "I-09", soldador: "Rita", junta: "J-18", fecha: "2026-13-18", defectos: [] },
];

console.log("=== Dictamenes ===");
inspecciones.forEach((inspeccion) => {
  const resultado = servicio.inspeccionar(inspeccion);
  console.log(resultado ? `${inspeccion.id} ${inspeccion.junta} (${inspeccion.soldador}): ${resultado.dictamen.toUpperCase()} - ${resultado.motivo}` : `Inspeccion ${inspeccion.id || "(sin id)"} descartada por datos invalidos`);
});

console.log("=== Reportes ===");
console.log(`Tasa de aprobacion: ${servicio.tasaAprobacion()}%`);
servicio.porSoldador().forEach((conteo, soldador) => console.log(`${soldador}: ${JSON.stringify(conteo)}`));
console.log(`Defectos mas frecuentes: ${servicio.defectosFrecuentes().map(([tipo, veces]) => `${tipo} (${veces})`).join(", ")}`);
console.log(`Caso limite, sin inspecciones: tasa ${new ServicioInspeccion().tasaAprobacion()}%`);
