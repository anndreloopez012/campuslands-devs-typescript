export {};

// 30. Draft inteligente MOBA
// Tematica: videojuegos MOBA

type Rol = "tanque" | "asesino" | "mago" | "soporte" | "tirador";
type Equipo = "azul" | "rojo";
type Accion =
  | { readonly tipo: "ban"; readonly equipo: Equipo; readonly heroe: string }
  | { readonly tipo: "pick"; readonly equipo: Equipo; readonly heroe: string };

interface Heroe {
  readonly nombre: string;
  readonly rol: Rol;
  readonly tasaVictoria: number;
}

interface EstadoDraft {
  readonly baneados: ReadonlySet<string>;
  readonly picks: Readonly<Record<Equipo, readonly string[]>>;
  readonly errores: readonly string[];
}

const PICKS_POR_EQUIPO = 5;
const MAXIMO_POR_ROL = 2;

const catalogo: readonly Heroe[] = [
  { nombre: "Bastion", rol: "tanque", tasaVictoria: 52 },
  { nombre: "Grom", rol: "tanque", tasaVictoria: 49 },
  { nombre: "Sombra", rol: "asesino", tasaVictoria: 54 },
  { nombre: "Viper", rol: "asesino", tasaVictoria: 51 },
  { nombre: "Pyra", rol: "mago", tasaVictoria: 53 },
  { nombre: "Nimbus", rol: "mago", tasaVictoria: 50 },
  { nombre: "Aurora", rol: "soporte", tasaVictoria: 55 },
  { nombre: "Hawk", rol: "tirador", tasaVictoria: 56 },
  { nombre: "Lince", rol: "tirador", tasaVictoria: 48 },
];

const indice: ReadonlyMap<string, Heroe> = new Map(catalogo.map((heroe) => [heroe.nombre, heroe] as const));

function rolesDelEquipo(picks: readonly string[]): Map<Rol, number> {
  const conteo = new Map<Rol, number>();
  picks.forEach((nombre) => {
    const heroe = indice.get(nombre);
    if (heroe) conteo.set(heroe.rol, (conteo.get(heroe.rol) ?? 0) + 1);
  });
  return conteo;
}

// Reglas del draft: el heroe debe existir, no estar baneado ni elegido, y respetar los cupos del equipo
function validarAccion(estado: EstadoDraft, accion: Accion): string | undefined {
  const heroe = indice.get(accion.heroe);
  if (!heroe) return `${accion.heroe} no existe en el catalogo`;
  if (estado.baneados.has(accion.heroe)) return `${accion.heroe} esta baneado`;
  const elegidos = new Set([...estado.picks.azul, ...estado.picks.rojo]);
  if (elegidos.has(accion.heroe)) return `${accion.heroe} ya fue elegido`;
  if (accion.tipo === "pick") {
    if (estado.picks[accion.equipo].length >= PICKS_POR_EQUIPO) return `el equipo ${accion.equipo} ya tiene ${PICKS_POR_EQUIPO} picks`;
    if ((rolesDelEquipo(estado.picks[accion.equipo]).get(heroe.rol) ?? 0) >= MAXIMO_POR_ROL) {
      return `el equipo ${accion.equipo} ya tiene ${MAXIMO_POR_ROL} heroes de rol ${heroe.rol}`;
    }
  }
  return undefined;
}

function aplicarAccion(estado: EstadoDraft, accion: Accion): EstadoDraft {
  const error = validarAccion(estado, accion);
  if (error) return { ...estado, errores: [...estado.errores, error] };
  if (accion.tipo === "ban") return { ...estado, baneados: new Set([...estado.baneados, accion.heroe]) };
  return { ...estado, picks: { ...estado.picks, [accion.equipo]: [...estado.picks[accion.equipo], accion.heroe] } };
}

function sugerirPick(estado: EstadoDraft, equipo: Equipo): Heroe | undefined {
  return catalogo
    .filter((heroe) => validarAccion(estado, { tipo: "pick", equipo, heroe: heroe.nombre }) === undefined)
    .sort((a, b) => b.tasaVictoria - a.tasaVictoria || a.nombre.localeCompare(b.nombre))[0];
}

function tasaPromedio(picks: readonly string[]): number {
  if (picks.length === 0) return 0;
  const suma = picks.reduce((total, nombre) => total + (indice.get(nombre)?.tasaVictoria ?? 0), 0);
  return Math.round((suma / picks.length) * 10) / 10;
}

const acciones: readonly Accion[] = [
  { tipo: "ban", equipo: "azul", heroe: "Hawk" },
  { tipo: "ban", equipo: "rojo", heroe: "Sombra" },
  { tipo: "pick", equipo: "azul", heroe: "Bastion" },
  { tipo: "pick", equipo: "rojo", heroe: "Hawk" },
  { tipo: "pick", equipo: "rojo", heroe: "Grom" },
  { tipo: "pick", equipo: "azul", heroe: "Grom" },
  { tipo: "pick", equipo: "azul", heroe: "Bastion" },
  { tipo: "pick", equipo: "rojo", heroe: "Fantasma" },
  { tipo: "pick", equipo: "azul", heroe: "Aurora" },
];

const inicial: EstadoDraft = { baneados: new Set(), picks: { azul: [], rojo: [] }, errores: [] };
const final = acciones.reduce(aplicarAccion, inicial);

console.log("=== Resultado del draft ===");
console.log(`Baneados: ${[...final.baneados].join(", ")}`);
(["azul", "rojo"] as const).forEach((equipo) => {
  console.log(`Equipo ${equipo}: ${final.picks[equipo].join(", ")} | tasa promedio ${tasaPromedio(final.picks[equipo])}%`);
});
console.log("=== Acciones rechazadas ===");
final.errores.forEach((error) => console.log(`- ${error}`));
const sugerencia = sugerirPick(final, "rojo");
console.log(sugerencia ? `Sugerencia para el equipo rojo: ${sugerencia.nombre} (${sugerencia.rol}, ${sugerencia.tasaVictoria}%)` : "Sin sugerencias disponibles");
console.log(`Caso limite, draft sin acciones: ${[...inicial.baneados].length} baneos y ${tasaPromedio([])}% de tasa`);
