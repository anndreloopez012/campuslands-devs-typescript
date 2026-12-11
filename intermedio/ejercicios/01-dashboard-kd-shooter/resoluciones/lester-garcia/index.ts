export {};

// 01. Dashboard K/D de squad shooter
// Tematica: videojuegos shooters

interface Jugador {
  readonly id: number;
  readonly alias: string;
  readonly kills: number;
  readonly muertes: number;
  readonly asistencias: number;
}

type NivelRendimiento = "elite" | "solido" | "regular" | "bajo";

interface EstadisticaJugador {
  readonly alias: string;
  readonly kd: number;
  readonly kda: number;
  readonly nivel: NivelRendimiento;
}

function esJugadorValido(jugador: Jugador): boolean {
  const valores = [jugador.kills, jugador.muertes, jugador.asistencias];
  return jugador.alias.trim() !== "" && valores.every((valor) => Number.isInteger(valor) && valor >= 0);
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

// Con cero muertes se divide entre 1 para no producir Infinity
function calcularKd(jugador: Jugador): number {
  return redondear(jugador.kills / Math.max(jugador.muertes, 1));
}

function calcularKda(jugador: Jugador): number {
  return redondear((jugador.kills + jugador.asistencias) / Math.max(jugador.muertes, 1));
}

function clasificarNivel(kd: number): NivelRendimiento {
  if (kd >= 2) return "elite";
  if (kd >= 1.2) return "solido";
  if (kd >= 0.8) return "regular";
  return "bajo";
}

function construirEstadistica(jugador: Jugador): EstadisticaJugador {
  const kd = calcularKd(jugador);
  return { alias: jugador.alias, kd, kda: calcularKda(jugador), nivel: clasificarNivel(kd) };
}

// Ordena de mayor a menor sin mutar el arreglo original
function ordenarRanking(estadisticas: readonly EstadisticaJugador[]): EstadisticaJugador[] {
  return [...estadisticas].sort((a, b) => b.kd - a.kd || b.kda - a.kda || a.alias.localeCompare(b.alias));
}

function promedioKd(estadisticas: readonly EstadisticaJugador[]): number {
  if (estadisticas.length === 0) return 0;
  return redondear(estadisticas.reduce((total, item) => total + item.kd, 0) / estadisticas.length);
}

const squad: readonly Jugador[] = [
  { id: 1, alias: "Vortex", kills: 38, muertes: 14, asistencias: 9 },
  { id: 2, alias: "Nyx", kills: 22, muertes: 20, asistencias: 15 },
  { id: 3, alias: "Rook", kills: 12, muertes: 18, asistencias: 6 },
  { id: 4, alias: "Ghost", kills: 25, muertes: 0, asistencias: 3 },
  { id: 5, alias: "", kills: 5, muertes: 5, asistencias: 1 },
  { id: 6, alias: "Fallo", kills: -3, muertes: 2, asistencias: 0 },
];

const validos = squad.filter(esJugadorValido);
const descartados = squad.filter((jugador) => !esJugadorValido(jugador));
const ranking = ordenarRanking(validos.map(construirEstadistica));

console.log("=== Dashboard K/D del squad ===");
ranking.forEach((item, indice) => {
  console.log(`${indice + 1}. ${item.alias.padEnd(7)} K/D ${item.kd.toFixed(2)} | KDA ${item.kda.toFixed(2)} | ${item.nivel}`);
});
console.log(`K/D promedio del squad: ${promedioKd(ranking).toFixed(2)}`);
console.log(`Registros descartados por datos invalidos: ${descartados.length}`);
console.log(`Caso limite, squad vacio: promedio ${promedioKd([]).toFixed(2)}`);
