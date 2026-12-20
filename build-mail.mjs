import fs from "node:fs";
const messages = JSON.parse(
  fs.readFileSync("supabase/templates/messages.json", "utf8"),
);
function email(m) {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#fff8ec;color:#12211b;font:16px/1.55 Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fff8ec">
<tr><td align="center" style="padding:24px 14px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:500px;text-align:left">
<tr><td style="padding:0 6px 18px;font:800 32px/1.1 'Plus Jakarta Sans',Arial,sans-serif;letter-spacing:-1.6px;color:#08734c">dobli</td></tr>
<tr><td bgcolor="#ffffff" style="padding:26px 20px;border-radius:24px;border:1px solid #ebe4d6">
<p style="margin:0 0 8px;color:#08734c;font-size:14px;font-weight:bold">${m.label}</p>
<h1 style="margin:0 0 14px;font:800 25px/1.2 'Plus Jakarta Sans',Arial,sans-serif;letter-spacing:-.7px">${m.title}</h1>
<p style="margin:0 0 20px">${m.body}</p>
<div style="text-align:center;border-radius:16px;background:#e3f5ec;padding:16px 4px;color:#095c41">
<div style="font-size:14px">Código de uso único</div>
<div dir="ltr" style="font:700 26px/1.6 'Courier New',monospace;letter-spacing:2px">{{ .Token }}</div>
</div>
<p style="margin:20px 0 0">Fechou o Dobli? Na tela de entrada, toque em <strong>Já tenho um código</strong> e depois em <strong>${m.resume}</strong>.</p>
<p style="margin:18px 0 0;padding-top:16px;border-top:1px solid #ebe4d6;color:#475950;font-size:14px">Não compartilhe este código com ninguém. ${m.safety}</p>
</td></tr>
<tr><td align="center" style="padding:18px 0 0;color:#53675d;font-size:13px">Dobli · Dobra, monta e mostra.</td></tr>
</table></td></tr></table></body></html>`;
}
fs.mkdirSync("build/mail", { recursive: true });
for (const [key, m] of Object.entries(messages)) {
  m.html = email(m);
  fs.writeFileSync("build/mail/" + key + ".html", m.html);
}
const font = (name) =>
  "data:font/woff2;base64," +
  fs
    .readFileSync(
      "node_modules/@fontsource-variable/" +
        name +
        "/files/" +
        name +
        "-latin-wght-normal.woff2",
    )
    .toString("base64");
const preview = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dobli · E-mails da conta</title><style>
@font-face{font-family:Inter;src:url(${font("inter")})}
@font-face{font-family:Jakarta;src:url(${font("plus-jakarta-sans")})}
*{box-sizing:border-box}body{margin:0;background:#fff8ec;color:#12211b;font:16px/1.55 Inter,sans-serif}main{max-width:1080px;margin:auto;padding:24px 20px}header{display:flex;align-items:center;gap:20px}header i{flex:none;width:59.5px;height:66px;background:url(data:image/png;base64,${fs.readFileSync("assets/mascote.png").toString("base64")}) 0 -37.5px/176px auto no-repeat;mix-blend-mode:multiply}b{color:#095c41}h1,h2,button{font:800 28px/1.2 Jakarta,sans-serif;margin:0;letter-spacing:-.8px}h2{font-size:21px}nav{display:flex;gap:8px;margin:20px 0;flex-wrap:wrap}
button{font-size:15px;letter-spacing:0;min-height:56px;color:#12211b;border:1px solid #e8e0cf;border-radius:18px;background:white;padding:10px 14px;cursor:pointer;flex:1}button[aria-pressed=true]{background:#0fa36b;color:white;border:0}button:active{transform:scale(.98)}
article{display:grid;grid-template-columns:1.05fr 1fr;gap:20px;align-items:start}
iframe{border:1px solid #e8e0cf;border-radius:24px;width:100%;display:block;height:640px}
section{display:grid;gap:12px;padding:20px;background:white;border:1px solid #e8e0cf;border-radius:24px;min-width:0}section p{margin:0}
section button{color:#095c41;background:#e3f5ec;border:none;width:100%}textarea{font:14px/1.5 monospace;width:100%;min-height:160px;border:1px solid #e8e0cf;padding:10px;border-radius:14px;resize:vertical}small{font-size:14px;color:#475950}#status:empty{display:none}a{color:#086443}
@media(max-width:760px){article{grid-template-columns:minmax(0,1fr)}h1{font-size:23px}main{max-width:540px}nav button{padding:10px 6px;font-size:14px}}
</style></head><body><main><header><i aria-hidden="true"></i><div><b>dobli</b><h1>E-mails da conta</h1></div></header>
<p>Prévia com código fictício. Esta página não envia e-mails nem altera sua conta.</p>
<nav aria-label="Escolha a mensagem"><button id="confirmation">Ver cadastro</button><button id="recovery">Ver recuperação</button></nav>
<article><iframe title="Mensagem de exemplo" sandbox="allow-same-origin"></iframe>
<section><h2 id="name"></h2><small>Assunto</small><p id="subject"></p><button data-copy="subject">Copiar assunto</button>
<small>Mensagem para o Supabase</small><textarea aria-label="HTML da mensagem" readonly id="html" spellcheck="false"></textarea><button data-copy="html">Copiar mensagem</button><b id="status" role="status"></b>
<details><summary>Como aplicar no projeto</summary><p>No plano gratuito do Dobli, o Supabase exige SMTP próprio para alterar as mensagens. Primeiro, verifique o domínio de envio no Resend e configure o <a href="https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/smtp" target="_blank" rel="noopener noreferrer">SMTP do Dobli</a>.</p><p>Depois, abra os <a href="https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/templates" target="_blank" rel="noopener noreferrer">modelos de e-mail</a>. Selecione <strong id="template"></strong>. Guarde uma cópia do assunto e do conteúdo anteriores antes de substituir os dois campos. Confira a prévia e salve apenas se aprovar a mudança. Repita para o outro e-mail.</p><p>O Supabase troca {{ .Token }} pelo código de cada solicitação. O código da prévia serve apenas de exemplo.</p></details></section></article></main>
<script>
const data=${JSON.stringify(messages).replaceAll("<", "\\u003c")}, by=id=>document.getElementById(id), frame=document.querySelector("iframe");
function size(){if(frame.contentDocument?.body){frame.style.height='10px';frame.style.height=(frame.contentDocument.documentElement.scrollHeight+4)+'px'}}
frame.onload=size;window.addEventListener('resize',size);
function show(id){
 const m=data[id];by('subject').textContent=m.subject;by("html").value=m.html;by('name').textContent=m.label;by('template').textContent=id==='confirmation'?'Confirm signup':'Reset password';by('status').textContent='';
 for(const k of Object.keys(data))by(k).setAttribute('aria-pressed',k===id);
 frame.srcdoc=m.html.replace('{{ .Token }}','482916');
}
for(const id of Object.keys(data))by(id).onclick=()=>show(id);
for(const btn of document.querySelectorAll('[data-copy]'))btn.onclick=async()=>{
 const f=by(btn.dataset.copy);
 try{await navigator.clipboard.writeText(f.value||f.textContent);by('status').textContent=f.id==='html'?'Mensagem copiada.':'Assunto copiado.'}
 catch{if(f.select)f.select();else{const r=document.createRange();r.selectNodeContents(f);getSelection().removeAllRanges();getSelection().addRange(r)}by('status').textContent='Use Copiar no texto selecionado.'}
};
show("confirmation");
</script></body></html>`;
fs.writeFileSync("build/mail/preview.html", preview);
