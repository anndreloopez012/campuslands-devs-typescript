export {};

// 11. Simulador de carrera por vueltas
// Tematica: carreras

interface Vuelta {
  readonly numero: number;
  readonly tiempoSegundos: number;
}

interface Piloto {
  readonly id: number;
  readonly nombre: string;
  readonly equipo: string;
  readonly vueltas: readonly Vuelta[];
}

interface ResultadoPiloto {
  readonly nombre: string;
  readonly equipo: string;
  readonly vueltasCompletadas: number;
  readonly tiempoTotal: number;
  readonly mejorVuelta: number;
}

const VUELTAS_CARRERA = 5;

function esPilotoValido(piloto: Piloto): boolean {
  const vueltasValidas = piloto.vueltas.every((vuelta) => Number.isFinite(vuelta.tiempoSegundos) && vuelta.tiempoSegundos > 0);
  return piloto.nombre.trim() !== "" && piloto.vueltas.length <= VUELTAS_CARRERA && vueltasValidas;
}

function tiempoTotal(piloto: Piloto): number {
  return piloto.vueltas.reduce((total, vuelta) => total + vuelta.tiempoSegundos, 0);
}

function mejorVuelta(piloto: Piloto): number {
  if (piloto.vueltas.length === 0) return 0;
  return Math.min(...piloto.vueltas.map((vuelta) => vuelta.tiempoSegundos));
}

function aResultado(piloto: Piloto): ResultadoPiloto {
  return {
    nombre: piloto.nombre,
    equipo: piloto.equipo,
    vueltasCompletadas: piloto.vueltas.length,
    tiempoTotal: Math.round(tiempoTotal(piloto) * 1000) / 1000,
    mejorVuelta: mejorVuelta(piloto),
  };
}

// Mas vueltas completadas primero; a igualdad de vueltas gana el menor tiempo total
function clasificar(resultados: readonly ResultadoPiloto[]): ResultadoPiloto[] {
  return [...resultados].sort(
    (a, b) => b.vueltasCompletadas - a.vueltasCompletadas || a.tiempoTotal - b.tiempoTotal || a.nombre.localeCompare(b.nombre),
  );
}

function formatearTiempo(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  const resto = (segundos % 60).toFixed(3).padStart(6, "0");
  return `${minutos}:${resto}`;
}

function vueltaRapida(resultados: readonly ResultadoPiloto[]): ResultadoPiloto | undefined {
  return resultados
    .filter((resultado) => resultado.mejorVuelta > 0)
    .reduce<ResultadoPiloto | undefined>(
      (mejor, actual) => (mejor === undefined || actual.mejorVuelta < mejor.mejorVuelta ? actual : mejor),
      undefined,
    );
}

const crearVueltas = (tiempos: readonly number[]): Vuelta[] => tiempos.map((tiempoSegundos, indice) => ({ numero: indice + 1, tiempoSegundos }));

const parrilla: readonly Piloto[] = [
  { id: 1, nombre: "Lara Quinn", equipo: "Apex", vueltas: crearVueltas([92.4, 91.8, 91.2, 91.5, 91.1]) },
  { id: 2, nombre: "Tomas Brandt", equipo: "Nova", vueltas: crearVueltas([92.0, 92.1, 91.9, 92.3, 92.2]) },
  { id: 3, nombre: "Ines Duarte", equipo: "Apex", vueltas: crearVueltas([93.5, 92.7, 92.9]) },
  { id: 4, nombre: "Piloto roto", equipo: "Nova", vueltas: crearVueltas([90.0, -4]) },
  { id: 5, nombre: "Sin vueltas", equipo: "Orion", vueltas: [] },
  { id: 6, nombre: "", equipo: "Orion", vueltas: crearVueltas([95]) },
];

const validos = parrilla.filter(esPilotoValido);
const clasificacion = clasificar(validos.map(aResultado));

console.log("=== Clasificacion de la carrera ===");
clasificacion.forEach((resultado, indice) => {
  console.log(
    `${indice + 1}. ${resultado.nombre} (${resultado.equipo}) ${resultado.vueltasCompletadas}/${VUELTAS_CARRERA} vueltas | ${formatearTiempo(resultado.tiempoTotal)}`,
  );
});

const rapida = vueltaRapida(clasificacion);
console.log(rapida ? `Vuelta rapida: ${rapida.nombre} con ${rapida.mejorVuelta} s` : "Sin vuelta rapida");
console.log(`Descartados por datos invalidos: ${parrilla.length - validos.length}`);
console.log(`Caso limite, parrilla vacia: ${clasificar([]).length} resultados`);
