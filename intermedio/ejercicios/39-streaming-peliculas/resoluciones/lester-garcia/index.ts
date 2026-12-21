export {};

// 39. Recomendador de streaming
// Tematica: peliculas

type Genero = "accion" | "comedia" | "drama" | "ciencia-ficcion" | "terror" | "documental";
type Clasificacion = "todo-publico" | "+12" | "+16" | "+18";

interface Titulo {
  readonly id: number;
  readonly nombre: string;
  readonly genero: Genero;
  readonly anio: number;
  readonly clasificacion: Clasificacion;
  readonly calificacion: number;
}

interface Perfil {
  readonly nombre: string;
  readonly edad: number;
  readonly generosFavoritos: readonly Genero[];
  readonly vistos: ReadonlySet<number>;
}

interface Recomendacion {
  readonly titulo: Titulo;
  readonly puntaje: number;
}

const EDAD_MINIMA: Readonly<Record<Clasificacion, number>> = { "todo-publico": 0, "+12": 12, "+16": 16, "+18": 18 };

function esTituloValido(titulo: Titulo): boolean {
  return titulo.nombre.trim() !== "" && titulo.anio >= 1900 && titulo.calificacion >= 0 && titulo.calificacion <= 10;
}

function esGeneroFavorito(genero: Genero, perfil: Perfil): boolean {
  return perfil.generosFavoritos.includes(genero);
}

// Regla de negocio: se respeta la clasificacion por edad y no se repite lo ya visto
function esElegible(titulo: Titulo, perfil: Perfil): boolean {
  return perfil.edad >= EDAD_MINIMA[titulo.clasificacion] && !perfil.vistos.has(titulo.id);
}

function calcularPuntaje(titulo: Titulo, perfil: Perfil): number {
  const base = titulo.calificacion * 10;
  const bonusGenero = esGeneroFavorito(titulo.genero, perfil) ? 25 : 0;
  const bonusReciente = titulo.anio >= 2020 ? 5 : 0;
  return base + bonusGenero + bonusReciente;
}

class Recomendador {
  private readonly catalogo: readonly Titulo[];

  constructor(catalogo: readonly Titulo[]) {
    this.catalogo = catalogo.filter(esTituloValido);
  }

  recomendar(perfil: Perfil, cantidad: number): Recomendacion[] {
    if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error("La cantidad debe ser un entero positivo");
    return this.catalogo
      .filter((titulo) => esElegible(titulo, perfil))
      .map((titulo) => ({ titulo, puntaje: calcularPuntaje(titulo, perfil) }))
      .sort((a, b) => b.puntaje - a.puntaje || a.titulo.nombre.localeCompare(b.titulo.nombre))
      .slice(0, cantidad);
  }

  porGenero(): Map<Genero, number> {
    const conteo = new Map<Genero, number>();
    this.catalogo.forEach((titulo) => conteo.set(titulo.genero, (conteo.get(titulo.genero) ?? 0) + 1));
    return conteo;
  }
}

const catalogo: readonly Titulo[] = [
  { id: 1, nombre: "Orbita Final", genero: "ciencia-ficcion", anio: 2023, clasificacion: "+12", calificacion: 8.4 },
  { id: 2, nombre: "Risas en Casa", genero: "comedia", anio: 2019, clasificacion: "todo-publico", calificacion: 7.1 },
  { id: 3, nombre: "Noche Sin Luna", genero: "terror", anio: 2021, clasificacion: "+18", calificacion: 8.0 },
  { id: 4, nombre: "Ruta Cero", genero: "accion", anio: 2022, clasificacion: "+16", calificacion: 7.6 },
  { id: 5, nombre: "Oceanos Vivos", genero: "documental", anio: 2018, clasificacion: "todo-publico", calificacion: 8.8 },
  { id: 6, nombre: "El Ultimo Verano", genero: "drama", anio: 2020, clasificacion: "+12", calificacion: 8.2 },
  { id: 7, nombre: "Sin Nombre", genero: "drama", anio: 1850, clasificacion: "+12", calificacion: 9 },
  { id: 8, nombre: "Nota Imposible", genero: "accion", anio: 2022, clasificacion: "+12", calificacion: 14 },
];

const recomendador = new Recomendador(catalogo);
const perfiles: readonly Perfil[] = [
  { nombre: "Mia (14)", edad: 14, generosFavoritos: ["ciencia-ficcion", "comedia"], vistos: new Set([2]) },
  { nombre: "Tomas (30)", edad: 30, generosFavoritos: ["terror", "accion"], vistos: new Set() },
];

perfiles.forEach((perfil) => {
  console.log(`=== Recomendaciones para ${perfil.nombre} ===`);
  recomendador.recomendar(perfil, 3).forEach((recomendacion, indice) => {
    console.log(`${indice + 1}. ${recomendacion.titulo.nombre} (${recomendacion.titulo.genero}, ${recomendacion.titulo.clasificacion}) puntaje ${recomendacion.puntaje}`);
  });
});

console.log(`Titulos por genero: ${JSON.stringify(Object.fromEntries(recomendador.porGenero()))}`);
console.log(`Titulos descartados por datos invalidos: ${catalogo.length - [...recomendador.porGenero().values()].reduce((suma, valor) => suma + valor, 0)}`);

try {
  recomendador.recomendar(perfiles[0] as Perfil, 0);
} catch (error) {
  console.log(`Caso limite, error controlado: ${error instanceof Error ? error.message : "desconocido"}`);
}
