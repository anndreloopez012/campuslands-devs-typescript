export {};

// 71. Biblioteca con localStorage
// Tematica: libros

// --- Capa de dominio ---------------------------------------------------------
interface Libro {
  readonly id: number;
  readonly titulo: string;
  readonly autor: string;
  readonly prestadoA?: string;
  readonly fechaPrestamo?: string;
}

// DTO: lo que entra desde fuera, sin id ni estado de prestamo
interface NuevoLibroDto {
  readonly titulo: string;
  readonly autor: string;
}

class ErrorBiblioteca extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "VALIDACION" | "NO_EXISTE" | "NO_DISPONIBLE" | "NO_PRESTADO" | "DATOS_CORRUPTOS",
  ) {
    super(mensaje);
    this.name = "ErrorBiblioteca";
  }
}

// --- Capa de persistencia (simula localStorage del navegador) -----------------
interface Almacenamiento {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
}

class AlmacenamientoEnMemoria implements Almacenamiento {
  private readonly datos = new Map<string, string>();

  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }

  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }
}

function esLibro(valor: unknown): valor is Libro {
  if (typeof valor !== "object" || valor === null) return false;
  const candidato = valor as Record<string, unknown>;
  return typeof candidato.id === "number" && typeof candidato.titulo === "string" && typeof candidato.autor === "string";
}

class RepositorioLibros {
  private libros: Libro[] = [];

  constructor(
    private readonly almacenamiento: Almacenamiento,
    private readonly clave = "biblioteca:libros",
  ) {
    this.cargar();
  }

  private cargar(): void {
    const texto = this.almacenamiento.getItem(this.clave);
    if (texto === null) return;
    try {
      const datos: unknown = JSON.parse(texto);
      if (!Array.isArray(datos) || !datos.every(esLibro)) throw new Error("estructura invalida");
      this.libros = datos;
    } catch {
      throw new ErrorBiblioteca("los datos guardados estan danados", "DATOS_CORRUPTOS");
    }
  }

  private guardar(): void {
    this.almacenamiento.setItem(this.clave, JSON.stringify(this.libros));
  }

  todos(): readonly Libro[] {
    return this.libros;
  }

  buscar(id: number): Libro | undefined {
    return this.libros.find((libro) => libro.id === id);
  }

  guardarLibro(libro: Libro): void {
    this.libros = this.libros.some((existente) => existente.id === libro.id) ? this.libros.map((existente) => (existente.id === libro.id ? libro : existente)) : [...this.libros, libro];
    this.guardar();
  }

  siguienteId(): number {
    return this.libros.reduce((maximo, libro) => Math.max(maximo, libro.id), 0) + 1;
  }
}

// --- Capa de servicio ----------------------------------------------------------
const DIAS_PRESTAMO = 14;
const MULTA_POR_DIA_USD = 0.5;

function diasEntre(desde: string, hasta: string): number {
  return Math.round((new Date(`${hasta}T00:00:00Z`).getTime() - new Date(`${desde}T00:00:00Z`).getTime()) / 86400000);
}

