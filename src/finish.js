import {
  Check,
  Copy,
  FileDown,
  Globe,
  House,
  Link,
  Share2,
  X,
  QrCode,
  Phone,
} from "lucide";
import { esc } from "./site";
import { proposal } from "./links";
import { finale } from "./visual";

function whatsapp(svg) {
  return '<span class="waBubble" aria-hidden="true">' + svg(Phone) + "</span>";
}
export function finishScreen({ editor, svg, btn, report }) {
  const { portfolio, data, deleteToken } = editor;
  const link = editor.outdated ? "" : editor.link;
  const kind = portfolio ? "portfólio" : "currículo";
  const display = link
    ? link.replace(/^https:\/\//, "")
    : proposal(data.name, portfolio);
  const address = link
    ? esc(display)
    : esc(display).replace("/portfolio", "<wbr>/portfolio");
  const state = editor.outdated
    ? "Prévia · Versão anterior online"
    : link
      ? deleteToken
        ? "Publicado"
        : "Link informado"
      : "Prévia · Não publicado";
  const manage = link ? "Ver link e QR code" : "Usar link publicado";
  return `<header class="finishHead">
    <button type="button" aria-label="Voltar à prévia" data-action="back">${svg(X)}</button>
    <span>${svg(Check)} Pronto</span>
    ${btn("reviewPrint", "Revisar" + (report.count ? "<strong>" + report.count + "</strong>" : ""), "reviewBadge" + (report.count ? " hasWarnings" : ""))}</header>
    ${finale(portfolio)}
    <section class="linkBox" aria-labelledby="linkLabel">
      <h2 id="linkLabel">${svg(Link)} Link do seu ${kind} online</h2>
      <div class="addressBar">
        <span class="displayLink" dir="ltr">${address}</span>
        ${link ? "<i>" + svg(Check) + "</i>" : ""}
        ${btn("copy", svg(Copy) + "Copiar link", "copyLink")}
      </div>
      <div class="linkMeta"><span>${state}</span>${portfolio ? "" : btn("online", manage)}</div>
      <p>Qualquer pessoa com o link poderá visualizar o seu perfil.</p>
    </section>
    <div class="finishButtons">
      ${btn("share", whatsapp(svg) + "Enviar no WhatsApp", "whats")}
      ${btn("pdf", svg(FileDown) + "Baixar " + kind + " em PDF", "downloadPdf")}
      ${portfolio ? btn("publish", svg(Share2) + "Compartilhar meu site", "siteShare") + btn("html", svg(Globe) + "Salvar meu site", "siteSave") : ""}
    </div>
    <div id="fileFeedback" role="status" hidden></div>
    ${btn("home", svg(House) + "Voltar para o início", "goStart")}`;
}

export function linkScreen({ editor, svg, btn, canPublish }) {
  const { link, portfolio, deleteToken } = editor;
  const kind = portfolio ? "site" : "currículo";
  const heading = portfolio ? "Compartilhar meu site" : "Link do seu currículo";
  const suggested = proposal(editor.data.name, portfolio);
  return `<section class="linkManager">
    <h1>${heading}</h1>
    ${
      editor.outdated
        ? `<div class="linkedSheet"><h2>Versão anterior publicada</h2><p>O site no ar ainda mostra a versão anterior. Para enviar as alterações agora, baixe o PDF ou salve o novo arquivo HTML.</p><strong>${esc(link)}</strong></div>
    ${btn("unpublish", "Retirar do ar")}`
        : link
          ? `<div class="linkedSheet">
      <h2>${svg(QrCode)} QR code do seu ${kind}</h2>
      <img id="qr" alt="QR code do seu ${kind}" width="184" height="184">
      <strong>${esc(link)}</strong>
      <p>Qualquer pessoa com o link poderá visualizar o seu perfil.</p>
      ${!deleteToken ? "<small>Confira o endereço antes de enviar. As edições no Dobli não atualizam o conteúdo de outro site.</small>" : ""}</div>
      ${btn("copy", svg(Copy) + "Copiar link", "copyLink")}
      ${btn("wa", whatsapp(svg) + "Enviar link no WhatsApp", "whats")}
      ${deleteToken ? btn("unpublish", "Retirar do ar") : btn("resetLink", "Remover link deste rascunho")}
    `
          : `<div class="linkedSheet proposed"><span>Prévia · Não publicado</span><strong>${esc(suggested)}</strong>
      <p>Este endereço é uma sugestão. Ele ainda não abre seu ${kind}.</p></div>
      ${
        canPublish && portfolio
          ? "<p>Confira seus dados antes de publicar. O link expira em 30 dias.</p>" +
            btn("confirm", "Publicar agora", "primary")
          : ""
      }
      <label for="address">Já publicou seu ${kind}? Cole o endereço</label>
      <input id="address" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="900" placeholder="https://meusite.com">
      <p>O link fica neste rascunho, só neste aparelho. Confira se ele abre o documento certo.</p>
      ${btn("existing", svg(QrCode) + "Usar link e gerar QR code", "primary")}
      ${portfolio ? btn("html", svg(Globe) + "Salvar meu site", "siteSave") : ""}
      <div id="fileFeedback" role="status" hidden></div>
    `
    }
    ${btn("back", "Voltar para o documento", "backToFinish")}
  </section>`;
}
