export {};

// 14. Catalogo de peliculas de miedo
// Tematica: peliculas

type Subgenero = "slasher" | "sobrenatural" | "psicologico" | "found-footage" | "zombis";

interface Director {
  readonly nombre: string;
  readonly nacionalidad: string;
}

interface PeliculaTerror {
  readonly id: number;
  readonly titulo: string;
  readonly anio: number;
  readonly director: Director;
  readonly subgenero: Subgenero;
  readonly calificacion: number;
  readonly nivelSusto: number;
}

interface FiltrosCatalogo {
  readonly subgenero?: Subgenero;
  readonly calificacionMinima?: number;
  readonly nivelSustoMinimo?: number;
}

const ANIO_MINIMO = 1900;
const ANIO_ACTUAL = 2026;

function esPeliculaValida(pelicula: PeliculaTerror): boolean {
  return (
    pelicula.titulo.trim() !== "" &&
    pelicula.director.nombre.trim() !== "" &&
    pelicula.anio >= ANIO_MINIMO &&
    pelicula.anio <= ANIO_ACTUAL &&
    pelicula.calificacion >= 0 &&
    pelicula.calificacion <= 10 &&
    pelicula.nivelSusto >= 1 &&
    pelicula.nivelSusto <= 5
  );
}

function filtrar(peliculas: readonly PeliculaTerror[], filtros: FiltrosCatalogo): PeliculaTerror[] {
  return peliculas.filter(
    (pelicula) =>
      (filtros.subgenero === undefined || pelicula.subgenero === filtros.subgenero) &&
      pelicula.calificacion >= (filtros.calificacionMinima ?? 0) &&
      pelicula.nivelSusto >= (filtros.nivelSustoMinimo ?? 1),
  );
}

// Ordena por calificacion y luego por nivel de susto, ambos de mayor a menor
function ordenarCatalogo(peliculas: readonly PeliculaTerror[]): PeliculaTerror[] {
  return [...peliculas].sort(
    (a, b) => b.calificacion - a.calificacion || b.nivelSusto - a.nivelSusto || a.titulo.localeCompare(b.titulo),
  );
}

function promedioPorSubgenero(peliculas: readonly PeliculaTerror[]): Record<string, number> {
  const acumulado = peliculas.reduce<Record<string, { suma: number; cantidad: number }>>((grupos, pelicula) => {
    const grupo = grupos[pelicula.subgenero] ?? { suma: 0, cantidad: 0 };
    grupos[pelicula.subgenero] = { suma: grupo.suma + pelicula.calificacion, cantidad: grupo.cantidad + 1 };
    return grupos;
  }, {});
  const promedios: Record<string, number> = {};
  Object.entries(acumulado).forEach(([subgenero, { suma, cantidad }]) => {
    promedios[subgenero] = Math.round((suma / cantidad) * 100) / 100;
  });
  return promedios;
}

const catalogo: readonly PeliculaTerror[] = [
  { id: 1, titulo: "La casa del eco", anio: 2018, director: { nombre: "Elena Ibarra", nacionalidad: "Espana" }, subgenero: "sobrenatural", calificacion: 8.2, nivelSusto: 5 },
  { id: 2, titulo: "Noche de cuchillos", anio: 1998, director: { nombre: "Marcus Hale", nacionalidad: "Estados Unidos" }, subgenero: "slasher", calificacion: 6.9, nivelSusto: 4 },
  { id: 3, titulo: "Cinta 47", anio: 2011, director: { nombre: "Yuki Sato", nacionalidad: "Japon" }, subgenero: "found-footage", calificacion: 7.4, nivelSusto: 4 },
  { id: 4, titulo: "El paciente", anio: 2020, director: { nombre: "Elena Ibarra", nacionalidad: "Espana" }, subgenero: "psicologico", calificacion: 8.6, nivelSusto: 3 },
  { id: 5, titulo: "Marea muerta", anio: 2015, director: { nombre: "Joao Costa", nacionalidad: "Brasil" }, subgenero: "zombis", calificacion: 7.1, nivelSusto: 2 },
  { id: 6, titulo: "Futura", anio: 2090, director: { nombre: "Anonimo", nacionalidad: "Chile" }, subgenero: "zombis", calificacion: 9, nivelSusto: 5 },
  { id: 7, titulo: "Sin nota", anio: 2005, director: { nombre: "Dato Roto", nacionalidad: "Peru" }, subgenero: "slasher", calificacion: 14, nivelSusto: 3 },
];

const validas = catalogo.filter(esPeliculaValida);

console.log("=== Catalogo de terror (ordenado) ===");
ordenarCatalogo(validas).forEach((pelicula, indice) => {
  console.log(
    `${indice + 1}. ${pelicula.titulo} (${pelicula.anio}) dir. ${pelicula.director.nombre} | ${pelicula.subgenero} | nota ${pelicula.calificacion} | susto ${pelicula.nivelSusto}/5`,
  );
});

const intensas = filtrar(validas, { calificacionMinima: 7.5, nivelSustoMinimo: 4 });
console.log(`Muy buenas y muy aterradoras: ${intensas.map((pelicula) => pelicula.titulo).join(", ")}`);
console.log(`Promedio por subgenero: ${JSON.stringify(promedioPorSubgenero(validas))}`);
console.log(`Descartadas por datos invalidos: ${catalogo.length - validas.length}`);
console.log(`Caso limite, ninguna cumple (zombis con susto 5): ${filtrar(validas, { subgenero: "zombis", nivelSustoMinimo: 5 }).length} peliculas`);
