// Ejercicio 7: Objetos avanzados
// Contexto: Biblioteca de peliculas

const PROMEDIO_RECOMENDADA = 4.5;

interface Director {
  nombre: string;
  nacionalidad: string;
}

interface Pelicula {
  readonly id: number;
  titulo: string;
  director: Director;
  calificaciones: number[];
  calcularPromedio(): number;
}

function crearPelicula(id: number, titulo: string, director: Director, calificaciones: number[]): Pelicula {
  return {
    id,
    titulo,
    director,
    calificaciones,
    calcularPromedio(): number {
      if (this.calificaciones.length === 0) {
        return 0;
      }
      const suma = this.calificaciones.reduce((total, nota) => total + nota, 0);
      return Math.round((suma / this.calificaciones.length) * 100) / 100;
    },
  };
}

const biblioteca: Pelicula[] = [
  crearPelicula(1, "Nebula 9", { nombre: "Ada Ruiz", nacionalidad: "Chile" }, [5, 4.5, 5, 4.8]),
  crearPelicula(2, "Gol Final", { nombre: "Luis Mora", nacionalidad: "Peru" }, [3.5, 4, 4.2]),
  crearPelicula(3, "Sin criticas", { nombre: "Eva Soto", nacionalidad: "Mexico" }, []),
];

console.log("=== Biblioteca de peliculas ===");
biblioteca.forEach((pelicula) => {
  const promedio = pelicula.calcularPromedio();
  const recomendada = promedio > PROMEDIO_RECOMENDADA ? "recomendada" : "normal";
  console.log(`#${pelicula.id} ${pelicula.titulo} (${pelicula.director.nombre}) promedio ${promedio} - ${recomendada}`);
});

// pelicula.id = 99; // Error de TypeScript: id es readonly
