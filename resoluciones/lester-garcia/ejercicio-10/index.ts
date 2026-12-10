// Ejercicio 10: Generics
// Contexto: Inventario de videojuegos

interface ConId {
  id: number;
}

interface Videojuego extends ConId {
  titulo: string;
  plataforma: string;
  stock: number;
}

// Reto extra: la misma funcion sirve para otro tipo de producto
interface Periferico extends ConId {
  nombre: string;
  tipo: "teclado" | "mouse" | "auriculares";
}

function buscarPorId<T extends ConId>(inventario: T[], id: number): T | undefined {
  return inventario.find((elemento) => elemento.id === id);
}

const videojuegos: Videojuego[] = [
  { id: 1, titulo: "Skyline Racers", plataforma: "PC", stock: 12 },
  { id: 2, titulo: "Dungeon Forge", plataforma: "Consola", stock: 5 },
  { id: 3, titulo: "Arena Zero", plataforma: "PC", stock: 0 },
];

const perifericos: Periferico[] = [
  { id: 1, nombre: "Teclado mecanico K8", tipo: "teclado" },
  { id: 2, nombre: "Mouse Viper", tipo: "mouse" },
];

const juego = buscarPorId(videojuegos, 2);
if (juego) {
  // TypeScript conserva las propiedades de Videojuego
  console.log(`Encontrado: ${juego.titulo} en ${juego.plataforma}, stock ${juego.stock}`);
}

const periferico = buscarPorId(perifericos, 2);
console.log(periferico ? `Periferico: ${periferico.nombre} (${periferico.tipo})` : "Periferico no encontrado");

const inexistente = buscarPorId(videojuegos, 99);
console.log(inexistente === undefined ? "Id 99: no existe en el inventario" : "Error inesperado");
