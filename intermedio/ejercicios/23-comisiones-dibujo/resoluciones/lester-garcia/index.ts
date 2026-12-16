export {};

// 23. Comisiones de dibujo
// Tematica: videojuegos RPG

type TipoArte = "retrato" | "cuerpo-completo" | "escena" | "token";
type EstadoComision = "solicitada" | "en-proceso" | "revision" | "entregada" | "rechazada";
type ModoUso = "personal" | "comercial";

interface Comision {
  readonly id: number;
  readonly cliente: string;
  readonly personaje: string;
  readonly tipo: TipoArte;
  readonly uso: ModoUso;
  readonly estado: EstadoComision;
  readonly extras: ReadonlySet<string>;
}

const PRECIO_BASE: Readonly<Record<TipoArte, number>> = { token: 15, retrato: 40, "cuerpo-completo": 85, escena: 160 };
const RECARGO_COMERCIAL = 0.5;
const PRECIO_EXTRA = 12;
const EXTRAS_PERMITIDOS: ReadonlySet<string> = new Set(["fondo", "variante-de-color", "expresion-extra", "armadura-detallada"]);

// Transiciones permitidas entre estados
const SIGUIENTE: Readonly<Record<EstadoComision, readonly EstadoComision[]>> = {
  solicitada: ["en-proceso", "rechazada"],
  "en-proceso": ["revision"],
  revision: ["en-proceso", "entregada"],
  entregada: [],
  rechazada: [],
};

function esComisionValida(comision: Comision): boolean {
  const extrasValidos = [...comision.extras].every((extra) => EXTRAS_PERMITIDOS.has(extra));
  return comision.cliente.trim() !== "" && comision.personaje.trim() !== "" && extrasValidos;
}

function calcularPrecio(comision: Comision): number {
  const base = PRECIO_BASE[comision.tipo] + comision.extras.size * PRECIO_EXTRA;
  const recargo = comision.uso === "comercial" ? base * RECARGO_COMERCIAL : 0;
  return Math.round((base + recargo) * 100) / 100;
}

function puedeCambiarA(actual: EstadoComision, nuevo: EstadoComision): boolean {
  return SIGUIENTE[actual].includes(nuevo);
}

function ingresosPorEstado(comisiones: readonly Comision[]): Map<EstadoComision, number> {
  const totales = new Map<EstadoComision, number>();
  comisiones.forEach((comision) => totales.set(comision.estado, (totales.get(comision.estado) ?? 0) + calcularPrecio(comision)));
  return totales;
}

function clientesRecurrentes(comisiones: readonly Comision[]): Set<string> {
  const vistos = new Set<string>();
  const recurrentes = new Set<string>();
  comisiones.forEach((comision) => {
    if (vistos.has(comision.cliente)) recurrentes.add(comision.cliente);
    vistos.add(comision.cliente);
  });
  return recurrentes;
}

const comisiones: readonly Comision[] = [
  { id: 1, cliente: "Gremio Alba", personaje: "Maga Selene", tipo: "cuerpo-completo", uso: "comercial", estado: "en-proceso", extras: new Set(["fondo", "armadura-detallada"]) },
  { id: 2, cliente: "Tomas", personaje: "Enano Brogar", tipo: "retrato", uso: "personal", estado: "revision", extras: new Set(["expresion-extra"]) },
  { id: 3, cliente: "Gremio Alba", personaje: "Arquera Fenn", tipo: "token", uso: "comercial", estado: "entregada", extras: new Set() },
  { id: 4, cliente: "Lia", personaje: "Paladin Orso", tipo: "escena", uso: "personal", estado: "solicitada", extras: new Set(["fondo", "variante-de-color"]) },
  { id: 5, cliente: "Pablo", personaje: "Bardo Lyro", tipo: "retrato", uso: "personal", estado: "rechazada", extras: new Set() },
  { id: 6, cliente: "Dato roto", personaje: "Hechicero X", tipo: "token", uso: "personal", estado: "solicitada", extras: new Set(["animacion"]) },
  { id: 7, cliente: "", personaje: "Sin cliente", tipo: "token", uso: "personal", estado: "solicitada", extras: new Set() },
];

const validas = comisiones.filter(esComisionValida);

console.log("=== Comisiones ===");
validas.forEach((comision) => {
  console.log(`#${comision.id} ${comision.personaje} (${comision.tipo}, ${comision.uso}) ${comision.estado} - USD ${calcularPrecio(comision)}`);
});
console.log("=== Ingresos por estado ===");
ingresosPorEstado(validas).forEach((total, estado) => console.log(`${estado}: USD ${total}`));
console.log(`Clientes recurrentes: ${[...clientesRecurrentes(validas)].join(", ") || "ninguno"}`);
console.log(`Revision -> entregada permitido: ${puedeCambiarA("revision", "entregada")}`);
console.log(`Entregada -> en-proceso permitido: ${puedeCambiarA("entregada", "en-proceso")}`);
console.log(`Descartadas por datos invalidos: ${comisiones.length - validas.length}`);
console.log(`Caso limite, sin comisiones: ${ingresosPorEstado([]).size} estados con ingresos`);
