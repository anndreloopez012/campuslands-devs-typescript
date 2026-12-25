export {};

// 58. Mini CRM de taller
// Tematica: motos y mecanica de motos

type EstadoTicket = "abierto" | "en-reparacion" | "cerrado";

interface Cliente {
  readonly id: number;
  readonly nombre: string;
  readonly telefono: string;
  readonly motos: readonly string[];
}

interface Ticket {
  readonly id: number;
  readonly clienteId: number;
  readonly moto: string;
  readonly problema: string;
  readonly estado: EstadoTicket;
  readonly costoUsd: number;
}

class ErrorCrm extends Error {
  constructor(
    mensaje: string,
    readonly tipo: "VALIDACION" | "DUPLICADO" | "NO_ENCONTRADO" | "REGLA_DE_NEGOCIO",
  ) {
    super(mensaje);
    this.name = "ErrorCrm";
  }
}

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

// Repositorio generico que simula una base de datos remota
class Repositorio<T extends { readonly id: number }> {
  private readonly filas = new Map<number, T>();

  async guardar(item: T): Promise<void> {
    await esperar(2);
    this.filas.set(item.id, item);
  }

  async buscar(id: number): Promise<T | undefined> {
    await esperar(2);
    return this.filas.get(id);
  }

  async listar(): Promise<T[]> {
    await esperar(2);
    return [...this.filas.values()];
  }
}

const TRANSICIONES: Readonly<Record<EstadoTicket, readonly EstadoTicket[]>> = {
  abierto: ["en-reparacion", "cerrado"],
  "en-reparacion": ["cerrado"],
  cerrado: [],
};

class ServicioCrm {
  private readonly clientes = new Repositorio<Cliente>();
  private readonly tickets = new Repositorio<Ticket>();
  private siguienteTicket = 1;

  async registrarCliente(cliente: Cliente): Promise<void> {
    if (cliente.nombre.trim() === "" || !/^\d{8}$/.test(cliente.telefono)) throw new ErrorCrm("el cliente necesita nombre y telefono de 8 digitos", "VALIDACION");
    if (await this.clientes.buscar(cliente.id)) throw new ErrorCrm(`ya existe el cliente ${cliente.id}`, "DUPLICADO");
    await this.clientes.guardar(cliente);
  }

  async abrirTicket(clienteId: number, moto: string, problema: string): Promise<Ticket> {
    const cliente = await this.clientes.buscar(clienteId);
    if (!cliente) throw new ErrorCrm(`el cliente ${clienteId} no existe`, "NO_ENCONTRADO");
    if (!cliente.motos.includes(moto)) throw new ErrorCrm(`${cliente.nombre} no tiene registrada la moto ${moto}`, "REGLA_DE_NEGOCIO");
    if (problema.trim() === "") throw new ErrorCrm("describe el problema", "VALIDACION");
    const abiertos = (await this.tickets.listar()).filter((ticket) => ticket.moto === moto && ticket.estado !== "cerrado");
    if (abiertos.length > 0) throw new ErrorCrm(`la moto ${moto} ya tiene el ticket ${abiertos[0]?.id} abierto`, "REGLA_DE_NEGOCIO");
    const ticket: Ticket = { id: this.siguienteTicket, clienteId, moto, problema, estado: "abierto", costoUsd: 0 };
    this.siguienteTicket += 1;
    await this.tickets.guardar(ticket);
    return ticket;
  }

  async avanzar(ticketId: number, nuevo: EstadoTicket, costoUsd = 0): Promise<Ticket> {
    const ticket = await this.tickets.buscar(ticketId);
    if (!ticket) throw new ErrorCrm(`el ticket ${ticketId} no existe`, "NO_ENCONTRADO");
    if (!TRANSICIONES[ticket.estado].includes(nuevo)) throw new ErrorCrm(`el ticket ${ticketId} no puede pasar de ${ticket.estado} a ${nuevo}`, "REGLA_DE_NEGOCIO");
    if (nuevo === "cerrado" && costoUsd <= 0) throw new ErrorCrm("para cerrar un ticket indica el costo final", "VALIDACION");
    const actualizado: Ticket = { ...ticket, estado: nuevo, costoUsd: nuevo === "cerrado" ? costoUsd : ticket.costoUsd };
    await this.tickets.guardar(actualizado);
    return actualizado;
  }

