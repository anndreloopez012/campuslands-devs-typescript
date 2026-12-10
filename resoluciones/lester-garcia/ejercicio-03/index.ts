// Ejercicio 3: Arrays y Tuplas
// Contexto: Equipos de futbol

const jugadores: string[] = ["Mateo", "Santiago", "Diego", "Camilo", "Andres"];
const dorsales: number[] = [1, 4, 7, 9, 10];
const golesPorJugador: number[] = [0, 1, 2, 1, 3];

// Marcador: [golesLocal, golesVisitante]
const marcador: [number, number] = [7, 5];

function sumar(valores: number[]): number {
  return valores.reduce((total, valor) => total + valor, 0);
}

jugadores.push("Julian");
dorsales.push(11);
golesPorJugador.push(0);

const plantilla: string[] = jugadores.map((nombre, indice) => `#${dorsales[indice]} ${nombre}`);
const totalGoles: number = sumar(golesPorJugador);

console.log("=== Plantilla ===");
console.log(plantilla.join(", "));
console.log(`Marcador: Local ${marcador[0]} - ${marcador[1]} Visitante`);
console.log(`Total de goles de la plantilla: ${totalGoles}`);
console.log(`Goles del marcador local: ${marcador[0]}`);
