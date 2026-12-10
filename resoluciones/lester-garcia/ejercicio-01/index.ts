// Ejercicio 1: Introduccion a TypeScript
// Contexto: Videojuegos Shooter

const nombreJugador: string = "Vortex";
const armaPrincipal: string = "Fusil de asalto M4";
const municionDisponible: number = 120;
const tieneEscudoActivo: boolean = true;

// Reto extra
const mapaActual: string = "Ciudad en ruinas";
const modoDeJuego: string = "Equipos 5v5";

const estadoEscudo: string = tieneEscudoActivo ? "activo" : "inactivo";

console.log("=== Resumen del jugador ===");
console.log(`Jugador: ${nombreJugador}`);
console.log(`Arma principal: ${armaPrincipal}`);
console.log(`Municion disponible: ${municionDisponible}`);
console.log(`Escudo: ${estadoEscudo}`);
console.log(`Mapa: ${mapaActual}`);
console.log(`Modo de juego: ${modoDeJuego}`);
