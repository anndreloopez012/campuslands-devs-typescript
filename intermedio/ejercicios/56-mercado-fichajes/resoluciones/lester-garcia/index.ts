export {};

// 56. Mercado de fichajes futbol
// Tematica: futbol

type Posicion = "portero" | "defensa" | "mediocampista" | "delantero";
type EstadoOferta = "aceptada" | "rechazada" | "contraoferta";

interface Jugador {
  readonly id: number;
  readonly nombre: string;
  readonly posicion: Posicion;
  readonly clubActual: string;
  readonly valorMillones: number;
}

interface Oferta {
  readonly comprador: string;
  readonly jugadorId: number;
  readonly montoMillones: number;
}

type RespuestaClub =
  | { readonly estado: "aceptada" }
  | { readonly estado: "rechazada"; readonly motivo: string }
  | { readonly estado: "contraoferta"; readonly montoMillones: number };

class ErrorFichaje extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "PRESUPUESTO" | "JUGADOR_INEXISTENTE" | "MISMO_CLUB" | "OFERTA_INVALIDA" | "CLUB_NO_RESPONDE",
  ) {
    super(mensaje);
    this.name = "ErrorFichaje";
  }
}

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

// El club vendedor responde segun cuanto se acerque la oferta al valor del jugador
async function consultarClub(jugador: Jugador, monto: number): Promise<RespuestaClub> {
  await esperar(jugador.id % 3 === 0 ? 4 : 2);
  if (jugador.clubActual === "Sin respuesta FC") throw new ErrorFichaje("el club no contesta", "CLUB_NO_RESPONDE");
  if (monto >= jugador.valorMillones) return { estado: "aceptada" };
  if (monto >= jugador.valorMillones * 0.8) return { estado: "contraoferta", montoMillones: jugador.valorMillones };
  return { estado: "rechazada", motivo: `la oferta no llega al 80% del valor (${jugador.valorMillones} M)` };
}

class MercadoFichajes {
  private cola: Promise<unknown> = Promise.resolve();
  private readonly presupuestos = new Map<string, number>();
  private readonly plantillas = new Map<string, Jugador[]>();

  constructor(
    private readonly jugadores: readonly Jugador[],
    presupuestos: Readonly<Record<string, number>>,
  ) {
    Object.entries(presupuestos).forEach(([club, monto]) => this.presupuestos.set(club, monto));
  }

  presupuesto(club: string): number {
    return this.presupuestos.get(club) ?? 0;
  }

  plantilla(club: string): readonly Jugador[] {
    return this.plantillas.get(club) ?? [];
  }

  // Las ofertas se procesan una a una para que el presupuesto nunca se gaste dos veces
  ofertar(oferta: Oferta): Promise<RespuestaClub> {
    const resultado = this.cola.then(() => this.procesar(oferta));
    this.cola = resultado.catch(() => undefined);
    return resultado;
  }

  private async procesar(oferta: Oferta): Promise<RespuestaClub> {
    const jugador = this.jugadores.find((item) => item.id === oferta.jugadorId);
    if (!jugador) throw new ErrorFichaje(`el jugador ${oferta.jugadorId} no existe`, "JUGADOR_INEXISTENTE");
    if (!Number.isFinite(oferta.montoMillones) || oferta.montoMillones <= 0) throw new ErrorFichaje("el monto debe ser positivo", "OFERTA_INVALIDA");
    if (jugador.clubActual === oferta.comprador) throw new ErrorFichaje(`${jugador.nombre} ya juega en ${oferta.comprador}`, "MISMO_CLUB");
    if (this.presupuesto(oferta.comprador) < oferta.montoMillones) {
      throw new ErrorFichaje(`${oferta.comprador} tiene ${this.presupuesto(oferta.comprador)} M y la oferta es de ${oferta.montoMillones} M`, "PRESUPUESTO");
    }
    const respuesta = await consultarClub(jugador, oferta.montoMillones);
    if (respuesta.estado === "aceptada") {
      this.presupuestos.set(oferta.comprador, this.presupuesto(oferta.comprador) - oferta.montoMillones);
      this.plantillas.set(oferta.comprador, [...this.plantilla(oferta.comprador), jugador]);
    }
    return respuesta;
  }
}

const jugadores: readonly Jugador[] = [
  { id: 1, nombre: "Mateo Rios", posicion: "delantero", clubActual: "Halcones", valorMillones: 40 },
  { id: 2, nombre: "Lucas Vera", posicion: "mediocampista", clubActual: "Titanes", valorMillones: 25 },
  { id: 3, nombre: "Diego Paz", posicion: "defensa", clubActual: "Rayos", valorMillones: 18 },
  { id: 4, nombre: "Ivan Soto", posicion: "portero", clubActual: "Sin respuesta FC", valorMillones: 12 },
];

async function main(): Promise<void> {
  const mercado = new MercadoFichajes(jugadores, { Atlas: 60, Lobos: 10 });
  const ofertas: readonly Oferta[] = [
    { comprador: "Atlas", jugadorId: 1, montoMillones: 35 },
    { comprador: "Atlas", jugadorId: 1, montoMillones: 40 },
    { comprador: "Atlas", jugadorId: 2, montoMillones: 25 },
    { comprador: "Atlas", jugadorId: 3, montoMillones: 18 },
    { comprador: "Lobos", jugadorId: 3, montoMillones: 30 },
    { comprador: "Lobos", jugadorId: 4, montoMillones: 12 },
    { comprador: "Titanes", jugadorId: 2, montoMillones: 20 },
    { comprador: "Lobos", jugadorId: 99, montoMillones: 5 },
    { comprador: "Lobos", jugadorId: 3, montoMillones: -4 },
    { comprador: "Atlas", jugadorId: 3, montoMillones: 7 },
  ];

  console.log("=== Ofertas (se envian a la vez, se procesan en orden) ===");
  const resultados = await Promise.allSettled(ofertas.map((oferta) => mercado.ofertar(oferta)));
  resultados.forEach((resultado, indice) => {
    const oferta = ofertas[indice] as Oferta;
    const etiqueta = `${oferta.comprador} -> jugador ${oferta.jugadorId} por ${oferta.montoMillones} M`;
    if (resultado.status === "fulfilled") {
      const respuesta = resultado.value;
      const detalle = respuesta.estado === "rechazada" ? respuesta.motivo : respuesta.estado === "contraoferta" ? `pide ${respuesta.montoMillones} M` : "fichaje cerrado";
      console.log(`${etiqueta}: ${respuesta.estado.toUpperCase()} (${detalle})`);
    } else {
      const error = resultado.reason;
      console.log(`${etiqueta}: ERROR [${error instanceof ErrorFichaje ? error.codigo : "DESCONOCIDO"}] ${error instanceof Error ? error.message : ""}`);
    }
  });

  console.log("=== Resultado del mercado ===");
  ["Atlas", "Lobos"].forEach((club) => {
    console.log(`${club}: presupuesto ${mercado.presupuesto(club)} M | plantilla nueva: ${mercado.plantilla(club).map((jugador) => jugador.nombre).join(", ") || "sin fichajes"}`);
  });
}

await main();
