export {};

// 73. Tienda de ropa con filtros
// Tematica: ropa

// --- Dominio -------------------------------------------------------------------
type Talla = "XS" | "S" | "M" | "L" | "XL";
type Categoria = "camiseta" | "hoodie" | "pantalon" | "gorra" | "zapatillas";
type Orden = "precio-asc" | "precio-desc" | "nombre";

interface Producto {
  readonly sku: string;
  readonly nombre: string;
  readonly categoria: Categoria;
  readonly precioUsd: number;
  readonly stock: Readonly<Partial<Record<Talla, number>>>;
}

// DTOs
interface FiltrosDto {
  readonly texto?: string;
  readonly categorias?: readonly Categoria[];
  readonly talla?: Talla;
  readonly precioMin?: number;
  readonly precioMax?: number;
  readonly soloConStock?: boolean;
  readonly orden?: Orden;
  readonly pagina?: number;
  readonly porPagina?: number;
}

interface PaginaDto {
  readonly items: readonly { readonly sku: string; readonly nombre: string; readonly precioUsd: number; readonly tallasDisponibles: readonly Talla[] }[];
  readonly total: number;
  readonly pagina: number;
  readonly paginas: number;
}

class ErrorTienda extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "FILTRO_INVALIDO" | "SIN_STOCK" | "NO_EXISTE",
  ) {
    super(mensaje);
    this.name = "ErrorTienda";
  }
}

// --- Repositorio en memoria ---------------------------------------------------
class RepositorioProductos {
  private productos: Producto[];

  constructor(productos: readonly Producto[]) {
    this.productos = [...productos];
  }

  todos(): readonly Producto[] {
    return this.productos;
  }

  buscar(sku: string): Producto | undefined {
    return this.productos.find((producto) => producto.sku === sku);
  }

  guardar(producto: Producto): void {
    this.productos = this.productos.map((existente) => (existente.sku === producto.sku ? producto : existente));
  }
}

// --- Servicios ------------------------------------------------------------------
function unidades(producto: Producto, talla?: Talla): number {
  return talla ? producto.stock[talla] ?? 0 : Object.values(producto.stock).reduce((total, cantidad) => total + cantidad, 0);
}

class ServicioCatalogo {
  constructor(private readonly repositorio: RepositorioProductos) {}

  listar(filtros: FiltrosDto): PaginaDto {
    const { precioMin, precioMax } = filtros;
    if (precioMin !== undefined && precioMax !== undefined && precioMin > precioMax) throw new ErrorTienda("el precio minimo supera al maximo", "FILTRO_INVALIDO");
    const porPagina = filtros.porPagina ?? 4;
    if (!Number.isInteger(porPagina) || porPagina < 1) throw new ErrorTienda("porPagina debe ser un entero positivo", "FILTRO_INVALIDO");
    const texto = (filtros.texto ?? "").trim().toLowerCase();

    const filtrados = this.repositorio
      .todos()
      .filter(
        (producto) =>
          (texto === "" || producto.nombre.toLowerCase().includes(texto)) &&
          (filtros.categorias === undefined || filtros.categorias.length === 0 || filtros.categorias.includes(producto.categoria)) &&
          (filtros.talla === undefined || unidades(producto, filtros.talla) > 0) &&
          (precioMin === undefined || producto.precioUsd >= precioMin) &&
          (precioMax === undefined || producto.precioUsd <= precioMax) &&
          (!filtros.soloConStock || unidades(producto) > 0),
      )
      .sort((a, b) => {
        switch (filtros.orden ?? "nombre") {
          case "precio-asc":
            return a.precioUsd - b.precioUsd || a.nombre.localeCompare(b.nombre);
          case "precio-desc":
            return b.precioUsd - a.precioUsd || a.nombre.localeCompare(b.nombre);
          case "nombre":
            return a.nombre.localeCompare(b.nombre);
        }
      });

    const paginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
    const pagina = Math.min(Math.max(filtros.pagina ?? 1, 1), paginas);
    const items = filtrados.slice((pagina - 1) * porPagina, pagina * porPagina).map((producto) => ({
      sku: producto.sku,
      nombre: producto.nombre,
      precioUsd: producto.precioUsd,
      tallasDisponibles: (Object.entries(producto.stock) as [Talla, number][]).filter(([, cantidad]) => cantidad > 0).map(([talla]) => talla),
    }));
    return { items, total: filtrados.length, pagina, paginas };
  }

