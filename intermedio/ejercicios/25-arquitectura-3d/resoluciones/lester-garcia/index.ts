export {};

// 25. Revision de renders arquitectura
// Tematica: diseno 3D arquitectura

type TipoVista = "exterior" | "interior" | "planta" | "corte";
type Veredicto =
  | { readonly estado: "aprobado" }
  | { readonly estado: "cambios"; readonly observaciones: readonly string[] }
  | { readonly estado: "rechazado"; readonly motivo: string };

interface Render {
  readonly id: number;
  readonly proyecto: string;
  readonly vista: TipoVista;
  readonly anchoPx: number;
  readonly altoPx: number;
  readonly muestras: number;
  readonly revisor: string;
  readonly veredicto: Veredicto;
}

const RESOLUCION_MINIMA = { ancho: 1920, alto: 1080 };
const MUESTRAS_MINIMAS: Readonly<Record<TipoVista, number>> = { exterior: 512, interior: 768, planta: 128, corte: 128 };

function esRenderValido(render: Render): boolean {
  return render.proyecto.trim() !== "" && render.revisor.trim() !== "" && render.anchoPx > 0 && render.altoPx > 0 && render.muestras > 0;
}

// Regla de negocio: se puede aprobar solo si cumple resolucion y muestras minimas de su vista
function cumpleEstandar(render: Render): string[] {
  const faltas: string[] = [];
  if (render.anchoPx < RESOLUCION_MINIMA.ancho || render.altoPx < RESOLUCION_MINIMA.alto) {
    faltas.push(`resolucion menor a ${RESOLUCION_MINIMA.ancho}x${RESOLUCION_MINIMA.alto}`);
  }
  if (render.muestras < MUESTRAS_MINIMAS[render.vista]) {
    faltas.push(`muestras por debajo de ${MUESTRAS_MINIMAS[render.vista]}`);
  }
  return faltas;
}

function describirVeredicto(veredicto: Veredicto): string {
  switch (veredicto.estado) {
    case "aprobado":
      return "aprobado";
    case "cambios":
      return `cambios solicitados: ${veredicto.observaciones.join("; ")}`;
    case "rechazado":
      return `rechazado: ${veredicto.motivo}`;
  }
}

function inconsistencias(render: Render): string[] {
  const faltas = cumpleEstandar(render);
  return render.veredicto.estado === "aprobado" && faltas.length > 0 ? faltas : [];
}

function veredictosPorProyecto(renders: readonly Render[]): Map<string, Record<Veredicto["estado"], number>> {
  const mapa = new Map<string, Record<Veredicto["estado"], number>>();
  renders.forEach((render) => {
    const actual = mapa.get(render.proyecto) ?? { aprobado: 0, cambios: 0, rechazado: 0 };
    mapa.set(render.proyecto, { ...actual, [render.veredicto.estado]: actual[render.veredicto.estado] + 1 });
  });
  return mapa;
}

function proyectosListos(renders: readonly Render[]): Set<string> {
  const todos = new Set(renders.map((render) => render.proyecto));
  const conPendientes = new Set(renders.filter((render) => render.veredicto.estado !== "aprobado" || inconsistencias(render).length > 0).map((render) => render.proyecto));
  return new Set([...todos].filter((proyecto) => !conPendientes.has(proyecto)));
}

const renders: readonly Render[] = [
  { id: 1, proyecto: "Torre Aurora", vista: "exterior", anchoPx: 3840, altoPx: 2160, muestras: 1024, revisor: "Carla", veredicto: { estado: "aprobado" } },
  { id: 2, proyecto: "Torre Aurora", vista: "interior", anchoPx: 1920, altoPx: 1080, muestras: 512, revisor: "Carla", veredicto: { estado: "cambios", observaciones: ["ruido en sombras", "revisar luz del lobby"] } },
  { id: 3, proyecto: "Casa Mirador", vista: "planta", anchoPx: 2560, altoPx: 1440, muestras: 256, revisor: "Diego", veredicto: { estado: "aprobado" } },
  { id: 4, proyecto: "Casa Mirador", vista: "corte", anchoPx: 1280, altoPx: 720, muestras: 64, revisor: "Diego", veredicto: { estado: "aprobado" } },
  { id: 5, proyecto: "Museo Brisa", vista: "exterior", anchoPx: 1920, altoPx: 1080, muestras: 300, revisor: "Carla", veredicto: { estado: "rechazado", motivo: "texturas sin resolver" } },
  { id: 6, proyecto: "", vista: "interior", anchoPx: 1920, altoPx: 1080, muestras: 800, revisor: "Diego", veredicto: { estado: "aprobado" } },
  { id: 7, proyecto: "Dato roto", vista: "planta", anchoPx: 0, altoPx: 1080, muestras: 128, revisor: "Carla", veredicto: { estado: "aprobado" } },
];

const validos = renders.filter(esRenderValido);

console.log("=== Revision de renders ===");
validos.forEach((render) => {
  console.log(`#${render.id} ${render.proyecto} (${render.vista}) - ${describirVeredicto(render.veredicto)}`);
  inconsistencias(render).forEach((falta) => console.log(`   ALERTA: aprobado pero con ${falta}`));
});

console.log("=== Veredictos por proyecto ===");
veredictosPorProyecto(validos).forEach((conteo, proyecto) => console.log(`${proyecto}: ${JSON.stringify(conteo)}`));
console.log(`Proyectos listos para entrega: ${[...proyectosListos(validos)].join(", ") || "ninguno"}`);
console.log(`Descartados por datos invalidos: ${renders.length - validos.length}`);
console.log(`Caso limite, sin renders: ${proyectosListos([]).size} proyectos listos`);
