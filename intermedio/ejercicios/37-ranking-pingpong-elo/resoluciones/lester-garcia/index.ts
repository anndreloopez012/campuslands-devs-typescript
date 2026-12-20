export {};

// 37. Ranking ELO pingpong
// Tematica: pingpong

type Resultado = "gana-a" | "gana-b";

interface Partida {
  readonly jugadorA: string;
  readonly jugadorB: string;
  readonly resultado: Resultado;
}

interface Jugador {
  readonly nombre: string;
  readonly elo: number;
  readonly partidas: number;
}

const ELO_INICIAL = 1000;

function esPartidaValida(partida: Partida, conocidos: ReadonlySet<string>): boolean {
  return (
    partida.jugadorA.trim() !== "" &&
    partida.jugadorB.trim() !== "" &&
    partida.jugadorA !== partida.jugadorB &&
    conocidos.has(partida.jugadorA) &&
    conocidos.has(partida.jugadorB)
  );
}

// Los jugadores nuevos usan un K alto para converger rapido
function factorK(partidas: number): number {
  return partidas < 10 ? 40 : 20;
}

function probabilidadVictoria(eloPropio: number, eloRival: number): number {
  return 1 / (1 + 10 ** ((eloRival - eloPropio) / 400));
}

class RankingElo {
  private readonly jugadores = new Map<string, Jugador>();

  registrar(nombre: string): boolean {
    if (nombre.trim() === "" || this.jugadores.has(nombre)) return false;
    this.jugadores.set(nombre, { nombre, elo: ELO_INICIAL, partidas: 0 });
    return true;
  }

  nombres(): ReadonlySet<string> {
    return new Set(this.jugadores.keys());
  }

  registrarPartida(partida: Partida): boolean {
    const a = this.jugadores.get(partida.jugadorA);
    const b = this.jugadores.get(partida.jugadorB);
    if (!a || !b || !esPartidaValida(partida, this.nombres())) return false;
    const resultadoA = partida.resultado === "gana-a" ? 1 : 0;
    const esperadoA = probabilidadVictoria(a.elo, b.elo);
    const nuevoA = a.elo + factorK(a.partidas) * (resultadoA - esperadoA);
    const resultadoB = 1 - resultadoA;
    const nuevoB = b.elo + factorK(b.partidas) * (resultadoB - (1 - esperadoA));
    this.jugadores.set(a.nombre, { ...a, elo: nuevoA, partidas: a.partidas + 1 });
    this.jugadores.set(b.nombre, { ...b, elo: nuevoB, partidas: b.partidas + 1 });
    return true;
  }

  tabla(): Jugador[] {
    return [...this.jugadores.values()].sort((x, y) => y.elo - x.elo || x.nombre.localeCompare(y.nombre));
  }
}

const ranking = new RankingElo();
["Ana", "Beto", "Caro", "Dante", "Ana", ""].forEach((nombre) => {
  if (!ranking.registrar(nombre)) console.log(`Registro rechazado: "${nombre}"`);
});

const partidas: readonly Partida[] = [
  { jugadorA: "Ana", jugadorB: "Beto", resultado: "gana-a" },
  { jugadorA: "Caro", jugadorB: "Dante", resultado: "gana-b" },
  { jugadorA: "Ana", jugadorB: "Caro", resultado: "gana-a" },
  { jugadorA: "Beto", jugadorB: "Dante", resultado: "gana-a" },
  { jugadorA: "Ana", jugadorB: "Dante", resultado: "gana-b" },
  { jugadorA: "Ana", jugadorB: "Ana", resultado: "gana-a" },
  { jugadorA: "Ana", jugadorB: "Fantasma", resultado: "gana-a" },
];

const rechazadas = partidas.filter((partida) => !ranking.registrarPartida(partida)).length;

console.log("=== Ranking ELO ===");
ranking.tabla().forEach((jugador, indice) => {
  console.log(`${indice + 1}. ${jugador.nombre.padEnd(6)} ELO ${jugador.elo.toFixed(1)} | ${jugador.partidas} partidas`);
});
const total = ranking.tabla().reduce((suma, jugador) => suma + jugador.elo, 0);
console.log(`Suma de ELO: ${total.toFixed(1)} (inicial ${ELO_INICIAL * 4}; se conserva mientras ambos jugadores usan el mismo factor K)`);
console.log(`Partidas rechazadas por datos invalidos: ${rechazadas}`);
console.log(`Caso limite, probabilidad entre iguales: ${probabilidadVictoria(1000, 1000)}`);
