export {};

// 69. Reservas de cine DOM
// Tematica: peliculas

type EstadoAsiento = "libre" | "ocupado" | "seleccionado";
type Fase = "eligiendo" | "pagando" | "confirmado";

interface Estado {
  readonly fase: Fase;
  readonly filas: number;
  readonly columnas: number;
  readonly ocupados: ReadonlySet<string>;
  readonly seleccion: readonly string[];
  readonly aviso?: string;
  readonly total?: number;
}

type Accion =
  | { readonly tipo: "alternar"; readonly asiento: string }
  | { readonly tipo: "pagar" }
  | { readonly tipo: "confirmar"; readonly tarjetaValida: boolean }
  | { readonly tipo: "volver" }
  | { readonly tipo: "cancelar-seleccion" };

const MAXIMO_ASIENTOS = 4;
const PRECIO_BASE_USD = 7;
const PRECIO_PREMIUM_USD = 10;

function valido(estado: Estado, asiento: string): boolean {
  const coincidencia = /^([A-Z])(\d{1,2})$/.exec(asiento);
  if (!coincidencia) return false;
  const fila = (coincidencia[1] as string).charCodeAt(0) - 65;
  const columna = Number(coincidencia[2]);
  return fila >= 0 && fila < estado.filas && columna >= 1 && columna <= estado.columnas;
}

function estadoAsiento(estado: Estado, asiento: string): EstadoAsiento {
  if (estado.ocupados.has(asiento)) return "ocupado";
  return estado.seleccion.includes(asiento) ? "seleccionado" : "libre";
}

function precio(estado: Estado, asiento: string): number {
  // Las filas de la segunda mitad de la sala son premium
  return asiento.charCodeAt(0) - 65 >= Math.floor(estado.filas / 2) ? PRECIO_PREMIUM_USD : PRECIO_BASE_USD;
}

// Regla de interfaz: no se deja un asiento vacio aislado en el medio de una seleccion de la misma fila
function dejaHuecoAislado(estado: Estado, seleccion: readonly string[]): boolean {
  return seleccion.some((asiento) => {
    const fila = asiento.charAt(0);
    const columna = Number(asiento.slice(1));
    const libre = (c: number): boolean => c >= 1 && c <= estado.columnas && estadoAsiento({ ...estado, seleccion }, `${fila}${c}`) === "libre";
    return libre(columna + 1) && !libre(columna + 2) && columna + 2 <= estado.columnas && seleccion.includes(`${fila}${columna + 2}`);
  });
}

function reductor(estado: Estado, accion: Accion): Estado {
  const base: Estado = { ...estado, aviso: undefined };
  const aviso = (mensaje: string): Estado => ({ ...estado, aviso: mensaje });
  switch (accion.tipo) {
    case "alternar": {
      if (estado.fase !== "eligiendo") return aviso(`no se puede elegir asientos en fase ${estado.fase}`);
      if (!valido(estado, accion.asiento)) return aviso(`el asiento ${accion.asiento} no existe`);
      if (estado.ocupados.has(accion.asiento)) return aviso(`el asiento ${accion.asiento} esta ocupado`);
      if (estado.seleccion.includes(accion.asiento)) return { ...base, seleccion: estado.seleccion.filter((asiento) => asiento !== accion.asiento) };
      if (estado.seleccion.length >= MAXIMO_ASIENTOS) return aviso(`maximo ${MAXIMO_ASIENTOS} asientos por compra`);
      const seleccion = [...estado.seleccion, accion.asiento].sort();
      return dejaHuecoAislado(estado, seleccion) ? aviso("no dejes un asiento suelto entre dos de tu seleccion") : { ...base, seleccion };
    }
    case "pagar":
      if (estado.fase !== "eligiendo") return aviso(`no se puede pagar en fase ${estado.fase}`);
      if (estado.seleccion.length === 0) return aviso("elige al menos un asiento");
      return { ...base, fase: "pagando", total: estado.seleccion.reduce((suma, asiento) => suma + precio(estado, asiento), 0) };
    case "confirmar":
      if (estado.fase !== "pagando") return aviso("no hay un pago pendiente");
      if (!accion.tarjetaValida) return aviso("el pago fue rechazado, puedes volver e intentar de nuevo");
      return { ...base, fase: "confirmado", ocupados: new Set([...estado.ocupados, ...estado.seleccion]) };
    case "volver":
      return estado.fase === "pagando" ? { ...base, fase: "eligiendo", total: undefined } : aviso("solo se vuelve desde el pago");
    case "cancelar-seleccion":
      return estado.fase === "eligiendo" ? { ...base, seleccion: [] } : aviso("la compra ya no se puede cancelar desde aqui");
  }
}