  comprar(sku: string, talla: Talla, cantidad: number): number {
    const producto = this.repositorio.buscar(sku);
    if (!producto) throw new ErrorTienda(`el producto ${sku} no existe`, "NO_EXISTE");
    const disponibles = unidades(producto, talla);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > disponibles) throw new ErrorTienda(`${producto.nombre} talla ${talla}: pediste ${cantidad} y hay ${disponibles}`, "SIN_STOCK");
    this.repositorio.guardar({ ...producto, stock: { ...producto.stock, [talla]: disponibles - cantidad } });
    return Math.round(producto.precioUsd * cantidad * 100) / 100;
  }

  reporteInventario(): { unidades: number; valorUsd: number; agotados: string[]; porCategoria: Record<string, number> } {
    const productos = this.repositorio.todos();
    const porCategoria: Record<string, number> = {};
    productos.forEach((producto) => {
      porCategoria[producto.categoria] = (porCategoria[producto.categoria] ?? 0) + unidades(producto);
    });
    return {
      unidades: productos.reduce((total, producto) => total + unidades(producto), 0),
      valorUsd: Math.round(productos.reduce((total, producto) => total + unidades(producto) * producto.precioUsd, 0) * 100) / 100,
      agotados: productos.filter((producto) => unidades(producto) === 0).map((producto) => producto.nombre),
      porCategoria,
    };
  }
}

const servicio = new ServicioCatalogo(
  new RepositorioProductos([
    { sku: "HD-01", nombre: "Hoodie Neon Alley", categoria: "hoodie", precioUsd: 85, stock: { S: 4, M: 6 } },
    { sku: "TS-01", nombre: "Camiseta Concrete", categoria: "camiseta", precioUsd: 35, stock: { M: 12, L: 9, XL: 3 } },
    { sku: "TS-02", nombre: "Camiseta Night Run", categoria: "camiseta", precioUsd: 29, stock: { S: 2, M: 0 } },
    { sku: "PT-01", nombre: "Cargo Urbano", categoria: "pantalon", precioUsd: 70, stock: { M: 0, L: 0 } },
    { sku: "GR-01", nombre: "Gorra Vandal", categoria: "gorra", precioUsd: 25, stock: { M: 15 } },
    { sku: "ZP-01", nombre: "Zapatillas Vandal", categoria: "zapatillas", precioUsd: 140, stock: { M: 2, L: 1 } },
  ]),
);

function mostrar(titulo: string, filtros: FiltrosDto): void {
  console.log(`=== ${titulo} ===`);
  try {
    const pagina = servicio.listar(filtros);
    pagina.items.forEach((item) => console.log(`${item.sku} ${item.nombre.padEnd(20)} $${String(item.precioUsd).padStart(4)}  tallas: ${item.tallasDisponibles.join("/") || "-"}`));
    if (pagina.items.length === 0) console.log("Sin resultados para esos filtros");
    console.log(`(pagina ${pagina.pagina} de ${pagina.paginas}, ${pagina.total} producto(s))`);
  } catch (error) {
    console.log(error instanceof ErrorTienda ? `ERROR [${error.codigo}] ${error.message}` : "error inesperado");
  }
}

mostrar("Todo, por precio descendente", { orden: "precio-desc", porPagina: 3 });
mostrar("Pagina 2 del mismo listado", { orden: "precio-desc", porPagina: 3, pagina: 2 });
mostrar("Talla M con stock, hasta $90", { talla: "M", precioMax: 90, soloConStock: true, orden: "precio-asc" });
mostrar("Camisetas y hoodies que contengan 'n'", { categorias: ["camiseta", "hoodie"], texto: "n" });
mostrar("Caso limite, rango de precios invertido", { precioMin: 100, precioMax: 10 });
mostrar("Caso limite, nada coincide", { texto: "sombrero" });

console.log("=== Compras ===");
([["TS-01", "M", 2], ["ZP-01", "L", 2], ["XX-99", "S", 1], ["HD-01", "S", 4]] as const).forEach(([sku, talla, cantidad]) => {
  try {
    console.log(`Compra ${sku} ${talla} x${cantidad}: $${servicio.comprar(sku, talla, cantidad)}`);
  } catch (error) {
    console.log(`Compra ${sku} ${talla} x${cantidad}: ${error instanceof ErrorTienda ? `ERROR [${error.codigo}] ${error.message}` : "error inesperado"}`);
  }
});
console.log(`Inventario: ${JSON.stringify(servicio.reporteInventario())}`);
