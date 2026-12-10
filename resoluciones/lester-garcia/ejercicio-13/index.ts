import destinos from "./datos.json" with { type: "json" };
import { filtrarPorPresupuesto, formatearDestino } from "./utilidades";

// Ejercicio 13: Modulos
// Contexto: Aplicacion de viajes

const PRESUPUESTO_MAXIMO_USD = 600;

console.log(`=== Destinos con presupuesto de hasta USD ${PRESUPUESTO_MAXIMO_USD} ===`);
const disponibles = filtrarPorPresupuesto(destinos, PRESUPUESTO_MAXIMO_USD);
disponibles.forEach((destino) => console.log(formatearDestino(destino)));

const economicos = filtrarPorPresupuesto(destinos, 100);
console.log(economicos.length === 0 ? "Con USD 100 no hay destinos disponibles" : "Hay destinos economicos");
