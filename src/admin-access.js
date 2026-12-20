import {
  createElement,
  LockKeyhole,
  LogOut,
  ShieldCheck,
  Copy,
  RefreshCw,
} from "lucide";
import * as identity from "./account";
import { canPublish, logout } from "./cloud";
import { ask } from "./feedback";

const icon = (i) => createElement(i).outerHTML;
const $ = (id) => document.getElementById(id);

export function studioAccess(changed) {
  let session,
    authorized = false,
    checking = false,
    busy = false;
  const area = $("permission");
  area.innerHTML = `
    <div class="permissionRow">
      <div class="permissionTitle">${icon(ShieldCheck)}<div><b id="permissionTitle"></b><small id="permissionAccount"></small></div></div>
      <button id="recheck">${icon(RefreshCw)}Verificar acesso</button>
    </div>
    <div id="requestHelp">
      <p id="permissionHint"></p>
      <details><summary>Como pedir autorização?</summary>
        <p>Envie este identificador ao responsável pelo catálogo por um canal privado. Nunca envie sua senha nem o código do e-mail. Depois da aprovação, toque em Verificar acesso.</p>
        <div class="identifier"><code id="uid"></code><button id="copyUid">${icon(Copy)}Copiar ID</button></div>
        <small id="copied" role="status"></small>
      </details>
    </div>`;
  $("copyUid").onclick = async () => {
    const current = session;
    try {
      await navigator.clipboard.writeText(current.id);
      if (session === current)
        $("copied").textContent = "Identificador copiado.";
    } catch {
      if (session !== current) return;
      const range = document.createRange();
      range.selectNodeContents($("uid"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      $("copied").textContent = "Use a opção Copiar do aparelho.";
    }
  };
  function render() {
    area.hidden = !session;
    $("account").innerHTML = session
      ? icon(LogOut) + "Sair do painel"
      : icon(LockKeyhole) + "Entrar no painel";
    $("account").disabled = busy;
    $("recheck").disabled = busy || checking;
    $("permissionAccount").textContent = session?.email || "";
    $("uid").textContent = session?.id || "";
    $("requestHelp").hidden = !session || authorized || checking;
    $("permissionTitle").textContent = checking
      ? "Verificando acesso…"
      : authorized
        ? "Publicação autorizada"
        : "Acesso para visualizar";
    area.classList.toggle("granted", authorized);
    if (!session || authorized) {
      area.querySelector("details").open = false;
      $("copied").textContent = "";
    }
  }
  async function verify() {
    if (!session || checking) return false;
    const current = session;
    checking = true;
    authorized = false;
    render();
    changed();
    try {
      const grant = await canPublish();
      if (current !== session) return false;
      authorized = grant === true;
      $("permissionHint").textContent =
        "Você pode criar rascunhos e conferir prévias. A publicação exige autorização.";
    } catch {
      if (current !== session) return false;
      $("permissionHint").textContent =
        "Não consegui confirmar a permissão. Confira a conexão e tente de novo ou entre novamente.";
    } finally {
      if (current === session) {
        checking = false;
        render();
        changed();
      }
    }
    return authorized;
  }
  $("recheck").onclick = verify;
  $("account").onclick = async () => {
    if (busy) return;
    if (session) {
      session = null;
      authorized = checking = false;
      busy = true;
      identity.reset(false);
      render();
      changed(true);
      await logout(false).catch(() => {});
      busy = false;
      render();
      return;
    }
    const d = document.createElement("dialog");
    d.className = "review studioLogin";
    d.setAttribute("aria-labelledby", "loginTitle");
    const draw = () => {
      d.innerHTML =
        identity.panel({ studio: true }) +
        '<button id="cancelLogin">Cancelar</button>';
      d.querySelector("h1").id = "loginTitle";
      identity.bind();
      const first = d.querySelector("input");
      const focus =
        (first?.value && d.querySelector("#otp")) ||
        first ||
        d.querySelector("button");
      focus?.focus({ preventScroll: true });
      d.scrollTop = 0;
    };
    const complete = async (email, id) => {
      if (!d.open || !email || !id) {
        await logout(false);
        return;
      }
      session = { email, id };
      d.close();
      changed(true);
      await verify();
    };
    d.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "cancelLogin") return d.close();
      if (busy || !b.dataset.action) return;
      busy = true;
      render();
      try {
        await identity.handle(
          b.dataset.action.slice(5),
          draw,
          complete,
          ask,
          false,
        );
      } finally {
        busy = false;
        render();
      }
    };
    d.onclose = () => {
      d.remove();
      identity.reset(false);
    };
    document.body.append(d);
    draw();
    d.showModal();
  };
  render();
  return {
    get allowed() {
      return authorized && !!session && !checking;
    },
    get signedIn() {
      return !!session;
    },
    verify,
    lock(value) {
      busy = value;
      render();
    },
  };
}
