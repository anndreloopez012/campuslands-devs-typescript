export {};

// 12. Liga de pingpong
// Tematica: pingpong

interface SetJugado {
  readonly puntosA: number;
  readonly puntosB: number;
}

interface Jugador {
  readonly id: number;
  readonly nombre: string;
}

interface Partida {
  readonly id: number;
  readonly jugadorA: Jugador;
  readonly jugadorB: Jugador;
  readonly sets: readonly SetJugado[];
}

interface FilaLiga {
  readonly jugador: string;
  readonly partidas: number;
  readonly victorias: number;
  readonly setsGanados: number;
  readonly setsPerdidos: number;
}

const PUNTOS_SET = 11;
const DIFERENCIA_MINIMA = 2;

// Un set es valido si alguien llega al menos a 11 con 2 puntos de ventaja
function esSetValido(set: SetJugado): boolean {
  const mayor = Math.max(set.puntosA, set.puntosB);
  const menor = Math.min(set.puntosA, set.puntosB);
  if (!Number.isInteger(mayor) || !Number.isInteger(menor) || menor < 0 || mayor < PUNTOS_SET) return false;
  return mayor === PUNTOS_SET ? mayor - menor >= DIFERENCIA_MINIMA : mayor - menor === DIFERENCIA_MINIMA;
}

function setsGanados(partida: Partida): { a: number; b: number } {
  return partida.sets.reduce(
    (total, set) => (set.puntosA > set.puntosB ? { ...total, a: total.a + 1 } : { ...total, b: total.b + 1 }),
    { a: 0, b: 0 },
  );
}

function esPartidaValida(partida: Partida): boolean {
  if (partida.jugadorA.id === partida.jugadorB.id || partida.sets.length === 0) return false;
  if (!partida.sets.every(esSetValido)) return false;
  const { a, b } = setsGanados(partida);
  return a !== b;
}

function acumular(tabla: Map<string, FilaLiga>, nombre: string, ganados: number, perdidos: number): void {
  const actual = tabla.get(nombre) ?? { jugador: nombre, partidas: 0, victorias: 0, setsGanados: 0, setsPerdidos: 0 };
  tabla.set(nombre, {
    jugador: nombre,
    partidas: actual.partidas + 1,
    victorias: actual.victorias + (ganados > perdidos ? 1 : 0),
    setsGanados: actual.setsGanados + ganados,
    setsPerdidos: actual.setsPerdidos + perdidos,
  });
}

function construirTabla(partidas: readonly Partida[]): FilaLiga[] {
  const tabla = new Map<string, FilaLiga>();
  partidas.forEach((partida) => {
    const { a, b } = setsGanados(partida);
    acumular(tabla, partida.jugadorA.nombre, a, b);
    acumular(tabla, partida.jugadorB.nombre, b, a);
  });
  return [...tabla.values()].sort(
    (x, y) =>
      y.victorias - x.victorias ||
      y.setsGanados - y.setsPerdidos - (x.setsGanados - x.setsPerdidos) ||
      x.jugador.localeCompare(y.jugador),
  );
}

const ana: Jugador = { id: 1, nombre: "Ana" };
const beto: Jugador = { id: 2, nombre: "Beto" };
const caro: Jugador = { id: 3, nombre: "Caro" };
const dante: Jugador = { id: 4, nombre: "Dante" };

const set = (puntosA: number, puntosB: number): SetJugado => ({ puntosA, puntosB });

const partidas: readonly Partida[] = [
  { id: 1, jugadorA: ana, jugadorB: beto, sets: [set(11, 7), set(9, 11), set(11, 8), set(11, 5)] },
  { id: 2, jugadorA: caro, jugadorB: dante, sets: [set(11, 9), set(11, 6), set(8, 11), set(11, 4)] },
  { id: 3, jugadorA: ana, jugadorB: caro, sets: [set(12, 10), set(11, 13), set(11, 9), set(7, 11), set(11, 8)] },
  { id: 4, jugadorA: beto, jugadorB: dante, sets: [set(11, 4), set(11, 6), set(11, 9)] },
  { id: 5, jugadorA: ana, jugadorB: ana, sets: [set(11, 5)] },
  { id: 6, jugadorA: beto, jugadorB: caro, sets: [set(11, 10)] },
  { id: 7, jugadorA: dante, jugadorB: ana, sets: [] },
];

const validas = partidas.filter(esPartidaValida);

console.log("=== Tabla de la liga de pingpong ===");
construirTabla(validas).forEach((fila, indice) => {
  console.log(
    `${indice + 1}. ${fila.jugador.padEnd(6)} PJ ${fila.partidas} | V ${fila.victorias} | sets ${fila.setsGanados}-${fila.setsPerdidos}`,
  );
});
console.log(`Partidas descartadas por datos invalidos: ${partidas.length - validas.length}`);
console.log(`Caso limite, liga sin partidas: ${construirTabla([]).length} jugadores`);
