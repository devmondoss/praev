/** Se ejecuta una vez al iniciar el servidor. Solo arranca la operación local si está habilitada. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startLocalOps } = await import("@/server/ops/instance");
  startLocalOps();
}
