export {};

// 77. Booking tattoo app
// Tematica: tatuajes

// --- Dominio -------------------------------------------------------------------
type Tamano = "pequeno" | "mediano" | "grande";
type EstadoReserva = "reservada" | "confirmada" | "completada" | "cancelada";

interface Tatuador {
  readonly id: number;
  readonly nombre: string;
  readonly estilos: readonly string[];
}

interface Reserva {
  readonly id: number;
  readonly cliente: string;
  readonly tatuadorId: number;
  readonly fecha: string;
  readonly hora: number;
  readonly tamano: Tamano;
  readonly estilo: string;
  readonly estado: EstadoReserva;
  readonly depositoUsd: number;
}

// DTOs
interface NuevaReservaDto {
  readonly cliente: string;
  readonly tatuadorId: number;
  readonly fecha: string;
  readonly hora: number;
  readonly tamano: Tamano;
  readonly estilo: string;
}

interface ResultadoCancelacionDto {
  readonly reservaId: number;
  readonly reembolsoUsd: number;
  readonly politica: string;
}

class ErrorBooking extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "VALIDACION" | "NO_EXISTE" | "HORARIO_OCUPADO" | "ESTADO_INVALIDO",
  ) {
    super(mensaje);
    this.name = "ErrorBooking";
  }
}

const DURACION_H: Readonly<Record<Tamano, number>> = { pequeno: 1, mediano: 3, grande: 5 };
const DEPOSITO_USD: Readonly<Record<Tamano, number>> = { pequeno: 20, mediano: 60, grande: 120 };
const PRECIO_USD: Readonly<Record<Tamano, number>> = { pequeno: 70, mediano: 210, grande: 450 };
const HORA_APERTURA = 10;
const HORA_CIERRE = 20;

