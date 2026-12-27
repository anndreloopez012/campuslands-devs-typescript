export {};

// 74. Planner de viajes DOM
// Tematica: viajes

// --- Dominio -------------------------------------------------------------------
type TipoActividad = "transporte" | "alojamiento" | "tour" | "comida" | "libre";

interface Actividad {
  readonly id: number;
  readonly dia: number;
  readonly hora: number;
  readonly duracionH: number;
  readonly tipo: TipoActividad;
  readonly titulo: string;
  readonly costoUsd: number;
}

interface Viaje {
  readonly id: number;
  readonly destino: string;
  readonly inicio: string;
  readonly dias: number;
  readonly presupuestoUsd: number;
  readonly actividades: readonly Actividad[];
}

// DTOs
interface NuevoViajeDto {
  readonly destino: string;
  readonly inicio: string;
  readonly dias: number;
  readonly presupuestoUsd: number;
}

interface NuevaActividadDto {
  readonly dia: number;
  readonly hora: number;
  readonly duracionH: number;
  readonly tipo: TipoActividad;
  readonly titulo: string;
  readonly costoUsd: number;
}

class ErrorPlanner extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "VALIDACION" | "NO_EXISTE" | "CHOQUE" | "PRESUPUESTO" | "SNAPSHOT_INVALIDO",
  ) {
    super(mensaje);
    this.name = "ErrorPlanner";
  }
}

