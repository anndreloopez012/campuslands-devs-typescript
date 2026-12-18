export {};

// 28. Mercado de skins
// Tematica: videojuegos shooters

type Rareza = "comun" | "rara" | "epica" | "legendaria";
type TipoArma = "rifle" | "pistola" | "francotirador" | "escopeta";
type Oferta =
  | { readonly tipo: "venta"; readonly precio: number }
  | { readonly tipo: "subasta"; readonly pujaActual: number; readonly pujas: number };

interface Skin {
  readonly id: number;
  readonly nombre: string;
  readonly arma: TipoArma;
  readonly rareza: Rareza;
  readonly vendedor: string;
  readonly oferta: Oferta;
}

const PRECIO_MINIMO: Readonly<Record<Rareza, number>> = { comun: 1, rara: 5, epica: 20, legendaria: 80 };
const COMISION_MERCADO = 0.05;

function valorActual(skin: Skin): number {
  return skin.oferta.tipo === "venta" ? skin.oferta.precio : skin.oferta.pujaActual;
}

// Regla de negocio: ninguna skin puede ofrecerse por debajo del minimo de su rareza
function esSkinValida(skin: Skin): boolean {
  return skin.nombre.trim() !== "" && skin.vendedor.trim() !== "" && valorActual(skin) >= PRECIO_MINIMO[skin.rareza];
}

function describirOferta(oferta: Oferta): string {
  switch (oferta.tipo) {
    case "venta":
      return `precio fijo $${oferta.precio}`;
    case "subasta":
      return `subasta en $${oferta.pujaActual} (${oferta.pujas} pujas)`;
  }
}

function gananciaVendedor(skin: Skin): number {
  return Math.round(valorActual(skin) * (1 - COMISION_MERCADO) * 100) / 100;
}

function agruparPorRareza(skins: readonly Skin[]): Record<Rareza, Skin[]> {
  const grupos: Record<Rareza, Skin[]> = { comun: [], rara: [], epica: [], legendaria: [] };
  skins.forEach((skin) => grupos[skin.rareza].push(skin));
  return grupos;
}

function valorPorVendedor(skins: readonly Skin[]): Map<string, number> {
  const totales = new Map<string, number>();
  skins.forEach((skin) => totales.set(skin.vendedor, (totales.get(skin.vendedor) ?? 0) + valorActual(skin)));
  return totales;
}

function armasConOfertas(skins: readonly Skin[]): Set<TipoArma> {
  return new Set(skins.map((skin) => skin.arma));
}

const mercado: readonly Skin[] = [
  { id: 1, nombre: "Dragon Lore Neon", arma: "francotirador", rareza: "legendaria", vendedor: "Kira", oferta: { tipo: "subasta", pujaActual: 540, pujas: 14 } },
  { id: 2, nombre: "Camuflaje Urbano", arma: "rifle", rareza: "comun", vendedor: "Tano", oferta: { tipo: "venta", precio: 2.5 } },
  { id: 3, nombre: "Hielo Seco", arma: "pistola", rareza: "epica", vendedor: "Kira", oferta: { tipo: "venta", precio: 45 } },
  { id: 4, nombre: "Ceniza", arma: "escopeta", rareza: "rara", vendedor: "Lola", oferta: { tipo: "subasta", pujaActual: 11, pujas: 3 } },
  { id: 5, nombre: "Oro Falso", arma: "rifle", rareza: "legendaria", vendedor: "Tano", oferta: { tipo: "venta", precio: 20 } },
  { id: 6, nombre: "", arma: "pistola", rareza: "comun", vendedor: "Lola", oferta: { tipo: "venta", precio: 3 } },
];

const validas = mercado.filter(esSkinValida);
const orden: readonly Rareza[] = ["legendaria", "epica", "rara", "comun"];
const grupos = agruparPorRareza(validas);

console.log("=== Mercado de skins por rareza ===");
orden.forEach((rareza) => {
  grupos[rareza].forEach((skin) => {
    console.log(`[${rareza}] ${skin.nombre} (${skin.arma}) de ${skin.vendedor}: ${describirOferta(skin.oferta)} -> vendedor recibe $${gananciaVendedor(skin)}`);
  });
});
console.log("=== Valor ofertado por vendedor ===");
valorPorVendedor(validas).forEach((total, vendedor) => console.log(`${vendedor}: $${total}`));
console.log(`Armas con ofertas: ${[...armasConOfertas(validas)].join(", ")}`);
console.log(`Descartadas por datos invalidos o precio bajo el minimo: ${mercado.length - validas.length}`);
console.log(`Caso limite, mercado vacio: ${valorPorVendedor([]).size} vendedores`);
