export {};

// 17. Pedidos de food truck
// Tematica: comida

type EstadoPedido = "pendiente" | "preparando" | "entregado" | "cancelado";

interface ProductoMenu {
  readonly id: string;
  readonly nombre: string;
  readonly precio: number;
}

interface LineaPedido {
  readonly producto: ProductoMenu;
  readonly cantidad: number;
}

interface Pedido {
  readonly id: number;
  readonly cliente: string;
  readonly estado: EstadoPedido;
  readonly propinaPorcentaje: number;
  readonly lineas: readonly LineaPedido[];
}

interface CuentaPedido {
  readonly id: number;
  readonly cliente: string;
  readonly subtotal: number;
  readonly propina: number;
  readonly total: number;
}

const DESCUENTO_DESDE = 40;
const DESCUENTO_PORCENTAJE = 10;

function esPedidoValido(pedido: Pedido): boolean {
  const lineasValidas = pedido.lineas.every(
    (linea) => linea.producto.precio > 0 && Number.isInteger(linea.cantidad) && linea.cantidad > 0,
  );
  return (
    pedido.cliente.trim() !== "" &&
    pedido.lineas.length > 0 &&
    lineasValidas &&
    pedido.propinaPorcentaje >= 0 &&
    pedido.propinaPorcentaje <= 30
  );
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function calcularSubtotal(pedido: Pedido): number {
  const bruto = pedido.lineas.reduce((total, linea) => total + linea.producto.precio * linea.cantidad, 0);
  const descuento = bruto >= DESCUENTO_DESDE ? bruto * (DESCUENTO_PORCENTAJE / 100) : 0;
  return redondear(bruto - descuento);
}

function calcularCuenta(pedido: Pedido): CuentaPedido {
  const subtotal = calcularSubtotal(pedido);
  const propina = redondear(subtotal * (pedido.propinaPorcentaje / 100));
  return { id: pedido.id, cliente: pedido.cliente, subtotal, propina, total: redondear(subtotal + propina) };
}

function platoMasVendido(pedidos: readonly Pedido[]): { nombre: string; unidades: number } | undefined {
  const conteo = new Map<string, number>();
  pedidos
    .filter((pedido) => pedido.estado !== "cancelado")
    .forEach((pedido) =>
      pedido.lineas.forEach((linea) => conteo.set(linea.producto.nombre, (conteo.get(linea.producto.nombre) ?? 0) + linea.cantidad)),
    );
  const ordenado = [...conteo.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const primero = ordenado[0];
  return primero ? { nombre: primero[0], unidades: primero[1] } : undefined;
}

const tacos: ProductoMenu = { id: "T1", nombre: "Tacos al pastor", precio: 8.5 };
const burger: ProductoMenu = { id: "B1", nombre: "Burger BBQ", precio: 11 };
const limonada: ProductoMenu = { id: "L1", nombre: "Limonada", precio: 3.5 };
const papas: ProductoMenu = { id: "P1", nombre: "Papas con queso", precio: 5 };

const pedidos: readonly Pedido[] = [
  { id: 1, cliente: "Valeria", estado: "entregado", propinaPorcentaje: 10, lineas: [{ producto: tacos, cantidad: 3 }, { producto: limonada, cantidad: 2 }] },
  { id: 2, cliente: "Mauricio", estado: "preparando", propinaPorcentaje: 0, lineas: [{ producto: burger, cantidad: 1 }, { producto: papas, cantidad: 1 }] },
  { id: 3, cliente: "Dayana", estado: "pendiente", propinaPorcentaje: 15, lineas: [{ producto: burger, cantidad: 4 }] },
  { id: 4, cliente: "Esteban", estado: "cancelado", propinaPorcentaje: 5, lineas: [{ producto: tacos, cantidad: 10 }] },
  { id: 5, cliente: "", estado: "pendiente", propinaPorcentaje: 5, lineas: [{ producto: papas, cantidad: 1 }] },
  { id: 6, cliente: "Dato roto", estado: "pendiente", propinaPorcentaje: 50, lineas: [{ producto: papas, cantidad: 0 }] },
  { id: 7, cliente: "Sin lineas", estado: "pendiente", propinaPorcentaje: 0, lineas: [] },
];

const validos = pedidos.filter(esPedidoValido);
const activos = validos.filter((pedido) => pedido.estado !== "cancelado");

console.log("=== Cuentas de pedidos activos ===");
activos.map(calcularCuenta).forEach((cuenta) => {
  console.log(`#${cuenta.id} ${cuenta.cliente}: subtotal $${cuenta.subtotal.toFixed(2)} + propina $${cuenta.propina.toFixed(2)} = $${cuenta.total.toFixed(2)}`);
});

const ventas = activos.map(calcularCuenta).reduce((total, cuenta) => total + cuenta.total, 0);
console.log(`Ventas del dia (sin cancelados): $${redondear(ventas).toFixed(2)}`);
const estrella = platoMasVendido(validos);
console.log(estrella ? `Plato mas vendido: ${estrella.nombre} (${estrella.unidades} unidades)` : "Sin ventas");
console.log(`Pedidos descartados por datos invalidos: ${pedidos.length - validos.length}`);
console.log(`Caso limite, sin pedidos: ${platoMasVendido([]) === undefined ? "sin plato estrella" : "error"}`);
