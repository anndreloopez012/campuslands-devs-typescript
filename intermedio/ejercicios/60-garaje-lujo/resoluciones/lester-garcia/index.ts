export {};

// 60. Garaje de lujo
// Tematica: autos, autos de lujo y vehiculos hiperdeportivos

type CategoriaAuto = "gran-turismo" | "hiperdeportivo" | "clasico" | "suv-de-lujo";

interface AutoGaraje {
  readonly vin: string;
  readonly modelo: string;
  readonly categoria: CategoriaAuto;
  readonly anio: number;
  readonly precioCompraUsd: number;
  readonly fechaCompra: string;
  readonly mantenimientos: readonly { readonly fecha: string; readonly costoUsd: number }[];
}

type EventoGaraje =
  | { readonly tipo: "comprado"; readonly vin: string }
  | { readonly tipo: "vendido"; readonly vin: string; readonly gananciaUsd: number }
  | { readonly tipo: "mantenimiento"; readonly vin: string; readonly costoUsd: number };

class ErrorGaraje extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "SIN_ESPACIO" | "DUPLICADO" | "NO_ENCONTRADO" | "FONDOS" | "FECHA_INVALIDA",
  ) {
    super(mensaje);
    this.name = "ErrorGaraje";
  }
}

const CAPACIDAD = 3;
// Depreciacion anual segun categoria (los clasicos y hiperdeportivos se revalorizan)
const TASA_ANUAL: Readonly<Record<CategoriaAuto, number>> = { "gran-turismo": -0.08, hiperdeportivo: 0.05, clasico: 0.03, "suv-de-lujo": -0.12 };

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function aniosEntre(desde: string, hasta: string): number {
  return (new Date(`${hasta}T00:00:00Z`).getTime() - new Date(`${desde}T00:00:00Z`).getTime()) / (365.25 * 86400000);
}

class Garaje {
  private readonly autos = new Map<string, AutoGaraje>();
  private cola: Promise<unknown> = Promise.resolve();
  private readonly oyentes: Array<(evento: EventoGaraje) => void> = [];

  constructor(private saldoUsd: number) {}

  alEvento(oyente: (evento: EventoGaraje) => void): void {
    this.oyentes.push(oyente);
  }

  get saldo(): number {
    return this.saldoUsd;
  }

  // Todas las operaciones pasan por una cola para no mezclar saldo y espacio entre llamadas simultaneas
  private enCola<T>(operacion: () => Promise<T>): Promise<T> {
    const resultado = this.cola.then(operacion);
    this.cola = resultado.catch(() => undefined);
    return resultado;
  }

  comprar(auto: AutoGaraje): Promise<void> {
    return this.enCola(async () => {
      await esperar(3);
      if (!esFechaValida(auto.fechaCompra)) throw new ErrorGaraje(`fecha invalida: ${auto.fechaCompra}`, "FECHA_INVALIDA");
      if (this.autos.has(auto.vin)) throw new ErrorGaraje(`${auto.vin} ya esta en el garaje`, "DUPLICADO");
      if (this.autos.size >= CAPACIDAD) throw new ErrorGaraje(`el garaje esta lleno (${CAPACIDAD} lugares)`, "SIN_ESPACIO");
      if (this.saldoUsd < auto.precioCompraUsd) throw new ErrorGaraje(`faltan USD ${auto.precioCompraUsd - this.saldoUsd} para comprar ${auto.modelo}`, "FONDOS");
      this.saldoUsd -= auto.precioCompraUsd;
      this.autos.set(auto.vin, auto);
      this.oyentes.forEach((oyente) => oyente({ tipo: "comprado", vin: auto.vin }));
    });
  }

  valorEstimado(vin: string, fecha: string): number {
    const auto = this.autos.get(vin);
    if (!auto) throw new ErrorGaraje(`${vin} no esta en el garaje`, "NO_ENCONTRADO");
    const anios = Math.max(0, aniosEntre(auto.fechaCompra, fecha));
    return Math.round(auto.precioCompraUsd * (1 + TASA_ANUAL[auto.categoria]) ** anios);
  }

  vender(vin: string, fecha: string): Promise<number> {
    return this.enCola(async () => {
      await esperar(3);
      const auto = this.autos.get(vin);
      if (!auto) throw new ErrorGaraje(`${vin} no esta en el garaje`, "NO_ENCONTRADO");
      const precio = this.valorEstimado(vin, fecha);
      const costos = auto.mantenimientos.reduce((total, mantenimiento) => total + mantenimiento.costoUsd, 0);
      const ganancia = precio - auto.precioCompraUsd - costos;
      this.saldoUsd += precio;
      this.autos.delete(vin);
      this.oyentes.forEach((oyente) => oyente({ tipo: "vendido", vin, gananciaUsd: ganancia }));
      return ganancia;
    });
  }

