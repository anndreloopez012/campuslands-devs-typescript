// Ejercicio 5: Type Alias
// Contexto: Catalogo de ropa

type Talla = "XS" | "S" | "M" | "L" | "XL";
type Categoria = "camiseta" | "pantalon" | "chaqueta" | "calzado";
type Porcentaje = number;

type Producto = {
  id: number;
  nombre: string;
  talla: Talla;
  categoria: Categoria;
  precio: number;
  descuento: Porcentaje;
};

type ProductoConPrecioFinal = Producto & { precioFinal: number };

const catalogo: Producto[] = [
  { id: 1, nombre: "Camiseta oversize", talla: "L", categoria: "camiseta", precio: 25, descuento: 10 },
  { id: 2, nombre: "Jogger urbano", talla: "M", categoria: "pantalon", precio: 48, descuento: 0 },
  { id: 3, nombre: "Chaqueta bomber", talla: "S", categoria: "chaqueta", precio: 90, descuento: 25 },
];

function calcularPrecioFinal(producto: Producto): number {
  const precio = producto.precio * (1 - producto.descuento / 100);
  return Math.round(precio * 100) / 100;
}

function conPrecioFinal(producto: Producto): ProductoConPrecioFinal {
  return { ...producto, precioFinal: calcularPrecioFinal(producto) };
}

console.log("=== Catalogo de ropa ===");
catalogo.map(conPrecioFinal).forEach((producto) => {
  console.log(
    `${producto.nombre} | talla ${producto.talla} | ${producto.categoria} | $${producto.precio} -> $${producto.precioFinal}`,
  );
});
