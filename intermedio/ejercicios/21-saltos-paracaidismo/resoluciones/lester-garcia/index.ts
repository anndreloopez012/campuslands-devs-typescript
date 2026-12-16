export {};

// 21. Bitacora de paracaidismo
// Tematica: paracaidismo

type Disciplina = "caida-libre" | "vuelo-relativo" | "freefly";
type Resultado =
  | { readonly tipo: "exitoso" }
  | { readonly tipo: "incidente"; readonly descripcion: string }
  | { readonly tipo: "cancelado"; readonly motivo: "clima" | "equipo" | "salud" };

interface Salto {
  readonly id: number;
  readonly paracaidista: string;
  readonly disciplina: Disciplina;
  readonly alturaMetros: number;
  readonly caidaLibreSegundos: number;
  readonly resultado: Resultado;
}

const ALTURA_MINIMA_APERTURA = 900;
const ALTURA_MAXIMA = 5000;

// Regla de negocio: la altura debe permitir abrir con seguridad y la caida libre debe ser coherente
function esSaltoValido(salto: Salto): boolean {
  if (salto.paracaidista.trim() === "") return false;
  if (salto.alturaMetros < ALTURA_MINIMA_APERTURA || salto.alturaMetros > ALTURA_MAXIMA) return false;
  if (salto.resultado.tipo === "cancelado") return salto.caidaLibreSegundos === 0;
  return salto.caidaLibreSegundos > 0 && salto.caidaLibreSegundos <= 90;
}

function describirResultado(resultado: Resultado): string {
  switch (resultado.tipo) {
    case "exitoso":
      return "exitoso";
    case "incidente":
      return `incidente (${resultado.descripcion})`;
    case "cancelado":
      return `cancelado por ${resultado.motivo}`;
  }
}

function saltosRealizados(saltos: readonly Salto[]): Salto[] {
  return saltos.filter((salto) => salto.resultado.tipo !== "cancelado");
}

function segundosPorParacaidista(saltos: readonly Salto[]): Map<string, number> {
  const totales = new Map<string, number>();
  saltosRealizados(saltos).forEach((salto) => {
    totales.set(salto.paracaidista, (totales.get(salto.paracaidista) ?? 0) + salto.caidaLibreSegundos);
  });
  return totales;
}

function conteoPorDisciplina(saltos: readonly Salto[]): Record<Disciplina, number> {
  const conteo: Record<Disciplina, number> = { "caida-libre": 0, "vuelo-relativo": 0, freefly: 0 };
  saltosRealizados(saltos).forEach((salto) => {
    conteo[salto.disciplina] += 1;
  });
  return conteo;
}

function paracaidistasConIncidentes(saltos: readonly Salto[]): Set<string> {
  return new Set(saltos.filter((salto) => salto.resultado.tipo === "incidente").map((salto) => salto.paracaidista));
}

const bitacora: readonly Salto[] = [
  { id: 1, paracaidista: "Nadia", disciplina: "caida-libre", alturaMetros: 4000, caidaLibreSegundos: 55, resultado: { tipo: "exitoso" } },
  { id: 2, paracaidista: "Nadia", disciplina: "freefly", alturaMetros: 4200, caidaLibreSegundos: 60, resultado: { tipo: "exitoso" } },
  { id: 3, paracaidista: "Hugo", disciplina: "vuelo-relativo", alturaMetros: 3800, caidaLibreSegundos: 48, resultado: { tipo: "incidente", descripcion: "apertura tardia" } },
  { id: 4, paracaidista: "Hugo", disciplina: "caida-libre", alturaMetros: 4000, caidaLibreSegundos: 0, resultado: { tipo: "cancelado", motivo: "clima" } },
  { id: 5, paracaidista: "Irene", disciplina: "freefly", alturaMetros: 3500, caidaLibreSegundos: 42, resultado: { tipo: "exitoso" } },
  { id: 6, paracaidista: "Irene", disciplina: "caida-libre", alturaMetros: 600, caidaLibreSegundos: 8, resultado: { tipo: "exitoso" } },
  { id: 7, paracaidista: "", disciplina: "freefly", alturaMetros: 4000, caidaLibreSegundos: 50, resultado: { tipo: "exitoso" } },
  { id: 8, paracaidista: "Dato roto", disciplina: "caida-libre", alturaMetros: 4000, caidaLibreSegundos: 200, resultado: { tipo: "exitoso" } },
];

const validos = bitacora.filter(esSaltoValido);

console.log("=== Bitacora de saltos ===");
validos.forEach((salto) => {
  console.log(`#${salto.id} ${salto.paracaidista} | ${salto.disciplina} | ${salto.alturaMetros} m | ${describirResultado(salto.resultado)}`);
});
console.log("=== Caida libre acumulada ===");
segundosPorParacaidista(validos).forEach((segundos, nombre) => console.log(`${nombre}: ${segundos} s`));
console.log(`Saltos por disciplina: ${JSON.stringify(conteoPorDisciplina(validos))}`);
console.log(`Con incidentes: ${[...paracaidistasConIncidentes(validos)].join(", ") || "ninguno"}`);
console.log(`Registros descartados por datos invalidos: ${bitacora.length - validos.length}`);
console.log(`Caso limite, bitacora vacia: ${segundosPorParacaidista([]).size} paracaidistas`);
