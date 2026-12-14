export {};

// 13. Curador de playlist
// Tematica: musica

type Genero = "rock" | "pop" | "electronica" | "jazz" | "reggaeton";

interface Artista {
  readonly nombre: string;
  readonly pais: string;
}

interface Cancion {
  readonly id: number;
  readonly titulo: string;
  readonly artista: Artista;
  readonly genero: Genero;
  readonly duracionSegundos: number;
  readonly reproducciones: number;
}

interface CriteriosPlaylist {
  readonly duracionMaximaSegundos: number;
  readonly generos: readonly Genero[];
  readonly maxPorArtista: number;
}

function esCancionValida(cancion: Cancion): boolean {
  return (
    cancion.titulo.trim() !== "" &&
    cancion.artista.nombre.trim() !== "" &&
    cancion.duracionSegundos > 0 &&
    cancion.reproducciones >= 0
  );
}

function duracionTotal(canciones: readonly Cancion[]): number {
  return canciones.reduce((total, cancion) => total + cancion.duracionSegundos, 0);
}

function formatearDuracion(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  return `${minutos}:${String(segundos % 60).padStart(2, "0")}`;
}

function contarPorArtista(canciones: readonly Cancion[]): Record<string, number> {
  return canciones.reduce<Record<string, number>>((conteo, cancion) => {
    conteo[cancion.artista.nombre] = (conteo[cancion.artista.nombre] ?? 0) + 1;
    return conteo;
  }, {});
}

// Elige las mas reproducidas, respetando generos, limite por artista y duracion maxima
function curarPlaylist(canciones: readonly Cancion[], criterios: CriteriosPlaylist): Cancion[] {
  const candidatas = canciones
    .filter((cancion) => criterios.generos.includes(cancion.genero))
    .sort((a, b) => b.reproducciones - a.reproducciones || a.titulo.localeCompare(b.titulo));

  const elegidas: Cancion[] = [];
  for (const cancion of candidatas) {
    const artistaRepetido = contarPorArtista(elegidas)[cancion.artista.nombre] ?? 0;
    const cabe = duracionTotal(elegidas) + cancion.duracionSegundos <= criterios.duracionMaximaSegundos;
    if (artistaRepetido < criterios.maxPorArtista && cabe) {
      elegidas.push(cancion);
    }
  }
  return elegidas;
}

const catalogo: readonly Cancion[] = [
  { id: 1, titulo: "Cielo de Neon", artista: { nombre: "Atlas", pais: "Chile" }, genero: "electronica", duracionSegundos: 214, reproducciones: 980000 },
  { id: 2, titulo: "Pulso Digital", artista: { nombre: "Atlas", pais: "Chile" }, genero: "electronica", duracionSegundos: 226, reproducciones: 720000 },
  { id: 3, titulo: "Noche Larga", artista: { nombre: "Mia Lobos", pais: "Mexico" }, genero: "pop", duracionSegundos: 198, reproducciones: 1500000 },
  { id: 4, titulo: "Ruta 66", artista: { nombre: "Los Faros", pais: "Argentina" }, genero: "rock", duracionSegundos: 242, reproducciones: 640000 },
  { id: 5, titulo: "Madrugada", artista: { nombre: "Trio Azul", pais: "Colombia" }, genero: "jazz", duracionSegundos: 305, reproducciones: 210000 },
  { id: 6, titulo: "Pista Libre", artista: { nombre: "Dani K", pais: "Puerto Rico" }, genero: "reggaeton", duracionSegundos: 187, reproducciones: 2100000 },
  { id: 7, titulo: "Sin duracion", artista: { nombre: "Roto", pais: "Peru" }, genero: "pop", duracionSegundos: 0, reproducciones: 10 },
  { id: 8, titulo: "", artista: { nombre: "Anonimo", pais: "Peru" }, genero: "rock", duracionSegundos: 180, reproducciones: 5 },
];

const validas = catalogo.filter(esCancionValida);
const criterios: CriteriosPlaylist = {
  duracionMaximaSegundos: 15 * 60,
  generos: ["electronica", "pop", "rock", "reggaeton"],
  maxPorArtista: 1,
};
const playlist = curarPlaylist(validas, criterios);

console.log("=== Playlist curada ===");
playlist.forEach((cancion, indice) => {
  console.log(
    `${indice + 1}. ${cancion.titulo} - ${cancion.artista.nombre} (${cancion.artista.pais}) [${cancion.genero}] ${formatearDuracion(cancion.duracionSegundos)}`,
  );
});
console.log(`Duracion total: ${formatearDuracion(duracionTotal(playlist))} de ${formatearDuracion(criterios.duracionMaximaSegundos)}`);
console.log(`Canciones descartadas por datos invalidos: ${catalogo.length - validas.length}`);
console.log(`Caso limite, limite de 1 minuto: ${curarPlaylist(validas, { ...criterios, duracionMaximaSegundos: 60 }).length} canciones`);