  registrarMantenimiento(vin: string, fecha: string, costoUsd: number): Promise<void> {
    return this.enCola(async () => {
      await esperar(2);
      const auto = this.autos.get(vin);
      if (!auto) throw new ErrorGaraje(`${vin} no esta en el garaje`, "NO_ENCONTRADO");
      if (!esFechaValida(fecha)) throw new ErrorGaraje(`fecha invalida: ${fecha}`, "FECHA_INVALIDA");
      if (this.saldoUsd < costoUsd) throw new ErrorGaraje("saldo insuficiente para el mantenimiento", "FONDOS");
      this.saldoUsd -= costoUsd;
      this.autos.set(vin, { ...auto, mantenimientos: [...auto.mantenimientos, { fecha, costoUsd }] });
      this.oyentes.forEach((oyente) => oyente({ tipo: "mantenimiento", vin, costoUsd }));
    });
  }

  patrimonio(fecha: string): number {
    return this.saldoUsd + [...this.autos.keys()].reduce((total, vin) => total + this.valorEstimado(vin, fecha), 0);
  }
}

const auto = (vin: string, modelo: string, categoria: CategoriaAuto, anio: number, precio: number, fechaCompra: string): AutoGaraje => ({
  vin, modelo, categoria, anio, precioCompraUsd: precio, fechaCompra, mantenimientos: [],
});

async function intentar<T>(descripcion: string, operacion: () => Promise<T>): Promise<void> {
  try {
    const resultado = await operacion();
    console.log(`OK    ${descripcion}${resultado === undefined ? "" : ` -> ${String(resultado)}`}`);
  } catch (error) {
    console.log(error instanceof ErrorGaraje ? `ERROR ${descripcion}: [${error.codigo}] ${error.message}` : `ERROR ${descripcion}: inesperado`);
  }
}

async function main(): Promise<void> {
  const garaje = new Garaje(2500000);
  garaje.alEvento((evento) => console.log(`  [evento] ${evento.tipo} ${evento.vin}${"gananciaUsd" in evento ? ` (ganancia USD ${evento.gananciaUsd})` : ""}`));

  await intentar("comprar Chiron", () => garaje.comprar(auto("VIN-001", "Bugatti Chiron", "hiperdeportivo", 2019, 2000000, "2024-01-15")));
  await intentar("comprar 300 SL", () => garaje.comprar(auto("VIN-002", "Mercedes 300 SL", "clasico", 1957, 450000, "2023-06-01")));
  await intentar("comprar Chiron repetido", () => garaje.comprar(auto("VIN-001", "Bugatti Chiron", "hiperdeportivo", 2019, 1, "2024-01-15")));
  await intentar("comprar sin fondos", () => garaje.comprar(auto("VIN-003", "Rolls-Royce Cullinan", "suv-de-lujo", 2022, 400000, "2024-03-10")));
  await intentar("comprar con fecha imposible", () => garaje.comprar(auto("VIN-004", "Aston Martin DB12", "gran-turismo", 2024, 10000, "2024-02-30")));

  await intentar("mantenimiento del Chiron", () => garaje.registrarMantenimiento("VIN-001", "2025-06-01", 15000));
  await intentar("mantenimiento de un auto ajeno", () => garaje.registrarMantenimiento("VIN-999", "2025-06-01", 100));

  console.log("=== Operaciones simultaneas (se ordenan en la cola) ===");
  await Promise.allSettled([
    intentar("comprar DB12", () => garaje.comprar(auto("VIN-005", "Aston Martin DB12", "gran-turismo", 2024, 30000, "2024-05-20"))),
    intentar("comprar Cullinan", () => garaje.comprar(auto("VIN-006", "Rolls-Royce Cullinan", "suv-de-lujo", 2022, 20000, "2024-03-10"))),
    intentar("comprar Urus", () => garaje.comprar(auto("VIN-007", "Lamborghini Urus", "suv-de-lujo", 2023, 25000, "2024-04-01"))),
  ]);

  console.log(`Valor estimado del 300 SL al 2026-12-24: USD ${garaje.valorEstimado("VIN-002", "2026-12-24")}`);
  await intentar("vender el 300 SL", () => garaje.vender("VIN-002", "2026-12-24"));
  await intentar("vender el 300 SL otra vez", () => garaje.vender("VIN-002", "2026-12-24"));
  console.log(`Saldo: USD ${garaje.saldo} | patrimonio al 2026-12-24: USD ${garaje.patrimonio("2026-12-24")}`);
  console.log(`Caso limite, garaje vacio: patrimonio USD ${new Garaje(1000).patrimonio("2026-12-24")}`);
}

await main();
