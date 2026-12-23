export {};

// 52. Cliente API fake shooter
// Tematica: videojuegos shooters

interface Jugador {
  readonly id: number;
  readonly alias: string;
  readonly kills: number;
  readonly muertes: number;
}

interface Partida {
  readonly id: number;
  readonly mapa: string;
  readonly jugadorIds: readonly number[];
}

class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly tipo: "red" | "timeout" | "no-encontrado" | "servidor",
  ) {
    super(mensaje);
    this.name = "ErrorApi";
  }
}

type Respuesta<T> = { readonly ok: true; readonly datos: T } | { readonly ok: false; readonly error: ErrorApi };

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

// Servidor falso: cada ruta tiene latencia propia y algunas fallan de forma controlada
class ServidorFalso {
  private readonly intentosPorRuta = new Map<string, number>();

  private readonly jugadores: readonly Jugador[] = [
    { id: 1, alias: "Vortex", kills: 38, muertes: 14 },
    { id: 2, alias: "Nyx", kills: 22, muertes: 20 },
    { id: 3, alias: "Rook", kills: 12, muertes: 18 },
  ];

  private readonly partidas: readonly Partida[] = [
    { id: 10, mapa: "Ciudad en ruinas", jugadorIds: [1, 2] },
    { id: 11, mapa: "Base polar", jugadorIds: [2, 3, 99] },
  ];

  async responder(ruta: string): Promise<unknown> {
    const intentos = (this.intentosPorRuta.get(ruta) ?? 0) + 1;
    this.intentosPorRuta.set(ruta, intentos);
    await esperar(ruta === "/lenta" ? 80 : 5);
    if (ruta === "/inestable" && intentos < 3) throw new ErrorApi("conexion perdida", "red");
    if (ruta === "/caida") throw new ErrorApi("error interno del servidor", "servidor");
    if (ruta === "/jugadores") return this.jugadores;
    if (ruta.startsWith("/jugadores/")) {
      const jugador = this.jugadores.find((item) => item.id === Number(ruta.split("/")[2]));
      if (!jugador) throw new ErrorApi(`jugador no encontrado en ${ruta}`, "no-encontrado");
      return jugador;
    }
    if (ruta.startsWith("/partidas/")) {
      const partida = this.partidas.find((item) => item.id === Number(ruta.split("/")[2]));
      if (!partida) throw new ErrorApi(`partida no encontrada en ${ruta}`, "no-encontrado");
      return partida;
    }
    if (ruta === "/inestable" || ruta === "/lenta") return { estado: "ok" };
    throw new ErrorApi(`ruta desconocida: ${ruta}`, "no-encontrado");
  }
}

class ClienteApi {
  constructor(
    private readonly servidor: ServidorFalso,
    private readonly timeoutMs: number,
    private readonly reintentos: number,
  ) {}

  private async conTimeout<T>(promesa: Promise<T>): Promise<T> {
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const limite = new Promise<never>((_, rechazar) => {
      temporizador = setTimeout(() => rechazar(new ErrorApi(`la solicitud supero ${this.timeoutMs} ms`, "timeout")), this.timeoutMs);
    });
    try {
      return await Promise.race([promesa, limite]);
    } finally {
      if (temporizador) clearTimeout(temporizador);
    }
  }

  // Solo se reintentan los errores transitorios (red y timeout)
  async obtener<T>(ruta: string): Promise<Respuesta<T>> {
    let ultimo: ErrorApi = new ErrorApi("sin intentos", "red");
    for (let intento = 1; intento <= this.reintentos; intento += 1) {
      try {
        return { ok: true, datos: (await this.conTimeout(this.servidor.responder(ruta))) as T };
      } catch (error) {
        ultimo = error instanceof ErrorApi ? error : new ErrorApi("error desconocido", "servidor");
        if (ultimo.tipo !== "red" && ultimo.tipo !== "timeout") break;
      }
    }
    return { ok: false, error: ultimo };
  }
}

function kd(jugador: Jugador): number {
  return Math.round((jugador.kills / Math.max(jugador.muertes, 1)) * 100) / 100;
}

async function main(): Promise<void> {
  const cliente = new ClienteApi(new ServidorFalso(), 40, 3);

  console.log("=== Jugadores ===");
  const jugadores = await cliente.obtener<readonly Jugador[]>("/jugadores");
  if (jugadores.ok) jugadores.datos.forEach((jugador) => console.log(`${jugador.alias}: K/D ${kd(jugador)}`));

  console.log("=== Partida 10 con sus jugadores (en paralelo) ===");
  const partida = await cliente.obtener<Partida>("/partidas/10");
  if (partida.ok) {
    const detalles = await Promise.all(partida.datos.jugadorIds.map((id) => cliente.obtener<Jugador>(`/jugadores/${id}`)));
    console.log(`${partida.datos.mapa}: ${detalles.map((detalle) => (detalle.ok ? detalle.datos.alias : "?")).join(" vs ")}`);
  }

  console.log("=== Partida 11 con un jugador inexistente (allSettled) ===");
  const partida11 = await cliente.obtener<Partida>("/partidas/11");
  if (partida11.ok) {
    const resultados = await Promise.allSettled(partida11.datos.jugadorIds.map((id) => cliente.obtener<Jugador>(`/jugadores/${id}`)));
    resultados.forEach((resultado, indice) => {
      const id = partida11.datos.jugadorIds[indice];
      if (resultado.status === "fulfilled" && resultado.value.ok) console.log(`Jugador ${id}: ${resultado.value.datos.alias}`);
      else if (resultado.status === "fulfilled" && !resultado.value.ok) console.log(`Jugador ${id}: ${resultado.value.error.tipo} - ${resultado.value.error.message}`);
    });
  }

  console.log("=== Errores y reintentos ===");
  for (const ruta of ["/inestable", "/lenta", "/caida", "/jugadores/77", "/ruta-falsa"]) {
    const respuesta = await cliente.obtener<unknown>(ruta);
    console.log(`${ruta}: ${respuesta.ok ? "ok tras reintentos" : `${respuesta.error.tipo} - ${respuesta.error.message}`}`);
  }
}

await main();
