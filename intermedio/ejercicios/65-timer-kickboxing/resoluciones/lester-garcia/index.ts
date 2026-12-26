export {};

// 65. Timer de rounds kickboxing
// Tematica: kickboxing

interface Configuracion {
  readonly rounds: number;
  readonly duracionRoundS: number;
  readonly descansoS: number;
  readonly preparacionS: number;
}

type Estado =
  | { readonly fase: "inactivo" }
  | { readonly fase: "preparacion"; readonly restanteS: number }
  | { readonly fase: "round"; readonly numero: number; readonly restanteS: number }
  | { readonly fase: "descanso"; readonly despuesDelRound: number; readonly restanteS: number }
  | { readonly fase: "pausado"; readonly anterior: Exclude<Estado, { fase: "pausado" | "inactivo" | "terminado" }> }
  | { readonly fase: "terminado"; readonly roundsCompletados: number };

type Evento =
  | { readonly tipo: "iniciar" }
  | { readonly tipo: "tick"; readonly segundos: number }
  | { readonly tipo: "pausar" }
  | { readonly tipo: "reanudar" }
  | { readonly tipo: "abandonar" };

type Resultado = { readonly estado: Estado; readonly error?: string };

function crearReductor(config: Configuracion): (estado: Estado, evento: Evento) => Resultado {
  const ok = (estado: Estado): Resultado => ({ estado });
  const error = (estado: Estado, mensaje: string): Resultado => ({ estado, error: mensaje });

  // Avanza el tiempo y encadena las fases cuando el contador llega a cero
  const avanzar = (estado: Exclude<Estado, { fase: "pausado" | "inactivo" | "terminado" }>, segundos: number): Estado => {
    let actual: Estado = estado;
    let sobrante = segundos;
    while (sobrante > 0 && (actual.fase === "preparacion" || actual.fase === "round" || actual.fase === "descanso")) {
      const consumido = Math.min(sobrante, actual.restanteS);
      sobrante -= consumido;
      const restante = actual.restanteS - consumido;
      if (restante > 0) return { ...actual, restanteS: restante };
      if (actual.fase === "preparacion") actual = { fase: "round", numero: 1, restanteS: config.duracionRoundS };
      else if (actual.fase === "round") actual = actual.numero >= config.rounds ? { fase: "terminado", roundsCompletados: config.rounds } : { fase: "descanso", despuesDelRound: actual.numero, restanteS: config.descansoS };
      else actual = { fase: "round", numero: actual.despuesDelRound + 1, restanteS: config.duracionRoundS };
    }
    return actual;
  };

  return (estado, evento) => {
    switch (evento.tipo) {
      case "iniciar":
        return estado.fase === "inactivo" ? ok({ fase: "preparacion", restanteS: config.preparacionS }) : error(estado, "el combate ya empezo");
      case "tick":
        if (evento.segundos <= 0) return error(estado, "el tiempo debe ser positivo");
        if (estado.fase === "preparacion" || estado.fase === "round" || estado.fase === "descanso") return ok(avanzar(estado, evento.segundos));
        return error(estado, `el reloj no corre en fase ${estado.fase}`);
      case "pausar":
        if (estado.fase === "round" || estado.fase === "preparacion") return ok({ fase: "pausado", anterior: estado });
        return error(estado, estado.fase === "descanso" ? "el descanso no se puede pausar" : `no se puede pausar en fase ${estado.fase}`);
      case "reanudar":
        return estado.fase === "pausado" ? ok(estado.anterior) : error(estado, "no hay nada pausado");
      case "abandonar": {
        if (estado.fase === "inactivo" || estado.fase === "terminado") return error(estado, "no hay combate en curso");
        const completados = estado.fase === "round" ? estado.numero - 1 : estado.fase === "descanso" ? estado.despuesDelRound : estado.fase === "pausado" && estado.anterior.fase === "round" ? estado.anterior.numero - 1 : 0;
        return ok({ fase: "terminado", roundsCompletados: completados });
      }
    }
  };
}

function describir(estado: Estado): string {
  switch (estado.fase) {
    case "inactivo":
      return "inactivo";
    case "preparacion":
      return `preparacion, faltan ${estado.restanteS} s`;
    case "round":
      return `round ${estado.numero}, faltan ${estado.restanteS} s`;
    case "descanso":
      return `descanso tras el round ${estado.despuesDelRound}, faltan ${estado.restanteS} s`;
    case "pausado":
      return `PAUSADO (${describir(estado.anterior)})`;
    case "terminado":
      return `terminado con ${estado.roundsCompletados} round(s) completos`;
  }
}

function correr(titulo: string, config: Configuracion, eventos: readonly Evento[]): void {
  console.log(`=== ${titulo} ===`);
  const reductor = crearReductor(config);
  let estado: Estado = { fase: "inactivo" };
  eventos.forEach((evento) => {
    const resultado = reductor(estado, evento);
    estado = resultado.estado;
    const etiqueta = evento.tipo === "tick" ? `tick +${evento.segundos}s` : evento.tipo;
    console.log(`${etiqueta.padEnd(14)} -> ${describir(estado)}${resultado.error ? `  [RECHAZADO: ${resultado.error}]` : ""}`);
  });
}

const config: Configuracion = { rounds: 3, duracionRoundS: 120, descansoS: 60, preparacionS: 10 };

correr("Combate completo con una pausa", config, [
  { tipo: "pausar" },
  { tipo: "iniciar" },
  { tipo: "iniciar" },
  { tipo: "tick", segundos: 10 },
  { tipo: "tick", segundos: 100 },
  { tipo: "pausar" },
  { tipo: "tick", segundos: 5 },
  { tipo: "reanudar" },
  { tipo: "tick", segundos: 20 },
  { tipo: "pausar" },
  { tipo: "tick", segundos: 70 },
  { tipo: "tick", segundos: 120 },
  { tipo: "tick", segundos: 60 },
  { tipo: "tick", segundos: 500 },
  { tipo: "tick", segundos: 1 },
]);

correr("Abandono a mitad del round 2", config, [
  { tipo: "iniciar" },
  { tipo: "tick", segundos: 10 + 120 + 60 + 30 },
  { tipo: "abandonar" },
  { tipo: "abandonar" },
]);

correr("Caso limite, tiempo invalido", { rounds: 1, duracionRoundS: 60, descansoS: 30, preparacionS: 5 }, [{ tipo: "iniciar" }, { tipo: "tick", segundos: 0 }, { tipo: "tick", segundos: -3 }, { tipo: "tick", segundos: 65 }]);
