export {};

// 42. Outfit segun clima
// Tematica: ropa

type Condicion = "soleado" | "nublado" | "lluvia" | "nieve" | "viento";
type ZonaCuerpo = "torso" | "piernas" | "calzado" | "accesorio";

interface Prenda {
  readonly nombre: string;
  readonly zona: ZonaCuerpo;
  readonly abrigo: number;
  readonly impermeable: boolean;
  readonly temperaturaMinima: number;
}

interface Pronostico {
  readonly fecha: string;
  readonly temperaturaC: number;
  readonly condicion: Condicion;
}

interface Outfit {
  readonly fecha: string;
  readonly prendas: readonly Prenda[];
  readonly abrigoTotal: number;
}

const ZONAS: readonly ZonaCuerpo[] = ["torso", "piernas", "calzado", "accesorio"];

function esPronosticoValido(pronostico: Pronostico): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(pronostico.fecha) && pronostico.temperaturaC >= -60 && pronostico.temperaturaC <= 60;
}

// Abrigo objetivo: mientras mas frio, mas puntos de abrigo necesarios
function abrigoNecesario(temperaturaC: number): number {
  if (temperaturaC >= 25) return 2;
  if (temperaturaC >= 15) return 5;
  if (temperaturaC >= 5) return 8;
  return 12;
}

function requiereImpermeable(condicion: Condicion): boolean {
  return condicion === "lluvia" || condicion === "nieve";
}

class Guardarropa {
  private readonly prendas: Prenda[] = [];

  agregar(prenda: Prenda): boolean {
    const duplicada = this.prendas.some((existente) => existente.nombre === prenda.nombre);
    if (duplicada || prenda.nombre.trim() === "" || prenda.abrigo < 0) return false;
    this.prendas.push(prenda);
    return true;
  }

  private candidatas(zona: ZonaCuerpo, pronostico: Pronostico): Prenda[] {
    return this.prendas.filter(
      (prenda) =>
        prenda.zona === zona &&
        pronostico.temperaturaC >= prenda.temperaturaMinima &&
        (!requiereImpermeable(pronostico.condicion) || prenda.impermeable || zona === "accesorio" || zona === "piernas"),
    );
  }

  // Por cada zona elige la prenda cuyo abrigo se acerque mas al reparto del objetivo
  armarOutfit(pronostico: Pronostico): Outfit | undefined {
    if (!esPronosticoValido(pronostico)) return undefined;
    const objetivoPorZona = abrigoNecesario(pronostico.temperaturaC) / ZONAS.length;
    const elegidas = ZONAS.flatMap((zona) => {
      const mejor = this.candidatas(zona, pronostico).sort(
        (a, b) => Math.abs(a.abrigo - objetivoPorZona) - Math.abs(b.abrigo - objetivoPorZona) || a.nombre.localeCompare(b.nombre),
      )[0];
      return mejor ? [mejor] : [];
    });
    return { fecha: pronostico.fecha, prendas: elegidas, abrigoTotal: elegidas.reduce((total, prenda) => total + prenda.abrigo, 0) };
  }

  zonasSinCobertura(outfit: Outfit): ZonaCuerpo[] {
    return ZONAS.filter((zona) => !outfit.prendas.some((prenda) => prenda.zona === zona));
  }
}

const guardarropa = new Guardarropa();
const prendas: readonly Prenda[] = [
  { nombre: "Camiseta de algodon", zona: "torso", abrigo: 1, impermeable: false, temperaturaMinima: 18 },
  { nombre: "Sudadera", zona: "torso", abrigo: 3, impermeable: false, temperaturaMinima: 8 },
  { nombre: "Parka impermeable", zona: "torso", abrigo: 6, impermeable: true, temperaturaMinima: -30 },
  { nombre: "Short", zona: "piernas", abrigo: 0.5, impermeable: false, temperaturaMinima: 24 },
  { nombre: "Jeans", zona: "piernas", abrigo: 2, impermeable: false, temperaturaMinima: 5 },
  { nombre: "Pantalon termico", zona: "piernas", abrigo: 4, impermeable: true, temperaturaMinima: -30 },
  { nombre: "Sandalias", zona: "calzado", abrigo: 0.5, impermeable: false, temperaturaMinima: 22 },
  { nombre: "Zapatillas", zona: "calzado", abrigo: 1.5, impermeable: false, temperaturaMinima: 5 },
  { nombre: "Botas de nieve", zona: "calzado", abrigo: 4, impermeable: true, temperaturaMinima: -30 },
  { nombre: "Gorra", zona: "accesorio", abrigo: 0.5, impermeable: false, temperaturaMinima: 15 },
  { nombre: "Gorro y bufanda", zona: "accesorio", abrigo: 2.5, impermeable: false, temperaturaMinima: -30 },
  { nombre: "Gorra", zona: "accesorio", abrigo: 9, impermeable: false, temperaturaMinima: -30 },
  { nombre: "", zona: "torso", abrigo: 1, impermeable: false, temperaturaMinima: 0 },
];
const rechazadas = prendas.filter((prenda) => !guardarropa.agregar(prenda)).length;

const semana: readonly Pronostico[] = [
  { fecha: "2026-12-21", temperaturaC: 31, condicion: "soleado" },
  { fecha: "2026-12-22", temperaturaC: 17, condicion: "nublado" },
  { fecha: "2026-12-23", temperaturaC: 9, condicion: "lluvia" },
  { fecha: "2026-12-24", temperaturaC: -8, condicion: "nieve" },
  { fecha: "2026-12-25", temperaturaC: 400, condicion: "viento" },
  { fecha: "25/12/2026", temperaturaC: 20, condicion: "soleado" },
];

console.log("=== Outfit por dia ===");
const outfits: Outfit[] = [];
semana.forEach((pronostico) => {
  const outfit = guardarropa.armarOutfit(pronostico);
  if (!outfit) {
    console.log(`${pronostico.fecha}: pronostico invalido, no se arma outfit`);
    return;
  }
  outfits.push(outfit);
  console.log(`${outfit.fecha} (${pronostico.temperaturaC} C, ${pronostico.condicion}): ${outfit.prendas.map((prenda) => prenda.nombre).join(" + ")} | abrigo ${outfit.abrigoTotal}`);
  const faltan = guardarropa.zonasSinCobertura(outfit);
  if (faltan.length > 0) console.log(`   Sin prenda adecuada para: ${faltan.join(", ")}`);
});

const usos = new Map<string, number>();
outfits.flatMap((outfit) => outfit.prendas).forEach((prenda) => usos.set(prenda.nombre, (usos.get(prenda.nombre) ?? 0) + 1));
console.log(`Prendas mas usadas: ${[...usos].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([nombre, veces]) => `${nombre} (${veces})`).join(", ")}`);
console.log(`Prendas rechazadas al cargar el guardarropa: ${rechazadas}`);
console.log(`Caso limite, guardarropa vacio: ${new Guardarropa().armarOutfit(semana[0] as Pronostico)?.prendas.length} prendas`);
