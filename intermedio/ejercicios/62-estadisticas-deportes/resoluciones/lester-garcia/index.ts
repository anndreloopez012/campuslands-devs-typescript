export {};

// 62. Dashboard multi-deporte
// Tematica: deportes

type Deporte = "futbol" | "baloncesto" | "tenis";

// Cada deporte guarda su marcador con una forma distinta
type Partido =
  | { readonly deporte: "futbol"; readonly id: number; readonly local: string; readonly visitante: string; readonly goles: readonly [number, number] }
  | { readonly deporte: "baloncesto"; readonly id: number; readonly local: string; readonly visitante: string; readonly cuartos: readonly (readonly [number, number])[] }
  | { readonly deporte: "tenis"; readonly id: number; readonly local: string; readonly visitante: string; readonly sets: readonly (readonly [number, number])[] };

interface EstadoDashboard {
  readonly partidos: readonly Partido[];
  readonly filtro: Deporte | "todos";
  readonly errores: readonly string[];
}

type Accion =
  | { readonly tipo: "agregar-partido"; readonly partido: Partido }
  | { readonly tipo: "filtrar"; readonly deporte: Deporte | "todos" }
  | { readonly tipo: "limpiar-errores" };

function totalLocalVisitante(partido: Partido): readonly [number, number] {
  switch (partido.deporte) {
    case "futbol":
      return partido.goles;
    case "baloncesto":
      return [partido.cuartos.reduce((total, [local]) => total + local, 0), partido.cuartos.reduce((total, [, visitante]) => total + visitante, 0)];
    case "tenis": {
      const local = partido.sets.filter(([a, b]) => a > b).length;
      return [local, partido.sets.length - local];
    }
  }
}

// Reglas de validacion propias de cada deporte
function validar(partido: Partido): string | undefined {
  if (partido.local.trim() === "" || partido.visitante.trim() === "" || partido.local === partido.visitante) return "los equipos no son validos";
  switch (partido.deporte) {
    case "futbol":
      return partido.goles.every((gol) => Number.isInteger(gol) && gol >= 0) ? undefined : "los goles deben ser enteros positivos";
    case "baloncesto":
      return partido.cuartos.length === 4 && partido.cuartos.every((cuarto) => cuarto.every((puntos) => puntos >= 0)) ? undefined : "el baloncesto necesita 4 cuartos validos";
    case "tenis": {
      const [local, visitante] = totalLocalVisitante(partido);
      const decisivo = Math.max(local, visitante) === 2 && partido.sets.length <= 3;
      return decisivo ? undefined : "el tenis se juega al mejor de 3 sets";
    }
  }
}

function reductor(estado: EstadoDashboard, accion: Accion): EstadoDashboard {
  switch (accion.tipo) {
    case "agregar-partido": {
      const error = validar(accion.partido);
      if (error) return { ...estado, errores: [...estado.errores, `partido ${accion.partido.id} (${accion.partido.deporte}): ${error}`] };
      if (estado.partidos.some((existente) => existente.id === accion.partido.id)) return { ...estado, errores: [...estado.errores, `partido ${accion.partido.id}: id repetido`] };
      return { ...estado, partidos: [...estado.partidos, accion.partido] };
    }
    case "filtrar":
      return { ...estado, filtro: accion.deporte };
    case "limpiar-errores":
      return { ...estado, errores: [] };
  }
}

function visibles(estado: EstadoDashboard): Partido[] {
  return estado.partidos.filter((partido) => estado.filtro === "todos" || partido.deporte === estado.filtro);
}

function ganador(partido: Partido): string {
  const [local, visitante] = totalLocalVisitante(partido);
  return local === visitante ? "empate" : local > visitante ? partido.local : partido.visitante;
}

function resumenPorDeporte(estado: EstadoDashboard): Map<Deporte, { partidos: number; empates: number; puntosTotales: number }> {
  const resumen = new Map<Deporte, { partidos: number; empates: number; puntosTotales: number }>();
  estado.partidos.forEach((partido) => {
    const actual = resumen.get(partido.deporte) ?? { partidos: 0, empates: 0, puntosTotales: 0 };
    const [local, visitante] = totalLocalVisitante(partido);
    resumen.set(partido.deporte, { partidos: actual.partidos + 1, empates: actual.empates + (local === visitante ? 1 : 0), puntosTotales: actual.puntosTotales + local + visitante });
  });
  return resumen;
}

function imprimir(titulo: string, estado: EstadoDashboard): void {
  console.log(`=== ${titulo} ===`);
  const lista = visibles(estado);
  if (lista.length === 0) console.log("Sin partidos para mostrar");
  lista.forEach((partido) => {
    const [local, visitante] = totalLocalVisitante(partido);
    console.log(`#${partido.id} [${partido.deporte}] ${partido.local} ${local}-${visitante} ${partido.visitante} -> ${ganador(partido)}`);
  });
}

const acciones: readonly Accion[] = [
  { tipo: "agregar-partido", partido: { deporte: "futbol", id: 1, local: "Halcones", visitante: "Rayos", goles: [3, 1] } },
  { tipo: "agregar-partido", partido: { deporte: "futbol", id: 2, local: "Titanes", visitante: "Lobos", goles: [2, 2] } },
  { tipo: "agregar-partido", partido: { deporte: "baloncesto", id: 3, local: "Toros", visitante: "Aguilas", cuartos: [[22, 18], [25, 27], [20, 24], [30, 21]] } },
  { tipo: "agregar-partido", partido: { deporte: "tenis", id: 4, local: "Ana Ruiz", visitante: "Eva Mora", sets: [[6, 4], [3, 6], [7, 5]] } },
  { tipo: "agregar-partido", partido: { deporte: "baloncesto", id: 5, local: "Toros", visitante: "Toros", cuartos: [[1, 1], [1, 1], [1, 1], [1, 1]] } },
  { tipo: "agregar-partido", partido: { deporte: "baloncesto", id: 6, local: "Pumas", visitante: "Osos", cuartos: [[10, 12]] } },
  { tipo: "agregar-partido", partido: { deporte: "tenis", id: 7, local: "Luis Paz", visitante: "Ivo Sanz", sets: [[6, 1], [6, 2], [6, 3]] } },
  { tipo: "agregar-partido", partido: { deporte: "futbol", id: 1, local: "Repetido", visitante: "Id", goles: [0, 0] } },
];

let estado: EstadoDashboard = { partidos: [], filtro: "todos", errores: [] };
acciones.forEach((accion) => {
  estado = reductor(estado, accion);
});

imprimir("Todos los deportes", estado);
imprimir("Solo baloncesto", reductor(estado, { tipo: "filtrar", deporte: "baloncesto" }));
console.log("=== Resumen por deporte ===");
resumenPorDeporte(estado).forEach((datos, deporte) => console.log(`${deporte}: ${datos.partidos} partido(s), ${datos.empates} empate(s), ${datos.puntosTotales} punto(s) en total`));
console.log("=== Errores del dashboard ===");
estado.errores.forEach((error) => console.log(`- ${error}`));
estado = reductor(estado, { tipo: "limpiar-errores" });
console.log(`Errores despues de limpiar: ${estado.errores.length}`);
imprimir("Caso limite, dashboard vacio con filtro de tenis", reductor({ partidos: [], filtro: "todos", errores: [] }, { tipo: "filtrar", deporte: "tenis" }));
