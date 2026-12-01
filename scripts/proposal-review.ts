/**
 * Revisión de propuestas de takers (HU-50), por CLI del curador:
 *   npm run proposal:review -- list [--all]
 *   npm run proposal:review -- show <id>
 *   npm run proposal:review -- accept <id> --note "texto" [--question <uuid>]
 *   npm run proposal:review -- reject <id> --note "texto"
 * Aceptar no publica la pregunta: el curador la redacta con la plantilla (`question:fx`,
 * `question:rain`) y la publica con `question:create`; `--question` enlaza el resultado.
 */
import { getProposal, listProposals, reviewProposal } from "@/server/db/proposals";

import { openContext, run } from "./lib/context";

run(async () => {
  const args = process.argv.slice(2);
  const [command, id] = args;
  const flag = (name: string) => {
    const i = args.indexOf(name);
    return i === -1 ? undefined : args[i + 1];
  };
  const ctx = await openContext();
  try {
    if (command === "list") {
      const rows = await listProposals(ctx.db, args.includes("--all") ? undefined : "submitted");
      if (rows.length === 0) console.log("no hay propuestas pendientes");
      for (const r of rows) console.log(`${r.id}  ${r.status.padEnd(9)}  ${r.proposal.country}  ${r.proposal.question}`);
    } else if (command === "show" && id) {
      const p = await getProposal(ctx.db, id);
      if (!p) throw new Error("no existe esa propuesta");
      console.log(JSON.stringify(p, null, 2));
    } else if ((command === "accept" || command === "reject") && id) {
      const note = flag("--note");
      if (!note) throw new Error("falta --note con el motivo de la decisión");
      const done = await reviewProposal(ctx.db, id, command === "accept" ? "accepted" : "rejected", note, flag("--question"));
      console.log(`${done.id} → ${done.status}`);
    } else {
      throw new Error("uso: proposal:review -- list [--all] | show <id> | accept <id> --note … | reject <id> --note …");
    }
  } finally {
    await ctx.sql.end();
  }
});
