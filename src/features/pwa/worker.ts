export const offlineBuild = process.env.NODE_ENV === "production";
const workerPath = offlineBuild ? "/offline-sw.js" : "/sw.js";
let registrationPromise: Promise<ServiceWorkerRegistration> | undefined;

async function register() {
  const workers = navigator.serviceWorker;
  const desired = new URL(workerPath, location.origin).href;
  const existing = await workers.getRegistration("/");
  if (existing?.active?.scriptURL === desired && existing.active.state === "activated") {
    if (navigator.onLine) void existing.update().catch(() => {});
    return existing;
  }
  const registration = await workers.register(workerPath, { scope: "/", updateViaCache: "none" });
  const worker = [registration.installing, registration.waiting, registration.active].find(item => item?.scriptURL === desired);
  if (!worker) throw new Error("No se pudo preparar la cartera.");
  return new Promise<ServiceWorkerRegistration>((resolve, reject) => {
    function check() {
      if (worker!.state === "activated" || worker!.state === "redundant") {
        worker!.removeEventListener("statechange", check);
        if (worker!.state === "activated") resolve(registration);
        else reject(new Error("La descarga de la cartera quedó incompleta."));
      }
    }
    worker.addEventListener("statechange", check);
    check();
  });
}

export function walletWorker() {
  registrationPromise ??= register().catch(error => {
    registrationPromise = undefined;
    throw error;
  });
  return registrationPromise;
}
