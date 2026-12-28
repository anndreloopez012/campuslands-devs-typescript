export {};

// 76. Check-in de salto
// Tematica: paracaidismo

// --- Dominio -------------------------------------------------------------------
type Licencia = "A" | "B" | "C" | "D";
type Disciplina = "caida-libre" | "freefly" | "wingsuit";
type EstadoCheckin = "pendiente" | "aprobado" | "rechazado";

interface Paracaidista {
  readonly id: number;
  readonly nombre: string;
  readonly licencia: Licencia;
  readonly pesoKg: number;
  readonly ultimoSalto: string;
  readonly renuncia: boolean;
}

interface Carga {
  readonly id: string;
  readonly fecha: string;
  readonly disciplina: Disciplina;
  readonly cupos: number;
  readonly pesoMaximoKg: number;
}

interface Checkin {
  readonly paracaidistaId: number;
  readonly cargaId: string;
  readonly estado: EstadoCheckin;
  readonly motivos: readonly string[];
}

// DTO de entrada
interface SolicitudCheckinDto {
  readonly paracaidistaId: number;
  readonly cargaId: string;
  readonly equipoRevisado: boolean;
}

class ErrorCheckin extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "NO_EXISTE" | "DUPLICADO" | "VALIDACION",
  ) {
    super(mensaje);
    this.name = "ErrorCheckin";
  }
}

// Licencia minima por disciplina y dias maximos sin saltar
const LICENCIA_MINIMA: Readonly<Record<Disciplina, Licencia>> = { "caida-libre": "A", freefly: "B", wingsuit: "D" };
const ORDEN_LICENCIA: readonly Licencia[] = ["A", "B", "C", "D"];
const DIAS_MAXIMOS_SIN_SALTAR = 90;

function diasEntre(desde: string, hasta: string): number {
  return Math.round((new Date(`${hasta}T00:00:00Z`).getTime() - new Date(`${desde}T00:00:00Z`).getTime()) / 86400000);
}

// --- Repositorios en memoria --------------------------------------------------
class RepositorioMemoria<T extends { readonly id: string | number }> {
  private readonly items = new Map<string | number, T>();

  constructor(items: readonly T[]) {
    items.forEach((item) => this.items.set(item.id, item));
  }

  buscar(id: string | number): T | undefined {
    return this.items.get(id);
  }
}

class RepositorioCheckins {
  private readonly lista: Checkin[] = [];

  agregar(checkin: Checkin): void {
    this.lista.push(checkin);
  }

  porCarga(cargaId: string): readonly Checkin[] {
    return this.lista.filter((checkin) => checkin.cargaId === cargaId);
  }

  existe(paracaidistaId: number, cargaId: string): boolean {
    // Solo bloquea un nuevo intento si la persona ya esta aprobada en esa carga
    return this.lista.some((checkin) => checkin.paracaidistaId === paracaidistaId && checkin.cargaId === cargaId && checkin.estado === "aprobado");
  }

  todos(): readonly Checkin[] {
    return this.lista;
  }
}

// --- Servicio --------------------------------------------------------------------
class ServicioCheckin {
  constructor(
    private readonly paracaidistas: RepositorioMemoria<Paracaidista>,
    private readonly cargas: RepositorioMemoria<Carga>,
    private readonly checkins: RepositorioCheckins,
  ) {}

  registrar(dto: SolicitudCheckinDto): Checkin {
    const persona = this.paracaidistas.buscar(dto.paracaidistaId);
    const carga = this.cargas.buscar(dto.cargaId);
    if (!persona) throw new ErrorCheckin(`el paracaidista ${dto.paracaidistaId} no existe`, "NO_EXISTE");
    if (!carga) throw new ErrorCheckin(`la carga ${dto.cargaId} no existe`, "NO_EXISTE");
    if (this.checkins.existe(persona.id, carga.id)) throw new ErrorCheckin(`${persona.nombre} ya hizo check-in en ${carga.id}`, "DUPLICADO");

    const motivos: string[] = [];
    if (!persona.renuncia) motivos.push("falta la renuncia firmada");
    if (!dto.equipoRevisado) motivos.push("el equipo no fue revisado");
    if (ORDEN_LICENCIA.indexOf(persona.licencia) < ORDEN_LICENCIA.indexOf(LICENCIA_MINIMA[carga.disciplina])) motivos.push(`${carga.disciplina} exige licencia ${LICENCIA_MINIMA[carga.disciplina]} o superior`);
    const inactividad = diasEntre(persona.ultimoSalto, carga.fecha);
    if (inactividad > DIAS_MAXIMOS_SIN_SALTAR) motivos.push(`${inactividad} dias sin saltar (maximo ${DIAS_MAXIMOS_SIN_SALTAR})`);
    const aprobados = this.checkins.porCarga(carga.id).filter((checkin) => checkin.estado === "aprobado");
    if (aprobados.length >= carga.cupos) motivos.push("la carga no tiene cupos");
    const pesoActual = aprobados.reduce((total, checkin) => total + (this.paracaidistas.buscar(checkin.paracaidistaId)?.pesoKg ?? 0), 0);
    if (pesoActual + persona.pesoKg > carga.pesoMaximoKg) motivos.push("superaria el peso maximo de la carga");

    const checkin: Checkin = { paracaidistaId: persona.id, cargaId: carga.id, estado: motivos.length === 0 ? "aprobado" : "rechazado", motivos };
    this.checkins.agregar(checkin);
    return checkin;
  }

