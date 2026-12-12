export {};

// 09. Calendario de torneo futsal
// Tematica: futbol sala

type EstadoPartido = "programado" | "jugado";

interface Partido {
  readonly id: number;
  readonly jornada: number;
  readonly local: string;
  readonly visitante: string;
  readonly estado: EstadoPartido;
  readonly golesLocal?: number;
  readonly golesVisitante?: number;
}

interface FilaTabla {
  readonly equipo: string;
  readonly jugados: number;
  readonly ganados: number;
  readonly empatados: number;
  readonly perdidos: number;
  readonly golesFavor: number;
  readonly golesContra: number;
  readonly puntos: number;
}

const PUNTOS_VICTORIA = 3;
const PUNTOS_EMPATE = 1;

function esPartidoValido(partido: Partido): boolean {
  if (partido.local.trim() === "" || partido.visitante.trim() === "" || partido.local === partido.visitante) return false;
  if (partido.estado === "programado") return true;
  const goles = [partido.golesLocal, partido.golesVisitante];
  return goles.every((valor) => valor !== undefined && Number.isInteger(valor) && valor >= 0);
}

function filaVacia(equipo: string): FilaTabla {
  return { equipo, jugados: 0, ganados: 0, empatados: 0, perdidos: 0, golesFavor: 0, golesContra: 0, puntos: 0 };
}

function aplicarResultado(fila: FilaTabla, golesFavor: number, golesContra: number): FilaTabla {
  const gano = golesFavor > golesContra;
  const empato = golesFavor === golesContra;
  return {
    ...fila,
    jugados: fila.jugados + 1,
    ganados: fila.ganados + (gano ? 1 : 0),
    empatados: fila.empatados + (empato ? 1 : 0),
    perdidos: fila.perdidos + (!gano && !empato ? 1 : 0),
    golesFavor: fila.golesFavor + golesFavor,
    golesContra: fila.golesContra + golesContra,
    puntos: fila.puntos + (gano ? PUNTOS_VICTORIA : empato ? PUNTOS_EMPATE : 0),
  };
}

function calcularTabla(partidos: readonly Partido[]): FilaTabla[] {
  const filas = new Map<string, FilaTabla>();
  const obtener = (equipo: string): FilaTabla => filas.get(equipo) ?? filaVacia(equipo);

  partidos.forEach((partido) => {
    filas.set(partido.local, obtener(partido.local));
    filas.set(partido.visitante, obtener(partido.visitante));
    if (partido.estado !== "jugado") return;
    const golesLocal = partido.golesLocal ?? 0;
    const golesVisitante = partido.golesVisitante ?? 0;
    filas.set(partido.local, aplicarResultado(obtener(partido.local), golesLocal, golesVisitante));
    filas.set(partido.visitante, aplicarResultado(obtener(partido.visitante), golesVisitante, golesLocal));
  });

  return [...filas.values()].sort(
    (a, b) =>
      b.puntos - a.puntos ||
      b.golesFavor - b.golesContra - (a.golesFavor - a.golesContra) ||
      b.golesFavor - a.golesFavor ||
      a.equipo.localeCompare(b.equipo),
  );
}

function proximosPartidos(partidos: readonly Partido[]): Partido[] {
  return partidos.filter((partido) => partido.estado === "programado").sort((a, b) => a.jornada - b.jornada || a.id - b.id);
}

const calendario: readonly Partido[] = [
  { id: 1, jornada: 1, local: "Halcones", visitante: "Rayos", estado: "jugado", golesLocal: 5, golesVisitante: 3 },
  { id: 2, jornada: 1, local: "Titanes", visitante: "Lobos", estado: "jugado", golesLocal: 2, golesVisitante: 2 },
  { id: 3, jornada: 2, local: "Rayos", visitante: "Titanes", estado: "jugado", golesLocal: 1, golesVisitante: 4 },
  { id: 4, jornada: 2, local: "Lobos", visitante: "Halcones", estado: "jugado", golesLocal: 0, golesVisitante: 1 },
  { id: 5, jornada: 3, local: "Halcones", visitante: "Titanes", estado: "programado" },
  { id: 6, jornada: 3, local: "Lobos", visitante: "Rayos", estado: "programado" },
  { id: 7, jornada: 4, local: "Rayos", visitante: "Rayos", estado: "programado" },
  { id: 8, jornada: 4, local: "Lobos", visitante: "Titanes", estado: "jugado" },
];

const validos = calendario.filter(esPartidoValido);

console.log("=== Tabla de posiciones ===");
console.log("Equipo     PJ  G  E  P  GF  GC  Pts");
calcularTabla(validos).forEach((fila) => {
  console.log(
    `${fila.equipo.padEnd(10)} ${String(fila.jugados).padStart(2)} ${String(fila.ganados).padStart(2)} ${String(fila.empatados).padStart(2)} ${String(fila.perdidos).padStart(2)} ${String(fila.golesFavor).padStart(3)} ${String(fila.golesContra).padStart(3)} ${String(fila.puntos).padStart(4)}`,
  );
});

console.log("=== Proximos partidos ===");
proximosPartidos(validos).forEach((partido) => console.log(`Jornada ${partido.jornada}: ${partido.local} vs ${partido.visitante}`));
console.log(`Partidos descartados por datos invalidos: ${calendario.length - validos.length}`);
console.log(`Caso limite, sin partidos: ${calcularTabla([]).length} equipos en la tabla`);
