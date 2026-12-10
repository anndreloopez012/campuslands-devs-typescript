// Ejercicio 4: Interfaces
// Contexto: Personajes RPG

interface PersonajeRPG {
  id: number;
  nombre: string;
  clase: string;
  nivel: number;
  puntosVida: number;
  // Opcional: no todos los personajes tienen mascota
  mascota?: string;
}

const personajes: PersonajeRPG[] = [
  { id: 1, nombre: "Lyra", clase: "Maga", nivel: 8, puntosVida: 90 },
  { id: 2, nombre: "Roth", clase: "Guerrero", nivel: 11, puntosVida: 145, mascota: "Lobo gris" },
  { id: 3, nombre: "Sena", clase: "Arquera", nivel: 14, puntosVida: 110, mascota: "Halcon" },
  { id: 4, nombre: "Doran", clase: "Clerigo", nivel: 5, puntosVida: 80 },
];

const NIVEL_MISION_DIFICIL = 10;

function describir(personaje: PersonajeRPG): string {
  const mascota = personaje.mascota ?? "sin mascota";
  return `${personaje.nombre} (${personaje.clase}) nivel ${personaje.nivel}, ${personaje.puntosVida} PV, ${mascota}`;
}

function listosParaMisionDificil(lista: PersonajeRPG[]): PersonajeRPG[] {
  return lista.filter((personaje) => personaje.nivel >= NIVEL_MISION_DIFICIL);
}

console.log("=== Personajes registrados ===");
personajes.forEach((personaje) => console.log(describir(personaje)));

console.log(`=== Listos para mision dificil (nivel >= ${NIVEL_MISION_DIFICIL}) ===`);
listosParaMisionDificil(personajes).forEach((personaje) => console.log(describir(personaje)));
