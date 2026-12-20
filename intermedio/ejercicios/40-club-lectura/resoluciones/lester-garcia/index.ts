export {};

// 40. Club de lectura
// Tematica: libros

type Genero = "novela" | "ensayo" | "ciencia" | "tecnologia" | "poesia";
type EstadoVotacion = "abierta" | "cerrada";

interface Libro {
  readonly isbn: string;
  readonly titulo: string;
  readonly autor: string;
  readonly genero: Genero;
  readonly paginas: number;
}

interface Voto<T> {
  readonly socio: string;
  readonly opcion: T;
  readonly puntos: 1 | 2 | 3;
}

function esPuntajeValido(valor: number): valor is 1 | 2 | 3 {
  return valor === 1 || valor === 2 || valor === 3;
}

function esLibroValido(libro: Libro): boolean {
  return libro.isbn.trim() !== "" && libro.titulo.trim() !== "" && libro.paginas > 0;
}

// Votacion generica: cada socio reparte un solo voto con 1 a 3 puntos
class Votacion<T> {
  private readonly votos = new Map<string, Voto<T>>();
  private estado: EstadoVotacion = "abierta";

  constructor(
    private readonly opciones: readonly T[],
    private readonly clave: (opcion: T) => string,
  ) {}

  get cerrada(): boolean {
    return this.estado === "cerrada";
  }

  votar(socio: string, opcion: T, puntos: number): string | undefined {
    if (this.estado === "cerrada") return "la votacion esta cerrada";
    if (socio.trim() === "") return "el socio no tiene nombre";
    if (!esPuntajeValido(puntos)) return "los puntos deben ser 1, 2 o 3";
    if (!this.opciones.some((existente) => this.clave(existente) === this.clave(opcion))) return "la opcion no esta en la lista";
    if (this.votos.has(socio)) return `${socio} ya voto`;
    this.votos.set(socio, { socio, opcion, puntos });
    return undefined;
  }

  cerrar(): void {
    this.estado = "cerrada";
  }

  resultados(): Array<{ opcion: T; puntos: number; votos: number }> {
    const acumulado = new Map<string, { opcion: T; puntos: number; votos: number }>();
    this.votos.forEach((voto) => {
      const clave = this.clave(voto.opcion);
      const actual = acumulado.get(clave) ?? { opcion: voto.opcion, puntos: 0, votos: 0 };
      acumulado.set(clave, { opcion: actual.opcion, puntos: actual.puntos + voto.puntos, votos: actual.votos + 1 });
    });
    return [...acumulado.values()].sort((a, b) => b.puntos - a.puntos || b.votos - a.votos || this.clave(a.opcion).localeCompare(this.clave(b.opcion)));
  }

  ganador(): T | undefined {
    if (!this.cerrada) return undefined;
    return this.resultados()[0]?.opcion;
  }
}

const propuestas: readonly Libro[] = [
  { isbn: "978-0-001", titulo: "Cien anos de soledad", autor: "Gabriel Garcia Marquez", genero: "novela", paginas: 471 },
  { isbn: "978-0-002", titulo: "Cosmos", autor: "Carl Sagan", genero: "ciencia", paginas: 396 },
  { isbn: "978-0-003", titulo: "Codigo limpio", autor: "Robert C. Martin", genero: "tecnologia", paginas: 464 },
  { isbn: "978-0-004", titulo: "Veinte poemas de amor", autor: "Pablo Neruda", genero: "poesia", paginas: 96 },
  { isbn: "", titulo: "Sin ISBN", autor: "Anonimo", genero: "ensayo", paginas: 120 },
  { isbn: "978-0-006", titulo: "Libro roto", autor: "Anonimo", genero: "ensayo", paginas: 0 },
];

const validos = propuestas.filter(esLibroValido);
const votacion = new Votacion<Libro>(validos, (libro) => libro.isbn);
const [soledad, cosmos, codigo, poemas] = validos;
const fuera: Libro = { isbn: "978-9-999", titulo: "No propuesto", autor: "X", genero: "novela", paginas: 100 };

const intentos: ReadonlyArray<readonly [string, Libro | undefined, number]> = [
  ["Laura", cosmos, 3],
  ["Mario", soledad, 3],
  ["Nora", cosmos, 2],
  ["Pedro", codigo, 1],
  ["Laura", poemas, 3],
  ["Quino", fuera, 2],
  ["Rita", soledad, 5],
  ["", soledad, 1],
];

console.log("=== Votos ===");
intentos.forEach(([socio, libro, puntos]) => {
  const error = libro ? votacion.votar(socio, libro, puntos) : "libro inexistente";
  console.log(`${socio || "(sin nombre)"} -> ${libro?.titulo ?? "?"} (${puntos} pts): ${error ?? "voto registrado"}`);
});
console.log(`Ganador antes de cerrar: ${votacion.ganador()?.titulo ?? "ninguno todavia"}`);
votacion.cerrar();
console.log("=== Resultados ===");
votacion.resultados().forEach((resultado, indice) => console.log(`${indice + 1}. ${resultado.opcion.titulo}: ${resultado.puntos} puntos (${resultado.votos} votos)`));
console.log(`Libro del mes: ${votacion.ganador()?.titulo ?? "ninguno"}`);
console.log(`Propuestas descartadas por datos invalidos: ${propuestas.length - validos.length}`);
console.log(`Voto despues de cerrar: ${votacion.votar("Tarde", soledad as Libro, 1)}`);
