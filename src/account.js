import * as cloud from "./cloud";
import { supported } from "./oauth";
import { validAddress, evaluate } from "./password";
import { createElement, Eye, EyeOff, Mail, ShieldCheck } from "lucide";
import { esc } from "./site";
import mascot from "../assets/poses/aceno.webp";
const icon = (x) => createElement(x).outerHTML;
const names = { google: "Google", linkedin_oidc: "LinkedIn" };
const button = (action, label, primary = false) =>
  '<button type="button" data-action="auth:' +
  action +
  '" class="' +
  (primary ? "primary" : "") +
  '">' +
  label +
  "</button>";
const prompt = '<p id="authMsg" role="alert" tabindex="-1"></p>';
let page = "login",
  address = "",
  user = null,
  config,
  waiting = false;
const titles = {
  login: "Entrar na minha conta",
  register: "Criar minha conta",
  verify: "Confirme seu e-mail",
  forgot: "Recuperar acesso",
  code: "Recupere sua senha",
  received: "Qual código você recebeu?",
  reset: "Escolha outra senha",
};
const email = () =>
  '<label>E-mail<input id="mail" type="email" required maxlength="254" inputmode="email" autocapitalize="none" autocomplete="email" placeholder="voce@exemplo.com" value="' +
  esc(address) +
  '"></label>';
function password(repeat) {
  return (
    '<label for="pass">' +
    (repeat ? "Nova senha" : "Senha") +
    '</label><div class="secret"><input type="password" id="pass" required autocomplete="' +
    (repeat ? "new" : "current") +
    '-password"><button type="button" aria-label="Mostrar senha" data-action="auth:toggle">' +
    icon(Eye) +
    "</button></div>" +
    (repeat
      ? '<small id="strength" aria-live="polite">Use pelo menos 15 caracteres. Uma frase com palavras variadas ajuda.</small><label>Repita a senha<input id="again" type="password" autocomplete="new-password" required></label>'
      : "")
  );
}
function choices() {
  return Object.entries(names)
    .filter(([k]) => supported && config?.external?.[k])
    .map(([k, n]) =>
      user?.identities?.some((i) => i.provider === k)
        ? "<small>" + esc(n) + " vinculado</small>"
        : button(k, (user ? "Vincular " : "Continuar com ") + n),
    )
    .join("");
}
function codePanel() {
  const recovery = page === "code";
  return `<section class="authBox codePanel">
    <div class="codeHeading"><span class="paperBuddy" aria-hidden="true" style="background-image:url(${mascot})"></span>
    <div><small>${recovery ? "Recuperação" : "Cadastro"}</small><h1>${titles[page]}</h1></div></div>
    <p id="codeHint">Use o código mais recente que recebeu por e-mail. Confira também a pasta de spam.</p>
    ${email()}
    <label>Código do e-mail<input id="otp" autocomplete="one-time-code" autocapitalize="none" spellcheck="false" inputmode="numeric" dir="ltr" aria-describedby="codeHint authMsg" required></label>
    ${prompt}
    ${button("verify", recovery ? "Verificar código" : "Confirmar e entrar", true)}
    ${button("resend", "Reenviar código")}
    <details class="codeHelp"><summary>Recebi um link. O que faço?</summary>
      <p>${
        recovery
          ? "A troca de senha aqui precisa de um código. Se o e-mail só tiver um link, peça ajuda ao suporte do Dobli."
          : "Se já abriu o link, volte para entrar com e-mail e senha, mesmo que a página não tenha carregado. Se ainda faltar confirmar, peça um novo e-mail."
      }</p></details>
    ${button("return", "Voltar para entrar")}
  </section>`;
}

