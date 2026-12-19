export {};

// 32. Temporada modo carrera
// Tematica: futbol

type Resultado = "victoria" | "empate" | "derrota";
type Competencia = "liga" | "copa";

interface Partido {
  readonly rival: string;
  readonly competencia: Competencia;
  readonly golesFavor: number;
  readonly golesContra: number;
}

class Aleatorio {
  constructor(private estado: number) {}

  siguiente(): number {
    this.estado = (this.estado * 1664525 + 1013904223) % 4294967296;
    return this.estado / 4294967296;
  }

  entero(minimo: number, maximo: number): number {
    return minimo + Math.floor(this.siguiente() * (maximo - minimo + 1));
  }
}

// Coleccion generica reutilizable: guarda elementos y permite consultarlos por criterio
class Registro<T> {
  private readonly elementos: T[] = [];

  agregar(elemento: T): void {
    this.elementos.push(elemento);
  }

  filtrar(criterio: (elemento: T) => boolean): T[] {
    return this.elementos.filter(criterio);
  }

  sumar(extractor: (elemento: T) => number): number {
    return this.elementos.reduce((total, elemento) => total + extractor(elemento), 0);
  }

  get cantidad(): number {
    return this.elementos.length;
  }

  todos(): readonly T[] {
    return this.elementos;
  }
}

function resultadoDe(partido: Partido): Resultado {
  if (partido.golesFavor > partido.golesContra) return "victoria";
  if (partido.golesFavor === partido.golesContra) return "empate";
  return "derrota";
}

function esPartidoValido(partido: Partido): boolean {
  return partido.rival.trim() !== "" && Number.isInteger(partido.golesFavor) && Number.isInteger(partido.golesContra) && partido.golesFavor >= 0 && partido.golesContra >= 0;
}

class Temporada {
  private readonly partidos = new Registro<Partido>();

  constructor(readonly club: string) {}

  jugar(partido: Partido): boolean {
    if (!esPartidoValido(partido)) return false;
    this.partidos.agregar(partido);
    return true;
  }

  puntos(): number {
    const puntosLiga = this.partidos
      .filtrar((partido) => partido.competencia === "liga")
      .reduce((total, partido) => total + (resultadoDe(partido) === "victoria" ? 3 : resultadoDe(partido) === "empate" ? 1 : 0), 0);
    return puntosLiga;
  }

  balanceDeGoles(): number {
    return this.partidos.sumar((partido) => partido.golesFavor - partido.golesContra);
  }

  racha(): number {
    let racha = 0;
    for (const partido of [...this.partidos.todos()].reverse()) {
      if (resultadoDe(partido) === "derrota") break;
      racha += 1;
    }
    return racha;
  }

  resumen(): string {
    const victorias = this.partidos.filtrar((partido) => resultadoDe(partido) === "victoria").length;
    return `${this.club}: ${this.partidos.cantidad} partidos, ${victorias} victorias, ${this.puntos()} puntos de liga, balance ${this.balanceDeGoles()}, racha invicta ${this.racha()}`;
  }
}

function generarCalendario(rivales: readonly string[], azar: Aleatorio): Partido[] {
  return rivales.map((rival, indice) => ({
    rival,
    competencia: indice % 4 === 3 ? "copa" : "liga",
    golesFavor: azar.entero(0, 4),
    golesContra: azar.entero(0, 3),
  }));
}

const rivales = ["Halcones", "Titanes", "Rayos", "Lobos", "Aguilas", "Toros", "Panteras", "Delfines"];
const temporada = new Temporada("Club Atlas");
const azar = new Aleatorio(7);
const calendario = [...generarCalendario(rivales, azar), { rival: "", competencia: "liga" as const, golesFavor: 1, golesContra: 0 }, { rival: "Dato roto", competencia: "liga" as const, golesFavor: -2, golesContra: 1 }];

console.log("=== Partidos de la temporada ===");
calendario.forEach((partido) => {
  const jugado = temporada.jugar(partido);
  console.log(jugado ? `${partido.competencia.padEnd(5)} vs ${partido.rival.padEnd(9)} ${partido.golesFavor}-${partido.golesContra} ${resultadoDe(partido)}` : `Partido descartado por datos invalidos (rival "${partido.rival}")`);
});
console.log(temporada.resumen());
console.log(`Caso limite, temporada sin partidos: ${new Temporada("Club Vacio").resumen()}`);
