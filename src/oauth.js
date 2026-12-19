const providers = ["google", "linkedin_oidc"];
const native = window.ReactNativeWebView;
const web =
  location.protocol === "https:" ||
  ["localhost", "127.0.0.1"].includes(location.hostname);
export const supported = (web || !!native) && !!crypto.subtle;
const redirect = native
  ? "dobli://auth/callback"
  : location.origin + location.pathname;
export function finishPopup() {
  const u = new URL(location.href);
  if (
    !web ||
    !window.opener ||
    !(
      u.searchParams.has("code") ||
      u.searchParams.has("error") ||
      u.hash.includes("error=")
    )
  )
    return false;
  window.history.replaceState(null, "", u.pathname);
  window.opener.postMessage(
    { type: "dobli-oauth", code: u.searchParams.get("code") },
    location.origin,
  );
  setTimeout(() => window.close(), 3000);
  return true;
}
function callback(popup, url) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => end(), 180000);
    const watch =
      popup &&
      setInterval(() => {
        if (popup.closed) end();
      }, 750);
    function end(code) {
      clearTimeout(timeout);
      clearInterval(watch);
      window.removeEventListener("message", receive);
      delete window.dobliOAuth;
      popup?.close();
      if (typeof code === "string" && code.length > 0 && code.length < 2048)
        resolve(code);
      else reject(Error("cancelled"));
    }
    function receive(event) {
      if (
        event.source === popup &&
        event.origin === location.origin &&
        event.data?.type === "dobli-oauth"
      )
        end(event.data.code);
    }
    if (native) {
      window.dobliOAuth = end;
      native.postMessage(JSON.stringify({ action: "oauth", data: url }));
    } else {
      window.addEventListener("message", receive);
      popup.location.replace(url);
    }
  });
}
export async function external(auth, provider, user) {
  if (!supported || !providers.includes(provider)) throw Error("provider");
  const popup = native
    ? null
    : window.open("about:blank", "_blank", "popup,width=480,height=720");
  if (!native && !popup) throw Error("popup");
  try {
    const options = { redirectTo: redirect, skipBrowserRedirect: true };
    const { data, error } = await (user
      ? auth.linkIdentity({ provider, options })
      : auth.signInWithOAuth({ provider, options }));
    if (error) throw error;
    const dest = new URL(data.url);
    if (
      dest.protocol !== "https:" ||
      dest.username ||
      dest.password ||
      ![
        "bqyfkginaeyrnwtrlbwu.supabase.co",
        "accounts.google.com",
        "www.linkedin.com",
        "linkedin.com",
      ].includes(dest.host)
    )
      throw Error("provider");
    const code = await callback(popup, data.url);
    const response = await auth.exchangeCodeForSession(
      code,
      data.flowId ? { flowId: data.flowId } : undefined,
    );
    if (response.error) throw response.error;
    if (user && user.id !== response.data.user?.id) {
      await auth.signOut({ scope: "local" });
      throw Error("identity");
    }
    return response.data.user;
  } finally {
    popup?.close();
  }
}
