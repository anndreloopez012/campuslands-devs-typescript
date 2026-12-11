export {};

// 03. Builder de personaje RPG
// Tematica: videojuegos RPG

type ClaseRPG = "guerrero" | "mago" | "arquero" | "clerigo";
type AtributoNombre = "fuerza" | "destreza" | "inteligencia" | "vitalidad";

type Atributos = Readonly<Record<AtributoNombre, number>>;

interface Build {
  readonly nombre: string;
  readonly clase: ClaseRPG;
  readonly nivel: number;
  readonly atributos: Atributos;
}

interface ResultadoBuild {
  readonly nombre: string;
  readonly clase: ClaseRPG;
  readonly puntosGastados: number;
  readonly poder: number;
  readonly vidaMaxima: number;
}

const PUNTOS_BASE = 20;
const PUNTOS_POR_NIVEL = 5;

// Atributo que potencia el poder de cada clase
const ATRIBUTO_PRINCIPAL: Readonly<Record<ClaseRPG, AtributoNombre>> = {
  guerrero: "fuerza",
  mago: "inteligencia",
  arquero: "destreza",
  clerigo: "vitalidad",
};

function puntosDisponibles(nivel: number): number {
  return PUNTOS_BASE + nivel * PUNTOS_POR_NIVEL;
}

function sumarAtributos(atributos: Atributos): number {
  return Object.values(atributos).reduce((total, valor) => total + valor, 0);
}

function validarBuild(build: Build): string[] {
  const errores: string[] = [];
  if (build.nombre.trim() === "") errores.push("el nombre esta vacio");
  if (!Number.isInteger(build.nivel) || build.nivel < 1) errores.push("el nivel debe ser un entero mayor o igual a 1");
  if (Object.values(build.atributos).some((valor) => valor < 0)) errores.push("hay atributos negativos");
  if (sumarAtributos(build.atributos) > puntosDisponibles(build.nivel)) errores.push("gasta mas puntos de los disponibles");
  return errores;
}

function calcularResultado(build: Build): ResultadoBuild {
  const principal = build.atributos[ATRIBUTO_PRINCIPAL[build.clase]];
  return {
    nombre: build.nombre,
    clase: build.clase,
    puntosGastados: sumarAtributos(build.atributos),
    poder: principal * 2 + build.nivel * 5,
    vidaMaxima: 50 + build.atributos.vitalidad * 10 + build.nivel * 8,
  };
}

function rankingPorPoder(resultados: readonly ResultadoBuild[]): ResultadoBuild[] {
  return [...resultados].sort((a, b) => b.poder - a.poder || a.nombre.localeCompare(b.nombre));
}

const builds: readonly Build[] = [
  { nombre: "Thorin", clase: "guerrero", nivel: 8, atributos: { fuerza: 22, destreza: 8, inteligencia: 2, vitalidad: 18 } },
  { nombre: "Elara", clase: "mago", nivel: 8, atributos: { fuerza: 2, destreza: 6, inteligencia: 30, vitalidad: 10 } },
  { nombre: "Fenn", clase: "arquero", nivel: 6, atributos: { fuerza: 5, destreza: 20, inteligencia: 6, vitalidad: 9 } },
  { nombre: "Abusivo", clase: "mago", nivel: 1, atributos: { fuerza: 0, destreza: 0, inteligencia: 40, vitalidad: 0 } },
  { nombre: "", clase: "clerigo", nivel: 0, atributos: { fuerza: 1, destreza: 1, inteligencia: 1, vitalidad: -2 } },
];

const aprobadas: ResultadoBuild[] = [];

console.log("=== Validacion de builds ===");
builds.forEach((build) => {
  const errores = validarBuild(build);
  if (errores.length === 0) {
    aprobadas.push(calcularResultado(build));
    console.log(`OK    ${build.nombre} (${build.clase})`);
  } else {
    console.log(`ERROR ${build.nombre || "(sin nombre)"}: ${errores.join("; ")}`);
  }
});

console.log("=== Ranking por poder ===");
rankingPorPoder(aprobadas).forEach((resultado, indice) => {
  console.log(
    `${indice + 1}. ${resultado.nombre} (${resultado.clase}) poder ${resultado.poder} | vida ${resultado.vidaMaxima} | puntos ${resultado.puntosGastados}`,
  );
});
