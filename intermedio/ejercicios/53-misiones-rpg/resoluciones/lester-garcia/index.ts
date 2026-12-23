export {};

// 53. Gestor de misiones RPG
// Tematica: videojuegos RPG

type EstadoMision = "bloqueada" | "disponible" | "en-curso" | "completada";

interface Mision {
  readonly id: string;
  readonly titulo: string;
  readonly nivelMinimo: number;
  readonly recompensaXp: number;
  readonly requiere: readonly string[];
}

type EventoMision =
  | { readonly tipo: "aceptada"; readonly mision: string }
  | { readonly tipo: "completada"; readonly mision: string; readonly xp: number }
  | { readonly tipo: "nivel-subido"; readonly nivel: number }
  | { readonly tipo: "desbloqueada"; readonly mision: string };

class ErrorMision extends Error {
  constructor(
    mensaje: string,
    readonly motivo: "NIVEL_INSUFICIENTE" | "BLOQUEADA" | "NO_EXISTE" | "ESTADO_INVALIDO" | "CARGA_FALLIDA",
  ) {
    super(mensaje);
    this.name = "ErrorMision";
  }
}

// Emisor de eventos generico y tipado por el tipo de evento
class Emisor<E extends { readonly tipo: string }> {
  private readonly oyentes: Array<(evento: E) => void> = [];

  suscribir(oyente: (evento: E) => void): void {
    this.oyentes.push(oyente);
  }

  emitir(evento: E): void {
    this.oyentes.forEach((oyente) => oyente(evento));
  }
}

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

async function cargarMisiones(fallar: boolean): Promise<readonly Mision[]> {
  await esperar(10);
  if (fallar) throw new ErrorMision("el servidor de misiones no responde", "CARGA_FALLIDA");
  return [
    { id: "M1", titulo: "El camino del bosque", nivelMinimo: 1, recompensaXp: 120, requiere: [] },
    { id: "M2", titulo: "Los lobos de la colina", nivelMinimo: 2, recompensaXp: 200, requiere: ["M1"] },
    { id: "M3", titulo: "La cripta olvidada", nivelMinimo: 4, recompensaXp: 450, requiere: ["M2"] },
    { id: "M4", titulo: "Mercader en apuros", nivelMinimo: 3, recompensaXp: 80, requiere: [] },
  ];
}

const XP_POR_NIVEL = 100;

class GestorMisiones {
  readonly eventos = new Emisor<EventoMision>();
  private readonly estados = new Map<string, EstadoMision>();
  private misiones: readonly Mision[] = [];
  private xp = 0;

  get nivel(): number {
    return 1 + Math.floor(this.xp / XP_POR_NIVEL);
  }

  get experiencia(): number {
    return this.xp;
  }

  async inicializar(fallar = false): Promise<void> {
    this.misiones = await cargarMisiones(fallar);
    this.misiones.forEach((mision) => this.estados.set(mision.id, mision.requiere.length === 0 ? "disponible" : "bloqueada"));
  }

  private buscar(id: string): Mision {
    const mision = this.misiones.find((item) => item.id === id);
    if (!mision) throw new ErrorMision(`la mision ${id} no existe`, "NO_EXISTE");
    return mision;
  }

  async aceptar(id: string): Promise<void> {
    const mision = this.buscar(id);
    const estado = this.estados.get(id);
    if (estado === "bloqueada") throw new ErrorMision(`${mision.titulo} requiere completar ${mision.requiere.join(", ")}`, "BLOQUEADA");
    if (estado !== "disponible") throw new ErrorMision(`${mision.titulo} esta ${estado}`, "ESTADO_INVALIDO");
    if (this.nivel < mision.nivelMinimo) throw new ErrorMision(`${mision.titulo} pide nivel ${mision.nivelMinimo} y eres nivel ${this.nivel}`, "NIVEL_INSUFICIENTE");
    await esperar(5);
    this.estados.set(id, "en-curso");
    this.eventos.emitir({ tipo: "aceptada", mision: id });
  }

  async completar(id: string): Promise<void> {
    const mision = this.buscar(id);
    if (this.estados.get(id) !== "en-curso") throw new ErrorMision(`${mision.titulo} no esta en curso`, "ESTADO_INVALIDO");
    await esperar(5);
    this.estados.set(id, "completada");
    const nivelAnterior = this.nivel;
    this.xp += mision.recompensaXp;
    this.eventos.emitir({ tipo: "completada", mision: id, xp: mision.recompensaXp });
    if (this.nivel > nivelAnterior) this.eventos.emitir({ tipo: "nivel-subido", nivel: this.nivel });
    this.misiones
      .filter((otra) => this.estados.get(otra.id) === "bloqueada" && otra.requiere.every((req) => this.estados.get(req) === "completada"))
      .forEach((otra) => {
        this.estados.set(otra.id, "disponible");
        this.eventos.emitir({ tipo: "desbloqueada", mision: otra.id });
      });
  }

  resumen(): string {
    return [...this.estados].map(([id, estado]) => `${id}:${estado}`).join(" | ");
  }
}

function describir(evento: EventoMision): string {
  switch (evento.tipo) {
    case "aceptada":
      return `Mision ${evento.mision} aceptada`;
    case "completada":
      return `Mision ${evento.mision} completada (+${evento.xp} XP)`;
    case "nivel-subido":
      return `Subiste al nivel ${evento.nivel}`;
    case "desbloqueada":
      return `Se desbloqueo la mision ${evento.mision}`;
  }
}

async function intentar(accion: string, operacion: () => Promise<void>): Promise<void> {
  try {
    await operacion();
    console.log(`OK    ${accion}`);
  } catch (error) {
    console.log(error instanceof ErrorMision ? `ERROR ${accion}: [${error.motivo}] ${error.message}` : `ERROR ${accion}: inesperado`);
  }
}

async function main(): Promise<void> {
  const fallido = new GestorMisiones();
  await intentar("inicializar con servidor caido", () => fallido.inicializar(true));

  const gestor = new GestorMisiones();
  gestor.eventos.suscribir((evento) => console.log(`  [evento] ${describir(evento)}`));
  await gestor.inicializar();

  await intentar("aceptar M2 (bloqueada)", () => gestor.aceptar("M2"));
  await intentar("aceptar M4 (nivel bajo)", () => gestor.aceptar("M4"));
  await intentar("aceptar M1", () => gestor.aceptar("M1"));
  await intentar("completar M1", () => gestor.completar("M1"));
  await intentar("aceptar M2", () => gestor.aceptar("M2"));
  await intentar("completar M2", () => gestor.completar("M2"));
  await intentar("aceptar M4 (ahora si alcanza el nivel)", () => gestor.aceptar("M4"));
  await intentar("completar M3 sin aceptarla", () => gestor.completar("M3"));
  await intentar("aceptar M99", () => gestor.aceptar("M99"));
  console.log(`Estado final: ${gestor.resumen()} | nivel ${gestor.nivel} | ${gestor.experiencia} XP`);
}

await main();