function renderizar(estado: Estado): string {
  const simbolo: Readonly<Record<EstadoAsiento, string>> = { libre: "[ ]", ocupado: "[X]", seleccionado: "[o]" };
  const filas = Array.from({ length: estado.filas }, (_, f) =>
    `${String.fromCharCode(65 + f)} ${Array.from({ length: estado.columnas }, (_, c) => simbolo[estadoAsiento(estado, `${String.fromCharCode(65 + f)}${c + 1}`)]).join("")}`,
  );
  return ["  " + Array.from({ length: estado.columnas }, (_, c) => ` ${c + 1} `).join(""), ...filas, "       PANTALLA"].join("\n");
}

let estado: Estado = { fase: "eligiendo", filas: 4, columnas: 6, ocupados: new Set(["A1", "B3", "B4", "C6"]), seleccion: [] };
const guion: ReadonlyArray<readonly [string, Accion]> = [
  ["pagar sin asientos", { tipo: "pagar" }],
  ["elegir B3 (ocupado)", { tipo: "alternar", asiento: "B3" }],
  ["elegir Z9 (inexistente)", { tipo: "alternar", asiento: "Z9" }],
  ["elegir C2", { tipo: "alternar", asiento: "C2" }],
  ["elegir C3", { tipo: "alternar", asiento: "C3" }],
  ["elegir C5 (deja un hueco en C4)", { tipo: "alternar", asiento: "C5" }],
  ["elegir D2", { tipo: "alternar", asiento: "D2" }],
  ["elegir D3", { tipo: "alternar", asiento: "D3" }],
  ["elegir D4 (quinto asiento)", { tipo: "alternar", asiento: "D4" }],
  ["quitar D3", { tipo: "alternar", asiento: "D3" }],
  ["pagar", { tipo: "pagar" }],
  ["elegir asiento durante el pago", { tipo: "alternar", asiento: "A5" }],
  ["confirmar con tarjeta rechazada", { tipo: "confirmar", tarjetaValida: false }],
  ["volver a elegir", { tipo: "volver" }],
  ["pagar de nuevo", { tipo: "pagar" }],
  ["confirmar con tarjeta valida", { tipo: "confirmar", tarjetaValida: true }],
  ["cancelar tras confirmar", { tipo: "cancelar-seleccion" }],
];

guion.forEach(([descripcion, accion]) => {
  estado = reductor(estado, accion);
  console.log(`> ${descripcion.padEnd(36)} fase: ${estado.fase}${estado.total !== undefined ? ` | total USD ${estado.total}` : ""}${estado.aviso ? `  [AVISO: ${estado.aviso}]` : ""}`);
});
console.log("=== Sala al final ===");
console.log(renderizar(estado));
console.log(`Asientos ocupados: ${estado.ocupados.size} de ${estado.filas * estado.columnas}`);
console.log(`Caso limite, sala sin ocupados ni seleccion: ${renderizar({ fase: "eligiendo", filas: 1, columnas: 3, ocupados: new Set(), seleccion: [] }).split("\n")[1]}`);
