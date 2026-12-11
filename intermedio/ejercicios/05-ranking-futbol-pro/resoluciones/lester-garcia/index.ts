export {};

// 05. Ranking de jugadores de futbol
// Tematica: futbol

type Posicion = "portero" | "defensa" | "mediocampista" | "delantero";

interface JugadorFutbol {
  readonly id: number;
  readonly nombre: string;
  readonly posicion: Posicion;
  readonly partidos: number;
  readonly goles: number;
  readonly asistencias: number;
  readonly tarjetasRojas: number;
}

interface PuntajeJugador {
  readonly nombre: string;
  readonly posicion: Posicion;
  readonly puntos: number;
  readonly aporteOfensivoPorPartido: number;
}

const PUNTOS_GOL = 4;
const PUNTOS_ASISTENCIA = 2;
const PUNTOS_PARTIDO = 1;
const PENALIZACION_ROJA = 3;

function esJugadorValido(jugador: JugadorFutbol): boolean {
  const cifras = [jugador.partidos, jugador.goles, jugador.asistencias, jugador.tarjetasRojas];
  return jugador.nombre.trim() !== "" && cifras.every((valor) => Number.isInteger(valor) && valor >= 0);
}

function calcularPuntos(jugador: JugadorFutbol): number {
  return (
    jugador.goles * PUNTOS_GOL +
    jugador.asistencias * PUNTOS_ASISTENCIA +
    jugador.partidos * PUNTOS_PARTIDO -
    jugador.tarjetasRojas * PENALIZACION_ROJA
  );
}

function aporteOfensivoPorPartido(jugador: JugadorFutbol): number {
  if (jugador.partidos === 0) return 0;
  return Math.round(((jugador.goles + jugador.asistencias) / jugador.partidos) * 100) / 100;
}

function aPuntaje(jugador: JugadorFutbol): PuntajeJugador {
  return {
    nombre: jugador.nombre,
    posicion: jugador.posicion,
    puntos: calcularPuntos(jugador),
    aporteOfensivoPorPartido: aporteOfensivoPorPartido(jugador),
  };
}

function ordenarRanking(puntajes: readonly PuntajeJugador[]): PuntajeJugador[] {
  return [...puntajes].sort(
    (a, b) =>
      b.puntos - a.puntos ||
      b.aporteOfensivoPorPartido - a.aporteOfensivoPorPartido ||
      a.nombre.localeCompare(b.nombre),
  );
}

function mejorPorPosicion(ranking: readonly PuntajeJugador[]): Map<Posicion, PuntajeJugador> {
  const mejores = new Map<Posicion, PuntajeJugador>();
  for (const jugador of ranking) {
    if (!mejores.has(jugador.posicion)) {
      mejores.set(jugador.posicion, jugador);
    }
  }
  return mejores;
}

const plantilla: readonly JugadorFutbol[] = [
  { id: 1, nombre: "Mateo Rios", posicion: "delantero", partidos: 30, goles: 21, asistencias: 6, tarjetasRojas: 0 },
  { id: 2, nombre: "Lucas Vera", posicion: "mediocampista", partidos: 32, goles: 8, asistencias: 15, tarjetasRojas: 1 },
  { id: 3, nombre: "Diego Paz", posicion: "defensa", partidos: 34, goles: 3, asistencias: 2, tarjetasRojas: 2 },
  { id: 4, nombre: "Ivan Soto", posicion: "portero", partidos: 33, goles: 0, asistencias: 0, tarjetasRojas: 0 },
  { id: 5, nombre: "Bruno Gil", posicion: "delantero", partidos: 0, goles: 0, asistencias: 0, tarjetasRojas: 0 },
  { id: 6, nombre: "Dato Roto", posicion: "defensa", partidos: 10, goles: -2, asistencias: 0, tarjetasRojas: 0 },
];

const validos = plantilla.filter(esJugadorValido);
const ranking = ordenarRanking(validos.map(aPuntaje));

console.log("=== Ranking de jugadores ===");
ranking.forEach((jugador, indice) => {
  console.log(
    `${indice + 1}. ${jugador.nombre} (${jugador.posicion}) ${jugador.puntos} pts | aporte ofensivo ${jugador.aporteOfensivoPorPartido}/partido`,
  );
});

console.log("=== Mejor por posicion ===");
mejorPorPosicion(ranking).forEach((jugador, posicion) => console.log(`${posicion}: ${jugador.nombre}`));

console.log(`Descartados por datos invalidos: ${plantilla.length - validos.length}`);
console.log(`Caso limite, jugador sin partidos: ${ranking.find((jugador) => jugador.nombre === "Bruno Gil")?.puntos} pts`);
