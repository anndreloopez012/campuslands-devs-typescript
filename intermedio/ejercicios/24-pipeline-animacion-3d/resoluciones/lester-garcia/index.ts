export {};

// 24. Pipeline de animacion 3D
// Tematica: animacion 3D

type EtapaPipeline = "modelado" | "rigging" | "animacion" | "iluminacion" | "render";
type EstadoTarea = "pendiente" | "en-curso" | "bloqueada" | "completa";

interface TareaAnimacion {
  readonly id: string;
  readonly escena: string;
  readonly etapa: EtapaPipeline;
  readonly estado: EstadoTarea;
  readonly horasEstimadas: number;
  readonly horasReales: number;
  readonly depende: readonly string[];
}

const ORDEN_ETAPAS: readonly EtapaPipeline[] = ["modelado", "rigging", "animacion", "iluminacion", "render"];

function esTareaValida(tarea: TareaAnimacion): boolean {
  return (
    tarea.id.trim() !== "" &&
    tarea.escena.trim() !== "" &&
    tarea.horasEstimadas > 0 &&
    tarea.horasReales >= 0 &&
    !tarea.depende.includes(tarea.id)
  );
}

// Regla de negocio: una tarea solo puede iniciar si todas sus dependencias estan completas
function puedeIniciar(tarea: TareaAnimacion, todas: ReadonlyMap<string, TareaAnimacion>): boolean {
  return tarea.depende.every((idDependencia) => todas.get(idDependencia)?.estado === "completa");
}

function tareasListas(tareas: readonly TareaAnimacion[]): TareaAnimacion[] {
  const indice = new Map(tareas.map((tarea) => [tarea.id, tarea] as const));
  return tareas.filter((tarea) => tarea.estado === "pendiente" && puedeIniciar(tarea, indice));
}

function tareasPorEtapa(tareas: readonly TareaAnimacion[]): Record<EtapaPipeline, number> {
  const conteo: Record<EtapaPipeline, number> = { modelado: 0, rigging: 0, animacion: 0, iluminacion: 0, render: 0 };
  tareas.forEach((tarea) => {
    conteo[tarea.etapa] += 1;
  });
  return conteo;
}

function etapaActual(tareas: readonly TareaAnimacion[]): EtapaPipeline | "terminado" {
  const incompleta = ORDEN_ETAPAS.find((etapa) => tareas.some((tarea) => tarea.etapa === etapa && tarea.estado !== "completa"));
  return incompleta ?? "terminado";
}

function desviacionHoras(tareas: readonly TareaAnimacion[]): number {
  return tareas
    .filter((tarea) => tarea.estado === "completa")
    .reduce((total, tarea) => total + (tarea.horasReales - tarea.horasEstimadas), 0);
}

function escenasAfectadas(tareas: readonly TareaAnimacion[]): Set<string> {
  return new Set(tareas.filter((tarea) => tarea.estado === "bloqueada").map((tarea) => tarea.escena));
}

const tareas: readonly TareaAnimacion[] = [
  { id: "T1", escena: "Persecucion", etapa: "modelado", estado: "completa", horasEstimadas: 20, horasReales: 24, depende: [] },
  { id: "T2", escena: "Persecucion", etapa: "rigging", estado: "completa", horasEstimadas: 12, horasReales: 10, depende: ["T1"] },
  { id: "T3", escena: "Persecucion", etapa: "animacion", estado: "pendiente", horasEstimadas: 30, horasReales: 0, depende: ["T2"] },
  { id: "T4", escena: "Persecucion", etapa: "iluminacion", estado: "pendiente", horasEstimadas: 10, horasReales: 0, depende: ["T3"] },
  { id: "T5", escena: "Amanecer", etapa: "modelado", estado: "en-curso", horasEstimadas: 16, horasReales: 9, depende: [] },
  { id: "T6", escena: "Amanecer", etapa: "rigging", estado: "bloqueada", horasEstimadas: 8, horasReales: 0, depende: ["T5"] },
  { id: "T7", escena: "Amanecer", etapa: "render", estado: "pendiente", horasEstimadas: 6, horasReales: 0, depende: ["T9"] },
  { id: "T8", escena: "Roto", etapa: "render", estado: "pendiente", horasEstimadas: 0, horasReales: 0, depende: [] },
  { id: "T9", escena: "Roto", etapa: "render", estado: "pendiente", horasEstimadas: 5, horasReales: 0, depende: ["T9"] },
];

const validas = tareas.filter(esTareaValida);

console.log("=== Tareas listas para iniciar ===");
tareasListas(validas).forEach((tarea) => console.log(`${tarea.id} ${tarea.escena} - ${tarea.etapa}`));
console.log(`Tareas por etapa: ${JSON.stringify(tareasPorEtapa(validas))}`);
console.log(`Etapa actual del pipeline: ${etapaActual(validas)}`);
console.log(`Desviacion de horas en tareas completas: ${desviacionHoras(validas)} h`);
console.log(`Escenas con tareas bloqueadas: ${[...escenasAfectadas(validas)].join(", ") || "ninguna"}`);
console.log(`Descartadas por datos invalidos: ${tareas.length - validas.length}`);
console.log(`Caso limite, pipeline vacio: ${etapaActual([])}`);
