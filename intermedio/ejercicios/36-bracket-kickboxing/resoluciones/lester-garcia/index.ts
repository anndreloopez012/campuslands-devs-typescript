export {};

// 36. Bracket de kickboxing
// Tematica: kickboxing

type CategoriaPeso = "ligero" | "medio" | "pesado";
type MetodoVictoria = "decision" | "ko" | "tko";

interface Peleador {
  readonly id: number;
  readonly nombre: string;
  readonly categoria: CategoriaPeso;
  readonly ranking: number;
}

interface ResultadoCombate {
  readonly ganador: Peleador;
  readonly metodo: MetodoVictoria;
}

type Participante = Peleador | "descanso";

function esPeleador(participante: Participante): participante is Peleador {
  return participante !== "descanso";
}

function esPeleadorValido(peleador: Peleador): boolean {
  return peleador.nombre.trim() !== "" && Number.isInteger(peleador.ranking) && peleador.ranking > 0;
}

function potenciaDeDos(minimo: number): number {
  let potencia = 1;
  while (potencia < minimo) potencia *= 2;
  return potencia;
}

// Orden de siembra estandar: los mejores cabezas de serie solo se cruzan en rondas finales
function ordenSiembra(tamano: number): number[] {
  let orden = [1];
  while (orden.length < tamano) {
    const total = orden.length * 2;
    orden = orden.flatMap((semilla) => [semilla, total + 1 - semilla]);
  }
  return orden;
}

// Los cupos sin peleador se llenan con "descanso" y favorecen a los mejores rankings
function sembrar(peleadores: readonly Peleador[]): Participante[] {
  const ordenados = [...peleadores].sort((a, b) => a.ranking - b.ranking);
  const tamano = potenciaDeDos(ordenados.length);
  return ordenSiembra(tamano).map((semilla) => ordenados[semilla - 1] ?? "descanso");
}

class Torneo {
  private ronda = 1;
  private participantes: Participante[];
  private readonly historial: string[] = [];

  constructor(readonly categoria: CategoriaPeso, peleadores: readonly Peleador[]) {
    const elegibles = peleadores.filter((peleador) => peleador.categoria === categoria && esPeleadorValido(peleador));
    if (elegibles.length < 2) throw new Error(`La categoria ${categoria} necesita al menos 2 peleadores validos`);
    this.participantes = sembrar(elegibles);
  }

  get terminado(): boolean {
    return this.participantes.length === 1;
  }

  jugarRonda(resolver: (a: Peleador, b: Peleador) => ResultadoCombate): void {
    if (this.terminado) throw new Error("El torneo ya termino");
    const siguientes: Participante[] = [];
    for (let i = 0; i < this.participantes.length; i += 2) {
      const a = this.participantes[i];
      const b = this.participantes[i + 1];
      if (a === undefined || b === undefined) throw new Error("Bracket incompleto");
      if (!esPeleador(a) || !esPeleador(b)) {
        const pasa = esPeleador(a) ? a : b;
        siguientes.push(pasa);
        if (esPeleador(pasa)) this.historial.push(`Ronda ${this.ronda}: ${pasa.nombre} avanza sin pelear`);
        continue;
      }
      const resultado = resolver(a, b);
      this.historial.push(`Ronda ${this.ronda}: ${a.nombre} vs ${b.nombre} -> gana ${resultado.ganador.nombre} por ${resultado.metodo}`);
      siguientes.push(resultado.ganador);
    }
    this.participantes = siguientes;
    this.ronda += 1;
  }

  campeon(): Peleador | undefined {
    const unico = this.participantes[0];
    return this.terminado && unico !== undefined && esPeleador(unico) ? unico : undefined;
  }

  registro(): readonly string[] {
    return this.historial;
  }
}

// Resolucion determinista: gana el de mejor ranking; la diferencia decide el metodo
function resolver(a: Peleador, b: Peleador): ResultadoCombate {
  const [mejor, peor] = a.ranking <= b.ranking ? [a, b] : [b, a];
  const diferencia = peor.ranking - mejor.ranking;
  const metodo: MetodoVictoria = diferencia >= 5 ? "ko" : diferencia >= 3 ? "tko" : "decision";
  return { ganador: mejor, metodo };
}

const peleadores: readonly Peleador[] = [
  { id: 1, nombre: "Rafa Ortiz", categoria: "medio", ranking: 1 },
  { id: 2, nombre: "Dani Cruz", categoria: "medio", ranking: 4 },
  { id: 3, nombre: "Iker Moya", categoria: "medio", ranking: 2 },
  { id: 4, nombre: "Saul Peña", categoria: "medio", ranking: 7 },
  { id: 5, nombre: "Beto Lara", categoria: "medio", ranking: 3 },
  { id: 6, nombre: "Joan Ruiz", categoria: "ligero", ranking: 1 },
  { id: 7, nombre: "", categoria: "medio", ranking: 5 },
  { id: 8, nombre: "Dato roto", categoria: "medio", ranking: -1 },
];

const torneo = new Torneo("medio", peleadores);
while (!torneo.terminado) torneo.jugarRonda(resolver);

console.log("=== Bracket categoria medio ===");
torneo.registro().forEach((linea) => console.log(linea));
console.log(`Campeon: ${torneo.campeon()?.nombre ?? "sin campeon"}`);

try {
  new Torneo("ligero", peleadores);
} catch (error) {
  console.log(`Caso limite, error controlado: ${error instanceof Error ? error.message : "desconocido"}`);
}
