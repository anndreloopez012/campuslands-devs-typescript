export {};

// 79. Visor de assets 3D
// Tematica: pingpong

// --- Dominio -------------------------------------------------------------------
type Formato = "glb" | "obj" | "fbx";
type Categoria = "mesa" | "raqueta" | "pelota" | "red" | "ambiente";

interface Vector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

interface Asset3D {
  readonly id: string;
  readonly nombre: string;
  readonly categoria: Categoria;
  readonly formato: Formato;
  readonly poligonos: number;
  readonly pesoMb: number;
  readonly dimensionesM: Vector3;
}

interface ObjetoEscena {
  readonly assetId: string;
  readonly posicion: Vector3;
  readonly escala: number;
}

// DTOs
interface AgregarObjetoDto {
  readonly assetId: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly escala?: number;
}

interface ResumenEscenaDto {
  readonly objetos: number;
  readonly poligonos: number;
  readonly pesoMb: number;
  readonly cajaEnvolvente: { readonly ancho: number; readonly alto: number; readonly fondo: number };
  readonly dentroDePresupuesto: boolean;
}

class ErrorVisor extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "ASSET_INEXISTENTE" | "PARAMETROS_INVALIDOS" | "PRESUPUESTO" | "FORMATO_NO_SOPORTADO",
  ) {
    super(mensaje);
    this.name = "ErrorVisor";
  }
}

const PRESUPUESTO = { poligonos: 120000, pesoMb: 40 };

// --- Repositorio en memoria (catalogo de assets) -----------------------------
class RepositorioAssets {
  private readonly assets = new Map<string, Asset3D>();

  cargar(asset: Asset3D): void {
    if (!["glb", "obj", "fbx"].includes(asset.formato)) throw new ErrorVisor(`formato no soportado: ${asset.formato}`, "FORMATO_NO_SOPORTADO");
    if (asset.poligonos <= 0 || asset.pesoMb <= 0 || [asset.dimensionesM.x, asset.dimensionesM.y, asset.dimensionesM.z].some((medida) => medida <= 0)) {
      throw new ErrorVisor(`el asset ${asset.id} tiene medidas invalidas`, "PARAMETROS_INVALIDOS");
    }
    this.assets.set(asset.id, asset);
  }

  buscar(id: string): Asset3D | undefined {
    return this.assets.get(id);
  }

  listar(filtros: { categoria?: Categoria; formato?: Formato; maxPoligonos?: number }): Asset3D[] {
    return [...this.assets.values()]
      .filter((asset) => (filtros.categoria === undefined || asset.categoria === filtros.categoria) && (filtros.formato === undefined || asset.formato === filtros.formato) && (filtros.maxPoligonos === undefined || asset.poligonos <= filtros.maxPoligonos))
      .sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre));
  }
}

// --- Servicio de escena -----------------------------------------------------------
class Escena {
  private objetos: ObjetoEscena[] = [];

  constructor(private readonly repositorio: RepositorioAssets) {}

  agregar(dto: AgregarObjetoDto): void {
    const asset = this.repositorio.buscar(dto.assetId);
    if (!asset) throw new ErrorVisor(`el asset ${dto.assetId} no existe`, "ASSET_INEXISTENTE");
    const escala = dto.escala ?? 1;
    if (![dto.x, dto.y, dto.z, escala].every(Number.isFinite) || escala <= 0 || escala > 10) throw new ErrorVisor("posicion o escala invalidas", "PARAMETROS_INVALIDOS");
    const tentativo = [...this.objetos, { assetId: dto.assetId, posicion: { x: dto.x, y: dto.y, z: dto.z }, escala }];
    const poligonos = this.sumar(tentativo, (a) => a.poligonos);
    if (poligonos > PRESUPUESTO.poligonos) throw new ErrorVisor(`la escena pasaria de ${PRESUPUESTO.poligonos} poligonos (${poligonos})`, "PRESUPUESTO");
    this.objetos = tentativo;
  }

  private sumar(objetos: readonly ObjetoEscena[], valor: (asset: Asset3D) => number): number {
    return objetos.reduce((total, objeto) => total + (this.repositorio.buscar(objeto.assetId) ? valor(this.repositorio.buscar(objeto.assetId) as Asset3D) : 0), 0);
  }

