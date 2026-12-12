export {};

// 07. Ordenes de taller de motos
// Tematica: motos y mecanica de motos

type EstadoOrden = "recibida" | "en-reparacion" | "lista" | "entregada";
type Prioridad = "baja" | "media" | "alta";

interface Repuesto {
  readonly nombre: string;
  readonly precio: number;
  readonly cantidad: number;
}

interface OrdenTaller {
  readonly id: string;
  readonly cliente: string;
  readonly moto: string;
  readonly estado: EstadoOrden;
  readonly prioridad: Prioridad;
  readonly horasManoObra: number;
  readonly repuestos: readonly Repuesto[];
}

interface ResumenOrden {
  readonly id: string;
  readonly cliente: string;
  readonly estado: EstadoOrden;
  readonly prioridad: Prioridad;
  readonly total: number;
}

const TARIFA_HORA = 18;
const IVA = 0.12;

const PESO_PRIORIDAD: Readonly<Record<Prioridad, number>> = { alta: 3, media: 2, baja: 1 };

function esOrdenValida(orden: OrdenTaller): boolean {
  const repuestosValidos = orden.repuestos.every(
    (repuesto) => repuesto.precio >= 0 && Number.isInteger(repuesto.cantidad) && repuesto.cantidad > 0,
  );
  return orden.id.trim() !== "" && orden.cliente.trim() !== "" && orden.horasManoObra >= 0 && repuestosValidos;
}

function costoRepuestos(orden: OrdenTaller): number {
  return orden.repuestos.reduce((total, repuesto) => total + repuesto.precio * repuesto.cantidad, 0);
}

function calcularTotal(orden: OrdenTaller): number {
  const subtotal = costoRepuestos(orden) + orden.horasManoObra * TARIFA_HORA;
  return Math.round(subtotal * (1 + IVA) * 100) / 100;
}

function aResumen(orden: OrdenTaller): ResumenOrden {
  return { id: orden.id, cliente: orden.cliente, estado: orden.estado, prioridad: orden.prioridad, total: calcularTotal(orden) };
}

// Cola de trabajo: solo ordenes abiertas, primero las de mayor prioridad
function colaDeTrabajo(resumenes: readonly ResumenOrden[]): ResumenOrden[] {
  return resumenes
    .filter((orden) => orden.estado !== "entregada")
    .sort((a, b) => PESO_PRIORIDAD[b.prioridad] - PESO_PRIORIDAD[a.prioridad] || a.id.localeCompare(b.id));
}

function contarPorEstado(ordenes: readonly OrdenTaller[]): Record<EstadoOrden, number> {
  const conteo: Record<EstadoOrden, number> = { recibida: 0, "en-reparacion": 0, lista: 0, entregada: 0 };
  ordenes.forEach((orden) => {
    conteo[orden.estado] += 1;
  });
  return conteo;
}

const ordenes: readonly OrdenTaller[] = [
  {
    id: "OT-101", cliente: "Marta Lopez", moto: "Honda CBR500R", estado: "en-reparacion", prioridad: "alta", horasManoObra: 3,
    repuestos: [{ nombre: "Kit de cadena", precio: 85, cantidad: 1 }, { nombre: "Aceite 10W40", precio: 12, cantidad: 3 }],
  },
  {
    id: "OT-102", cliente: "Pablo Ruiz", moto: "Yamaha MT-07", estado: "recibida", prioridad: "baja", horasManoObra: 1,
    repuestos: [],
  },
  {
    id: "OT-103", cliente: "Sofia Mena", moto: "Kawasaki Z650", estado: "lista", prioridad: "media", horasManoObra: 2.5,
    repuestos: [{ nombre: "Pastillas de freno", precio: 40, cantidad: 2 }],
  },
  {
    id: "OT-090", cliente: "Raul Diaz", moto: "Suzuki GSX-S750", estado: "entregada", prioridad: "media", horasManoObra: 4,
    repuestos: [{ nombre: "Bateria", precio: 70, cantidad: 1 }],
  },
  {
    id: "", cliente: "Sin id", moto: "Ducati Monster", estado: "recibida", prioridad: "alta", horasManoObra: 1,
    repuestos: [],
  },
  {
    id: "OT-104", cliente: "Dato roto", moto: "KTM Duke 390", estado: "recibida", prioridad: "alta", horasManoObra: 1,
    repuestos: [{ nombre: "Filtro", precio: 15, cantidad: 0 }],
  },
];

const validas = ordenes.filter(esOrdenValida);
const cola = colaDeTrabajo(validas.map(aResumen));

console.log("=== Cola de trabajo del taller ===");
cola.forEach((orden, indice) => {
  console.log(`${indice + 1}. ${orden.id} | ${orden.cliente} | ${orden.estado} | prioridad ${orden.prioridad} | total $${orden.total.toFixed(2)}`);
});
console.log(`Por estado: ${JSON.stringify(contarPorEstado(validas))}`);
console.log(`Ordenes descartadas por datos invalidos: ${ordenes.length - validas.length}`);
console.log(`Caso limite, orden sin repuestos (OT-102): $${calcularTotal(ordenes[1] as OrdenTaller).toFixed(2)}`);
