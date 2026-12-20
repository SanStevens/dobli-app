function sheet(title, explanation) {
  const dialog = document.createElement("dialog");
  dialog.className = "review handoff";
  dialog.innerHTML = "<h2></h2><p></p>";
  dialog.querySelector("h2").textContent = title;
  dialog.querySelector("p").textContent = explanation;
  dialog.setAttribute("aria-label", title);
  document.body.append(dialog);
  return dialog;
}
function action(label, handler, cls = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.className = cls;
  b.onclick = handler;
  return b;
}
export function chooseShare(portfolio) {
  return new Promise((resolve) => {
    const dialog = sheet(
      "Enviar no WhatsApp",
      "Escolha o que enviar. Você confirma o destinatário no WhatsApp.",
    );
    dialog.append(
      action("Enviar PDF", () => dialog.close("pdf"), "whats"),
      action(
        portfolio ? "Enviar link do site" : "Enviar link do currículo",
        () => dialog.close("link"),
        "siteSave",
      ),
      action("Cancelar", () => dialog.close()),
    );
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue);
    };
    dialog.showModal();
  });
}
export async function copyText(value, nativeCopy) {
  if (nativeCopy) {
    nativeCopy(value);
    return false;
  }
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    // Local viewers may expose neither the Clipboard API nor automatic copy.
    const field = document.createElement("textarea");
    field.readOnly = true;
    field.value = value;
    field.setAttribute("aria-label", "Texto para copiar");
    document.body.append(field);
    field.select();
    try {
      if (document.execCommand?.("copy")) return true;
    } catch {
      /* Keep manual selection available. */
    } finally {
      field.remove();
    }
    const d = sheet(
      "Copiar manualmente",
      "Toque e segure o texto selecionado e escolha Copiar.",
    );
    d.append(
      field,
      action("Fechar", () => d.close(), "primary"),
    );
    d.onclose = () => d.remove();
    d.showModal();
    field.focus();
    field.select();
    return false;
  }
}
export function downloadFile(file, host, sharing) {
  const address = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = address;
  link.download = file.name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(address), 30000);
  }
  if (!host) return;
  host.hidden = false;
  const title = document.createElement("b"),
    hint = document.createElement("p");
  title.textContent = file.name + " pronto para baixar";
  hint.textContent = sharing
    ? "Procure o PDF em Downloads e anexe na conversa do WhatsApp."
    : "Confira a pasta Downloads. Se o arquivo não aparecer, abra o Dobli no navegador e tente novamente.";
  host.replaceChildren(
    title,
    hint,
    action("Tentar baixar de novo", () => downloadFile(file, host, sharing)),
  );
  if (file.type === "text/html") {
    host.append(
      action("Conferir meu site", async () => {
        const d = sheet(
          "Seu site em HTML",
          "Esta é uma prévia do arquivo gerado. Nada foi publicado.",
        );
        d.classList.add("siteCheck");
        const frame = document.createElement("iframe");
        frame.title = "Prévia do arquivo HTML";
        frame.setAttribute("sandbox", "allow-scripts");
        frame.srcdoc = await file.text();
        if (!host.isConnected) return;
        d.append(
          frame,
          action("Fechar prévia", () => d.close(), "primary"),
        );
        d.onclose = () => d.remove();
        d.showModal();
      }),
    );
  }
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    host.append(
      action("Compartilhar arquivo", async () => {
        try {
          await navigator.share({ files: [file] });
        } catch (e) {
          if (e.name !== "AbortError")
            hint.textContent =
              "Não consegui abrir os aplicativos. Tente o download.";
        }
      }),
    );
  }
  host.scrollIntoView({ block: "nearest" });
}
