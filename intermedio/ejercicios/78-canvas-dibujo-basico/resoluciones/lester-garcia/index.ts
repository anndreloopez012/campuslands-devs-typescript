export {};

// 78. Canvas de dibujo basico
// Tematica: dibujo

// --- Dominio -------------------------------------------------------------------
type Pixel = string;

interface Punto {
  readonly x: number;
  readonly y: number;
}

type Comando =
  | { readonly tipo: "punto"; readonly en: Punto; readonly pincel: Pixel }
  | { readonly tipo: "linea"; readonly desde: Punto; readonly hasta: Punto; readonly pincel: Pixel }
  | { readonly tipo: "rectangulo"; readonly esquina: Punto; readonly ancho: number; readonly alto: number; readonly pincel: Pixel; readonly relleno: boolean }
  | { readonly tipo: "rellenar"; readonly en: Punto; readonly pincel: Pixel }
  | { readonly tipo: "limpiar" };

class ErrorCanvas extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "FUERA_DE_LIMITES" | "PINCEL_INVALIDO" | "MEDIDAS_INVALIDAS" | "SIN_HISTORIAL" | "SNAPSHOT_INVALIDO",
  ) {
    super(mensaje);
    this.name = "ErrorCanvas";
  }
}

const VACIO: Pixel = ".";

// --- Capa grafica: funciones puras sobre una matriz ---------------------------
type Matriz = readonly (readonly Pixel[])[];

function crearMatriz(ancho: number, alto: number): Matriz {
  return Array.from({ length: alto }, () => Array.from({ length: ancho }, () => VACIO));
}

function dentro(matriz: Matriz, p: Punto): boolean {
  return Number.isInteger(p.x) && Number.isInteger(p.y) && p.y >= 0 && p.y < matriz.length && p.x >= 0 && p.x < (matriz[0]?.length ?? 0);
}

function poner(matriz: Matriz, p: Punto, pincel: Pixel): Matriz {
  return matriz.map((fila, y) => (y === p.y ? fila.map((pixel, x) => (x === p.x ? pincel : pixel)) : fila));
}

function puntosDeLinea(a: Punto, b: Punto): Punto[] {
  const pasos = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  if (pasos === 0) return [a];
  return Array.from({ length: pasos + 1 }, (_, i) => ({ x: Math.round(a.x + ((b.x - a.x) * i) / pasos), y: Math.round(a.y + ((b.y - a.y) * i) / pasos) }));
}

function rellenarZona(matriz: Matriz, inicio: Punto, pincel: Pixel): Matriz {
  const objetivo = matriz[inicio.y]?.[inicio.x];
  if (objetivo === undefined || objetivo === pincel) return matriz;
  let resultado = matriz;
  const pendientes: Punto[] = [inicio];
  while (pendientes.length > 0) {
    const actual = pendientes.pop();
    if (!actual || !dentro(resultado, actual) || resultado[actual.y]?.[actual.x] !== objetivo) continue;
    resultado = poner(resultado, actual, pincel);
    pendientes.push({ x: actual.x + 1, y: actual.y }, { x: actual.x - 1, y: actual.y }, { x: actual.x, y: actual.y + 1 }, { x: actual.x, y: actual.y - 1 });
  }
  return resultado;
}

function validarPincel(pincel: Pixel): void {
  if ([...pincel].length !== 1 || pincel === VACIO) throw new ErrorCanvas(`pincel invalido: "${pincel}"`, "PINCEL_INVALIDO");
}

function aplicar(matriz: Matriz, comando: Comando): Matriz {
  switch (comando.tipo) {
    case "punto":
      validarPincel(comando.pincel);
      if (!dentro(matriz, comando.en)) throw new ErrorCanvas(`el punto (${comando.en.x}, ${comando.en.y}) esta fuera del lienzo`, "FUERA_DE_LIMITES");
      return poner(matriz, comando.en, comando.pincel);
    case "linea": {
      validarPincel(comando.pincel);
      if (!dentro(matriz, comando.desde) || !dentro(matriz, comando.hasta)) throw new ErrorCanvas("la linea sale del lienzo", "FUERA_DE_LIMITES");
      return puntosDeLinea(comando.desde, comando.hasta).reduce((actual, p) => poner(actual, p, comando.pincel), matriz);
    }
    case "rectangulo": {
      validarPincel(comando.pincel);
      if (comando.ancho < 1 || comando.alto < 1) throw new ErrorCanvas("el rectangulo necesita ancho y alto positivos", "MEDIDAS_INVALIDAS");
      const opuesta = { x: comando.esquina.x + comando.ancho - 1, y: comando.esquina.y + comando.alto - 1 };
      if (!dentro(matriz, comando.esquina) || !dentro(matriz, opuesta)) throw new ErrorCanvas("el rectangulo sale del lienzo", "FUERA_DE_LIMITES");
      let resultado = matriz;
      for (let y = comando.esquina.y; y <= opuesta.y; y += 1) {
        for (let x = comando.esquina.x; x <= opuesta.x; x += 1) {
          const borde = x === comando.esquina.x || x === opuesta.x || y === comando.esquina.y || y === opuesta.y;
          if (comando.relleno || borde) resultado = poner(resultado, { x, y }, comando.pincel);
        }
      }
      return resultado;
    }
    case "rellenar":
      validarPincel(comando.pincel);
      if (!dentro(matriz, comando.en)) throw new ErrorCanvas("el punto de relleno esta fuera del lienzo", "FUERA_DE_LIMITES");
      return rellenarZona(matriz, comando.en, comando.pincel);
    case "limpiar":
      return crearMatriz(matriz[0]?.length ?? 0, matriz.length);
  }
}