function esFechaValida(fecha: string): boolean {
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function fechaDelDia(inicio: string, dia: number): string {
  const fecha = new Date(`${inicio}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dia - 1);
  return fecha.toISOString().slice(0, 10);
}

// --- Repositorio en memoria con exportacion e importacion (persistencia simulada) ---
class RepositorioViajes {
  private viajes = new Map<number, Viaje>();
  private contador = 0;

  siguienteId(): number {
    this.contador += 1;
    return this.contador;
  }

  guardar(viaje: Viaje): void {
    this.viajes.set(viaje.id, viaje);
  }

  buscar(id: number): Viaje | undefined {
    return this.viajes.get(id);
  }

  exportar(): string {
    return JSON.stringify({ contador: this.contador, viajes: [...this.viajes.values()] });
  }

  importar(texto: string): void {
    let datos: unknown;
    try {
      datos = JSON.parse(texto);
    } catch {
      throw new ErrorPlanner("el respaldo no es JSON valido", "SNAPSHOT_INVALIDO");
    }
    const candidato = datos as { contador?: unknown; viajes?: unknown };
    if (typeof candidato.contador !== "number" || !Array.isArray(candidato.viajes)) throw new ErrorPlanner("el respaldo tiene una estructura invalida", "SNAPSHOT_INVALIDO");
    this.contador = candidato.contador;
    this.viajes = new Map((candidato.viajes as Viaje[]).map((viaje) => [viaje.id, viaje] as const));
  }
}

// --- Servicio --------------------------------------------------------------------
class ServicioPlanner {
  constructor(private readonly repositorio: RepositorioViajes) {}

  crearViaje(dto: NuevoViajeDto): Viaje {
    if (dto.destino.trim() === "" || !esFechaValida(dto.inicio) || !Number.isInteger(dto.dias) || dto.dias < 1 || dto.presupuestoUsd <= 0) {
      throw new ErrorPlanner("datos del viaje invalidos", "VALIDACION");
    }
    const viaje: Viaje = { id: this.repositorio.siguienteId(), ...dto, actividades: [] };
    this.repositorio.guardar(viaje);
    return viaje;
  }

  agregarActividad(viajeId: number, dto: NuevaActividadDto): Actividad {
    const viaje = this.repositorio.buscar(viajeId);
    if (!viaje) throw new ErrorPlanner(`el viaje ${viajeId} no existe`, "NO_EXISTE");
    if (dto.titulo.trim() === "" || dto.dia < 1 || dto.dia > viaje.dias || dto.hora < 0 || dto.duracionH <= 0 || dto.hora + dto.duracionH > 24 || dto.costoUsd < 0) {
      throw new ErrorPlanner(`la actividad "${dto.titulo}" tiene datos invalidos para un viaje de ${viaje.dias} dias`, "VALIDACION");
    }
    const choque = viaje.actividades.find((otra) => otra.dia === dto.dia && dto.hora < otra.hora + otra.duracionH && otra.hora < dto.hora + dto.duracionH);
    if (choque) throw new ErrorPlanner(`"${dto.titulo}" choca con "${choque.titulo}" el dia ${dto.dia}`, "CHOQUE");
    const gastado = viaje.actividades.reduce((total, actividad) => total + actividad.costoUsd, 0);
    if (gastado + dto.costoUsd > viaje.presupuestoUsd) throw new ErrorPlanner(`"${dto.titulo}" excede el presupuesto por USD ${gastado + dto.costoUsd - viaje.presupuestoUsd}`, "PRESUPUESTO");
    const actividad: Actividad = { id: viaje.actividades.length + 1, ...dto };
    this.repositorio.guardar({ ...viaje, actividades: [...viaje.actividades, actividad] });
    return actividad;
  }

  agenda(viajeId: number): string[] {
    const viaje = this.repositorio.buscar(viajeId);
    if (!viaje) throw new ErrorPlanner(`el viaje ${viajeId} no existe`, "NO_EXISTE");
    return Array.from({ length: viaje.dias }, (_, indice) => {
      const dia = indice + 1;
      const delDia = viaje.actividades.filter((actividad) => actividad.dia === dia).sort((a, b) => a.hora - b.hora);
      const detalle = delDia.length === 0 ? "dia libre" : delDia.map((a) => `${String(a.hora).padStart(2, "0")}h ${a.titulo} ($${a.costoUsd})`).join(" | ");
      return `Dia ${dia} (${fechaDelDia(viaje.inicio, dia)}): ${detalle}`;
    });
  }

  reporte(viajeId: number): { gastadoUsd: number; disponibleUsd: number; porTipo: Record<string, number> } {
    const viaje = this.repositorio.buscar(viajeId);
    if (!viaje) throw new ErrorPlanner(`el viaje ${viajeId} no existe`, "NO_EXISTE");
    const porTipo: Record<string, number> = {};
    viaje.actividades.forEach((actividad) => {
      porTipo[actividad.tipo] = (porTipo[actividad.tipo] ?? 0) + actividad.costoUsd;
    });
    const gastadoUsd = viaje.actividades.reduce((total, actividad) => total + actividad.costoUsd, 0);
    return { gastadoUsd, disponibleUsd: viaje.presupuestoUsd - gastadoUsd, porTipo };
  }
}

function intentar<T>(descripcion: string, accion: () => T): void {
  try {
    accion();
    console.log(`OK    ${descripcion}`);
  } catch (error) {
    console.log(error instanceof ErrorPlanner ? `ERROR ${descripcion}: [${error.codigo}] ${error.message}` : `ERROR ${descripcion}: inesperado`);
  }
}

const repositorio = new RepositorioViajes();
const planner = new ServicioPlanner(repositorio);

intentar("crear viaje a Cusco", () => planner.crearViaje({ destino: "Cusco", inicio: "2027-01-10", dias: 3, presupuestoUsd: 400 }));
intentar("crear viaje con fecha imposible", () => planner.crearViaje({ destino: "Lima", inicio: "2027-02-30", dias: 2, presupuestoUsd: 100 }));
const actividades: readonly NuevaActividadDto[] = [
  { dia: 1, hora: 8, duracionH: 2, tipo: "transporte", titulo: "Vuelo a Cusco", costoUsd: 150 },
  { dia: 1, hora: 15, duracionH: 1, tipo: "alojamiento", titulo: "Check-in hostal", costoUsd: 60 },
  { dia: 1, hora: 9, duracionH: 2, tipo: "tour", titulo: "Tour de la ciudad", costoUsd: 30 },
  { dia: 2, hora: 6, duracionH: 10, tipo: "tour", titulo: "Valle Sagrado", costoUsd: 90 },
  { dia: 2, hora: 19, duracionH: 2, tipo: "comida", titulo: "Cena andina", costoUsd: 25 },
  { dia: 4, hora: 10, duracionH: 1, tipo: "libre", titulo: "Dia inexistente", costoUsd: 0 },
  { dia: 3, hora: 9, duracionH: 3, tipo: "tour", titulo: "Machu Picchu", costoUsd: 120 },
];
actividades.forEach((dto) => intentar(`agregar ${dto.titulo}`, () => planner.agregarActividad(1, dto)));

console.log("=== Agenda ===");
planner.agenda(1).forEach((linea) => console.log(linea));
console.log(`Reporte: ${JSON.stringify(planner.reporte(1))}`);

console.log("=== Respaldo y restauracion ===");
const respaldo = repositorio.exportar();
const restaurado = new RepositorioViajes();
restaurado.importar(respaldo);
console.log(`Actividades tras restaurar: ${new ServicioPlanner(restaurado).agenda(1).filter((linea) => !linea.endsWith("dia libre")).length} dias con plan`);
intentar("restaurar un respaldo roto", () => new RepositorioViajes().importar("{no es json"));
intentar("restaurar un respaldo con estructura invalida", () => new RepositorioViajes().importar('{"viajes": 5}'));
intentar("agenda de un viaje inexistente (caso limite)", () => planner.agenda(99));
