export {};

// 49. Control de planos 3D
// Tematica: diseno 3D arquitectura

type EstadoPlano = "borrador" | "en-revision" | "aprobado" | "obsoleto";
type Disciplina = "arquitectura" | "estructura" | "instalaciones";

interface Plano {
  readonly codigo: string;
  readonly version: number;
  readonly proyecto: string;
  readonly disciplina: Disciplina;
  readonly autor: string;
  readonly fechaEmision: string;
  readonly estado: EstadoPlano;
  readonly revisor?: string;
}

const DIAS_MAXIMOS_EN_REVISION = 15;

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function diasEntre(desde: string, hasta: string): number {
  return Math.round((new Date(`${hasta}T00:00:00Z`).getTime() - new Date(`${desde}T00:00:00Z`).getTime()) / 86400000);
}

class ControlPlanos {
  private planos: Plano[] = [];

  emitir(plano: Plano): string | undefined {
    if (plano.codigo.trim() === "" || plano.autor.trim() === "") return "el plano necesita codigo y autor";
    if (!esFechaValida(plano.fechaEmision)) return `fecha invalida (${plano.fechaEmision})`;
    if (!Number.isInteger(plano.version) || plano.version < 1) return "la version debe ser un entero positivo";
    const ultima = this.ultimaVersion(plano.codigo);
    if (ultima && plano.version !== ultima.version + 1) return `la version debe ser ${ultima.version + 1}`;
    if (!ultima && plano.version !== 1) return "el primer plano debe ser version 1";
    this.planos = this.planos.map((existente) => (existente.codigo === plano.codigo && existente.estado === "aprobado" ? { ...existente, estado: "obsoleto" as const } : existente));
    this.planos.push(plano);
    return undefined;
  }

  ultimaVersion(codigo: string): Plano | undefined {
    return this.planos.filter((plano) => plano.codigo === codigo).sort((a, b) => b.version - a.version)[0];
  }

  // Regla de negocio: el revisor no puede ser el autor y el plano debe estar en revision
  aprobar(codigo: string, revisor: string): string | undefined {
    const actual = this.ultimaVersion(codigo);
    if (!actual) return `${codigo}: no existe`;
    if (actual.estado !== "en-revision") return `${codigo} v${actual.version}: esta en ${actual.estado}, no en revision`;
    if (revisor === actual.autor) return `${codigo} v${actual.version}: el autor no puede aprobar su propio plano`;
    this.planos = this.planos.map((plano) => (plano === actual ? { ...plano, estado: "aprobado" as const, revisor } : plano));
    return undefined;
  }

  revisionesVencidas(hoy: string): Plano[] {
    return this.planos.filter((plano) => plano.estado === "en-revision" && diasEntre(plano.fechaEmision, hoy) > DIAS_MAXIMOS_EN_REVISION);
  }

  resumenPorProyecto(): Map<string, Record<EstadoPlano, number>> {
    const resumen = new Map<string, Record<EstadoPlano, number>>();
    this.planos.forEach((plano) => {
      const actual = resumen.get(plano.proyecto) ?? { borrador: 0, "en-revision": 0, aprobado: 0, obsoleto: 0 };
      resumen.set(plano.proyecto, { ...actual, [plano.estado]: actual[plano.estado] + 1 });
    });
    return resumen;
  }

  vigentes(): Plano[] {
    return this.planos.filter((plano) => plano.estado === "aprobado");
  }
}

const control = new ControlPlanos();
const emisiones: readonly Plano[] = [
  { codigo: "ARQ-001", version: 1, proyecto: "Torre Aurora", disciplina: "arquitectura", autor: "Camila", fechaEmision: "2026-11-02", estado: "en-revision" },
  { codigo: "EST-014", version: 1, proyecto: "Torre Aurora", disciplina: "estructura", autor: "Pablo", fechaEmision: "2026-12-10", estado: "en-revision" },
  { codigo: "INS-003", version: 1, proyecto: "Casa Mirador", disciplina: "instalaciones", autor: "Lucia", fechaEmision: "2026-12-15", estado: "borrador" },
  { codigo: "ARQ-001", version: 3, proyecto: "Torre Aurora", disciplina: "arquitectura", autor: "Camila", fechaEmision: "2026-12-01", estado: "borrador" },
  { codigo: "ARQ-009", version: 2, proyecto: "Casa Mirador", disciplina: "arquitectura", autor: "Camila", fechaEmision: "2026-12-01", estado: "borrador" },
  { codigo: "", version: 1, proyecto: "Casa Mirador", disciplina: "arquitectura", autor: "Camila", fechaEmision: "2026-12-01", estado: "borrador" },
  { codigo: "EST-020", version: 1, proyecto: "Casa Mirador", disciplina: "estructura", autor: "Pablo", fechaEmision: "2026-02-30", estado: "borrador" },
];

console.log("=== Emision de planos ===");
emisiones.forEach((plano) => {
  const error = control.emitir(plano);
  console.log(error ? `Rechazado ${plano.codigo || "(sin codigo)"} v${plano.version}: ${error}` : `Emitido ${plano.codigo} v${plano.version} (${plano.estado})`);
});

console.log(`Revisiones vencidas al 2026-12-22 (antes de aprobar): ${control.revisionesVencidas("2026-12-22").map((plano) => plano.codigo).join(", ") || "ninguna"}`);
console.log("=== Aprobaciones ===");
[["ARQ-001", "Camila"], ["ARQ-001", "Diego"], ["EST-014", "Diego"], ["INS-003", "Diego"], ["XXX-000", "Diego"]].forEach(([codigo, revisor]) => {
  console.log(`${codigo} por ${revisor}: ${control.aprobar(codigo as string, revisor as string) ?? "aprobado"}`);
});

console.log("=== Reportes ===");
console.log(`Revisiones aun vencidas despues de aprobar: ${control.revisionesVencidas("2026-12-22").length}`);
console.log(`Planos vigentes: ${control.vigentes().map((plano) => `${plano.codigo} v${plano.version}`).join(", ") || "ninguno"}`);
control.resumenPorProyecto().forEach((conteo, proyecto) => console.log(`${proyecto}: ${JSON.stringify(conteo)}`));
console.log(`Caso limite, control vacio: ${new ControlPlanos().vigentes().length} planos vigentes`);
