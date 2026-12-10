// Ejercicio 9: Enums
// Contexto: Generos musicales

enum GeneroMusical {
  Rock = "rock",
  Pop = "pop",
  Reggaeton = "reggaeton",
  Jazz = "jazz",
  Electronica = "electronica",
  Salsa = "salsa",
}

interface Cancion {
  titulo: string;
  artista: string;
  genero: GeneroMusical;
  duracionSegundos: number;
}

const playlist: Cancion[] = [
  { titulo: "Cielo de Neon", artista: "Atlas", genero: GeneroMusical.Electronica, duracionSegundos: 214 },
  { titulo: "Ruta 66", artista: "Los Faros", genero: GeneroMusical.Rock, duracionSegundos: 242 },
  { titulo: "Noche Larga", artista: "Mia Lobos", genero: GeneroMusical.Pop, duracionSegundos: 198 },
  { titulo: "Pista Libre", artista: "Dani K", genero: GeneroMusical.Reggaeton, duracionSegundos: 187 },
  { titulo: "Madrugada", artista: "Trio Azul", genero: GeneroMusical.Jazz, duracionSegundos: 305 },
  { titulo: "Pulso Digital", artista: "Atlas", genero: GeneroMusical.Electronica, duracionSegundos: 226 },
];

function filtrarPorGenero(canciones: Cancion[], genero: GeneroMusical): Cancion[] {
  return canciones.filter((cancion) => cancion.genero === genero);
}

function formatearDuracion(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  const resto = String(segundos % 60).padStart(2, "0");
  return `${minutos}:${resto}`;
}

const generoElegido = GeneroMusical.Electronica;
const filtradas = filtrarPorGenero(playlist, generoElegido);

console.log(`=== Playlist de ${generoElegido} (${filtradas.length} canciones) ===`);
filtradas.forEach((cancion) =>
  console.log(`${cancion.titulo} - ${cancion.artista} [${formatearDuracion(cancion.duracionSegundos)}]`),
);

const sinResultados = filtrarPorGenero(playlist, GeneroMusical.Salsa);
console.log(sinResultados.length === 0 ? "Salsa: sin canciones en la playlist" : "Salsa: hay canciones");
