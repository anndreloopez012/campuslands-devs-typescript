import peliculas from "./datos.json" with { type: "json" };

// Ejercicio 14: Async/Await
// Contexto: Consulta de API de peliculas

interface Pelicula {
  id: number;
  titulo: string;
  genero: string;
  rating: number;
}

const LATENCIA_MS = 300;

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

async function consultarPeliculas(fallar: boolean = false): Promise<Pelicula[]> {
  await esperar(LATENCIA_MS);
  if (fallar) {
    throw new Error("El servicio de peliculas no esta disponible");
  }
  return peliculas;
}

async function obtenerPorGenero(genero: string, fallar: boolean = false): Promise<Pelicula[]> {
  const todas = await consultarPeliculas(fallar);
  return todas.filter((pelicula) => pelicula.genero === genero);
}

async function main(): Promise<void> {
  try {
    const todas = await consultarPeliculas();
    console.log("=== Peliculas obtenidas ===");
    todas.forEach((pelicula) => console.log(`${pelicula.titulo} (${pelicula.genero}) - ${pelicula.rating}`));

    const cienciaFiccion = await obtenerPorGenero("ciencia ficcion");
    console.log(`Ciencia ficcion: ${cienciaFiccion.map((pelicula) => pelicula.titulo).join(", ")}`);

    await consultarPeliculas(true);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "Error desconocido";
    console.log(`Error controlado: ${mensaje}`);
  }
}

await main();
