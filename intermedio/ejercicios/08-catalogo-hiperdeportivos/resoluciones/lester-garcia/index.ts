export {};

// 08. Catalogo de hiperdeportivos
// Tematica: autos, autos de lujo y vehiculos hiperdeportivos

type Combustion = "gasolina" | "hibrido" | "electrico";

interface Hiperdeportivo {
  readonly id: number;
  readonly marca: string;
  readonly modelo: string;
  readonly anio: number;
  readonly caballosFuerza: number;
  readonly aceleracion0a100: number;
  readonly velocidadMaximaKmh: number;
  readonly precioUsd: number;
  readonly combustion: Combustion;
}

type CriterioRanking = "potencia" | "aceleracion" | "velocidad" | "relacionPrecioPotencia";

const ANIO_MINIMO = 1990;

function esAutoValido(auto: Hiperdeportivo): boolean {
  return (
    auto.marca.trim() !== "" &&
    auto.modelo.trim() !== "" &&
    auto.anio >= ANIO_MINIMO &&
    auto.caballosFuerza > 0 &&
    auto.aceleracion0a100 > 0 &&
    auto.velocidadMaximaKmh > 0 &&
    auto.precioUsd > 0
  );
}

function usdPorCaballo(auto: Hiperdeportivo): number {
  return Math.round(auto.precioUsd / auto.caballosFuerza);
}

function nombreCompleto(auto: Hiperdeportivo): string {
  return `${auto.marca} ${auto.modelo} (${auto.anio})`;
}

function ordenarPor(autos: readonly Hiperdeportivo[], criterio: CriterioRanking): Hiperdeportivo[] {
  const copia = [...autos];
  switch (criterio) {
    case "potencia":
      return copia.sort((a, b) => b.caballosFuerza - a.caballosFuerza);
    case "aceleracion":
      return copia.sort((a, b) => a.aceleracion0a100 - b.aceleracion0a100);
    case "velocidad":
      return copia.sort((a, b) => b.velocidadMaximaKmh - a.velocidadMaximaKmh);
    case "relacionPrecioPotencia":
      return copia.sort((a, b) => usdPorCaballo(a) - usdPorCaballo(b));
  }
}

function filtrarPorPresupuesto(autos: readonly Hiperdeportivo[], maximoUsd: number): Hiperdeportivo[] {
  return autos.filter((auto) => auto.precioUsd <= maximoUsd);
}

function top(autos: readonly Hiperdeportivo[], cantidad: number): Hiperdeportivo[] {
  return autos.slice(0, Math.max(cantidad, 0));
}

const catalogo: readonly Hiperdeportivo[] = [
  { id: 1, marca: "Bugatti", modelo: "Chiron Super Sport", anio: 2022, caballosFuerza: 1578, aceleracion0a100: 2.4, velocidadMaximaKmh: 440, precioUsd: 3900000, combustion: "gasolina" },
  { id: 2, marca: "Rimac", modelo: "Nevera", anio: 2023, caballosFuerza: 1914, aceleracion0a100: 1.85, velocidadMaximaKmh: 412, precioUsd: 2400000, combustion: "electrico" },
  { id: 3, marca: "Koenigsegg", modelo: "Jesko", anio: 2022, caballosFuerza: 1600, aceleracion0a100: 2.5, velocidadMaximaKmh: 480, precioUsd: 3000000, combustion: "gasolina" },
  { id: 4, marca: "Ferrari", modelo: "SF90 Stradale", anio: 2021, caballosFuerza: 986, aceleracion0a100: 2.5, velocidadMaximaKmh: 340, precioUsd: 625000, combustion: "hibrido" },
  { id: 5, marca: "McLaren", modelo: "P1", anio: 2015, caballosFuerza: 903, aceleracion0a100: 2.8, velocidadMaximaKmh: 350, precioUsd: 1150000, combustion: "hibrido" },
  { id: 6, marca: "", modelo: "Prototipo", anio: 2020, caballosFuerza: 700, aceleracion0a100: 3, velocidadMaximaKmh: 300, precioUsd: 500000, combustion: "gasolina" },
  { id: 7, marca: "Dato", modelo: "Roto", anio: 1980, caballosFuerza: 500, aceleracion0a100: 4, velocidadMaximaKmh: 280, precioUsd: 90000, combustion: "gasolina" },
];

const validos = catalogo.filter(esAutoValido);
const criterios: readonly CriterioRanking[] = ["potencia", "aceleracion", "velocidad", "relacionPrecioPotencia"];

console.log("=== Catalogo de hiperdeportivos ===");
criterios.forEach((criterio) => {
  const ganador = top(ordenarPor(validos, criterio), 1)[0];
  console.log(`Mejor en ${criterio}: ${ganador ? nombreCompleto(ganador) : "sin datos"}`);
});

console.log("=== Top 3 por potencia ===");
top(ordenarPor(validos, "potencia"), 3).forEach((auto, indice) => {
  console.log(`${indice + 1}. ${nombreCompleto(auto)} - ${auto.caballosFuerza} CV (${auto.combustion})`);
});

const accesibles = filtrarPorPresupuesto(validos, 1000000);
console.log(`Hasta USD 1.000.000: ${accesibles.map(nombreCompleto).join(", ")}`);
console.log(`Descartados por datos invalidos: ${catalogo.length - validos.length}`);
console.log(`Caso limite, presupuesto de USD 1.000: ${filtrarPorPresupuesto(validos, 1000).length} autos`);
