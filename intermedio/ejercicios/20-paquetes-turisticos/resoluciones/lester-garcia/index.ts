export {};

// 20. Comparador de turismo
// Tematica: turismo

type Clima = "tropical" | "templado" | "frio" | "desierto";

interface Hotel {
  readonly nombre: string;
  readonly estrellas: number;
  readonly nochesIncluidas: number;
}

interface PaqueteTuristico {
  readonly id: number;
  readonly destino: string;
  readonly pais: string;
  readonly clima: Clima;
  readonly precioUsd: number;
  readonly hotel: Hotel;
  readonly actividades: readonly string[];
  readonly valoracion: number;
}

interface ComparacionPaquete {
  readonly destino: string;
  readonly precioPorNoche: number;
  readonly puntaje: number;
}

interface Preferencias {
  readonly presupuestoMaximoUsd: number;
  readonly climas: readonly Clima[];
  readonly estrellasMinimas: number;
}

function esPaqueteValido(paquete: PaqueteTuristico): boolean {
  return (
    paquete.destino.trim() !== "" &&
    paquete.precioUsd > 0 &&
    paquete.hotel.nochesIncluidas > 0 &&
    paquete.hotel.estrellas >= 1 &&
    paquete.hotel.estrellas <= 5 &&
    paquete.valoracion >= 0 &&
    paquete.valoracion <= 10
  );
}

function cumplePreferencias(paquete: PaqueteTuristico, preferencias: Preferencias): boolean {
  return (
    paquete.precioUsd <= preferencias.presupuestoMaximoUsd &&
    preferencias.climas.includes(paquete.clima) &&
    paquete.hotel.estrellas >= preferencias.estrellasMinimas
  );
}

function precioPorNoche(paquete: PaqueteTuristico): number {
  return Math.round(paquete.precioUsd / paquete.hotel.nochesIncluidas);
}

// Puntaje: valoracion, estrellas y actividades suman; el precio por noche resta
function calcularPuntaje(paquete: PaqueteTuristico): number {
  const puntaje =
    paquete.valoracion * 10 + paquete.hotel.estrellas * 4 + paquete.actividades.length * 2 - precioPorNoche(paquete) / 20;
  return Math.round(puntaje * 10) / 10;
}

function comparar(paquetes: readonly PaqueteTuristico[]): ComparacionPaquete[] {
  return paquetes
    .map((paquete) => ({ destino: paquete.destino, precioPorNoche: precioPorNoche(paquete), puntaje: calcularPuntaje(paquete) }))
    .sort((a, b) => b.puntaje - a.puntaje || a.destino.localeCompare(b.destino));
}

const paquetes: readonly PaqueteTuristico[] = [
  { id: 1, destino: "Cartagena", pais: "Colombia", clima: "tropical", precioUsd: 780, hotel: { nombre: "Bahia Real", estrellas: 4, nochesIncluidas: 4 }, actividades: ["ciudad amurallada", "islas del Rosario", "gastronomia"], valoracion: 8.7 },
  { id: 2, destino: "Cancun", pais: "Mexico", clima: "tropical", precioUsd: 1150, hotel: { nombre: "Palmas Resort", estrellas: 5, nochesIncluidas: 5 }, actividades: ["snorkel", "Chichen Itza", "cenotes", "spa"], valoracion: 9.1 },
  { id: 3, destino: "Bariloche", pais: "Argentina", clima: "frio", precioUsd: 920, hotel: { nombre: "Lago Azul", estrellas: 4, nochesIncluidas: 5 }, actividades: ["ski", "trekking", "chocolate"], valoracion: 8.9 },
  { id: 4, destino: "San Pedro de Atacama", pais: "Chile", clima: "desierto", precioUsd: 640, hotel: { nombre: "Salar Lodge", estrellas: 3, nochesIncluidas: 3 }, actividades: ["geiseres", "observacion de estrellas"], valoracion: 8.4 },
  { id: 5, destino: "Sin destino", pais: "Nadie", clima: "templado", precioUsd: 500, hotel: { nombre: "Fantasma", estrellas: 3, nochesIncluidas: 0 }, actividades: [], valoracion: 5 },
  { id: 6, destino: "Dato roto", pais: "Nadie", clima: "templado", precioUsd: -10, hotel: { nombre: "Roto", estrellas: 9, nochesIncluidas: 2 }, actividades: [], valoracion: 12 },
];

const validos = paquetes.filter(esPaqueteValido);
const preferencias: Preferencias = { presupuestoMaximoUsd: 1000, climas: ["tropical", "frio"], estrellasMinimas: 4 };
const elegibles = validos.filter((paquete) => cumplePreferencias(paquete, preferencias));

console.log("=== Comparador de paquetes elegibles ===");
comparar(elegibles).forEach((comparacion, indice) => {
  console.log(`${indice + 1}. ${comparacion.destino} | USD ${comparacion.precioPorNoche}/noche | puntaje ${comparacion.puntaje}`);
});

const mejor = comparar(validos)[0];
console.log(mejor ? `Mejor puntaje general: ${mejor.destino} (${mejor.puntaje})` : "Sin paquetes");
console.log(`Paquetes descartados por datos invalidos: ${paquetes.length - validos.length}`);
const estricto = validos.filter((paquete) => cumplePreferencias(paquete, { ...preferencias, presupuestoMaximoUsd: 100 }));
console.log(`Caso limite, presupuesto de USD 100: ${estricto.length} paquetes`);
