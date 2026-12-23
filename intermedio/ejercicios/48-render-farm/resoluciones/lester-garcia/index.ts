export {};

// 48. Render farm 3D
// Tematica: animacion 3D

type EstadoTrabajo = "en-cola" | "renderizando" | "completo" | "fallido";
type Prioridad = "alta" | "normal" | "baja";

interface Trabajo {
  readonly id: string;
  readonly proyecto: string;
  readonly frames: number;
  readonly minutosPorFrame: number;
  readonly prioridad: Prioridad;
  readonly memoriaGb: number;
}

interface TrabajoEnCurso {
  readonly trabajo: Trabajo;
  estado: EstadoTrabajo;
  nodo?: string;
  inicioMin?: number;
  finMin?: number;
}

const PESO_PRIORIDAD: Readonly<Record<Prioridad, number>> = { alta: 3, normal: 2, baja: 1 };

class NodoRender {
  private libreDesdeMin = 0;

  constructor(
    readonly nombre: string,
    readonly memoriaGb: number,
    readonly gpus: number,
  ) {}

  puedeEjecutar(trabajo: Trabajo): boolean {
    return trabajo.memoriaGb <= this.memoriaGb;
  }

  get disponibleEn(): number {
    return this.libreDesdeMin;
  }

  duracion(trabajo: Trabajo): number {
    return Math.ceil((trabajo.frames * trabajo.minutosPorFrame) / this.gpus);
  }

  asignar(trabajo: Trabajo, ahoraMin: number): { inicio: number; fin: number } {
    const inicio = Math.max(ahoraMin, this.libreDesdeMin);
    const fin = inicio + this.duracion(trabajo);
    this.libreDesdeMin = fin;
    return { inicio, fin };
  }
}

function esTrabajoValido(trabajo: Trabajo): boolean {
  return trabajo.id.trim() !== "" && Number.isInteger(trabajo.frames) && trabajo.frames > 0 && trabajo.minutosPorFrame > 0 && trabajo.memoriaGb > 0;
}

class GranjaRender {
  private readonly cola: TrabajoEnCurso[] = [];

  constructor(private readonly nodos: readonly NodoRender[]) {}

  enviar(trabajo: Trabajo): string | undefined {
    if (!esTrabajoValido(trabajo)) return `${trabajo.id || "(sin id)"}: datos invalidos`;
    if (this.cola.some((item) => item.trabajo.id === trabajo.id)) return `${trabajo.id}: id duplicado`;
    this.cola.push({ trabajo, estado: "en-cola" });
    return undefined;
  }

  // Planifica por prioridad y asigna cada trabajo al nodo compatible que lo termina antes
  planificar(): void {
    const pendientes = this.cola
      .filter((item) => item.estado === "en-cola")
      .sort((a, b) => PESO_PRIORIDAD[b.trabajo.prioridad] - PESO_PRIORIDAD[a.trabajo.prioridad] || a.trabajo.id.localeCompare(b.trabajo.id));

    pendientes.forEach((item) => {
      const candidatos = this.nodos
        .filter((nodo) => nodo.puedeEjecutar(item.trabajo))
        .sort((a, b) => a.disponibleEn + a.duracion(item.trabajo) - (b.disponibleEn + b.duracion(item.trabajo)) || a.nombre.localeCompare(b.nombre));
      const nodo = candidatos[0];
      if (!nodo) {
        item.estado = "fallido";
        return;
      }
      const { inicio, fin } = nodo.asignar(item.trabajo, 0);
      item.estado = "completo";
      item.nodo = nodo.nombre;
      item.inicioMin = inicio;
      item.finMin = fin;
    });
  }

  reporte(): readonly TrabajoEnCurso[] {
    return [...this.cola].sort((a, b) => (a.inicioMin ?? Infinity) - (b.inicioMin ?? Infinity) || a.trabajo.id.localeCompare(b.trabajo.id));
  }

  utilizacionPorNodo(): Map<string, number> {
    const minutos = new Map<string, number>();
    this.cola.forEach((item) => {
      if (item.nodo && item.inicioMin !== undefined && item.finMin !== undefined) {
        minutos.set(item.nodo, (minutos.get(item.nodo) ?? 0) + (item.finMin - item.inicioMin));
      }
    });
    return minutos;
  }
}

function formatear(minutos: number): string {
  return `${Math.floor(minutos / 60)}h ${String(minutos % 60).padStart(2, "0")}m`;
}

const granja = new GranjaRender([new NodoRender("nodo-A", 32, 2), new NodoRender("nodo-B", 64, 4), new NodoRender("nodo-C", 16, 1)]);
const trabajos: readonly Trabajo[] = [
  { id: "J-01", proyecto: "Persecucion", frames: 240, minutosPorFrame: 6, prioridad: "alta", memoriaGb: 48 },
  { id: "J-02", proyecto: "Amanecer", frames: 120, minutosPorFrame: 4, prioridad: "normal", memoriaGb: 12 },
  { id: "J-03", proyecto: "Logo animado", frames: 60, minutosPorFrame: 2, prioridad: "baja", memoriaGb: 8 },
  { id: "J-04", proyecto: "Escena de lujo", frames: 90, minutosPorFrame: 10, prioridad: "alta", memoriaGb: 128 },
  { id: "J-05", proyecto: "Cielo", frames: 300, minutosPorFrame: 1.5, prioridad: "normal", memoriaGb: 30 },
  { id: "J-02", proyecto: "Duplicado", frames: 10, minutosPorFrame: 1, prioridad: "baja", memoriaGb: 4 },
  { id: "J-06", proyecto: "Sin frames", frames: 0, minutosPorFrame: 1, prioridad: "baja", memoriaGb: 4 },
];

console.log("=== Envios a la granja ===");
trabajos.forEach((trabajo) => {
  const error = granja.enviar(trabajo);
  if (error) console.log(`Rechazado -> ${error}`);
});
granja.planificar();

console.log("=== Plan de render ===");
granja.reporte().forEach((item) => {
  const detalle = item.estado === "completo" ? `${item.nodo} de ${formatear(item.inicioMin ?? 0)} a ${formatear(item.finMin ?? 0)}` : "ningun nodo tiene memoria suficiente";
  console.log(`${item.trabajo.id} ${item.trabajo.proyecto.padEnd(15)} [${item.trabajo.prioridad}] ${item.estado}: ${detalle}`);
});
console.log("=== Minutos de uso por nodo ===");
granja.utilizacionPorNodo().forEach((minutos, nodo) => console.log(`${nodo}: ${formatear(minutos)}`));
console.log(`Caso limite, granja sin nodos: ${new GranjaRender([]).reporte().length} trabajos`);
