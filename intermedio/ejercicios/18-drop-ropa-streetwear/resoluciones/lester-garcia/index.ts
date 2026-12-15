export {};

// 18. Drop de ropa streetwear
// Tematica: ropa

type Talla = "XS" | "S" | "M" | "L" | "XL";
type Categoria = "hoodie" | "camiseta" | "pantalon" | "gorra" | "zapatillas";

interface VarianteStock {
  readonly talla: Talla;
  readonly unidades: number;
}

interface Prenda {
  readonly sku: string;
  readonly nombre: string;
  readonly categoria: Categoria;
  readonly precio: number;
  readonly edicionLimitada: boolean;
  readonly stock: readonly VarianteStock[];
}

interface PrendaDisponible {
  readonly sku: string;
  readonly nombre: string;
  readonly precioFinal: number;
  readonly unidadesTotales: number;
  readonly tallasDisponibles: readonly Talla[];
}

const RECARGO_EDICION_LIMITADA = 0.2;

function esPrendaValida(prenda: Prenda): boolean {
  const tallas = prenda.stock.map((variante) => variante.talla);
  const sinTallasRepetidas = new Set(tallas).size === tallas.length;
  const stockValido = prenda.stock.every((variante) => Number.isInteger(variante.unidades) && variante.unidades >= 0);
  return prenda.sku.trim() !== "" && prenda.nombre.trim() !== "" && prenda.precio > 0 && sinTallasRepetidas && stockValido;
}

function precioFinal(prenda: Prenda): number {
  const factor = prenda.edicionLimitada ? 1 + RECARGO_EDICION_LIMITADA : 1;
  return Math.round(prenda.precio * factor * 100) / 100;
}

function unidadesTotales(prenda: Prenda): number {
  return prenda.stock.reduce((total, variante) => total + variante.unidades, 0);
}

function aDisponible(prenda: Prenda): PrendaDisponible {
  return {
    sku: prenda.sku,
    nombre: prenda.nombre,
    precioFinal: precioFinal(prenda),
    unidadesTotales: unidadesTotales(prenda),
    tallasDisponibles: prenda.stock.filter((variante) => variante.unidades > 0).map((variante) => variante.talla),
  };
}

function filtrarPorTalla(prendas: readonly Prenda[], talla: Talla): Prenda[] {
  return prendas.filter((prenda) => prenda.stock.some((variante) => variante.talla === talla && variante.unidades > 0));
}

function valorDelInventario(prendas: readonly Prenda[]): number {
  return Math.round(prendas.reduce((total, prenda) => total + precioFinal(prenda) * unidadesTotales(prenda), 0) * 100) / 100;
}

function agotadas(prendas: readonly Prenda[]): Prenda[] {
  return prendas.filter((prenda) => unidadesTotales(prenda) === 0);
}

const drop: readonly Prenda[] = [
  { sku: "HD-001", nombre: "Hoodie Neon Alley", categoria: "hoodie", precio: 85, edicionLimitada: true, stock: [{ talla: "S", unidades: 4 }, { talla: "M", unidades: 6 }, { talla: "L", unidades: 0 }] },
  { sku: "TS-014", nombre: "Camiseta Concrete", categoria: "camiseta", precio: 35, edicionLimitada: false, stock: [{ talla: "M", unidades: 12 }, { talla: "L", unidades: 9 }, { talla: "XL", unidades: 3 }] },
  { sku: "PT-007", nombre: "Cargo Night Run", categoria: "pantalon", precio: 70, edicionLimitada: false, stock: [{ talla: "S", unidades: 0 }, { talla: "M", unidades: 0 }] },
  { sku: "ZP-100", nombre: "Zapatillas Vandal", categoria: "zapatillas", precio: 140, edicionLimitada: true, stock: [{ talla: "M", unidades: 2 }, { talla: "L", unidades: 1 }] },
  { sku: "", nombre: "Gorra sin sku", categoria: "gorra", precio: 25, edicionLimitada: false, stock: [{ talla: "M", unidades: 5 }] },
  { sku: "TS-099", nombre: "Dato roto", categoria: "camiseta", precio: 30, edicionLimitada: false, stock: [{ talla: "M", unidades: 5 }, { talla: "M", unidades: 2 }] },
];

const validas = drop.filter(esPrendaValida);
const enVenta = validas.filter((prenda) => unidadesTotales(prenda) > 0).map(aDisponible);

console.log("=== Drop disponible ===");
[...enVenta]
  .sort((a, b) => b.precioFinal - a.precioFinal)
  .forEach((prenda) => {
    console.log(`${prenda.sku} ${prenda.nombre} | $${prenda.precioFinal.toFixed(2)} | ${prenda.unidadesTotales} uds | tallas ${prenda.tallasDisponibles.join("/")}`);
  });

console.log(`Disponibles en talla M: ${filtrarPorTalla(validas, "M").map((prenda) => prenda.sku).join(", ")}`);
console.log(`Agotadas: ${agotadas(validas).map((prenda) => prenda.nombre).join(", ") || "ninguna"}`);
console.log(`Valor del inventario: $${valorDelInventario(validas).toFixed(2)}`);
console.log(`Descartadas por datos invalidos: ${drop.length - validas.length}`);
console.log(`Caso limite, talla XS: ${filtrarPorTalla(validas, "XS").length} prendas`);
