// «Primeros pasos»: orden de las tareas, detección de lo ya hecho y almacén.
import { describe, expect, it } from "vitest";

import {
  createGuideStore,
  EMPTY_FLAGS,
  friendbotUrl,
  GUIDE_KEY,
  type GuideInput,
  guideSteps,
  nextStep,
  parseFlags,
  sealedAddressesFrom,
} from "@/lib/guide";
import { RECEIPTS_KEY } from "@/lib/receipts";

const ADDRESS = "GBYUBGTESTADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXFH4Y";

const base = (over: Partial<GuideInput> = {}): GuideInput => ({
  address: null,
  funding: { state: "unknown" },
  flags: EMPTY_FLAGS,
  sealedAddresses: [],
  practice: { id: "b19250ae-4ef0-462a-8f1f-80df85b31156" },
  verify: { id: "ebbc4982-0000-4000-8000-000000000000" },
  ...over,
});

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe("pasos", () => {
  it("el primer paso es conectar la wallet, sin enlace (se hace en el sitio)", () => {
    const steps = guideSteps(base());
    expect(steps.map((s) => s.id)).toEqual(["wallet", "fund", "seal", "verify"]);
    expect(nextStep(steps)?.id).toBe("wallet");
    expect(steps[0].href).toBeNull();
  });

  it("con la wallet conectada y sin fondos, lo siguiente es pedir XLM (se hace en el sitio, sin enlace)", () => {
    const steps = guideSteps(base({ address: ADDRESS, funding: { state: "unfunded" } }));
    expect(nextStep(steps)?.id).toBe("fund");
    expect(steps[1].href).toBeNull();
    expect(friendbotUrl(ADDRESS)).toBe(`https://friendbot.stellar.org/?addr=${ADDRESS}`);
  });

  it("si la red dice que la cuenta tiene fondos, el paso de fondear se salta solo", () => {
    const steps = guideSteps(base({ address: ADDRESS, funding: { state: "funded", xlm: "9999.9999" } }));
    expect(steps.find((s) => s.id === "fund")?.done).toBe(true);
    expect(nextStep(steps)?.id).toBe("seal");
  });

  it("tras fondear, el paso de sellar enlaza al formulario de la pregunta recomendada", () => {
    const steps = guideSteps(base({ address: ADDRESS, flags: { ...EMPTY_FLAGS, funded: true } }));
    const next = nextStep(steps);
    expect(next?.id).toBe("seal");
    expect(next?.href).toBe("/q/b19250ae-4ef0-462a-8f1f-80df85b31156#tu-tesis");
  });

  it("sin pregunta recomendada, sellar envía de vuelta a la lista del Radar", () => {
    const seal = guideSteps(base({ practice: null })).find((s) => s.id === "seal")!;
    expect(seal.href).toBe("/#preguntas");
  });

  it("haber sellado una tesis completa sellar y, de paso, fondear", () => {
    const steps = guideSteps(base({ address: ADDRESS, sealedAddresses: [ADDRESS] }));
    expect(steps.find((s) => s.id === "fund")?.done).toBe(true);
    expect(steps.find((s) => s.id === "seal")?.done).toBe(true);
    expect(nextStep(steps)?.id).toBe("verify");
  });

  it("el recibo guardado sigue contando tras recargar, cuando la wallet aún no se reconectó", () => {
    const steps = guideSteps(base({ sealedAddresses: [ADDRESS] }));
    expect(steps.find((s) => s.id === "seal")?.done).toBe(true);
    expect(nextStep(steps)?.id).toBe("wallet");
  });

  it("sin pregunta resuelta el paso de verificar no se muestra", () => {
    const steps = guideSteps(base({ verify: null }));
    expect(steps.map((s) => s.id)).toEqual(["wallet", "fund", "seal"]);
  });

  it("todo hecho: no queda paso siguiente", () => {
    const steps = guideSteps(
      base({ address: ADDRESS, sealedAddresses: [ADDRESS], flags: { funded: true, verified: true, dismissed: false } }),
    );
    expect(nextStep(steps)).toBeNull();
    expect(steps.every((s) => s.done)).toBe(true);
  });

  it("los textos no prometen dinero ni apuestas", () => {
    for (const s of guideSteps(base({ address: ADDRESS }))) {
      expect(`${s.title} ${s.hint}`).not.toMatch(/apuest(a|e)r|ganar|gana\b|premio|rentab/i);
    }
  });
});

describe("lectura de datos guardados", () => {
  it("las marcas rotas vuelven al estado inicial", () => {
    expect(parseFlags(null)).toEqual(EMPTY_FLAGS);
    expect(parseFlags("{no es json")).toEqual(EMPTY_FLAGS);
    expect(parseFlags('{"funded":"sí","verified":true}')).toEqual({ funded: false, verified: true, dismissed: false });
  });

  it("extrae las direcciones únicas de los recibos y tolera basura", () => {
    const raw = JSON.stringify({
      a: { forecaster: ADDRESS },
      b: { forecaster: ADDRESS },
      c: { forecaster: 5 },
      d: null,
    });
    expect(sealedAddressesFrom(raw)).toEqual([ADDRESS]);
    expect(sealedAddressesFrom(null)).toEqual([]);
    expect(sealedAddressesFrom("[[")).toEqual([]);
  });
});

describe("almacén", () => {
  it("guarda las marcas y una pestaña nueva las recuerda", () => {
    const storage = memoryStorage();
    const store = createGuideStore(storage);
    expect(store.getSnapshot().flags).toEqual(EMPTY_FLAGS);
    store.update({ dismissed: true });
    expect(JSON.parse(storage.getItem(GUIDE_KEY)!)).toMatchObject({ dismissed: true });
    expect(createGuideStore(storage).getSnapshot().flags.dismissed).toBe(true);
    store.update({ dismissed: false });
    expect(store.getSnapshot().flags.dismissed).toBe(false);
  });

  it("combina las marcas con los recibos del formulario de tesis", () => {
    const storage = memoryStorage({ [RECEIPTS_KEY]: JSON.stringify({ tx1: { forecaster: ADDRESS } }) });
    expect(createGuideStore(storage).getSnapshot().sealedAddresses).toEqual([ADDRESS]);
  });

  it("el snapshot es la misma referencia mientras nada cambie y avisa al cambiar", () => {
    const store = createGuideStore(memoryStorage());
    const first = store.getSnapshot();
    expect(store.getSnapshot()).toBe(first);
    let calls = 0;
    store.subscribe(() => calls++);
    store.update({ funded: true });
    expect(calls).toBe(1);
    expect(store.getSnapshot()).not.toBe(first);
    expect(store.getSnapshot().flags.funded).toBe(true);
  });

  it("si el almacenamiento falla, las marcas viven en memoria", () => {
    const broken = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
    };
    const store = createGuideStore(broken);
    expect(store.getSnapshot().flags).toEqual(EMPTY_FLAGS);
    store.update({ dismissed: true });
    expect(store.getSnapshot().flags.dismissed).toBe(true);
  });
});