// --- Servicio con historial deshacer / rehacer --------------------------------
class Canvas {
  private pasado: Matriz[] = [];
  private futuro: Matriz[] = [];
  private actual: Matriz;

  constructor(
    readonly ancho: number,
    readonly alto: number,
  ) {
    if (ancho < 1 || alto < 1 || ancho > 40 || alto > 20) throw new ErrorCanvas("el lienzo debe medir entre 1x1 y 40x20", "MEDIDAS_INVALIDAS");
    this.actual = crearMatriz(ancho, alto);
  }

  dibujar(comando: Comando): void {
    const siguiente = aplicar(this.actual, comando);
    this.pasado = [...this.pasado, this.actual];
    this.futuro = [];
    this.actual = siguiente;
  }

  deshacer(): void {
    const anterior = this.pasado[this.pasado.length - 1];
    if (!anterior) throw new ErrorCanvas("no hay nada que deshacer", "SIN_HISTORIAL");
    this.futuro = [this.actual, ...this.futuro];
    this.actual = anterior;
    this.pasado = this.pasado.slice(0, -1);
  }

  rehacer(): void {
    const [siguiente, ...resto] = this.futuro;
    if (!siguiente) throw new ErrorCanvas("no hay nada que rehacer", "SIN_HISTORIAL");
    this.pasado = [...this.pasado, this.actual];
    this.actual = siguiente;
    this.futuro = resto;
  }

  renderizar(): string {
    return this.actual.map((fila) => fila.join("")).join("\n");
  }

  // Persistencia simulada: el lienzo se exporta como texto
  exportar(): string {
    return JSON.stringify({ ancho: this.ancho, alto: this.alto, filas: this.actual.map((fila) => fila.join("")) });
  }

  static importar(texto: string): Canvas {
    try {
      const datos = JSON.parse(texto) as { ancho: number; alto: number; filas: string[] };
      const lienzo = new Canvas(datos.ancho, datos.alto);
      if (datos.filas.length !== datos.alto || datos.filas.some((fila) => [...fila].length !== datos.ancho)) throw new Error("medidas");
      lienzo.actual = datos.filas.map((fila) => [...fila]);
      return lienzo;
    } catch {
      throw new ErrorCanvas("el respaldo del lienzo es invalido", "SNAPSHOT_INVALIDO");
    }
  }

  estadisticas(): { pintados: number; porPincel: Record<string, number> } {
    const porPincel: Record<string, number> = {};
    this.actual.flat().filter((pixel) => pixel !== VACIO).forEach((pixel) => {
      porPincel[pixel] = (porPincel[pixel] ?? 0) + 1;
    });
    return { pintados: Object.values(porPincel).reduce((total, cantidad) => total + cantidad, 0), porPincel };
  }
}

function intentar(descripcion: string, accion: () => void): void {
  try {
    accion();
    console.log(`OK    ${descripcion}`);
  } catch (error) {
    console.log(error instanceof ErrorCanvas ? `ERROR ${descripcion}: [${error.codigo}] ${error.message}` : `ERROR ${descripcion}: inesperado`);
  }
}

const lienzo = new Canvas(24, 10);
intentar("marco", () => lienzo.dibujar({ tipo: "rectangulo", esquina: { x: 0, y: 0 }, ancho: 24, alto: 10, pincel: "#", relleno: false }));
intentar("casa (relleno)", () => lienzo.dibujar({ tipo: "rectangulo", esquina: { x: 3, y: 4 }, ancho: 8, alto: 4, pincel: "o", relleno: true }));
intentar("techo", () => lienzo.dibujar({ tipo: "linea", desde: { x: 3, y: 3 }, hasta: { x: 7, y: 1 }, pincel: "/" }));
intentar("techo derecho", () => lienzo.dibujar({ tipo: "linea", desde: { x: 7, y: 1 }, hasta: { x: 10, y: 3 }, pincel: "\\" }));
intentar("sol", () => lienzo.dibujar({ tipo: "punto", en: { x: 20, y: 2 }, pincel: "*" }));
intentar("suelo con relleno", () => lienzo.dibujar({ tipo: "rellenar", en: { x: 15, y: 8 }, pincel: "~" }));
console.log(lienzo.renderizar());
console.log(`Estadisticas: ${JSON.stringify(lienzo.estadisticas())}`);

console.log("=== Errores controlados ===");
intentar("punto fuera del lienzo", () => lienzo.dibujar({ tipo: "punto", en: { x: 99, y: 2 }, pincel: "*" }));
intentar("pincel de dos caracteres", () => lienzo.dibujar({ tipo: "punto", en: { x: 1, y: 1 }, pincel: "ab" }));
intentar("rectangulo sin ancho", () => lienzo.dibujar({ tipo: "rectangulo", esquina: { x: 1, y: 1 }, ancho: 0, alto: 2, pincel: "x", relleno: true }));
intentar("lienzo gigante", () => void new Canvas(500, 500));

console.log("=== Deshacer y rehacer ===");
lienzo.deshacer();
console.log(`Despues de deshacer el relleno: ${JSON.stringify(lienzo.estadisticas())}`);
lienzo.rehacer();
console.log(`Despues de rehacer: ${JSON.stringify(lienzo.estadisticas())}`);
intentar("rehacer sin futuro", () => lienzo.rehacer());

console.log("=== Respaldo ===");
const copia = Canvas.importar(lienzo.exportar());
console.log(`La copia restaurada es identica: ${copia.renderizar() === lienzo.renderizar()}`);
intentar("importar un respaldo roto", () => void Canvas.importar("{no es json"));
intentar("caso limite, deshacer en un lienzo nuevo", () => new Canvas(2, 2).deshacer());
