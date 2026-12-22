export {};

// 41. Reservas de restaurante
// Tematica: comida

type EstadoReserva = "pendiente" | "confirmada" | "sentada" | "cancelada" | "no-asistio";

interface Mesa {
  readonly numero: number;
  readonly capacidad: number;
}

interface Reserva {
  readonly id: number;
  readonly cliente: string;
  readonly fecha: string;
  readonly hora: number;
  readonly personas: number;
  readonly mesa: number;
  estado: EstadoReserva;
}

const DURACION_HORAS = 2;
const HORA_APERTURA = 12;
const HORA_CIERRE = 23;

const TRANSICIONES: Readonly<Record<EstadoReserva, readonly EstadoReserva[]>> = {
  pendiente: ["confirmada", "cancelada"],
  confirmada: ["sentada", "cancelada", "no-asistio"],
  sentada: [],
  cancelada: [],
  "no-asistio": [],
};

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

// Servicio de reservas: encapsula la agenda y expone solo operaciones validadas
class ServicioReservas {
  private readonly reservas: Reserva[] = [];
  private siguienteId = 1;

  constructor(private readonly mesas: readonly Mesa[]) {}

  private buscarMesa(numero: number): Mesa | undefined {
    return this.mesas.find((mesa) => mesa.numero === numero);
  }

  private hayChoque(mesa: number, fecha: string, hora: number): boolean {
    return this.reservas.some(
      (reserva) =>
        reserva.mesa === mesa &&
        reserva.fecha === fecha &&
        reserva.estado !== "cancelada" &&
        reserva.estado !== "no-asistio" &&
        hora < reserva.hora + DURACION_HORAS &&
        reserva.hora < hora + DURACION_HORAS,
    );
  }

  reservar(cliente: string, fecha: string, hora: number, personas: number, mesaNumero: number): { ok: true; reserva: Reserva } | { ok: false; error: string } {
    const mesa = this.buscarMesa(mesaNumero);
    if (cliente.trim() === "") return { ok: false, error: "el cliente no tiene nombre" };
    if (!esFechaValida(fecha)) return { ok: false, error: `fecha invalida: ${fecha}` };
    if (hora < HORA_APERTURA || hora + DURACION_HORAS > HORA_CIERRE) return { ok: false, error: `hora fuera de servicio: ${hora}h` };
    if (!mesa) return { ok: false, error: `la mesa ${mesaNumero} no existe` };
    if (personas < 1 || personas > mesa.capacidad) return { ok: false, error: `la mesa ${mesa.numero} admite de 1 a ${mesa.capacidad} personas` };
    if (this.hayChoque(mesaNumero, fecha, hora)) return { ok: false, error: `la mesa ${mesaNumero} ya esta ocupada a las ${hora}h` };
    const reserva: Reserva = { id: this.siguienteId, cliente, fecha, hora, personas, mesa: mesaNumero, estado: "pendiente" };
    this.siguienteId += 1;
    this.reservas.push(reserva);
    return { ok: true, reserva: { ...reserva } };
  }

  cambiarEstado(id: number, nuevo: EstadoReserva): string | undefined {
    const reserva = this.reservas.find((existente) => existente.id === id);
    if (!reserva) return `la reserva ${id} no existe`;
    if (!TRANSICIONES[reserva.estado].includes(nuevo)) return `no se puede pasar de ${reserva.estado} a ${nuevo}`;
    reserva.estado = nuevo;
    return undefined;
  }

  reporteDiario(): Map<string, { reservas: number; comensales: number }> {
    const reporte = new Map<string, { reservas: number; comensales: number }>();
    this.reservas
      .filter((reserva) => reserva.estado !== "cancelada" && reserva.estado !== "no-asistio")
      .forEach((reserva) => {
        const actual = reporte.get(reserva.fecha) ?? { reservas: 0, comensales: 0 };
        reporte.set(reserva.fecha, { reservas: actual.reservas + 1, comensales: actual.comensales + reserva.personas });
      });
    return new Map([...reporte].sort((a, b) => a[0].localeCompare(b[0])));
  }

  conteoPorEstado(): Record<EstadoReserva, number> {
    const conteo: Record<EstadoReserva, number> = { pendiente: 0, confirmada: 0, sentada: 0, cancelada: 0, "no-asistio": 0 };
    this.reservas.forEach((reserva) => {
      conteo[reserva.estado] += 1;
    });
    return conteo;
  }
}

const servicio = new ServicioReservas([
  { numero: 1, capacidad: 2 },
  { numero: 2, capacidad: 4 },
  { numero: 3, capacidad: 8 },
]);

const solicitudes: ReadonlyArray<readonly [string, string, number, number, number]> = [
  ["Ana Torres", "2026-12-24", 20, 2, 1],
  ["Beto Diaz", "2026-12-24", 21, 2, 1],
  ["Caro Ruiz", "2026-12-24", 21, 6, 3],
  ["Dante Paz", "2026-12-25", 13, 4, 2],
  ["Elisa Mora", "2026-12-25", 13, 5, 2],
  ["Fabi Soto", "2026-02-30", 14, 2, 1],
  ["Gus Lara", "2026-12-26", 8, 2, 1],
  ["", "2026-12-26", 14, 2, 1],
  ["Hugo Vega", "2026-12-26", 14, 2, 9],
];

console.log("=== Solicitudes ===");
solicitudes.forEach(([cliente, fecha, hora, personas, mesa]) => {
  const resultado = servicio.reservar(cliente, fecha, hora, personas, mesa);
  console.log(resultado.ok ? `Reserva #${resultado.reserva.id}: ${cliente} el ${fecha} a las ${hora}h (mesa ${mesa})` : `RECHAZADA ${cliente || "(sin nombre)"}: ${resultado.error}`);
});

console.log("=== Cambios de estado ===");
[[1, "confirmada"], [1, "sentada"], [3, "cancelada"], [2, "sentada"], [99, "confirmada"]].forEach(([id, estado]) => {
  const error = servicio.cambiarEstado(id as number, estado as EstadoReserva);
  console.log(`Reserva ${id} -> ${estado}: ${error ?? "ok"}`);
});

console.log("=== Reporte por dia (sin canceladas ni no-asistio) ===");
servicio.reporteDiario().forEach((datos, fecha) => console.log(`${fecha}: ${datos.reservas} reservas, ${datos.comensales} comensales`));
console.log(`Por estado: ${JSON.stringify(servicio.conteoPorEstado())}`);
console.log(`Caso limite, servicio sin reservas: ${new ServicioReservas([]).reporteDiario().size} dias en el reporte`);