function esFechaValida(fecha: string): boolean {
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function diasEntre(desde: string, hasta: string): number {
  return Math.round((new Date(`${hasta}T00:00:00Z`).getTime() - new Date(`${desde}T00:00:00Z`).getTime()) / 86400000);
}

// --- Repositorios en memoria --------------------------------------------------
class RepositorioReservas {
  private reservas: Reserva[] = [];
  private contador = 0;

  siguienteId(): number {
    this.contador += 1;
    return this.contador;
  }

  guardar(reserva: Reserva): void {
    this.reservas = this.reservas.some((existente) => existente.id === reserva.id) ? this.reservas.map((existente) => (existente.id === reserva.id ? reserva : existente)) : [...this.reservas, reserva];
  }

  buscar(id: number): Reserva | undefined {
    return this.reservas.find((reserva) => reserva.id === id);
  }

  todas(): readonly Reserva[] {
    return this.reservas;
  }
}

// --- Servicio --------------------------------------------------------------------
class ServicioBooking {
  constructor(
    private readonly tatuadores: readonly Tatuador[],
    private readonly repositorio: RepositorioReservas,
  ) {}

  reservar(dto: NuevaReservaDto, hoy: string): Reserva {
    const tatuador = this.tatuadores.find((item) => item.id === dto.tatuadorId);
    if (!tatuador) throw new ErrorBooking(`el tatuador ${dto.tatuadorId} no existe`, "NO_EXISTE");
    if (dto.cliente.trim() === "" || !esFechaValida(dto.fecha)) throw new ErrorBooking("cliente o fecha invalidos", "VALIDACION");
    if (diasEntre(hoy, dto.fecha) < 2) throw new ErrorBooking("las reservas requieren al menos 2 dias de anticipacion", "VALIDACION");
    if (!tatuador.estilos.includes(dto.estilo)) throw new ErrorBooking(`${tatuador.nombre} no trabaja el estilo ${dto.estilo}`, "VALIDACION");
    if (dto.hora < HORA_APERTURA || dto.hora + DURACION_H[dto.tamano] > HORA_CIERRE) throw new ErrorBooking(`el tatuaje de tamano ${dto.tamano} no cabe en el horario de ${HORA_APERTURA}h a ${HORA_CIERRE}h`, "VALIDACION");
    const choque = this.repositorio.todas().find((otra) => otra.estado !== "cancelada" && otra.tatuadorId === dto.tatuadorId && otra.fecha === dto.fecha && dto.hora < otra.hora + DURACION_H[otra.tamano] && otra.hora < dto.hora + DURACION_H[dto.tamano]);
    if (choque) throw new ErrorBooking(`${tatuador.nombre} ya tiene la reserva ${choque.id} a las ${choque.hora}h`, "HORARIO_OCUPADO");
    const reserva: Reserva = { id: this.repositorio.siguienteId(), ...dto, estado: "reservada", depositoUsd: DEPOSITO_USD[dto.tamano] };
    this.repositorio.guardar(reserva);
    return reserva;
  }

  cambiarEstado(id: number, nuevo: "confirmada" | "completada"): Reserva {
    const reserva = this.repositorio.buscar(id);
    if (!reserva) throw new ErrorBooking(`la reserva ${id} no existe`, "NO_EXISTE");
    const permitido = (nuevo === "confirmada" && reserva.estado === "reservada") || (nuevo === "completada" && reserva.estado === "confirmada");
    if (!permitido) throw new ErrorBooking(`la reserva ${id} no puede pasar de ${reserva.estado} a ${nuevo}`, "ESTADO_INVALIDO");
    const actualizada = { ...reserva, estado: nuevo };
    this.repositorio.guardar(actualizada);
    return actualizada;
  }

  // Politica: mas de 7 dias reembolso total, de 3 a 7 la mitad, menos de 3 dias nada
  cancelar(id: number, hoy: string): ResultadoCancelacionDto {
    const reserva = this.repositorio.buscar(id);
    if (!reserva) throw new ErrorBooking(`la reserva ${id} no existe`, "NO_EXISTE");
    if (reserva.estado === "cancelada" || reserva.estado === "completada") throw new ErrorBooking(`la reserva ${id} ya esta ${reserva.estado}`, "ESTADO_INVALIDO");
    const dias = diasEntre(hoy, reserva.fecha);
    const [fraccion, politica] = dias > 7 ? [1, "reembolso total"] : dias >= 3 ? [0.5, "reembolso del 50%"] : [0, "sin reembolso"];
    this.repositorio.guardar({ ...reserva, estado: "cancelada" });
    return { reservaId: id, reembolsoUsd: reserva.depositoUsd * (fraccion as number), politica: politica as string };
  }

  reporte(): { porEstado: Record<EstadoReserva, number>; ingresosUsd: number; depositosRetenidosUsd: number } {
    const porEstado: Record<EstadoReserva, number> = { reservada: 0, confirmada: 0, completada: 0, cancelada: 0 };
    this.repositorio.todas().forEach((reserva) => {
      porEstado[reserva.estado] += 1;
    });
    const completadas = this.repositorio.todas().filter((reserva) => reserva.estado === "completada");
    return { porEstado, ingresosUsd: completadas.reduce((total, reserva) => total + PRECIO_USD[reserva.tamano], 0), depositosRetenidosUsd: this.repositorio.todas().filter((reserva) => reserva.estado === "reservada" || reserva.estado === "confirmada").reduce((total, reserva) => total + reserva.depositoUsd, 0) };
  }
}

function intentar<T>(descripcion: string, accion: () => T): void {
  try {
    const resultado = accion();
    console.log(`OK    ${descripcion}${resultado === undefined ? "" : ` -> ${JSON.stringify(resultado)}`}`);
  } catch (error) {
    console.log(error instanceof ErrorBooking ? `ERROR ${descripcion}: [${error.codigo}] ${error.message}` : `ERROR ${descripcion}: inesperado`);
  }
}

const HOY = "2026-12-28";
const servicio = new ServicioBooking(
  [
    { id: 1, nombre: "Rocio", estilos: ["blackwork", "realismo"] },
    { id: 2, nombre: "Mateo", estilos: ["tradicional", "minimalista"] },
  ],
  new RepositorioReservas(),
);

intentar("reservar Alma con Rocio", () => servicio.reservar({ cliente: "Alma", tatuadorId: 1, fecha: "2027-01-15", hora: 10, tamano: "mediano", estilo: "blackwork" }, HOY).id);
intentar("reservar Bruno en el mismo horario", () => servicio.reservar({ cliente: "Bruno", tatuadorId: 1, fecha: "2027-01-15", hora: 12, tamano: "pequeno", estilo: "realismo" }, HOY));
intentar("reservar Bruno despues", () => servicio.reservar({ cliente: "Bruno", tatuadorId: 1, fecha: "2027-01-15", hora: 13, tamano: "pequeno", estilo: "realismo" }, HOY).id);
intentar("reservar con estilo que no trabaja", () => servicio.reservar({ cliente: "Cleo", tatuadorId: 2, fecha: "2027-01-20", hora: 11, tamano: "pequeno", estilo: "blackwork" }, HOY));
intentar("reservar con 1 dia de anticipacion", () => servicio.reservar({ cliente: "Dario", tatuadorId: 2, fecha: "2026-12-29", hora: 11, tamano: "pequeno", estilo: "minimalista" }, HOY));
intentar("reservar un tatuaje grande tarde", () => servicio.reservar({ cliente: "Elisa", tatuadorId: 2, fecha: "2027-01-22", hora: 17, tamano: "grande", estilo: "tradicional" }, HOY));
intentar("reservar con fecha imposible", () => servicio.reservar({ cliente: "Fabi", tatuadorId: 2, fecha: "2027-02-30", hora: 11, tamano: "pequeno", estilo: "tradicional" }, HOY));
intentar("reservar un grande para Elisa a tiempo", () => servicio.reservar({ cliente: "Elisa", tatuadorId: 2, fecha: "2027-01-05", hora: 11, tamano: "grande", estilo: "tradicional" }, HOY).id);

intentar("confirmar la reserva 1", () => servicio.cambiarEstado(1, "confirmada").estado);
intentar("completar la reserva 2 sin confirmar", () => servicio.cambiarEstado(2, "completada"));
intentar("completar la reserva 1", () => servicio.cambiarEstado(1, "completada").estado);
intentar("cancelar la reserva 2 (18 dias antes)", () => servicio.cancelar(2, HOY));
intentar("cancelar la reserva 3 (3 dias antes)", () => servicio.cancelar(3, "2027-01-02"));
intentar("cancelar de nuevo la reserva 3", () => servicio.cancelar(3, "2027-01-02"));
intentar("cancelar la reserva 99", () => servicio.cancelar(99, HOY));
console.log(`Reporte: ${JSON.stringify(servicio.reporte())}`);