  reporteCarga(cargaId: string): { aprobados: number; rechazados: number; cuposLibres: number } {
    const carga = this.cargas.buscar(cargaId);
    if (!carga) throw new ErrorCheckin(`la carga ${cargaId} no existe`, "NO_EXISTE");
    const lista = this.checkins.porCarga(cargaId);
    const aprobados = lista.filter((checkin) => checkin.estado === "aprobado").length;
    return { aprobados, rechazados: lista.length - aprobados, cuposLibres: carga.cupos - aprobados };
  }
}

const personas = new RepositorioMemoria<Paracaidista>([
  { id: 1, nombre: "Nadia Rey", licencia: "C", pesoKg: 62, ultimoSalto: "2026-12-10", renuncia: true },
  { id: 2, nombre: "Hugo Paz", licencia: "A", pesoKg: 85, ultimoSalto: "2026-11-30", renuncia: true },
  { id: 3, nombre: "Irene Sol", licencia: "D", pesoKg: 58, ultimoSalto: "2026-08-01", renuncia: true },
  { id: 4, nombre: "Omar Vega", licencia: "B", pesoKg: 90, ultimoSalto: "2026-12-15", renuncia: false },
  { id: 5, nombre: "Lia Mora", licencia: "B", pesoKg: 70, ultimoSalto: "2026-12-20", renuncia: true },
  { id: 6, nombre: "Tito Gil", licencia: "B", pesoKg: 75, ultimoSalto: "2026-12-05", renuncia: true },
  { id: 7, nombre: "Vera Cruz", licencia: "B", pesoKg: 60, ultimoSalto: "2026-12-12", renuncia: true },
  { id: 8, nombre: "Dante Rios", licencia: "D", pesoKg: 80, ultimoSalto: "2026-12-01", renuncia: true },
]);
const cargas = new RepositorioMemoria<Carga>([
  { id: "C-101", fecha: "2026-12-28", disciplina: "freefly", cupos: 3, pesoMaximoKg: 220 },
  { id: "C-102", fecha: "2026-12-28", disciplina: "wingsuit", cupos: 2, pesoMaximoKg: 150 },
]);
const repositorioCheckins = new RepositorioCheckins();
const servicio = new ServicioCheckin(personas, cargas, repositorioCheckins);

const solicitudes: readonly SolicitudCheckinDto[] = [
  { paracaidistaId: 1, cargaId: "C-101", equipoRevisado: true },
  { paracaidistaId: 2, cargaId: "C-101", equipoRevisado: true },
  { paracaidistaId: 4, cargaId: "C-101", equipoRevisado: true },
  { paracaidistaId: 5, cargaId: "C-101", equipoRevisado: false },
  { paracaidistaId: 5, cargaId: "C-101", equipoRevisado: true },
  { paracaidistaId: 5, cargaId: "C-101", equipoRevisado: true },
  { paracaidistaId: 6, cargaId: "C-101", equipoRevisado: true },
  { paracaidistaId: 7, cargaId: "C-101", equipoRevisado: true },
  { paracaidistaId: 8, cargaId: "C-102", equipoRevisado: true },
  { paracaidistaId: 3, cargaId: "C-102", equipoRevisado: true },
  { paracaidistaId: 1, cargaId: "C-102", equipoRevisado: true },
  { paracaidistaId: 9, cargaId: "C-101", equipoRevisado: true },
  { paracaidistaId: 1, cargaId: "C-999", equipoRevisado: true },
];

console.log("=== Check-ins ===");
solicitudes.forEach((solicitud) => {
  const etiqueta = `paracaidista ${solicitud.paracaidistaId} en ${solicitud.cargaId}`;
  try {
    const checkin = servicio.registrar(solicitud);
    console.log(`${etiqueta}: ${checkin.estado.toUpperCase()}${checkin.motivos.length > 0 ? ` (${checkin.motivos.join("; ")})` : ""}`);
  } catch (error) {
    console.log(`${etiqueta}: ERROR [${error instanceof ErrorCheckin ? error.codigo : "DESCONOCIDO"}] ${error instanceof Error ? error.message : ""}`);
  }
});
console.log("=== Reporte por carga ===");
["C-101", "C-102"].forEach((id) => console.log(`${id}: ${JSON.stringify(servicio.reporteCarga(id))}`));
console.log(`Total de check-ins registrados: ${repositorioCheckins.todos().length}`);
console.log(`Caso limite, carga inexistente: ${(() => { try { return JSON.stringify(servicio.reporteCarga("C-000")); } catch (error) { return error instanceof ErrorCheckin ? error.message : "error"; } })()}`);