export function panel({ studio = false } = {}) {
  if (page === "verify" || page === "code") return codePanel();
  if (page === "received")
    return `<section class="authBox"><i>${icon(Mail)}</i><h1>${titles.received}</h1>
      <p>Escolha o assunto do e-mail. Você pode usar o código que já recebeu.</p>
      ${button("resumeConfirm", "Confirmar meu cadastro")}
      ${button("resumeRecover", "Recuperar minha senha")}
      ${button("return", "Voltar para entrar")}</section>`;
  const body =
    page === "login"
      ? (studio
          ? "<p>Use sua conta Dobli. Para publicar modelos, você precisa de autorização do responsável pelo catálogo.</p>"
          : "<p>Entre para acessar suas cópias. Para editar neste aparelho, você não precisa de conta.</p>") +
        email() +
        password(false) +
        prompt +
        button("login", "Entrar", true) +
        button("forgot", "Esqueci minha senha") +
        button("received", "Já tenho um código") +
        (studio ? "" : '<div id="socialAuth"></div>') +
        button("register", "Criar conta")
      : page === "register"
        ? (studio
            ? "<p>Confirme o e-mail para entrar. O cadastro não concede permissão para publicar.</p>"
            : "<p>Vamos confirmar seu endereço antes de liberar as cópias privadas.</p>") +
          email() +
          password(true) +
          prompt +
          button("signup", "Criar conta e receber e-mail", true)
        : page === "forgot"
          ? "<p>Informe o e-mail usado no cadastro para receber as instruções.</p>" +
            email() +
            prompt +
            button("send", "Enviar instruções", true)
          : password(true) + prompt + button("save", "Salvar nova senha", true);
  return (
    '<section class="authBox"><i>' +
    icon(page === "forgot" ? Mail : ShieldCheck) +
    "</i><h1>" +
    (studio && page === "login" ? "Entrar no painel" : titles[page]) +
    "</h1>" +
    body +
    (page === "login" ? "" : button("return", "Voltar para entrar")) +
    "</section>"
  );
}
export const links = () => '<div id="socialAuth"></div>' + prompt;
export function reset(clearDevice = true) {
  if (page === "reset") cloud.logout(clearDevice).catch(() => {});
  page = "login";
  address = "";
  user = null;
}
export function back(clearDevice = true) {
  if (page === "login") return false;
  if (page === "reset") cloud.logout(clearDevice).catch(() => {});
  page = "login";
  return true;
}
function message(msg) {
  const el = document.querySelector("#authMsg");
  if (el) {
    el.textContent = msg;
    el.focus();
  }
}
let timer;
export function bind() {
  const area = document.querySelector("#socialAuth");
  if (area) {
    const draw = () => {
      area.innerHTML = choices();
    };
    if (config) draw();
    else
      cloud
        .settings()
        .then((x) => {
          config = x;
          draw();
        })
        .catch(() => {});
  }
  const pass = document.querySelector("#pass"),
    hint = document.querySelector("#strength");
  if (pass && hint) {
    const check = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (!pass.isConnected) return;
        const value = pass.value;
        const issue = await evaluate(
          value,
          document.querySelector("#mail")?.value.trim() || address,
        );
        if (pass.value === value) {
          hint.textContent =
            issue || "Boa escolha. Repita a senha para confirmar.";
          hint.classList.toggle("valid", !issue);
        }
      }, 260);
    };
    pass.oninput = check;
    if (document.querySelector("#mail"))
      document.querySelector("#mail").oninput = check;
  }
  const otp = document.querySelector("#otp");
  if (otp) {
    const input = document.querySelector("#mail");
    const clearStatus = () => {
      const status = document.querySelector("#authMsg");
      if (status) status.textContent = "";
      otp.removeAttribute("aria-invalid");
    };
    input.oninput = () => {
      otp.value = "";
      clearStatus();
    };
    otp.oninput = () => {
      const clean = otp.value.replace(/[\s-]/g, "");
      if (clean !== otp.value && /^\d*$/.test(clean)) otp.value = clean;
      clearStatus();
    };
  }
  const box = document.querySelector(".authBox");
  if (box)
    box.onkeydown = (e) => {
      if (e.key === "Enter" && e.target.matches("input")) {
        e.preventDefault();
        if (otp && e.target.id === "mail") otp.focus();
        else box.querySelector("button.primary")?.click();
      }
    };
}
export async function handle(
  action,
  render,
  complete,
  ask,
  clearDevice = true,
) {
  if (waiting) return;
  const pass = document.querySelector("#pass"),
    field = document.querySelector("#mail");
  if (action === "toggle") {
    const open = pass.type === "password";
    pass.type = open ? "text" : "password";
    const toggle = pass.nextElementSibling;
    toggle.setAttribute("aria-label", open ? "Ocultar senha" : "Mostrar senha");
    toggle.innerHTML = icon(open ? EyeOff : Eye);
    return;
  }
  if (field) address = field.value.trim();
  function show(x) {
    page = x;
    render();
  }
  if (["register", "forgot", "received"].includes(action)) return show(action);
  if (action === "resumeConfirm") return show("verify");
  if (action === "resumeRecover") return show("code");
  if (action === "return") {
    back(clearDevice);
    return render();
  }
  const anchor = document.querySelector("#authMsg");
  const social = Object.hasOwn(names, action);
  if (!social && field && (!validAddress(address) || !field.checkValidity())) {
    message(
      "Confira o endereço. Use um e-mail completo, como nome@exemplo.com.",
    );
    field.focus();
    return;
  }
  const primary = document.querySelector(".authBox .primary");
  const codeField = document.querySelector("#otp");
  const resendButton = document.querySelector('[data-action="auth:resend"]');
  waiting = true;
  if (primary) primary.disabled = true;
  if (codeField) {
    codeField.readOnly = field.readOnly = true;
    resendButton.disabled = true;
  }
  try {
    let result;
    if (social) {
      if (!config?.external?.[action]) return;
      if (
        user &&
        !(await ask(
          "Vincular " + names[action] + "?",
          "<p>Essa conta poderá entrar no Dobli e acessar as cópias de " +
            esc(user.email) +
            ". Seus dados profissionais não serão importados.</p>",
          "Vincular conta",
        ))
      )
        return;
      result = await cloud.social(action, user);
    } else if (action === "signup" || action === "save") {
      const secret = pass.value;
      const issue = await evaluate(secret, address);
      if (!anchor.isConnected) return;
      if (issue) return message(issue);
      if (secret !== document.querySelector("#again")?.value)
        return message("As senhas precisam ser iguais.");
      if (action === "save") {
        const signedOut = await cloud.changePassword(secret);
        if (anchor.isConnected) {
          show("login");
          message(
            signedOut
              ? "Senha atualizada. Entre com a nova senha."
              : "Senha atualizada. Não consegui confirmar a saída em todos os aparelhos. Entre com a nova senha e confira seus outros aparelhos.",
          );
        }
        return;
      }
      config = await cloud.settings();
      if (!anchor.isConnected) return;
      if (config.mailer_autoconfirm !== false)
        return message(
          "A confirmação de e-mail está indisponível. Tente mais tarde.",
        );
      result = await cloud.login(true, address, secret);
      if (!result && anchor.isConnected) return show("verify");
    } else if (action === "login") {
      if (!pass.value) return message("Digite sua senha.");
      result = await cloud.login(false, address, pass.value);
    } else if (action === "send" || action === "resend") {
      if (page === "verify") await cloud.resend(address);
      else await cloud.recover(address);
      if (!anchor.isConnected) return;
      if (action === "send") return show("code");
      codeField.value = "";
      codeField.removeAttribute("aria-invalid");
      return message(
        "Se a solicitação for válida, você receberá outro e-mail.",
      );
    } else if (action === "verify") {
      const code = codeField.value.trim();
      if (!/^\d{6,10}$/.test(code)) {
        codeField.setAttribute("aria-invalid", "true");
        message("Confira os números do código que chegou por e-mail.");
        codeField.focus();
        return;
      }
      const changing = page === "code";
      result = await cloud.verify(address, code, changing);
      if (changing && anchor.isConnected) return show("reset");
    } else return;
    if (!anchor.isConnected) {
      if (!user) await cloud.logout(clearDevice);
      return;
    }
    user = result;
    page = "login";
    address = "";
    await complete(result.email, result.id);
  } catch (e) {
    if (!anchor.isConnected) return;
    if (e.code === "email_not_confirmed" || e.message === "unconfirmed")
      return show("verify");
    if (
      action === "verify" &&
      (e.status === 0 ||
        e.status >= 500 ||
        e.name === "AuthRetryableFetchError" ||
        e instanceof TypeError)
    )
      return message(
        "Não consegui verificar agora. Confira sua conexão e tente de novo.",
      );
    if (action === "verify" && e.status !== 429) {
      codeField.setAttribute("aria-invalid", "true");
    }
    message(
      e.status === 429
        ? "Aguarde um pouco antes de tentar novamente."
        : e.code === "weak_password"
          ? "Escolha uma senha mais difícil de adivinhar."
          : e.code === "same_password"
            ? "Escolha uma senha diferente da anterior."
            : e.message === "popup"
              ? "Permita abrir a janela de login e tente de novo."
              : social
                ? "Não foi possível concluir com " +
                  names[action] +
                  ". Confira a conta e tente novamente."
                : action === "verify"
                  ? "O código pode estar incorreto, vencido ou já usado. Confira o e-mail mais recente ou peça outro código."
                  : action === "login"
                    ? "Confira o e-mail, a senha e sua conexão."
                    : "Não foi possível concluir. Confira sua conexão e tente de novo.",
    );
  } finally {
    waiting = false;
    if (primary) primary.disabled = false;
    if (codeField) {
      codeField.readOnly = field.readOnly = false;
      resendButton.disabled = false;
    }
  }
}
export function resumed(value) {
  user = value;
}
