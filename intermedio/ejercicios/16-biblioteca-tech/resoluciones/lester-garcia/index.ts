export {};

// 16. Biblioteca tech
// Tematica: libros

type Tema = "typescript" | "backend" | "bases-de-datos" | "devops" | "arquitectura";
type Nivel = "inicial" | "intermedio" | "avanzado";

interface Autor {
  readonly nombre: string;
  readonly pais: string;
}

interface Libro {
  readonly isbn: string;
  readonly titulo: string;
  readonly autor: Autor;
  readonly tema: Tema;
  readonly nivel: Nivel;
  readonly paginas: number;
  readonly disponibles: number;
  readonly calificacion: number;
}

interface Busqueda {
  readonly texto?: string;
  readonly tema?: Tema;
  readonly nivel?: Nivel;
  readonly soloDisponibles?: boolean;
}

function esLibroValido(libro: Libro): boolean {
  return (
    libro.isbn.trim() !== "" &&
    libro.titulo.trim() !== "" &&
    libro.autor.nombre.trim() !== "" &&
    libro.paginas > 0 &&
    Number.isInteger(libro.disponibles) &&
    libro.disponibles >= 0 &&
    libro.calificacion >= 0 &&
    libro.calificacion <= 5
  );
}

function normalizar(texto: string): string {
  return texto.trim().toLowerCase();
}

function buscar(libros: readonly Libro[], busqueda: Busqueda): Libro[] {
  const texto = normalizar(busqueda.texto ?? "");
  return libros.filter(
    (libro) =>
      (texto === "" || normalizar(libro.titulo).includes(texto) || normalizar(libro.autor.nombre).includes(texto)) &&
      (busqueda.tema === undefined || libro.tema === busqueda.tema) &&
      (busqueda.nivel === undefined || libro.nivel === busqueda.nivel) &&
      (!busqueda.soloDisponibles || libro.disponibles > 0),
  );
}

function ordenarPorCalificacion(libros: readonly Libro[]): Libro[] {
  return [...libros].sort((a, b) => b.calificacion - a.calificacion || a.titulo.localeCompare(b.titulo));
}

function paginasPorTema(libros: readonly Libro[]): Record<string, number> {
  return libros.reduce<Record<string, number>>((totales, libro) => {
    totales[libro.tema] = (totales[libro.tema] ?? 0) + libro.paginas;
    return totales;
  }, {});
}

const biblioteca: readonly Libro[] = [
  { isbn: "978-1-0001", titulo: "TypeScript en la practica", autor: { nombre: "Clara Montes", pais: "Espana" }, tema: "typescript", nivel: "intermedio", paginas: 380, disponibles: 3, calificacion: 4.7 },
  { isbn: "978-1-0002", titulo: "APIs con Node", autor: { nombre: "Raul Peña", pais: "Mexico" }, tema: "backend", nivel: "intermedio", paginas: 320, disponibles: 0, calificacion: 4.4 },
  { isbn: "978-1-0003", titulo: "SQL sin miedo", autor: { nombre: "Lucia Varela", pais: "Argentina" }, tema: "bases-de-datos", nivel: "inicial", paginas: 260, disponibles: 5, calificacion: 4.6 },
  { isbn: "978-1-0004", titulo: "Docker a fondo", autor: { nombre: "Raul Peña", pais: "Mexico" }, tema: "devops", nivel: "avanzado", paginas: 410, disponibles: 1, calificacion: 4.1 },
  { isbn: "978-1-0005", titulo: "Patrones de arquitectura", autor: { nombre: "Omar Silva", pais: "Chile" }, tema: "arquitectura", nivel: "avanzado", paginas: 520, disponibles: 2, calificacion: 4.8 },
  { isbn: "", titulo: "Sin ISBN", autor: { nombre: "Anonimo", pais: "Peru" }, tema: "backend", nivel: "inicial", paginas: 100, disponibles: 1, calificacion: 3 },
  { isbn: "978-1-0007", titulo: "Dato roto", autor: { nombre: "Anonimo", pais: "Peru" }, tema: "devops", nivel: "inicial", paginas: -20, disponibles: 1, calificacion: 7 },
];

const validos = biblioteca.filter(esLibroValido);

function imprimir(titulo: string, libros: readonly Libro[]): void {
  console.log(`=== ${titulo} ===`);
  if (libros.length === 0) {
    console.log("Sin resultados");
    return;
  }
  libros.forEach((libro) =>
    console.log(`${libro.titulo} - ${libro.autor.nombre} | ${libro.tema} | ${libro.nivel} | nota ${libro.calificacion} | copias ${libro.disponibles}`),
  );
}

imprimir("Mejor calificados", ordenarPorCalificacion(validos));
imprimir("Disponibles de nivel avanzado", buscar(validos, { nivel: "avanzado", soloDisponibles: true }));
imprimir("Busqueda de 'raul'", buscar(validos, { texto: "raul" }));
console.log(`Paginas por tema: ${JSON.stringify(paginasPorTema(validos))}`);
console.log(`Descartados por datos invalidos: ${biblioteca.length - validos.length}`);
imprimir("Caso limite, tema sin libros disponibles (backend)", buscar(validos, { tema: "backend", soloDisponibles: true }));
