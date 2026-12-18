export {};

// 26. Control de soldadura
// Tematica: soldadura

type Proceso = "MIG" | "TIG" | "arco-manual" | "oxiacetilenica";
type Material = "acero-carbono" | "acero-inoxidable" | "aluminio";
type EstadoOrden = "programada" | "en-ejecucion" | "inspeccion" | "aprobada" | "rechazada";

interface OrdenSoldadura {
  readonly id: string;
  readonly soldador: string;
  readonly proceso: Proceso;
  readonly material: Material;
  readonly espesorMm: number;
  readonly amperaje: number;
  readonly estado: EstadoOrden;
}

// Combinaciones proceso-material permitidas por la norma interna del taller
const PROCESOS_PERMITIDOS: Readonly<Record<Material, ReadonlySet<Proceso>>> = {
  "acero-carbono": new Set<Proceso>(["MIG", "TIG", "arco-manual", "oxiacetilenica"]),
  "acero-inoxidable": new Set<Proceso>(["MIG", "TIG"]),
  aluminio: new Set<Proceso>(["MIG", "TIG"]),
};

// Rango de amperaje por milimetro de espesor
const AMPERAJE_POR_MM = { minimo: 25, maximo: 45 } as const;

function esOrdenValida(orden: OrdenSoldadura): boolean {
  return orden.id.trim() !== "" && orden.soldador.trim() !== "" && orden.espesorMm > 0 && orden.amperaje > 0;
}

function validarParametros(orden: OrdenSoldadura): string[] {
  const problemas: string[] = [];
  if (!PROCESOS_PERMITIDOS[orden.material].has(orden.proceso)) {
    problemas.push(`${orden.proceso} no esta permitido para ${orden.material}`);
  }
  const minimo = orden.espesorMm * AMPERAJE_POR_MM.minimo;
  const maximo = orden.espesorMm * AMPERAJE_POR_MM.maximo;
  if (orden.amperaje < minimo || orden.amperaje > maximo) {
    problemas.push(`amperaje ${orden.amperaje} A fuera del rango ${minimo}-${maximo} A`);
  }
  return problemas;
}

function agruparPorSoldador(ordenes: readonly OrdenSoldadura[]): Map<string, OrdenSoldadura[]> {
  const grupos = new Map<string, OrdenSoldadura[]>();
  ordenes.forEach((orden) => grupos.set(orden.soldador, [...(grupos.get(orden.soldador) ?? []), orden]));
  return grupos;
}

function tasaAprobacion(ordenes: readonly OrdenSoldadura[]): number {
  const cerradas = ordenes.filter((orden) => orden.estado === "aprobada" || orden.estado === "rechazada");
  if (cerradas.length === 0) return 0;
  const aprobadas = cerradas.filter((orden) => orden.estado === "aprobada").length;
  return Math.round((aprobadas / cerradas.length) * 100);
}

function procesosUsados(ordenes: readonly OrdenSoldadura[]): Set<Proceso> {
  return new Set(ordenes.map((orden) => orden.proceso));
}

const ordenes: readonly OrdenSoldadura[] = [
  { id: "W-01", soldador: "Marcos", proceso: "MIG", material: "acero-carbono", espesorMm: 6, amperaje: 210, estado: "aprobada" },
  { id: "W-02", soldador: "Marcos", proceso: "TIG", material: "acero-inoxidable", espesorMm: 3, amperaje: 100, estado: "aprobada" },
  { id: "W-03", soldador: "Elena", proceso: "arco-manual", material: "aluminio", espesorMm: 4, amperaje: 130, estado: "rechazada" },
  { id: "W-04", soldador: "Elena", proceso: "MIG", material: "aluminio", espesorMm: 5, amperaje: 400, estado: "inspeccion" },
  { id: "W-05", soldador: "Elena", proceso: "oxiacetilenica", material: "acero-carbono", espesorMm: 2, amperaje: 60, estado: "aprobada" },
  { id: "W-06", soldador: "", proceso: "TIG", material: "aluminio", espesorMm: 3, amperaje: 100, estado: "programada" },
  { id: "W-07", soldador: "Dato roto", proceso: "MIG", material: "acero-carbono", espesorMm: -2, amperaje: 80, estado: "programada" },
];

const validas = ordenes.filter(esOrdenValida);

console.log("=== Control de parametros ===");
validas.forEach((orden) => {
  const problemas = validarParametros(orden);
  console.log(`${orden.id} ${orden.soldador} (${orden.proceso}/${orden.material}): ${problemas.length === 0 ? "parametros correctos" : problemas.join("; ")}`);
});

console.log("=== Tasa de aprobacion por soldador ===");
agruparPorSoldador(validas).forEach((lista, soldador) => console.log(`${soldador}: ${tasaAprobacion(lista)}% (${lista.length} ordenes)`));
console.log(`Procesos usados: ${[...procesosUsados(validas)].join(", ")}`);
console.log(`Descartadas por datos invalidos: ${ordenes.length - validas.length}`);
console.log(`Caso limite, sin ordenes cerradas: ${tasaAprobacion([])}%`);
