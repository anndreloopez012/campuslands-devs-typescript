export {};

// 22. Agenda de tatuajes
// Tematica: tatuajes

type Tamano = "pequeno" | "mediano" | "grande";
type EstadoCita = "reservada" | "confirmada" | "completada" | "cancelada";

interface Cita {
  readonly id: number;
  readonly cliente: string;
  readonly tatuador: string;
  readonly fecha: string;
  readonly horaInicio: number;
  readonly tamano: Tamano;
  readonly estado: EstadoCita;
}

const DURACION_HORAS: Readonly<Record<Tamano, number>> = { pequeno: 1, mediano: 3, grande: 5 };
const PRECIO_USD: Readonly<Record<Tamano, number>> = { pequeno: 60, mediano: 180, grande: 400 };
const HORA_APERTURA = 10;
const HORA_CIERRE = 20;

function terminaA(cita: Cita): number {
  return cita.horaInicio + DURACION_HORAS[cita.tamano];
}

function esCitaValida(cita: Cita): boolean {
  const fechaValida = /^\d{4}-\d{2}-\d{2}$/.test(cita.fecha);
  return (
    cita.cliente.trim() !== "" &&
    cita.tatuador.trim() !== "" &&
    fechaValida &&
    cita.horaInicio >= HORA_APERTURA &&
    terminaA(cita) <= HORA_CIERRE
  );
}

function seSolapan(a: Cita, b: Cita): boolean {
  return a.tatuador === b.tatuador && a.fecha === b.fecha && a.horaInicio < terminaA(b) && b.horaInicio < terminaA(a);
}

// Regla de negocio: una cita no se agenda si choca con otra activa del mismo tatuador
function agendar(agenda: readonly Cita[], nueva: Cita): { agenda: readonly Cita[]; error?: string } {
  if (!esCitaValida(nueva)) return { agenda, error: `La cita #${nueva.id} tiene datos invalidos o queda fuera del horario` };
  const choque = agenda.find((cita) => cita.estado !== "cancelada" && seSolapan(cita, nueva));
  if (choque) return { agenda, error: `La cita #${nueva.id} choca con la #${choque.id} de ${choque.tatuador}` };
  return { agenda: [...agenda, nueva] };
}

function ingresosEsperados(agenda: readonly Cita[]): number {
  return agenda.filter((cita) => cita.estado !== "cancelada").reduce((total, cita) => total + PRECIO_USD[cita.tamano], 0);
}

function citasPorTatuador(agenda: readonly Cita[]): Map<string, Cita[]> {
  const grupos = new Map<string, Cita[]>();
  agenda
    .filter((cita) => cita.estado !== "cancelada")
    .forEach((cita) => grupos.set(cita.tatuador, [...(grupos.get(cita.tatuador) ?? []), cita]));
  return grupos;
}

const solicitudes: readonly Cita[] = [
  { id: 1, cliente: "Alma", tatuador: "Rocio", fecha: "2026-12-20", horaInicio: 10, tamano: "mediano", estado: "confirmada" },
  { id: 2, cliente: "Bruno", tatuador: "Rocio", fecha: "2026-12-20", horaInicio: 12, tamano: "pequeno", estado: "reservada" },
  { id: 3, cliente: "Cleo", tatuador: "Rocio", fecha: "2026-12-20", horaInicio: 14, tamano: "grande", estado: "reservada" },
  { id: 4, cliente: "Dario", tatuador: "Mateo", fecha: "2026-12-20", horaInicio: 12, tamano: "pequeno", estado: "confirmada" },
  { id: 5, cliente: "Elisa", tatuador: "Mateo", fecha: "2026-12-20", horaInicio: 17, tamano: "grande", estado: "reservada" },
  { id: 6, cliente: "Fabi", tatuador: "Mateo", fecha: "20-12-2026", horaInicio: 11, tamano: "pequeno", estado: "reservada" },
  { id: 7, cliente: "Gina", tatuador: "Rocio", fecha: "2026-12-21", horaInicio: 10, tamano: "mediano", estado: "cancelada" },
];

console.log("=== Proceso de agenda ===");
const final = solicitudes.reduce<readonly Cita[]>((agenda, solicitud) => {
  const resultado = agendar(agenda, solicitud);
  console.log(resultado.error ?? `Cita #${solicitud.id} agendada: ${solicitud.cliente} con ${solicitud.tatuador}`);
  return resultado.agenda;
}, []);

console.log("=== Agenda por tatuador ===");
citasPorTatuador(final).forEach((citas, tatuador) => {
  console.log(`${tatuador}: ${citas.map((cita) => `${cita.horaInicio}h-${terminaA(cita)}h ${cita.cliente}`).join(" | ")}`);
});
console.log(`Ingresos esperados: USD ${ingresosEsperados(final)}`);
console.log(`Caso limite, agenda vacia: USD ${ingresosEsperados([])}`);
