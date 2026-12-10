// Ejercicio 6: Funciones tipadas
// Contexto: Sistema de puntuacion deportiva

const PUNTOS_VICTORIA = 3;
const PUNTOS_EMPATE = 1;

type Equipo = {
  nombre: string;
  victorias: number;
  empates: number;
  bonusOfensivo: number;
};

function puntosPorResultados(victorias: number, empates: number): number {
  return victorias * PUNTOS_VICTORIA + empates * PUNTOS_EMPATE;
}

function calcularPuntajeTotal(equipo: Equipo): number {
  return puntosPorResultados(equipo.victorias, equipo.empates) + equipo.bonusOfensivo;
}

// Retorna undefined si la lista esta vacia
function obtenerLider(equipos: Equipo[]): Equipo | undefined {
  return equipos.reduce<Equipo | undefined>(
    (lider, actual) =>
      lider === undefined || calcularPuntajeTotal(actual) > calcularPuntajeTotal(lider) ? actual : lider,
    undefined,
  );
}

const equipos: Equipo[] = [
  { nombre: "Halcones", victorias: 6, empates: 2, bonusOfensivo: 3 },
  { nombre: "Titanes", victorias: 5, empates: 5, bonusOfensivo: 4 },
  { nombre: "Rayos", victorias: 4, empates: 1, bonusOfensivo: 1 },
];

console.log("=== Tabla de puntajes ===");
equipos.forEach((equipo) => console.log(`${equipo.nombre}: ${calcularPuntajeTotal(equipo)} puntos`));

const lider = obtenerLider(equipos);
console.log(lider ? `Lider: ${lider.nombre} con ${calcularPuntajeTotal(lider)} puntos` : "No hay equipos registrados");
console.log(obtenerLider([]) === undefined ? "Lista vacia: sin lider" : "Error inesperado");
