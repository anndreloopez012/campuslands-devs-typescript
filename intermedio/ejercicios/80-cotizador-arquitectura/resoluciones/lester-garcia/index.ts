export {};

// 80. Cotizador arquitectura 3D
// Tematica: diseno 3D arquitectura

// --- Dominio -------------------------------------------------------------------
type Servicio = "render-exterior" | "render-interior" | "animacion" | "recorrido-virtual" | "planta-3d";
type Complejidad = "baja" | "media" | "alta";
type EstadoCotizacion = "borrador" | "enviada" | "aceptada" | "vencida";

interface LineaCotizacion {
  readonly servicio: Servicio;
  readonly cantidad: number;
  readonly complejidad: Complejidad;
}

interface Cotizacion {
  readonly id: number;
  readonly cliente: string;
  readonly proyecto: string;
  readonly lineas: readonly LineaCotizacion[];
  readonly revisionesExtra: number;
  readonly urgente: boolean;
  readonly estado: EstadoCotizacion;
  readonly fechaEnvio?: string;
}

// DTOs
interface NuevaCotizacionDto {
  readonly cliente: string;
  readonly proyecto: string;
  readonly lineas: readonly LineaCotizacion[];
  readonly revisionesExtra?: number;
  readonly urgente?: boolean;
}

interface DesgloseDto {
  readonly lineas: readonly { readonly descripcion: string; readonly importeUsd: number }[];
  readonly subtotalUsd: number;
  readonly descuentoUsd: number;
  readonly recargoUsd: number;
  readonly ivaUsd: number;
  readonly totalUsd: number;
}

class ErrorCotizador extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "VALIDACION" | "NO_EXISTE" | "ESTADO_INVALIDO" | "VENCIDA",
  ) {
    super(mensaje);
    this.name = "ErrorCotizador";
  }
}

const TARIFA_USD: Readonly<Record<Servicio, number>> = { "render-exterior": 180, "render-interior": 150, animacion: 900, "recorrido-virtual": 1400, "planta-3d": 90 };
const FACTOR_COMPLEJIDAD: Readonly<Record<Complejidad, number>> = { baja: 1, media: 1.3, alta: 1.7 };
const REVISION_EXTRA_USD = 60;
const RECARGO_URGENTE = 0.25;
const IVA = 0.12;
const VALIDEZ_DIAS = 15;

const redondear = (valor: number): number => Math.round(valor * 100) / 100;

