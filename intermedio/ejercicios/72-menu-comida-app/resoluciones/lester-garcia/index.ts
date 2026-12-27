export {};

// 72. Menu interactivo comida
// Tematica: comida

// --- Dominio -------------------------------------------------------------------
type Categoria = "entrada" | "plato-fuerte" | "postre" | "bebida";
type Etiqueta = "vegano" | "sin-gluten" | "picante";

interface Plato {
  readonly id: number;
  readonly nombre: string;
  readonly categoria: Categoria;
  readonly precioUsd: number;
  readonly etiquetas: readonly Etiqueta[];
  readonly disponible: boolean;
}

// DTOs de entrada y de salida
interface LineaPedidoDto {
  readonly platoId: number;
  readonly cantidad: number;
}

interface TicketDto {
  readonly lineas: readonly { readonly nombre: string; readonly cantidad: number; readonly subtotalUsd: number }[];
  readonly subtotalUsd: number;
  readonly propinaUsd: number;
  readonly totalUsd: number;
}

class ErrorPedido extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "PEDIDO_VACIO" | "PLATO_INEXISTENTE" | "NO_DISPONIBLE" | "CANTIDAD_INVALIDA",
  ) {
    super(mensaje);
    this.name = "ErrorPedido";
  }
}

// --- Repositorio en memoria ---------------------------------------------------
class RepositorioMenu {
  private readonly platos = new Map<number, Plato>();

  constructor(platos: readonly Plato[]) {
    platos.forEach((plato) => this.platos.set(plato.id, plato));
  }

  buscar(id: number): Plato | undefined {
    return this.platos.get(id);
  }

  todos(): Plato[] {
    return [...this.platos.values()];
  }

  actualizarDisponibilidad(id: number, disponible: boolean): boolean {
    const plato = this.platos.get(id);
    if (!plato) return false;
    this.platos.set(id, { ...plato, disponible });
    return true;
  }
}

// --- Servicios ------------------------------------------------------------------
const PROPINA_SUGERIDA = 0.1;
const redondear = (valor: number): number => Math.round(valor * 100) / 100;

class ServicioMenu {
  constructor(private readonly repositorio: RepositorioMenu) {}

  consultar(filtros: { categoria?: Categoria; etiquetas?: readonly Etiqueta[]; precioMaximo?: number }): Plato[] {
    return this.repositorio
      .todos()
      .filter(
        (plato) =>
          plato.disponible &&
          (filtros.categoria === undefined || plato.categoria === filtros.categoria) &&
          (filtros.etiquetas ?? []).every((etiqueta) => plato.etiquetas.includes(etiqueta)) &&
          (filtros.precioMaximo === undefined || plato.precioUsd <= filtros.precioMaximo),
      )
      .sort((a, b) => a.precioUsd - b.precioUsd || a.nombre.localeCompare(b.nombre));
  }

  armarTicket(lineas: readonly LineaPedidoDto[]): TicketDto {
    if (lineas.length === 0) throw new ErrorPedido("el pedido esta vacio", "PEDIDO_VACIO");
    const detalle = lineas.map((linea) => {
      const plato = this.repositorio.buscar(linea.platoId);
      if (!plato) throw new ErrorPedido(`el plato ${linea.platoId} no existe`, "PLATO_INEXISTENTE");
      if (!plato.disponible) throw new ErrorPedido(`${plato.nombre} no esta disponible`, "NO_DISPONIBLE");
      if (!Number.isInteger(linea.cantidad) || linea.cantidad < 1 || linea.cantidad > 10) throw new ErrorPedido(`cantidad invalida para ${plato.nombre}: ${linea.cantidad}`, "CANTIDAD_INVALIDA");
      return { nombre: plato.nombre, cantidad: linea.cantidad, subtotalUsd: redondear(plato.precioUsd * linea.cantidad) };
    });
    const subtotalUsd = redondear(detalle.reduce((total, linea) => total + linea.subtotalUsd, 0));
    const propinaUsd = redondear(subtotalUsd * PROPINA_SUGERIDA);
    return { lineas: detalle, subtotalUsd, propinaUsd, totalUsd: redondear(subtotalUsd + propinaUsd) };
  }
}

