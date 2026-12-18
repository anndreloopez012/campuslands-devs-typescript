export {};

// 29. Sistema de loot RPG
// Tematica: videojuegos battle royale

type Rareza = "comun" | "poco-comun" | "raro" | "epico" | "legendario";
type ZonaLoot = "ciudad" | "militar" | "bosque" | "costa";

interface ItemLoot {
  readonly id: string;
  readonly nombre: string;
  readonly rareza: Rareza;
  readonly valor: number;
}

interface Cofre {
  readonly id: number;
  readonly zona: ZonaLoot;
  readonly items: readonly ItemLoot[];
}

const PESO_RAREZA: Readonly<Record<Rareza, number>> = { comun: 1, "poco-comun": 2, raro: 5, epico: 12, legendario: 30 };
// Cada zona limita la rareza maxima que puede contener un cofre
const RAREZA_MAXIMA: Readonly<Record<ZonaLoot, number>> = { bosque: 2, costa: 5, ciudad: 12, militar: 30 };
const CAPACIDAD_COFRE = 5;

function esCofreValido(cofre: Cofre): boolean {
  const idsUnicos = new Set(cofre.items.map((item) => item.id));
  return cofre.items.length > 0 && cofre.items.length <= CAPACIDAD_COFRE && idsUnicos.size === cofre.items.length && cofre.items.every((item) => item.valor > 0);
}

function violacionesDeZona(cofre: Cofre): ItemLoot[] {
  return cofre.items.filter((item) => PESO_RAREZA[item.rareza] > RAREZA_MAXIMA[cofre.zona]);
}

function puntajeCofre(cofre: Cofre): number {
  return cofre.items.reduce((total, item) => total + item.valor * PESO_RAREZA[item.rareza], 0);
}

function distribucionPorRareza(cofres: readonly Cofre[]): Record<Rareza, number> {
  const conteo: Record<Rareza, number> = { comun: 0, "poco-comun": 0, raro: 0, epico: 0, legendario: 0 };
  cofres.forEach((cofre) =>
    cofre.items.forEach((item) => {
      conteo[item.rareza] += 1;
    }),
  );
  return conteo;
}

function puntajePorZona(cofres: readonly Cofre[]): Map<ZonaLoot, number> {
  const totales = new Map<ZonaLoot, number>();
  cofres.forEach((cofre) => totales.set(cofre.zona, (totales.get(cofre.zona) ?? 0) + puntajeCofre(cofre)));
  return totales;
}

function itemsUnicos(cofres: readonly Cofre[]): Set<string> {
  return new Set(cofres.flatMap((cofre) => cofre.items.map((item) => item.nombre)));
}

const item = (id: string, nombre: string, rareza: Rareza, valor: number): ItemLoot => ({ id, nombre, rareza, valor });

const cofres: readonly Cofre[] = [
  { id: 1, zona: "militar", items: [item("a1", "Rifle de asalto", "epico", 40), item("a2", "Chaleco pesado", "raro", 25), item("a3", "Municion 5.56", "comun", 5)] },
  { id: 2, zona: "ciudad", items: [item("b1", "Botiquin", "poco-comun", 15), item("b2", "Subfusil", "raro", 30)] },
  { id: 3, zona: "bosque", items: [item("c1", "Venda", "comun", 3), item("c2", "Hacha", "poco-comun", 10), item("c3", "Rifle dorado", "legendario", 120)] },
  { id: 4, zona: "costa", items: [item("d1", "Bengala", "comun", 4), item("d2", "Bote inflable", "raro", 20)] },
  { id: 5, zona: "ciudad", items: [] },
  { id: 6, zona: "militar", items: [item("e1", "Duplicado", "comun", 1), item("e1", "Duplicado", "comun", 1)] },
];

const validos = cofres.filter(esCofreValido);

console.log("=== Revision de cofres ===");
validos.forEach((cofre) => {
  const violaciones = violacionesDeZona(cofre);
  const estado = violaciones.length === 0 ? "reglas de zona OK" : `viola la zona con: ${violaciones.map((i) => i.nombre).join(", ")}`;
  console.log(`Cofre #${cofre.id} (${cofre.zona}) puntaje ${puntajeCofre(cofre)} - ${estado}`);
});
console.log(`Distribucion por rareza: ${JSON.stringify(distribucionPorRareza(validos))}`);
const conformes = validos.filter((cofre) => violacionesDeZona(cofre).length === 0);
console.log("=== Puntaje por zona (solo cofres que cumplen las reglas de zona) ===");
puntajePorZona(conformes).forEach((total, zona) => console.log(`${zona}: ${total}`));
console.log(`Items distintos encontrados: ${itemsUnicos(validos).size}`);
console.log(`Cofres descartados por datos invalidos: ${cofres.length - validos.length}`);
console.log(`Caso limite, sin cofres: ${puntajePorZona([]).size} zonas`);
