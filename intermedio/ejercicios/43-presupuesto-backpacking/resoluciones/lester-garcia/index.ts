export {};

// 43. Presupuesto backpacking
// Tematica: viajes

type Categoria = "transporte" | "alojamiento" | "comida" | "actividades" | "otros";

interface Gasto {
  readonly fecha: string;
  readonly categoria: Categoria;
  readonly ciudad: string;
  readonly montoUsd: number;
  readonly descripcion: string;
}

interface ResumenCategoria {
  readonly categoria: Categoria;
  readonly total: number;
  readonly porcentaje: number;
}

const CATEGORIAS: readonly Categoria[] = ["transporte", "alojamiento", "comida", "actividades", "otros"];

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function diasEntre(inicio: string, fin: string): number {
  const milisegundos = new Date(`${fin}T00:00:00Z`).getTime() - new Date(`${inicio}T00:00:00Z`).getTime();
  return Math.round(milisegundos / 86400000) + 1;
}

class Presupuesto {
  private readonly gastos: Gasto[] = [];

  constructor(
    private readonly inicio: string,
    private readonly fin: string,
    private readonly limiteUsd: number,
  ) {
    if (!esFechaValida(inicio) || !esFechaValida(fin) || fin < inicio) throw new Error("El rango de fechas del viaje es invalido");
    if (limiteUsd <= 0) throw new Error("El presupuesto debe ser mayor a cero");
  }

  registrar(gasto: Gasto): string | undefined {
    if (!esFechaValida(gasto.fecha)) return "fecha invalida";
    if (gasto.fecha < this.inicio || gasto.fecha > this.fin) return "fecha fuera del viaje";
    if (!Number.isFinite(gasto.montoUsd) || gasto.montoUsd <= 0) return "monto invalido";
    this.gastos.push(gasto);
    return undefined;
  }

  get total(): number {
    return redondear(this.gastos.reduce((suma, gasto) => suma + gasto.montoUsd, 0));
  }

  get disponible(): number {
    return redondear(this.limiteUsd - this.total);
  }

  promedioDiario(): number {
    return redondear(this.total / diasEntre(this.inicio, this.fin));
  }

  porCategoria(): ResumenCategoria[] {
    return CATEGORIAS.map((categoria) => {
      const total = redondear(this.gastos.filter((gasto) => gasto.categoria === categoria).reduce((suma, gasto) => suma + gasto.montoUsd, 0));
      return { categoria, total, porcentaje: this.total === 0 ? 0 : Math.round((total / this.total) * 100) };
    }).sort((a, b) => b.total - a.total);
  }

  porCiudad(): Map<string, number> {
    const totales = new Map<string, number>();
    this.gastos.forEach((gasto) => totales.set(gasto.ciudad, redondear((totales.get(gasto.ciudad) ?? 0) + gasto.montoUsd)));
    return totales;
  }

  proyeccion(diasTranscurridos: number): { gastoProyectado: number; excede: boolean } {
    const total = diasEntre(this.inicio, this.fin);
    const proyectado = redondear((this.total / diasTranscurridos) * total);
    return { gastoProyectado: proyectado, excede: proyectado > this.limiteUsd };
  }
}

const presupuesto = new Presupuesto("2026-12-01", "2026-12-14", 1400);
const gastos: readonly Gasto[] = [
  { fecha: "2026-12-01", categoria: "transporte", ciudad: "Lima", montoUsd: 320, descripcion: "Vuelo de ida" },
  { fecha: "2026-12-01", categoria: "alojamiento", ciudad: "Lima", montoUsd: 25, descripcion: "Hostal" },
  { fecha: "2026-12-02", categoria: "comida", ciudad: "Lima", montoUsd: 18.5, descripcion: "Menu del dia" },
  { fecha: "2026-12-04", categoria: "transporte", ciudad: "Cusco", montoUsd: 60, descripcion: "Bus nocturno" },
  { fecha: "2026-12-05", categoria: "alojamiento", ciudad: "Cusco", montoUsd: 72, descripcion: "3 noches en hostal" },
  { fecha: "2026-12-06", categoria: "actividades", ciudad: "Cusco", montoUsd: 130, descripcion: "Ingreso a Machu Picchu" },
  { fecha: "2026-12-07", categoria: "comida", ciudad: "Cusco", montoUsd: 41.25, descripcion: "Comidas" },
  { fecha: "2026-12-30", categoria: "otros", ciudad: "Lima", montoUsd: 15, descripcion: "Fuera del viaje" },
  { fecha: "2026-13-01", categoria: "otros", ciudad: "Lima", montoUsd: 15, descripcion: "Fecha imposible" },
  { fecha: "2026-12-08", categoria: "comida", ciudad: "Cusco", montoUsd: -9, descripcion: "Monto negativo" },
];

console.log("=== Registro de gastos ===");
gastos.forEach((gasto) => {
  const error = presupuesto.registrar(gasto);
  if (error) console.log(`Gasto rechazado (${gasto.descripcion}): ${error}`);
});

console.log("=== Resumen ===");
console.log(`Total gastado: USD ${presupuesto.total} | disponible: USD ${presupuesto.disponible} | promedio diario: USD ${presupuesto.promedioDiario()}`);
presupuesto.porCategoria().forEach((resumen) => console.log(`${resumen.categoria.padEnd(12)} USD ${String(resumen.total).padStart(7)} (${resumen.porcentaje}%)`));
presupuesto.porCiudad().forEach((total, ciudad) => console.log(`Ciudad ${ciudad}: USD ${total}`));
const proyeccion = presupuesto.proyeccion(7);
console.log(`Proyeccion al ritmo de 7 dias: USD ${proyeccion.gastoProyectado} (${proyeccion.excede ? "excede" : "no excede"} el limite)`);

try {
  new Presupuesto("2026-12-10", "2026-12-01", 500);
} catch (error) {
  console.log(`Caso limite, error controlado: ${error instanceof Error ? error.message : "desconocido"}`);
}
