export {};

// 45. Log avanzado de saltos
// Tematica: paracaidismo

type Disciplina = "caida-libre" | "freefly" | "vuelo-relativo" | "wingsuit";
type NivelLicencia = "A" | "B" | "C" | "D";

interface Salto {
  readonly numero: number;
  readonly fecha: string;
  readonly disciplina: Disciplina;
  readonly alturaMetros: number;
  readonly caidaLibreSegundos: number;
  readonly zonaSalto: string;
}

interface Reporte {
  readonly totalSaltos: number;
  readonly segundosCaidaLibre: number;
  readonly alturaPromedio: number;
  readonly licencia: NivelLicencia;
  readonly porMes: ReadonlyMap<string, number>;
}

// Requisitos de licencia por numero de saltos
const LICENCIAS: ReadonlyArray<readonly [NivelLicencia, number]> = [["D", 500], ["C", 200], ["B", 50], ["A", 0]];
const DIAS_MAXIMOS_SIN_SALTAR = 90;

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function diasEntre(desde: string, hasta: string): number {
  return Math.round((new Date(`${hasta}T00:00:00Z`).getTime() - new Date(`${desde}T00:00:00Z`).getTime()) / 86400000);
}

class LogSaltos {
  private readonly saltos: Salto[] = [];

  constructor(
    readonly paracaidista: string,
    private readonly saltosPrevios: number = 0,
  ) {
    if (saltosPrevios < 0) throw new Error("Los saltos previos no pueden ser negativos");
  }

  registrar(salto: Salto): string | undefined {
    if (!esFechaValida(salto.fecha)) return `fecha invalida (${salto.fecha})`;
    if (salto.alturaMetros < 900 || salto.alturaMetros > 5000) return `altura fuera de rango (${salto.alturaMetros} m)`;
    if (salto.caidaLibreSegundos < 0 || salto.caidaLibreSegundos > 90) return `caida libre fuera de rango (${salto.caidaLibreSegundos} s)`;
    const ultimo = this.saltos[this.saltos.length - 1];
    if (ultimo && salto.fecha < ultimo.fecha) return "el salto es anterior al ultimo registrado";
    if (this.saltos.some((existente) => existente.numero === salto.numero)) return `el numero ${salto.numero} ya existe`;
    this.saltos.push(salto);
    return undefined;
  }

  get totalSaltos(): number {
    return this.saltosPrevios + this.saltos.length;
  }

  licencia(): NivelLicencia {
    return LICENCIAS.find(([, minimo]) => this.totalSaltos >= minimo)?.[0] ?? "A";
  }

  // Regla de seguridad: tras mucho tiempo sin saltar se exige repaso
  requiereRepaso(hoy: string): boolean {
    const ultimo = this.saltos[this.saltos.length - 1];
    return !ultimo || diasEntre(ultimo.fecha, hoy) > DIAS_MAXIMOS_SIN_SALTAR;
  }

  reporte(): Reporte {
    const porMes = new Map<string, number>();
    this.saltos.forEach((salto) => {
      const mes = salto.fecha.slice(0, 7);
      porMes.set(mes, (porMes.get(mes) ?? 0) + 1);
    });
    const alturas = this.saltos.map((salto) => salto.alturaMetros);
    return {
      totalSaltos: this.totalSaltos,
      segundosCaidaLibre: this.saltos.reduce((total, salto) => total + salto.caidaLibreSegundos, 0),
      alturaPromedio: alturas.length === 0 ? 0 : Math.round(alturas.reduce((a, b) => a + b, 0) / alturas.length),
      licencia: this.licencia(),
      porMes: new Map([...porMes].sort((a, b) => a[0].localeCompare(b[0]))),
    };
  }

  porDisciplina(): Map<Disciplina, number> {
    const conteo = new Map<Disciplina, number>();
    this.saltos.forEach((salto) => conteo.set(salto.disciplina, (conteo.get(salto.disciplina) ?? 0) + 1));
    return conteo;
  }
}

const log = new LogSaltos("Nadia Rey", 46);
const saltos: readonly Salto[] = [
  { numero: 47, fecha: "2026-09-12", disciplina: "caida-libre", alturaMetros: 4000, caidaLibreSegundos: 55, zonaSalto: "Zona Norte" },
  { numero: 48, fecha: "2026-09-12", disciplina: "freefly", alturaMetros: 4200, caidaLibreSegundos: 60, zonaSalto: "Zona Norte" },
  { numero: 49, fecha: "2026-10-03", disciplina: "vuelo-relativo", alturaMetros: 3800, caidaLibreSegundos: 48, zonaSalto: "Zona Sur" },
  { numero: 50, fecha: "2026-10-04", disciplina: "wingsuit", alturaMetros: 4500, caidaLibreSegundos: 70, zonaSalto: "Zona Sur" },
  { numero: 51, fecha: "2026-11-21", disciplina: "freefly", alturaMetros: 4000, caidaLibreSegundos: 58, zonaSalto: "Zona Norte" },
  { numero: 52, fecha: "2026-11-31", disciplina: "caida-libre", alturaMetros: 4000, caidaLibreSegundos: 50, zonaSalto: "Zona Norte" },
  { numero: 53, fecha: "2026-11-22", disciplina: "caida-libre", alturaMetros: 600, caidaLibreSegundos: 8, zonaSalto: "Zona Norte" },
  { numero: 54, fecha: "2026-08-01", disciplina: "caida-libre", alturaMetros: 4000, caidaLibreSegundos: 50, zonaSalto: "Zona Norte" },
  { numero: 51, fecha: "2026-11-25", disciplina: "caida-libre", alturaMetros: 4000, caidaLibreSegundos: 50, zonaSalto: "Zona Norte" },
];

console.log("=== Registro de saltos ===");
saltos.forEach((salto) => {
  const error = log.registrar(salto);
  console.log(error ? `Salto #${salto.numero} rechazado: ${error}` : `Salto #${salto.numero} registrado (${salto.disciplina}, ${salto.fecha})`);
});

const reporte = log.reporte();
console.log("=== Reporte ===");
console.log(`${log.paracaidista}: ${reporte.totalSaltos} saltos, licencia ${reporte.licencia}, ${reporte.segundosCaidaLibre} s de caida libre, altura promedio ${reporte.alturaPromedio} m`);
reporte.porMes.forEach((cantidad, mes) => console.log(`Mes ${mes}: ${cantidad} salto(s)`));
log.porDisciplina().forEach((cantidad, disciplina) => console.log(`${disciplina}: ${cantidad}`));
console.log(`Requiere repaso al 2026-12-21: ${log.requiereRepaso("2026-12-21")}`);
console.log(`Requiere repaso al 2027-03-01: ${log.requiereRepaso("2027-03-01")}`);
console.log(`Caso limite, log vacio: licencia ${new LogSaltos("Nuevo").licencia()}, repaso ${new LogSaltos("Nuevo").requiereRepaso("2026-12-21")}`);