function esFechaValida(fecha: string): boolean {
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

class ServicioBiblioteca {
  constructor(private readonly repositorio: RepositorioLibros) {}

  agregar(dto: NuevoLibroDto): Libro {
    if (dto.titulo.trim() === "" || dto.autor.trim() === "") throw new ErrorBiblioteca("el libro necesita titulo y autor", "VALIDACION");
    const libro: Libro = { id: this.repositorio.siguienteId(), titulo: dto.titulo.trim(), autor: dto.autor.trim() };
    this.repositorio.guardarLibro(libro);
    return libro;
  }

  prestar(id: number, socio: string, fecha: string): void {
    const libro = this.repositorio.buscar(id);
    if (!libro) throw new ErrorBiblioteca(`el libro ${id} no existe`, "NO_EXISTE");
    if (socio.trim() === "" || !esFechaValida(fecha)) throw new ErrorBiblioteca("socio o fecha invalidos", "VALIDACION");
    if (libro.prestadoA) throw new ErrorBiblioteca(`"${libro.titulo}" ya esta prestado a ${libro.prestadoA}`, "NO_DISPONIBLE");
    this.repositorio.guardarLibro({ ...libro, prestadoA: socio, fechaPrestamo: fecha });
  }

  // Devuelve la multa en USD por los dias de retraso
  devolver(id: number, fecha: string): number {
    const libro = this.repositorio.buscar(id);
    if (!libro) throw new ErrorBiblioteca(`el libro ${id} no existe`, "NO_EXISTE");
    if (!libro.prestadoA || !libro.fechaPrestamo) throw new ErrorBiblioteca(`"${libro.titulo}" no esta prestado`, "NO_PRESTADO");
    if (!esFechaValida(fecha)) throw new ErrorBiblioteca("fecha invalida", "VALIDACION");
    const retraso = Math.max(0, diasEntre(libro.fechaPrestamo, fecha) - DIAS_PRESTAMO);
    this.repositorio.guardarLibro({ id: libro.id, titulo: libro.titulo, autor: libro.autor });
    return retraso * MULTA_POR_DIA_USD;
  }

  reporte(hoy: string): { total: number; prestados: number; vencidos: string[] } {
    const libros = this.repositorio.todos();
    const prestados = libros.filter((libro) => libro.prestadoA !== undefined);
    return {
      total: libros.length,
      prestados: prestados.length,
      vencidos: prestados.filter((libro) => libro.fechaPrestamo !== undefined && diasEntre(libro.fechaPrestamo, hoy) > DIAS_PRESTAMO).map((libro) => `${libro.titulo} (${libro.prestadoA})`),
    };
  }
}

function intentar<T>(descripcion: string, accion: () => T): void {
  try {
    const resultado = accion();
    console.log(`OK    ${descripcion}${resultado === undefined ? "" : ` -> ${String(resultado)}`}`);
  } catch (error) {
    console.log(error instanceof ErrorBiblioteca ? `ERROR ${descripcion}: [${error.codigo}] ${error.message}` : `ERROR ${descripcion}: inesperado`);
  }
}

const almacenamiento = new AlmacenamientoEnMemoria();
const servicio = new ServicioBiblioteca(new RepositorioLibros(almacenamiento));

intentar("agregar Codigo limpio", () => servicio.agregar({ titulo: "Codigo limpio", autor: "Robert C. Martin" }).id);
intentar("agregar TypeScript en la practica", () => servicio.agregar({ titulo: "TypeScript en la practica", autor: "Clara Montes" }).id);
intentar("agregar libro sin autor", () => servicio.agregar({ titulo: "Sin autor", autor: " " }));
intentar("prestar el 1 a Laura", () => servicio.prestar(1, "Laura", "2026-12-01"));
intentar("prestar el 1 a Mario", () => servicio.prestar(1, "Mario", "2026-12-02"));
intentar("prestar el 2 con fecha imposible", () => servicio.prestar(2, "Mario", "2026-02-30"));
intentar("prestar el 2 a Mario", () => servicio.prestar(2, "Mario", "2026-12-20"));
intentar("prestar el libro 9", () => servicio.prestar(9, "Ana", "2026-12-20"));
intentar("devolver el 1 (19 dias despues)", () => servicio.devolver(1, "2026-12-20"));
intentar("devolver el 1 otra vez", () => servicio.devolver(1, "2026-12-21"));

console.log("=== Simulacion de recarga de la pagina ===");
const recargado = new ServicioBiblioteca(new RepositorioLibros(almacenamiento));
console.log(`Reporte al 2027-01-15 tras recargar: ${JSON.stringify(recargado.reporte("2027-01-15"))}`);

const danado = new AlmacenamientoEnMemoria();
danado.setItem("biblioteca:libros", "{esto no es json");
intentar("cargar datos danados", () => new RepositorioLibros(danado));
console.log(`Caso limite, almacenamiento vacio: ${JSON.stringify(new ServicioBiblioteca(new RepositorioLibros(new AlmacenamientoEnMemoria())).reporte("2026-12-27"))}`);
