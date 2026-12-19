import * as cloud from "./cloud";
import { supported } from "./oauth";
import { validAddress, evaluate } from "./password";
import { createElement, Eye, EyeOff, Mail, ShieldCheck } from "lucide";
import { esc } from "./site";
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
  code: "Confira seu e-mail",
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
export function panel() {
  const body =
    page === "login"
      ? "<p>Entre para acessar suas cópias. Para editar neste aparelho, você não precisa de conta.</p>" +
        email() +
        password(false) +
        prompt +
        button("login", "Entrar", true) +
        button("forgot", "Esqueci minha senha") +
        '<div id="socialAuth"></div>' +
        button("register", "Criar conta")
      : page === "register"
        ? "<p>Vamos confirmar seu endereço antes de liberar as cópias privadas.</p>" +
          email() +
          password(true) +
          prompt +
          button("signup", "Criar e confirmar", true)
        : page === "forgot"
          ? "<p>Informe o e-mail usado no cadastro para receber as instruções.</p>" +
            email() +
            prompt +
            button("send", "Enviar instruções", true)
          : page === "reset"
            ? password(true) +
              prompt +
              button("save", "Salvar nova senha", true)
            : "<p>Se houver uma solicitação válida, confira a caixa de entrada e o spam de <b>" +
              esc(address) +
              "</b>.</p>" +
              (page === "verify"
                ? "<p>Se recebeu um link, abra-o e volte para entrar. Se recebeu um código, digite abaixo.</p>"
                : "<p>Use o código de recuperação enviado pelo Dobli.</p>") +
              '<label>Código do e-mail<input id="otp" autocomplete="one-time-code" inputmode="numeric" maxlength="10"></label>' +
              prompt +
              button(
                "verify",
                page === "verify" ? "Confirmar e entrar" : "Verificar código",
                true,
              ) +
              button("resend", "Reenviar e-mail");
  return (
    '<section class="authBox"><i>' +
    icon(["code", "verify", "forgot"].includes(page) ? Mail : ShieldCheck) +
    "</i><h1>" +
    titles[page] +
    "</h1>" +
    body +
    (page === "login" ? "" : button("return", "Voltar para entrar")) +
    "</section>"
  );
}
export const links = () => '<div id="socialAuth"></div>' + prompt;
export function reset() {
  if (page === "reset") cloud.logout().catch(() => {});
  page = "login";
  address = "";
  user = null;
}
export function back() {
  if (page === "login") return false;
  if (page === "reset") cloud.logout().catch(() => {});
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
  const box = document.querySelector(".authBox");
  if (box)
    box.onkeydown = (e) => {
      if (e.key === "Enter" && e.target.matches("input")) {
        e.preventDefault();
        box.querySelector("button.primary").click();
      }
    };
}
export async function handle(action, render, complete, ask) {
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
  if (["register", "forgot"].includes(action)) return show(action);
  if (action === "return") {
    back();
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
  waiting = true;
  if (primary) primary.disabled = true;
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
      if (issue) return message(issue);
      if (secret !== document.querySelector("#again")?.value)
        return message("As senhas precisam ser iguais.");
      if (action === "save") {
        await cloud.changePassword(secret);
        if (anchor.isConnected) {
          show("login");
          message("Senha atualizada. Entre com a nova senha.");
        }
        return;
      }
      config = await cloud.settings();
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
      return message(
        "Se a solicitação for válida, você receberá outro e-mail.",
      );
    } else if (action === "verify") {
      const code = document.querySelector("#otp").value.trim();
      if (!/^\d{6,10}$/.test(code))
        return message("Confira os números do código.");
      const changing = page === "code";
      result = await cloud.verify(address, code, changing);
      if (changing && anchor.isConnected) return show("reset");
    } else return;
    if (!anchor.isConnected) {
      if (!user) await cloud.logout();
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
                  ? "O código pode estar incorreto ou vencido. Confira ou solicite outro."
                  : action === "login"
                    ? "Confira o e-mail, a senha e sua conexão."
                    : "Não foi possível concluir. Confira sua conexão e tente de novo.",
    );
  } finally {
    waiting = false;
    if (primary) primary.disabled = false;
  }
}
export function resumed(value) {
  user = value;
}
