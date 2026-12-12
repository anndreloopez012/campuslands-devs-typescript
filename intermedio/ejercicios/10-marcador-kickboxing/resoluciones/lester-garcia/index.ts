export {};

// 10. Marcador de kickboxing
// Tematica: kickboxing

type Esquina = "rojo" | "azul";
type TipoAccion = "punch" | "kick" | "knockdown" | "falta";

interface Accion {
  readonly round: number;
  readonly esquina: Esquina;
  readonly tipo: TipoAccion;
}

interface PuntajeRound {
  readonly round: number;
  readonly rojo: number;
  readonly azul: number;
  readonly ganador: Esquina | "empate";
}

interface ResultadoCombate {
  readonly totalRojo: number;
  readonly totalAzul: number;
  readonly rounds: readonly PuntajeRound[];
  readonly ganador: Esquina | "empate";
}

const PUNTOS_ACCION: Readonly<Record<TipoAccion, number>> = {
  punch: 1,
  kick: 2,
  knockdown: 3,
  // La falta no suma al infractor: resta un punto
  falta: -1,
};

const ROUNDS_COMBATE = 3;

function esAccionValida(accion: Accion): boolean {
  return Number.isInteger(accion.round) && accion.round >= 1 && accion.round <= ROUNDS_COMBATE;
}

function puntosDe(acciones: readonly Accion[], round: number, esquina: Esquina): number {
  return acciones
    .filter((accion) => accion.round === round && accion.esquina === esquina)
    .reduce((total, accion) => total + PUNTOS_ACCION[accion.tipo], 0);
}

function decidirGanador(rojo: number, azul: number): Esquina | "empate" {
  if (rojo === azul) return "empate";
  return rojo > azul ? "rojo" : "azul";
}

function calcularRound(acciones: readonly Accion[], round: number): PuntajeRound {
  const rojo = puntosDe(acciones, round, "rojo");
  const azul = puntosDe(acciones, round, "azul");
  return { round, rojo, azul, ganador: decidirGanador(rojo, azul) };
}

function calcularCombate(acciones: readonly Accion[]): ResultadoCombate {
  const rounds = Array.from({ length: ROUNDS_COMBATE }, (_, indice) => calcularRound(acciones, indice + 1));
  const totalRojo = rounds.reduce((total, round) => total + round.rojo, 0);
  const totalAzul = rounds.reduce((total, round) => total + round.azul, 0);
  return { totalRojo, totalAzul, rounds, ganador: decidirGanador(totalRojo, totalAzul) };
}

const acciones: readonly Accion[] = [
  { round: 1, esquina: "rojo", tipo: "punch" },
  { round: 1, esquina: "rojo", tipo: "kick" },
  { round: 1, esquina: "azul", tipo: "punch" },
  { round: 2, esquina: "azul", tipo: "knockdown" },
  { round: 2, esquina: "rojo", tipo: "kick" },
  { round: 2, esquina: "rojo", tipo: "falta" },
  { round: 3, esquina: "azul", tipo: "kick" },
  { round: 3, esquina: "rojo", tipo: "kick" },
  { round: 3, esquina: "azul", tipo: "punch" },
  { round: 4, esquina: "rojo", tipo: "knockdown" },
  { round: 0, esquina: "azul", tipo: "punch" },
];

const validas = acciones.filter(esAccionValida);
const resultado = calcularCombate(validas);

console.log("=== Marcador por round ===");
resultado.rounds.forEach((round) => {
  console.log(`Round ${round.round}: rojo ${round.rojo} - azul ${round.azul} | ${round.ganador}`);
});
console.log(`Total: rojo ${resultado.totalRojo} - azul ${resultado.totalAzul}`);
console.log(`Ganador del combate: ${resultado.ganador}`);
console.log(`Acciones descartadas por round invalido: ${acciones.length - validas.length}`);

const sinAcciones = calcularCombate([]);
console.log(`Caso limite, combate sin acciones: ${sinAcciones.ganador}`);
