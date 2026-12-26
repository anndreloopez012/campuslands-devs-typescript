export {};

// 64. Tabla futsal interactiva
// Tematica: futbol sala

type Columna = "equipo" | "pj" | "g" | "e" | "p" | "gf" | "gc" | "pts";
type Direccion = "asc" | "desc";

interface Fila {
  readonly equipo: string;
  readonly pj: number;
  readonly g: number;
  readonly e: number;
  readonly p: number;
  readonly gf: number;
  readonly gc: number;
  readonly pts: number;
}

interface Estado {
  readonly filas: readonly Fila[];
  readonly orden: { readonly columna: Columna; readonly direccion: Direccion };
  readonly busqueda: string;
  readonly historial: readonly (readonly Fila[])[];
  readonly aviso?: string;
}

type Accion =
  | { readonly tipo: "ordenar"; readonly columna: Columna }
  | { readonly tipo: "buscar"; readonly texto: string }
  | { readonly tipo: "registrar-partido"; readonly local: string; readonly visitante: string; readonly golesLocal: number; readonly golesVisitante: number }
  | { readonly tipo: "deshacer" };

const COLUMNAS: readonly Columna[] = ["equipo", "pj", "g", "e", "p", "gf", "gc", "pts"];

function aplicarResultado(fila: Fila, favor: number, contra: number): Fila {
  const gano = favor > contra;
  const empato = favor === contra;
  return {
    ...fila,
    pj: fila.pj + 1,
    g: fila.g + (gano ? 1 : 0),
    e: fila.e + (empato ? 1 : 0),
    p: fila.p + (!gano && !empato ? 1 : 0),
    gf: fila.gf + favor,
    gc: fila.gc + contra,
    pts: fila.pts + (gano ? 3 : empato ? 1 : 0),
  };
}

function aviso(estado: Estado, mensaje: string): Estado {
  return { ...estado, aviso: mensaje };
}

function reductor(estado: Estado, accion: Accion): Estado {
  const base: Estado = { ...estado, aviso: undefined };
  switch (accion.tipo) {
    case "ordenar": {
      if (!COLUMNAS.includes(accion.columna)) return aviso(estado, `columna desconocida: ${accion.columna}`);
      const mismaColumna = estado.orden.columna === accion.columna;
      const direccion: Direccion = mismaColumna && estado.orden.direccion === "desc" ? "asc" : mismaColumna ? "desc" : accion.columna === "equipo" ? "asc" : "desc";
      return { ...base, orden: { columna: accion.columna, direccion } };
    }
    case "buscar":
      return { ...base, busqueda: accion.texto.trim().toLowerCase() };
    case "registrar-partido": {
      const local = estado.filas.find((fila) => fila.equipo === accion.local);
      const visitante = estado.filas.find((fila) => fila.equipo === accion.visitante);
      if (!local || !visitante) return aviso(estado, "uno de los equipos no existe");
      if (local === visitante) return aviso(estado, "un equipo no puede jugar contra si mismo");
      if (![accion.golesLocal, accion.golesVisitante].every((gol) => Number.isInteger(gol) && gol >= 0)) return aviso(estado, "los goles deben ser enteros positivos");
      const filas = estado.filas.map((fila) =>
        fila === local ? aplicarResultado(fila, accion.golesLocal, accion.golesVisitante) : fila === visitante ? aplicarResultado(fila, accion.golesVisitante, accion.golesLocal) : fila,
      );
      return { ...base, filas, historial: [...estado.historial, estado.filas] };
    }
    case "deshacer": {
      const anterior = estado.historial[estado.historial.length - 1];
      if (!anterior) return aviso(estado, "no hay nada que deshacer");
      return { ...base, filas: anterior, historial: estado.historial.slice(0, -1) };
    }
  }
}

function filasVisibles(estado: Estado): Fila[] {
  const { columna, direccion } = estado.orden;
  const signo = direccion === "asc" ? 1 : -1;
  return estado.filas
    .filter((fila) => fila.equipo.toLowerCase().includes(estado.busqueda))
    .sort((a, b) => {
      const va = a[columna];
      const vb = b[columna];
      const comparacion = typeof va === "string" && typeof vb === "string" ? va.localeCompare(vb) : Number(va) - Number(vb);
      return comparacion * signo || a.equipo.localeCompare(b.equipo);
    });
}

function renderizar(estado: Estado): string {
  const encabezado = COLUMNAS.map((columna) => `${columna.toUpperCase()}${estado.orden.columna === columna ? (estado.orden.direccion === "asc" ? "^" : "v") : ""}`.padStart(columna === "equipo" ? 10 : 5)).join("");
  const cuerpo = filasVisibles(estado).map((fila) => COLUMNAS.map((columna) => String(fila[columna]).padStart(columna === "equipo" ? 10 : 5)).join(""));
  return [encabezado, ...(cuerpo.length > 0 ? cuerpo : ["(sin equipos que coincidan)"])].join("\n");
}

const vacia = (equipo: string): Fila => ({ equipo, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 });
let estado: Estado = { filas: ["Halcones", "Titanes", "Rayos", "Lobos"].map(vacia), orden: { columna: "pts", direccion: "desc" }, busqueda: "", historial: [] };

const pasos: ReadonlyArray<readonly [string, Accion]> = [
  ["registrar Halcones 5-3 Rayos", { tipo: "registrar-partido", local: "Halcones", visitante: "Rayos", golesLocal: 5, golesVisitante: 3 }],
  ["registrar Titanes 2-2 Lobos", { tipo: "registrar-partido", local: "Titanes", visitante: "Lobos", golesLocal: 2, golesVisitante: 2 }],
  ["registrar Lobos 1-4 Halcones", { tipo: "registrar-partido", local: "Lobos", visitante: "Halcones", golesLocal: 1, golesVisitante: 4 }],
  ["ordenar por goles a favor", { tipo: "ordenar", columna: "gf" }],
  ["ordenar otra vez por goles a favor", { tipo: "ordenar", columna: "gf" }],
  ["buscar 'o'", { tipo: "buscar", texto: " O " }],
  ["registrar con equipo inexistente", { tipo: "registrar-partido", local: "Fantasmas", visitante: "Rayos", golesLocal: 1, golesVisitante: 0 }],
  ["registrar con goles negativos", { tipo: "registrar-partido", local: "Rayos", visitante: "Titanes", golesLocal: -1, golesVisitante: 0 }],
  ["deshacer el ultimo partido", { tipo: "deshacer" }],
  ["ordenar por columna inexistente", { tipo: "ordenar", columna: "xyz" as Columna }],
  ["limpiar busqueda", { tipo: "buscar", texto: "" }],
];

pasos.forEach(([descripcion, accion]) => {
  estado = reductor(estado, accion);
  console.log(`> ${descripcion}${estado.aviso ? `  [AVISO: ${estado.aviso}]` : ""}`);
});
console.log("=== Tabla final ===");
console.log(renderizar(estado));
console.log(`Partidos que se pueden deshacer: ${estado.historial.length}`);
console.log(`Caso limite, deshacer sin historial: ${reductor({ ...estado, historial: [] }, { tipo: "deshacer" }).aviso}`);
