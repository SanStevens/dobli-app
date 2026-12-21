// One local engine, shared by the selected design and its thumbnails. The
// browser can run the identical factory inline when Web Workers are disabled.
let worker,
  inline,
  seq = 0,
  disabled = false,
  expiry;
const pending = new Map();
function start(factory) {
  const engine = factory();
  self.onmessage = async ({ data: { id, method, args } }) => {
    try {
      const bytes = await engine[method](...args);
      self.postMessage({ id, bytes }, [bytes.buffer]);
    } catch {
      self.postMessage({ id, failed: true });
    }
  };
}
function stop() {
  worker?.terminate();
  worker = null;
  clearTimeout(expiry);
}
export function releaseIdlePrint() {
  if (!pending.size) stop();
  inline = undefined;
}
function unavailable() {
  disabled = true;
  stop();
  for (const job of pending.values()) {
    clearTimeout(job.timer);
    job.fallback();
  }
  pending.clear();
}
function connect() {
  const path = URL.createObjectURL(
    new Blob(
      ["(", start.toString(), ")(", dobliPrintFactory.toString(), ");"],
      { type: "text/javascript" },
    ),
  );
  try {
    worker = new Worker(path);
    worker.onerror = (e) => {
      e.preventDefault();
      unavailable();
    };
    worker.onmessageerror = unavailable;
    worker.onmessage = ({ data: { id, bytes, failed } }) => {
      const job = pending.get(id);
      if (!job) return;
      clearTimeout(job.timer);
      pending.delete(id);
      if (failed) job.reject(Error("PDF"));
      else job.resolve(bytes);
      if (!pending.size) expiry = setTimeout(stop, 45000);
    };
  } finally {
    URL.revokeObjectURL(path);
  }
}
export function requestPrint(method, args) {
  return new Promise((resolve, reject) => {
    const fallback = () =>
      Promise.resolve()
        .then(() => (inline ??= dobliPrintFactory())[method](...args))
        .then(resolve, reject);
    if (disabled) return fallback();
    clearTimeout(expiry);
    const id = ++seq;
    pending.set(id, {
      fallback,
      resolve,
      reject,
      timer: setTimeout(unavailable, 30000),
    });
    try {
      if (!worker) connect();
      worker.postMessage({ id, method, args });
    } catch {
      unavailable();
    }
  });
}
export function warmPrint() {
  if (worker || disabled || typeof dobliPrintFactory !== "function") return;
  try {
    connect();
    expiry = setTimeout(stop, 45000);
  } catch {
    unavailable();
  }
}