// --- Reportes -------------------------------------------------------------------
function reporteVentas(tickets: readonly TicketDto[]): { tickets: number; ventasUsd: number; platoEstrella?: string } {
  const unidades = new Map<string, number>();
  tickets.forEach((ticket) => ticket.lineas.forEach((linea) => unidades.set(linea.nombre, (unidades.get(linea.nombre) ?? 0) + linea.cantidad)));
  const estrella = [...unidades].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  return { tickets: tickets.length, ventasUsd: redondear(tickets.reduce((total, ticket) => total + ticket.totalUsd, 0)), platoEstrella: estrella?.[0] };
}

const repositorio = new RepositorioMenu([
  { id: 1, nombre: "Nachos con guacamole", categoria: "entrada", precioUsd: 6.5, etiquetas: ["vegano", "sin-gluten"], disponible: true },
  { id: 2, nombre: "Tacos al pastor", categoria: "plato-fuerte", precioUsd: 9, etiquetas: ["picante"], disponible: true },
  { id: 3, nombre: "Bowl de quinoa", categoria: "plato-fuerte", precioUsd: 10.5, etiquetas: ["vegano", "sin-gluten"], disponible: true },
  { id: 4, nombre: "Flan de coco", categoria: "postre", precioUsd: 4.25, etiquetas: ["sin-gluten"], disponible: true },
  { id: 5, nombre: "Limonada", categoria: "bebida", precioUsd: 3, etiquetas: ["vegano", "sin-gluten"], disponible: true },
  { id: 6, nombre: "Chili habanero", categoria: "plato-fuerte", precioUsd: 11, etiquetas: ["picante"], disponible: false },
]);
const servicio = new ServicioMenu(repositorio);

function imprimir(titulo: string, platos: readonly Plato[]): void {
  console.log(`=== ${titulo} ===`);
  if (platos.length === 0) console.log("Sin platos que coincidan");
  platos.forEach((plato) => console.log(`${plato.nombre.padEnd(22)} ${plato.categoria.padEnd(13)} $${plato.precioUsd.toFixed(2)} [${plato.etiquetas.join(", ")}]`));
}

imprimir("Menu disponible", servicio.consultar({}));
imprimir("Veganos y sin gluten", servicio.consultar({ etiquetas: ["vegano", "sin-gluten"] }));
imprimir("Platos fuertes hasta $10", servicio.consultar({ categoria: "plato-fuerte", precioMaximo: 10 }));
imprimir("Caso limite, bebida picante", servicio.consultar({ categoria: "bebida", etiquetas: ["picante"] }));

const pedidos: ReadonlyArray<readonly [string, readonly LineaPedidoDto[]]> = [
  ["mesa 1", [{ platoId: 2, cantidad: 3 }, { platoId: 5, cantidad: 3 }]],
  ["mesa 2", [{ platoId: 3, cantidad: 1 }, { platoId: 4, cantidad: 2 }, { platoId: 2, cantidad: 1 }]],
  ["mesa 3 (plato agotado)", [{ platoId: 6, cantidad: 1 }]],
  ["mesa 4 (plato inexistente)", [{ platoId: 99, cantidad: 1 }]],
  ["mesa 5 (cantidad invalida)", [{ platoId: 1, cantidad: 0 }]],
  ["mesa 6 (vacio)", []],
];

console.log("=== Pedidos ===");
const tickets: TicketDto[] = [];
pedidos.forEach(([mesa, lineas]) => {
  try {
    const ticket = servicio.armarTicket(lineas);
    tickets.push(ticket);
    console.log(`${mesa}: subtotal $${ticket.subtotalUsd} + propina $${ticket.propinaUsd} = $${ticket.totalUsd}`);
  } catch (error) {
    console.log(`${mesa}: ${error instanceof ErrorPedido ? `ERROR [${error.codigo}] ${error.message}` : "error inesperado"}`);
  }
});
console.log(`Reporte: ${JSON.stringify(reporteVentas(tickets))}`);
repositorio.actualizarDisponibilidad(2, false);
imprimir("Despues de agotar los tacos", servicio.consultar({ categoria: "plato-fuerte" }));
console.log(`Caso limite, reporte sin tickets: ${JSON.stringify(reporteVentas([]))}`);
