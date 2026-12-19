import { init, captureMessage, flush } from "@sentry/browser";
import { state, generation } from "./library";

const messages = {
  test: "Dobli | teste fictício de diagnóstico",
  action: "Dobli | falha de ação no editor",
  error: "Dobli | erro da interface",
  promise: "Dobli | operação interrompida",
};
let client,
  last = 0,
  confirmed = "";
const allowed = () =>
  state().diagnostics && ["saved", "ready", "saving"].includes(state().status);
export async function report(code) {
  if (!allowed() || !Object.hasOwn(messages, code)) return false;
  const test = code === "test",
    token = generation();
  if (!test && Date.now() - last < 60000) return false;
  if (!test) last = Date.now();
  // No session tracking, instrumentation, breadcrumbs, user data or original exceptions.
  client ??= init({
    dsn: "https://a033f8295db4b06438456cc1e0066274@o4512625057202176.ingest.us.sentry.io/4512627954810880",
    defaultIntegrations: false,
    sendDefaultPii: false,
    sendClientReports: false,
    maxBreadcrumbs: 0,
    transportOptions: {
      fetchOptions: { credentials: "omit", referrerPolicy: "no-referrer" },
    },
    beforeSend(e) {
      if (
        !allowed() ||
        e.extra?.epoch !== generation() ||
        !Object.values(messages).includes(e.message)
      )
        return null;
      return {
        event_id: e.event_id,
        timestamp: e.timestamp,
        platform: "javascript",
        level: "error",
        message: e.message,
        environment: e.message === messages.test ? "teste" : "editor",
      };
    },
  });
  if (!client) return false;
  if (!client.__dobliListener) {
    client.__dobliListener = true;
    client.on("afterSendEvent", (event, result) => {
      if (result?.statusCode >= 200 && result.statusCode < 300)
        confirmed = event.event_id;
    });
  }
  const id = captureMessage(messages[code], {
    level: "error",
    extra: { epoch: token },
  });
  if (test) {
    await flush(8000);
    return token === generation() && confirmed === id;
  }
}
export function monitor() {
  const log = (code) => {
    if (allowed()) report(code).catch(() => {});
  };
  window.addEventListener("error", () => log("error"));
  window.addEventListener("unhandledrejection", () => log("promise"));
}
