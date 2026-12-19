export {};

// 31. Simulador de zona battle royale
// Tematica: videojuegos battle royale

type EstadoJugador = "vivo" | "eliminado";
type FaseZona = 1 | 2 | 3 | 4;

interface JugadorBR {
  readonly id: number;
  readonly nombre: string;
  readonly x: number;
  readonly y: number;
}

interface ConfigZona {
  readonly mapaLado: number;
  readonly radioInicial: number;
  readonly factorReduccion: number;
  readonly danoPorFase: Readonly<Record<FaseZona, number>>;
}

// Generador pseudoaleatorio con semilla para que la simulacion sea reproducible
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

class Participante {
  private vida = 100;

  constructor(readonly datos: JugadorBR) {}

  get estado(): EstadoJugador {
    return this.vida > 0 ? "vivo" : "eliminado";
  }

  get vidaActual(): number {
    return this.vida;
  }

  recibirDano(dano: number): void {
    this.vida = Math.max(0, this.vida - dano);
  }
}

class Zona {
  constructor(
    private readonly centroX: number,
    private readonly centroY: number,
    private radio: number,
  ) {}

  get radioActual(): number {
    return Math.round(this.radio * 10) / 10;
  }

  reducir(factor: number): void {
    this.radio *= factor;
  }

  contiene(x: number, y: number): boolean {
    return Math.hypot(x - this.centroX, y - this.centroY) <= this.radio;
  }
}

function esJugadorValido(jugador: JugadorBR, lado: number): boolean {
  const dentro = (valor: number): boolean => valor >= 0 && valor <= lado;
  return jugador.nombre.trim() !== "" && dentro(jugador.x) && dentro(jugador.y);
}

function esFaseValida(valor: number): valor is FaseZona {
  return valor === 1 || valor === 2 || valor === 3 || valor === 4;
}

class Simulacion {
  private readonly zona: Zona;
  private readonly participantes: Participante[];

  constructor(
    jugadores: readonly JugadorBR[],
    private readonly config: ConfigZona,
  ) {
    this.zona = new Zona(config.mapaLado / 2, config.mapaLado / 2, config.radioInicial);
    this.participantes = jugadores.filter((jugador) => esJugadorValido(jugador, config.mapaLado)).map((jugador) => new Participante(jugador));
  }

  jugarFase(fase: number, azar: Aleatorio): string[] {
    if (!esFaseValida(fase)) throw new Error(`Fase invalida: ${fase}`);
    this.zona.reducir(this.config.factorReduccion);
    const eventos: string[] = [`Fase ${fase}: radio de la zona ${this.zona.radioActual} m`];
    this.participantes
      .filter((participante) => participante.estado === "vivo")
      .forEach((participante) => {
        if (!this.zona.contiene(participante.datos.x, participante.datos.y)) {
          const dano = this.config.danoPorFase[fase] + azar.entero(0, 5);
          participante.recibirDano(dano);
          eventos.push(`  ${participante.datos.nombre} fuera de zona: -${dano} (vida ${participante.vidaActual})`);
          if (participante.estado === "eliminado") eventos.push(`  ${participante.datos.nombre} fue eliminado`);
        }
      });
    return eventos;
  }

  supervivientes(): string[] {
    return this.participantes.filter((participante) => participante.estado === "vivo").map((participante) => participante.datos.nombre);
  }
}

const jugadores: readonly JugadorBR[] = [
  { id: 1, nombre: "Centro", x: 500, y: 500 },
  { id: 2, nombre: "Norte", x: 500, y: 850 },
  { id: 3, nombre: "Esquina", x: 40, y: 60 },
  { id: 4, nombre: "Costa", x: 900, y: 120 },
  { id: 5, nombre: "Lomas", x: 640, y: 380 },
  { id: 6, nombre: "", x: 100, y: 100 },
  { id: 7, nombre: "Fuera del mapa", x: 5000, y: 20 },
];

const config: ConfigZona = { mapaLado: 1000, radioInicial: 700, factorReduccion: 0.6, danoPorFase: { 1: 10, 2: 20, 3: 35, 4: 60 } };
const simulacion = new Simulacion(jugadores, config);
const azar = new Aleatorio(2026);

console.log("=== Simulacion de zona ===");
[1, 2, 3, 4].forEach((fase) => simulacion.jugarFase(fase, azar).forEach((linea) => console.log(linea)));
console.log(`Supervivientes: ${simulacion.supervivientes().join(", ") || "ninguno"}`);

try {
  simulacion.jugarFase(9, azar);
} catch (error) {
  console.log(`Caso limite, error controlado: ${error instanceof Error ? error.message : "desconocido"}`);
}
