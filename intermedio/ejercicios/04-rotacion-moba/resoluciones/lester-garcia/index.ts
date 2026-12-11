export {};

// 04. Rotacion de heroes MOBA
// Tematica: videojuegos MOBA

type Rol = "tanque" | "asesino" | "mago" | "soporte" | "tirador";

interface Heroe {
  readonly id: number;
  readonly nombre: string;
  readonly rol: Rol;
  readonly partidas: number;
  readonly victorias: number;
  readonly gratuito: boolean;
}

interface EstadisticaHeroe {
  readonly nombre: string;
  readonly rol: Rol;
  readonly tasaVictoria: number;
}

const MINIMO_PARTIDAS = 20;
const TAMANO_ROTACION = 4;

function esHeroeValido(heroe: Heroe): boolean {
  return heroe.nombre.trim() !== "" && heroe.partidas >= 0 && heroe.victorias >= 0 && heroe.victorias <= heroe.partidas;
}

function calcularTasaVictoria(heroe: Heroe): number {
  if (heroe.partidas === 0) return 0;
  return Math.round((heroe.victorias / heroe.partidas) * 1000) / 10;
}

function aEstadistica(heroe: Heroe): EstadisticaHeroe {
  return { nombre: heroe.nombre, rol: heroe.rol, tasaVictoria: calcularTasaVictoria(heroe) };
}

// Solo cuentan los heroes con muestra suficiente; ordena sin mutar la entrada
function rankingPorTasa(heroes: readonly Heroe[]): EstadisticaHeroe[] {
  return heroes
    .filter((heroe) => heroe.partidas >= MINIMO_PARTIDAS)
    .map(aEstadistica)
    .sort((a, b) => b.tasaVictoria - a.tasaVictoria || a.nombre.localeCompare(b.nombre));
}

// Rotacion semanal: un heroe por rol, el mejor de cada uno, hasta completar el cupo
function armarRotacion(ranking: readonly EstadisticaHeroe[], cupo: number): EstadisticaHeroe[] {
  const rolesUsados = new Set<Rol>();
  const rotacion: EstadisticaHeroe[] = [];
  for (const heroe of ranking) {
    if (rotacion.length === cupo) break;
    if (!rolesUsados.has(heroe.rol)) {
      rolesUsados.add(heroe.rol);
      rotacion.push(heroe);
    }
  }
  return rotacion;
}

const catalogo: readonly Heroe[] = [
  { id: 1, nombre: "Bastion", rol: "tanque", partidas: 80, victorias: 46, gratuito: true },
  { id: 2, nombre: "Grom", rol: "tanque", partidas: 60, victorias: 38, gratuito: false },
  { id: 3, nombre: "Sombra", rol: "asesino", partidas: 100, victorias: 55, gratuito: true },
  { id: 4, nombre: "Aurora", rol: "soporte", partidas: 70, victorias: 41, gratuito: false },
  { id: 5, nombre: "Pyra", rol: "mago", partidas: 90, victorias: 47, gratuito: true },
  { id: 6, nombre: "Hawk", rol: "tirador", partidas: 25, victorias: 19, gratuito: true },
  { id: 7, nombre: "Novato", rol: "mago", partidas: 5, victorias: 5, gratuito: false },
  { id: 8, nombre: "Roto", rol: "asesino", partidas: 10, victorias: 12, gratuito: false },
];

const validos = catalogo.filter(esHeroeValido);
const ranking = rankingPorTasa(validos);
const rotacion = armarRotacion(ranking, TAMANO_ROTACION);

console.log("=== Ranking de heroes (minimo " + MINIMO_PARTIDAS + " partidas) ===");
ranking.forEach((heroe, indice) => console.log(`${indice + 1}. ${heroe.nombre} (${heroe.rol}) ${heroe.tasaVictoria}%`));

console.log("=== Rotacion semanal ===");
rotacion.forEach((heroe) => console.log(`- ${heroe.nombre} [${heroe.rol}] ${heroe.tasaVictoria}%`));

console.log(`Gratuitos validos: ${validos.filter((heroe) => heroe.gratuito).length}`);
console.log(`Descartados por datos invalidos: ${catalogo.length - validos.length}`);
console.log(`Caso limite, ranking vacio produce rotacion de ${armarRotacion([], TAMANO_ROTACION).length} heroes`);