function esFechaValida(fecha: string): boolean {
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function diasEntre(desde: string, hasta: string): number {
  return Math.round((new Date(`${hasta}T00:00:00Z`).getTime() - new Date(`${desde}T00:00:00Z`).getTime()) / 86400000);
}

// Descuento por volumen sobre el subtotal
function descuentoPorVolumen(subtotal: number): number {
  if (subtotal >= 5000) return 0.1;
  if (subtotal >= 2500) return 0.05;
  return 0;
}

// --- Repositorio en memoria ---------------------------------------------------
class RepositorioCotizaciones {
  private cotizaciones = new Map<number, Cotizacion>();
  private contador = 0;

  siguienteId(): number {
    this.contador += 1;
    return this.contador;
  }

  guardar(cotizacion: Cotizacion): void {
    this.cotizaciones.set(cotizacion.id, cotizacion);
  }

  buscar(id: number): Cotizacion | undefined {
    return this.cotizaciones.get(id);
  }

  todas(): Cotizacion[] {
    return [...this.cotizaciones.values()];
  }
}

// --- Servicio --------------------------------------------------------------------
class ServicioCotizador {
  constructor(private readonly repositorio: RepositorioCotizaciones) {}

  crear(dto: NuevaCotizacionDto): Cotizacion {
    if (dto.cliente.trim() === "" || dto.proyecto.trim() === "") throw new ErrorCotizador("cliente y proyecto son obligatorios", "VALIDACION");
    if (dto.lineas.length === 0) throw new ErrorCotizador("agrega al menos un servicio", "VALIDACION");
    const lineaInvalida = dto.lineas.find((linea) => !Number.isInteger(linea.cantidad) || linea.cantidad < 1 || linea.cantidad > 50);
    if (lineaInvalida) throw new ErrorCotizador(`cantidad invalida en ${lineaInvalida.servicio}: ${lineaInvalida.cantidad}`, "VALIDACION");
    if ((dto.revisionesExtra ?? 0) < 0) throw new ErrorCotizador("las revisiones extra no pueden ser negativas", "VALIDACION");
    const cotizacion: Cotizacion = { id: this.repositorio.siguienteId(), cliente: dto.cliente.trim(), proyecto: dto.proyecto.trim(), lineas: dto.lineas, revisionesExtra: dto.revisionesExtra ?? 0, urgente: dto.urgente ?? false, estado: "borrador" };
    this.repositorio.guardar(cotizacion);
    return cotizacion;
  }

  calcular(cotizacion: Cotizacion): DesgloseDto {
    const lineas = cotizacion.lineas.map((linea) => ({
      descripcion: `${linea.servicio} x${linea.cantidad} (${linea.complejidad})`,
      importeUsd: redondear(TARIFA_USD[linea.servicio] * linea.cantidad * FACTOR_COMPLEJIDAD[linea.complejidad]),
    }));
    const bruto = lineas.reduce((total, linea) => total + linea.importeUsd, 0) + cotizacion.revisionesExtra * REVISION_EXTRA_USD;
    const descuentoUsd = redondear(bruto * descuentoPorVolumen(bruto));
    const base = bruto - descuentoUsd;
    const recargoUsd = cotizacion.urgente ? redondear(base * RECARGO_URGENTE) : 0;
    const ivaUsd = redondear((base + recargoUsd) * IVA);
    return { lineas, subtotalUsd: redondear(bruto), descuentoUsd, recargoUsd, ivaUsd, totalUsd: redondear(base + recargoUsd + ivaUsd) };
  }

  enviar(id: number, fecha: string): Cotizacion {
    const cotizacion = this.obtener(id);
    if (cotizacion.estado !== "borrador") throw new ErrorCotizador(`la cotizacion ${id} esta ${cotizacion.estado}`, "ESTADO_INVALIDO");
    if (!esFechaValida(fecha)) throw new ErrorCotizador("fecha de envio invalida", "VALIDACION");
    const enviada: Cotizacion = { ...cotizacion, estado: "enviada", fechaEnvio: fecha };
    this.repositorio.guardar(enviada);
    return enviada;
  }

  aceptar(id: number, hoy: string): Cotizacion {
    const cotizacion = this.obtener(id);
    if (cotizacion.estado !== "enviada" || !cotizacion.fechaEnvio) throw new ErrorCotizador(`la cotizacion ${id} no esta enviada`, "ESTADO_INVALIDO");
    if (diasEntre(cotizacion.fechaEnvio, hoy) > VALIDEZ_DIAS) {
      this.repositorio.guardar({ ...cotizacion, estado: "vencida" });
      throw new ErrorCotizador(`la cotizacion ${id} vencio (valida ${VALIDEZ_DIAS} dias)`, "VENCIDA");
    }
    const aceptada: Cotizacion = { ...cotizacion, estado: "aceptada" };
    this.repositorio.guardar(aceptada);
    return aceptada;
  }

  private obtener(id: number): Cotizacion {
    const cotizacion = this.repositorio.buscar(id);
    if (!cotizacion) throw new ErrorCotizador(`la cotizacion ${id} no existe`, "NO_EXISTE");
    return cotizacion;
  }

  reporte(): { porEstado: Record<EstadoCotizacion, number>; ventasUsd: number; pipelineUsd: number; tasaAceptacion: number } {
    const todas = this.repositorio.todas();
    const porEstado: Record<EstadoCotizacion, number> = { borrador: 0, enviada: 0, aceptada: 0, vencida: 0 };
    todas.forEach((cotizacion) => {
      porEstado[cotizacion.estado] += 1;
    });
    const total = (estado: EstadoCotizacion): number => redondear(todas.filter((cotizacion) => cotizacion.estado === estado).reduce((suma, cotizacion) => suma + this.calcular(cotizacion).totalUsd, 0));
    const cerradas = porEstado.aceptada + porEstado.vencida;
    return { porEstado, ventasUsd: total("aceptada"), pipelineUsd: total("enviada"), tasaAceptacion: cerradas === 0 ? 0 : Math.round((porEstado.aceptada / cerradas) * 100) };
  }
}

function intentar<T>(descripcion: string, accion: () => T): void {
  try {
    const resultado = accion();
    console.log(`OK    ${descripcion}${resultado === undefined ? "" : ` -> ${String(resultado)}`}`);
  } catch (error) {
    console.log(error instanceof ErrorCotizador ? `ERROR ${descripcion}: [${error.codigo}] ${error.message}` : `ERROR ${descripcion}: inesperado`);
  }
}

const servicio = new ServicioCotizador(new RepositorioCotizaciones());
const torre = servicio.crear({ cliente: "Constructora Aurora", proyecto: "Torre Aurora", lineas: [{ servicio: "render-exterior", cantidad: 6, complejidad: "alta" }, { servicio: "render-interior", cantidad: 10, complejidad: "media" }, { servicio: "recorrido-virtual", cantidad: 1, complejidad: "media" }], revisionesExtra: 3, urgente: true });
const casa = servicio.crear({ cliente: "Familia Mora", proyecto: "Casa Mirador", lineas: [{ servicio: "render-exterior", cantidad: 2, complejidad: "baja" }, { servicio: "planta-3d", cantidad: 3, complejidad: "baja" }] });

console.log("=== Desglose de la Torre Aurora ===");
const desglose = servicio.calcular(torre);
desglose.lineas.forEach((linea) => console.log(`${linea.descripcion.padEnd(44)} $${linea.importeUsd}`));
console.log(`Subtotal $${desglose.subtotalUsd} | descuento -$${desglose.descuentoUsd} | recargo urgente +$${desglose.recargoUsd} | IVA $${desglose.ivaUsd} | TOTAL $${desglose.totalUsd}`);
console.log(`Casa Mirador (sin descuento ni recargo): TOTAL $${servicio.calcular(casa).totalUsd}`);

console.log("=== Flujo comercial ===");
intentar("crear sin servicios", () => servicio.crear({ cliente: "Nadie", proyecto: "Vacio", lineas: [] }));
intentar("crear con cantidad invalida", () => servicio.crear({ cliente: "X", proyecto: "Y", lineas: [{ servicio: "animacion", cantidad: 0, complejidad: "baja" }] }));
intentar("aceptar sin enviar", () => servicio.aceptar(1, "2026-12-28"));
intentar("enviar la torre", () => servicio.enviar(1, "2026-12-01").estado);
intentar("enviar la casa con fecha imposible", () => servicio.enviar(2, "2026-02-30"));
intentar("enviar la casa", () => servicio.enviar(2, "2026-12-20").estado);
intentar("aceptar la casa a tiempo", () => servicio.aceptar(2, "2026-12-28").estado);
intentar("aceptar la torre vencida", () => servicio.aceptar(1, "2026-12-28"));
intentar("aceptar una cotizacion inexistente", () => servicio.aceptar(9, "2026-12-28"));
console.log(`Reporte: ${JSON.stringify(servicio.reporte())}`);
console.log(`Caso limite, reporte sin cotizaciones: ${JSON.stringify(new ServicioCotizador(new RepositorioCotizaciones()).reporte())}`);