  // Caja que contiene todos los objetos teniendo en cuenta posicion, dimensiones y escala
  resumen(): ResumenEscenaDto {
    const extremos = this.objetos.map((objeto) => {
      const asset = this.repositorio.buscar(objeto.assetId) as Asset3D;
      const mitad = (medida: number): number => (medida * objeto.escala) / 2;
      return { minX: objeto.posicion.x - mitad(asset.dimensionesM.x), maxX: objeto.posicion.x + mitad(asset.dimensionesM.x), minY: objeto.posicion.y - mitad(asset.dimensionesM.y), maxY: objeto.posicion.y + mitad(asset.dimensionesM.y), minZ: objeto.posicion.z - mitad(asset.dimensionesM.z), maxZ: objeto.posicion.z + mitad(asset.dimensionesM.z) };
    });
    const rango = (min: (e: (typeof extremos)[number]) => number, max: (e: (typeof extremos)[number]) => number): number =>
      extremos.length === 0 ? 0 : Math.round((Math.max(...extremos.map(max)) - Math.min(...extremos.map(min))) * 100) / 100;
    const poligonos = this.sumar(this.objetos, (asset) => asset.poligonos);
    const pesoMb = Math.round(this.sumar(this.objetos, (asset) => asset.pesoMb) * 10) / 10;
    return { objetos: this.objetos.length, poligonos, pesoMb, cajaEnvolvente: { ancho: rango((e) => e.minX, (e) => e.maxX), alto: rango((e) => e.minY, (e) => e.maxY), fondo: rango((e) => e.minZ, (e) => e.maxZ) }, dentroDePresupuesto: poligonos <= PRESUPUESTO.poligonos && pesoMb <= PRESUPUESTO.pesoMb };
  }
}

const repositorio = new RepositorioAssets();
const assets: readonly Asset3D[] = [
  { id: "mesa-01", nombre: "Mesa profesional", categoria: "mesa", formato: "glb", poligonos: 18000, pesoMb: 6.5, dimensionesM: { x: 2.74, y: 0.76, z: 1.525 } },
  { id: "raq-01", nombre: "Raqueta clasica", categoria: "raqueta", formato: "glb", poligonos: 5200, pesoMb: 1.2, dimensionesM: { x: 0.15, y: 0.27, z: 0.02 } },
  { id: "raq-02", nombre: "Raqueta carbono", categoria: "raqueta", formato: "obj", poligonos: 9400, pesoMb: 2.4, dimensionesM: { x: 0.15, y: 0.27, z: 0.02 } },
  { id: "pel-01", nombre: "Pelota 40 mm", categoria: "pelota", formato: "fbx", poligonos: 1800, pesoMb: 0.3, dimensionesM: { x: 0.04, y: 0.04, z: 0.04 } },
  { id: "red-01", nombre: "Red reglamentaria", categoria: "red", formato: "glb", poligonos: 4300, pesoMb: 0.9, dimensionesM: { x: 1.83, y: 0.1525, z: 0.02 } },
  { id: "amb-01", nombre: "Gimnasio completo", categoria: "ambiente", formato: "glb", poligonos: 95000, pesoMb: 31, dimensionesM: { x: 20, y: 6, z: 14 } },
];
assets.forEach((asset) => repositorio.cargar(asset));

console.log("=== Carga de assets con problemas ===");
([{ ...assets[0], id: "mesa-roto", formato: "stl" as Formato }, { ...assets[1], id: "raq-roto", poligonos: 0 }] as Asset3D[]).forEach((asset) => {
  try {
    repositorio.cargar(asset);
  } catch (error) {
    console.log(`${asset.id}: ${error instanceof ErrorVisor ? `[${error.codigo}] ${error.message}` : "inesperado"}`);
  }
});

console.log("=== Catalogo (glb de hasta 10.000 poligonos) ===");
repositorio.listar({ formato: "glb", maxPoligonos: 10000 }).forEach((asset) => console.log(`${asset.id} ${asset.nombre} (${asset.categoria}) ${asset.poligonos} poligonos, ${asset.pesoMb} MB`));

const escena = new Escena(repositorio);
const pedidos: readonly AgregarObjetoDto[] = [
  { assetId: "mesa-01", x: 0, y: 0.38, z: 0 },
  { assetId: "red-01", x: 0, y: 0.84, z: 0 },
  { assetId: "raq-01", x: -0.6, y: 0.78, z: 0.4 },
  { assetId: "raq-02", x: 0.6, y: 0.78, z: -0.4 },
  { assetId: "pel-01", x: 0.1, y: 0.8, z: 0, escala: 1 },
  { assetId: "fantasma", x: 0, y: 0, z: 0 },
  { assetId: "pel-01", x: 0, y: 0, z: 0, escala: -2 },
  { assetId: "amb-01", x: 0, y: 3, z: 0 },
  { assetId: "amb-01", x: 5, y: 3, z: 0 },
];
console.log("=== Montaje de la escena ===");
pedidos.forEach((pedido) => {
  try {
    escena.agregar(pedido);
    console.log(`OK    ${pedido.assetId}`);
  } catch (error) {
    console.log(`ERROR ${pedido.assetId}: ${error instanceof ErrorVisor ? `[${error.codigo}] ${error.message}` : "inesperado"}`);
  }
});
console.log(`Resumen: ${JSON.stringify(escena.resumen())}`);
console.log(`Caso limite, escena vacia: ${JSON.stringify(new Escena(repositorio).resumen())}`);
