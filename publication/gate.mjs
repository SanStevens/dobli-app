// Assets are injected at build time. No outside scripts, cookies or tracking.
export function gate(kind, status) {
  const blocked = status === "limited",
    cv = kind === "cv";
  const text = blocked
    ? "Muitas tentativas. Espere 10 minutos antes de tentar de novo."
    : status === "denied"
      ? "A senha não confere. Tente novamente."
      : "Peça a senha a quem enviou este link.";
  const assets =
    typeof DOBLI_GATE_ASSETS === "undefined" ? {} : DOBLI_GATE_ASSETS;
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="only light">
 <title>Link protegido · Dobli</title><style>
 @font-face{font-family:Inter;src:url("${assets.inter || ""}")}@font-face{font-family:Jakarta;src:url("${assets.title || ""}")}
 *{box-sizing:border-box}body{margin:0;background:#FFF8EC;color:#12211B;display:grid;place-items:center;min-height:100svh;padding:20px;font:16px/1.5 Inter,sans-serif}
 main{text-align:center;width:min(100%,410px);min-width:0}img{width:132px;height:132px;object-fit:contain}
 h1,button{font:800 clamp(24px,6vw,30px)/1.2 Jakarta,sans-serif;letter-spacing:-.04em}
 h1{margin:14px 0 24px}form{text-align:left;padding:20px;background:#fff;border-radius:24px;box-shadow:0 8px 30px #12211b0c;border:1px solid #12211b12}
 label{font-weight:700}input,button{display:block;width:100%;min-height:56px;border-radius:16px;padding:12px 16px}
 input{border:1px solid #c7d6cd;margin:9px 0;font:inherit}button{border:0;color:#12211B;font-size:17px;letter-spacing:0;cursor:pointer;background:${cv ? "#0FA36B" : "#FF6B4A"}}
 :focus-visible{outline:3px solid #0b754e;outline-offset:2px}p{font-size:14px;color:#41554c;margin:10px 0 20px}
 [role=alert]{color:#872d20}small{display:block;margin-top:20px;color:#41554c}
 @media(prefers-reduced-motion:no-preference){button{transition:transform .2s ease}button:active{transform:scale(.97)}}
 </style><main>${assets.mascot ? '<img alt="Dobli" src="' + assets.mascot + '">' : ""}
 <h1>${cv ? "Currículo" : "Portfólio"} protegido</h1>
 <form method="post" autocomplete="off">
 <label for="pw">Senha do link</label>
 <input id="pw" name="senha" type="password" required maxlength="72" autocomplete="off" aria-describedby="info">
 <p id="info" ${status === "locked" ? "" : "role=alert"}>${text}</p>
 <button type="submit">Abrir ${cv ? "currículo" : "portfólio"}</button></form>
 <small>Use apenas a senha deste link. Nunca digite a senha da sua conta.</small></main></html>`;
}