  async reporte(): Promise<{ porEstado: Record<EstadoTicket, number>; ingresosUsd: number; mejorCliente?: string }> {
    const [tickets, clientes] = await Promise.all([this.tickets.listar(), this.clientes.listar()]);
    const porEstado: Record<EstadoTicket, number> = { abierto: 0, "en-reparacion": 0, cerrado: 0 };
    const gastoPorCliente = new Map<number, number>();
    tickets.forEach((ticket) => {
      porEstado[ticket.estado] += 1;
      gastoPorCliente.set(ticket.clienteId, (gastoPorCliente.get(ticket.clienteId) ?? 0) + ticket.costoUsd);
    });
    const mejor = [...gastoPorCliente].sort((a, b) => b[1] - a[1])[0];
    return {
      porEstado,
      ingresosUsd: tickets.reduce((total, ticket) => total + ticket.costoUsd, 0),
      mejorCliente: mejor && mejor[1] > 0 ? clientes.find((cliente) => cliente.id === mejor[0])?.nombre : undefined,
    };
  }
}

async function intentar<T>(descripcion: string, operacion: () => Promise<T>): Promise<void> {
  try {
    await operacion();
    console.log(`OK    ${descripcion}`);
  } catch (error) {
    console.log(error instanceof ErrorCrm ? `ERROR ${descripcion}: [${error.tipo}] ${error.message}` : `ERROR ${descripcion}: inesperado`);
  }
}

async function main(): Promise<void> {
  const crm = new ServicioCrm();
  await intentar("registrar Marta", () => crm.registrarCliente({ id: 1, nombre: "Marta Lopez", telefono: "55512345", motos: ["Honda CBR500R"] }));
  await intentar("registrar Pablo", () => crm.registrarCliente({ id: 2, nombre: "Pablo Ruiz", telefono: "55598765", motos: ["Yamaha MT-07", "Kawasaki Z650"] }));
  await intentar("registrar Marta otra vez", () => crm.registrarCliente({ id: 1, nombre: "Marta Lopez", telefono: "55512345", motos: [] }));
  await intentar("registrar cliente con telefono malo", () => crm.registrarCliente({ id: 3, nombre: "Sin Telefono", telefono: "123", motos: [] }));
  await intentar("ticket de Marta", () => crm.abrirTicket(1, "Honda CBR500R", "Ruido en la cadena"));
  await intentar("segundo ticket para la misma moto", () => crm.abrirTicket(1, "Honda CBR500R", "Freno suave"));
  await intentar("ticket con moto ajena", () => crm.abrirTicket(2, "Honda CBR500R", "Prueba"));
  await intentar("ticket de un cliente inexistente", () => crm.abrirTicket(9, "X", "Prueba"));
  await intentar("ticket de Pablo", () => crm.abrirTicket(2, "Yamaha MT-07", "Cambio de aceite"));
  await intentar("cerrar ticket 1 sin pasar por reparacion y sin costo", () => crm.avanzar(1, "cerrado"));
  await intentar("ticket 1 a reparacion", () => crm.avanzar(1, "en-reparacion"));
  await intentar("cerrar ticket 1 con costo", () => crm.avanzar(1, "cerrado", 85));
  await intentar("reabrir ticket 1", () => crm.avanzar(1, "abierto"));
  await intentar("cerrar ticket 2", () => crm.avanzar(2, "cerrado", 40));
  console.log("=== Reporte del taller ===");
  const reporte = await crm.reporte();
  console.log(`Por estado: ${JSON.stringify(reporte.porEstado)} | ingresos USD ${reporte.ingresosUsd} | mejor cliente: ${reporte.mejorCliente ?? "ninguno"}`);
  const vacio = await new ServicioCrm().reporte();
  console.log(`Caso limite, CRM vacio: ingresos USD ${vacio.ingresosUsd}, mejor cliente ${vacio.mejorCliente ?? "ninguno"}`);
}

await main();
