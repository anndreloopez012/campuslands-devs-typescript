export {};

// 54. Chat de equipo MOBA
// Tematica: videojuegos MOBA

type Canal = "equipo" | "todos";

interface Mensaje {
  readonly id: number;
  readonly autor: string;
  readonly canal: Canal;
  readonly texto: string;
  readonly instanteMs: number;
}

type EventoChat =
  | { readonly tipo: "mensaje"; readonly mensaje: Mensaje }
  | { readonly tipo: "silenciado"; readonly jugador: string; readonly hastaMs: number }
  | { readonly tipo: "rechazado"; readonly jugador: string; readonly motivo: string };

class ErrorChat extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "VACIO" | "LARGO" | "SPAM" | "SILENCIADO" | "DESCONECTADO",
  ) {
    super(mensaje);
    this.name = "ErrorChat";
  }
}

const LARGO_MAXIMO = 120;
const MENSAJES_POR_VENTANA = 3;
const VENTANA_MS = 5000;
const SILENCIO_MS = 10000;
const PALABRAS_PROHIBIDAS: ReadonlySet<string> = new Set(["noob", "basura"]);

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

function filtrarTexto(texto: string): string {
  return texto
    .split(" ")
    .map((palabra) => (PALABRAS_PROHIBIDAS.has(palabra.toLowerCase()) ? "*".repeat(palabra.length) : palabra))
    .join(" ");
}

// El reloj es un parametro para que la simulacion sea reproducible
class SalaChat {
  private readonly historial: Mensaje[] = [];
  private readonly recientes = new Map<string, number[]>();
  private readonly silenciados = new Map<string, number>();
  private readonly conectados = new Set<string>();
  private siguienteId = 1;
  private readonly oyentes: Array<(evento: EventoChat) => void> = [];

  suscribir(oyente: (evento: EventoChat) => void): void {
    this.oyentes.push(oyente);
  }

  private emitir(evento: EventoChat): void {
    this.oyentes.forEach((oyente) => oyente(evento));
  }

  conectar(jugador: string): void {
    this.conectados.add(jugador);
  }

  async enviar(autor: string, canal: Canal, texto: string, ahoraMs: number): Promise<Mensaje> {
    try {
      await esperar(2);
      if (!this.conectados.has(autor)) throw new ErrorChat(`${autor} no esta conectado`, "DESCONECTADO");
      const hasta = this.silenciados.get(autor);
      if (hasta !== undefined && ahoraMs < hasta) throw new ErrorChat(`${autor} esta silenciado ${Math.ceil((hasta - ahoraMs) / 1000)} s mas`, "SILENCIADO");
      const limpio = texto.trim();
      if (limpio === "") throw new ErrorChat("el mensaje esta vacio", "VACIO");
      if (limpio.length > LARGO_MAXIMO) throw new ErrorChat(`el mensaje supera ${LARGO_MAXIMO} caracteres`, "LARGO");

      const ventana = (this.recientes.get(autor) ?? []).filter((instante) => ahoraMs - instante < VENTANA_MS);
      if (ventana.length >= MENSAJES_POR_VENTANA) {
        const hastaNuevo = ahoraMs + SILENCIO_MS;
        this.silenciados.set(autor, hastaNuevo);
        this.emitir({ tipo: "silenciado", jugador: autor, hastaMs: hastaNuevo });
        throw new ErrorChat(`${autor} envia mensajes demasiado rapido`, "SPAM");
      }
      this.recientes.set(autor, [...ventana, ahoraMs]);

      const mensaje: Mensaje = { id: this.siguienteId, autor, canal, texto: filtrarTexto(limpio), instanteMs: ahoraMs };
      this.siguienteId += 1;
      this.historial.push(mensaje);
      this.emitir({ tipo: "mensaje", mensaje });
      return mensaje;
    } catch (error) {
      if (error instanceof ErrorChat) this.emitir({ tipo: "rechazado", jugador: autor, motivo: error.codigo });
      throw error;
    }
  }

  mensajesDe(canal: Canal): readonly Mensaje[] {
    return this.historial.filter((mensaje) => mensaje.canal === canal);
  }
}

function describir(evento: EventoChat): string {
  switch (evento.tipo) {
    case "mensaje":
      return `[${evento.mensaje.canal}] ${evento.mensaje.autor}: ${evento.mensaje.texto}`;
    case "silenciado":
      return `* ${evento.jugador} fue silenciado hasta ${evento.hastaMs / 1000} s`;
    case "rechazado":
      return `* mensaje de ${evento.jugador} rechazado (${evento.motivo})`;
  }
}

async function main(): Promise<void> {
  const sala = new SalaChat();
  sala.suscribir((evento) => console.log(describir(evento)));
  ["Aurora", "Sombra", "Bastion"].forEach((jugador) => sala.conectar(jugador));

  const envios: ReadonlyArray<readonly [string, Canal, string, number]> = [
    ["Aurora", "equipo", "Voy al carril superior", 0],
    ["Sombra", "equipo", "Cuidado, el enemigo es un noob pero tiene ulti", 500],
    ["Sombra", "equipo", "Mid despejado", 1000],
    ["Sombra", "todos", "gg", 1500],
    ["Sombra", "todos", "otro mensaje seguido", 2000],
    ["Sombra", "equipo", "sigo silenciado?", 6000],
    ["Sombra", "equipo", "ya puedo hablar", 12500],
    ["Bastion", "todos", "   ", 3000],
    ["Bastion", "equipo", "x".repeat(200), 3500],
    ["Intruso", "todos", "hola", 4000],
  ];

  for (const [autor, canal, texto, instante] of envios) {
    try {
      await sala.enviar(autor, canal, texto, instante);
    } catch (error) {
      if (!(error instanceof ErrorChat)) throw error;
    }
  }

  console.log(`Mensajes del canal equipo: ${sala.mensajesDe("equipo").length} | canal todos: ${sala.mensajesDe("todos").length}`);
}

await main();
