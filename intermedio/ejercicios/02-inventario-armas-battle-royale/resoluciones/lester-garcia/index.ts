export {};

// 02. Inventario tactico battle royale
// Tematica: videojuegos battle royale

type CategoriaItem = "arma" | "curacion" | "escudo" | "municion";
type Rareza = "comun" | "raro" | "epico" | "legendario";

interface ItemInventario {
  readonly id: string;
  readonly nombre: string;
  readonly categoria: CategoriaItem;
  readonly rareza: Rareza;
  readonly peso: number;
  readonly cantidad: number;
}

interface ResumenInventario {
  readonly pesoTotal: number;
  readonly capacidadLibre: number;
  readonly puntajeTactico: number;
  readonly excedeCapacidad: boolean;
}

const CAPACIDAD_MAXIMA = 40;

const VALOR_RAREZA: Readonly<Record<Rareza, number>> = {
  comun: 1,
  raro: 3,
  epico: 6,
  legendario: 10,
};

function esItemValido(item: ItemInventario): boolean {
  return item.nombre.trim() !== "" && item.peso > 0 && Number.isInteger(item.cantidad) && item.cantidad > 0;
}

function pesoDelItem(item: ItemInventario): number {
  return item.peso * item.cantidad;
}

function calcularPesoTotal(items: readonly ItemInventario[]): number {
  return items.reduce((total, item) => total + pesoDelItem(item), 0);
}

function calcularPuntajeTactico(items: readonly ItemInventario[]): number {
  return items.reduce((total, item) => total + VALOR_RAREZA[item.rareza] * item.cantidad, 0);
}

function resumirInventario(items: readonly ItemInventario[]): ResumenInventario {
  const pesoTotal = calcularPesoTotal(items);
  return {
    pesoTotal,
    capacidadLibre: Math.max(CAPACIDAD_MAXIMA - pesoTotal, 0),
    puntajeTactico: calcularPuntajeTactico(items),
    excedeCapacidad: pesoTotal > CAPACIDAD_MAXIMA,
  };
}

// Ranking de items por valor tactico total, de mayor a menor
function rankingPorValor(items: readonly ItemInventario[]): ItemInventario[] {
  return [...items].sort(
    (a, b) => VALOR_RAREZA[b.rareza] * b.cantidad - VALOR_RAREZA[a.rareza] * a.cantidad || a.nombre.localeCompare(b.nombre),
  );
}

function agruparPorCategoria(items: readonly ItemInventario[]): Record<CategoriaItem, number> {
  const conteo: Record<CategoriaItem, number> = { arma: 0, curacion: 0, escudo: 0, municion: 0 };
  items.forEach((item) => {
    conteo[item.categoria] += item.cantidad;
  });
  return conteo;
}

const mochila: readonly ItemInventario[] = [
  { id: "A-1", nombre: "Rifle de francotirador", categoria: "arma", rareza: "legendario", peso: 9, cantidad: 1 },
  { id: "A-2", nombre: "Subfusil compacto", categoria: "arma", rareza: "raro", peso: 5, cantidad: 1 },
  { id: "M-1", nombre: "Cargador 7.62", categoria: "municion", rareza: "comun", peso: 0.5, cantidad: 8 },
  { id: "C-1", nombre: "Botiquin grande", categoria: "curacion", rareza: "epico", peso: 3, cantidad: 2 },
  { id: "E-1", nombre: "Chaleco nivel 3", categoria: "escudo", rareza: "epico", peso: 6, cantidad: 1 },
  { id: "X-0", nombre: "", categoria: "arma", rareza: "comun", peso: 2, cantidad: 1 },
  { id: "X-1", nombre: "Granada rota", categoria: "arma", rareza: "comun", peso: 1, cantidad: 0 },
];

const itemsValidos = mochila.filter(esItemValido);
const resumen = resumirInventario(itemsValidos);

console.log("=== Inventario tactico ===");
rankingPorValor(itemsValidos).forEach((item, indice) => {
  console.log(`${indice + 1}. ${item.nombre} x${item.cantidad} (${item.rareza}) - ${pesoDelItem(item)} kg`);
});
console.log(`Peso total: ${resumen.pesoTotal} / ${CAPACIDAD_MAXIMA} kg | libre: ${resumen.capacidadLibre} kg`);
console.log(`Puntaje tactico: ${resumen.puntajeTactico}`);
console.log(`Por categoria: ${JSON.stringify(agruparPorCategoria(itemsValidos))}`);
console.log(`Items descartados por datos invalidos: ${mochila.length - itemsValidos.length}`);

const sobrecarga = resumirInventario([
  { id: "B-1", nombre: "Caja de municion", categoria: "municion", rareza: "comun", peso: 25, cantidad: 2 },
]);
console.log(`Caso limite, exceso de peso: ${sobrecarga.excedeCapacidad ? "si" : "no"} (libre ${sobrecarga.capacidadLibre} kg)`);
