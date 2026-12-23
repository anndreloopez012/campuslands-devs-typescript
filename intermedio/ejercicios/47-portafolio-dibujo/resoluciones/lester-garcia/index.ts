export {};

// 47. Portafolio de dibujo
// Tematica: dibujo

type Tecnica = "grafito" | "tinta" | "digital" | "acuarela" | "carboncillo";
type EstadoPieza = "boceto" | "en-proceso" | "terminada" | "publicada";

interface Pieza {
  readonly id: number;
  readonly titulo: string;
  readonly tecnica: Tecnica;
  readonly fecha: string;
  readonly horasInvertidas: number;
  readonly estado: EstadoPieza;
}

interface Coleccion<T> {
  agregar(elemento: T): void;
  listar(): readonly T[];
}

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function redondear(valor: number): number {
  return Math.round(valor * 10) / 10;
}

class Portafolio implements Coleccion<Pieza> {
  private piezas: Pieza[] = [];

  constructor(readonly artista: string) {}

  agregar(pieza: Pieza): void {
    if (pieza.titulo.trim() === "") throw new Error("La pieza necesita titulo");
    if (!esFechaValida(pieza.fecha)) throw new Error(`Fecha invalida: ${pieza.fecha}`);
    if (pieza.horasInvertidas < 0) throw new Error("Las horas no pueden ser negativas");
    if (this.piezas.some((existente) => existente.id === pieza.id)) throw new Error(`Ya existe la pieza ${pieza.id}`);
    this.piezas.push(pieza);
  }

  listar(): readonly Pieza[] {
    return this.piezas;
  }

  // Regla de negocio: solo se publican las piezas terminadas
  publicar(id: number): string | undefined {
    const pieza = this.piezas.find((existente) => existente.id === id);
    if (!pieza) return `la pieza ${id} no existe`;
    if (pieza.estado === "publicada") return `la pieza ${id} ya esta publicada`;
    if (pieza.estado !== "terminada") return `la pieza ${id} esta en estado ${pieza.estado} y no se puede publicar`;
    this.piezas = this.piezas.map((existente) => (existente.id === id ? { ...existente, estado: "publicada" as const } : existente));
    return undefined;
  }

  horasPorTecnica(): Map<Tecnica, number> {
    const horas = new Map<Tecnica, number>();
    this.piezas.forEach((pieza) => horas.set(pieza.tecnica, redondear((horas.get(pieza.tecnica) ?? 0) + pieza.horasInvertidas)));
    return new Map([...horas].sort((a, b) => b[1] - a[1]));
  }

  piezasPorMes(): Map<string, number> {
    const meses = new Map<string, number>();
    this.piezas.forEach((pieza) => meses.set(pieza.fecha.slice(0, 7), (meses.get(pieza.fecha.slice(0, 7)) ?? 0) + 1));
    return new Map([...meses].sort((a, b) => a[0].localeCompare(b[0])));
  }

  conteoPorEstado(): Record<EstadoPieza, number> {
    const conteo: Record<EstadoPieza, number> = { boceto: 0, "en-proceso": 0, terminada: 0, publicada: 0 };
    this.piezas.forEach((pieza) => {
      conteo[pieza.estado] += 1;
    });
    return conteo;
  }

  // Dias entre la primera y la ultima pieza registradas
  rangoDeActividad(): number {
    if (this.piezas.length === 0) return 0;
    const fechas = this.piezas.map((pieza) => pieza.fecha).sort();
    const primera = new Date(`${fechas[0]}T00:00:00Z`).getTime();
    const ultima = new Date(`${fechas[fechas.length - 1]}T00:00:00Z`).getTime();
    return Math.round((ultima - primera) / 86400000);
  }
}

const portafolio = new Portafolio("Valeria Nunez");
const piezas: readonly Pieza[] = [
  { id: 1, titulo: "Estudio de manos", tecnica: "grafito", fecha: "2026-09-05", horasInvertidas: 4.5, estado: "terminada" },
  { id: 2, titulo: "Paisaje urbano", tecnica: "tinta", fecha: "2026-09-20", horasInvertidas: 8, estado: "publicada" },
  { id: 3, titulo: "Personaje de fantasia", tecnica: "digital", fecha: "2026-10-12", horasInvertidas: 14, estado: "en-proceso" },
  { id: 4, titulo: "Retrato en carboncillo", tecnica: "carboncillo", fecha: "2026-10-30", horasInvertidas: 6, estado: "terminada" },
  { id: 5, titulo: "Flores de otono", tecnica: "acuarela", fecha: "2026-11-15", horasInvertidas: 5.5, estado: "boceto" },
  { id: 6, titulo: "Dragon", tecnica: "digital", fecha: "2026-12-02", horasInvertidas: 11, estado: "terminada" },
  { id: 7, titulo: "", tecnica: "tinta", fecha: "2026-12-03", horasInvertidas: 1, estado: "boceto" },
  { id: 8, titulo: "Fecha mala", tecnica: "tinta", fecha: "2026-14-03", horasInvertidas: 1, estado: "boceto" },
  { id: 1, titulo: "Repetida", tecnica: "grafito", fecha: "2026-12-04", horasInvertidas: 1, estado: "boceto" },
];

console.log("=== Carga del portafolio ===");
piezas.forEach((pieza) => {
  try {
    portafolio.agregar(pieza);
  } catch (error) {
    console.log(`Pieza #${pieza.id} rechazada: ${error instanceof Error ? error.message : "error desconocido"}`);
  }
});

console.log("=== Publicaciones ===");
[1, 3, 2, 99].forEach((id) => console.log(`Publicar #${id}: ${portafolio.publicar(id) ?? "publicada"}`));

console.log("=== Reportes ===");
portafolio.horasPorTecnica().forEach((horas, tecnica) => console.log(`${tecnica.padEnd(11)} ${horas} h`));
portafolio.piezasPorMes().forEach((cantidad, mes) => console.log(`Mes ${mes}: ${cantidad} pieza(s)`));
console.log(`Por estado: ${JSON.stringify(portafolio.conteoPorEstado())}`);
console.log(`Actividad entre la primera y la ultima pieza: ${portafolio.rangoDeActividad()} dias`);
console.log(`Caso limite, portafolio vacio: ${new Portafolio("Nuevo").rangoDeActividad()} dias y ${new Portafolio("Nuevo").horasPorTecnica().size} tecnicas`);
