import { state } from "./library";
const native = window.ReactNativeWebView;
const guidance = {
  choose: "Escolha como começar. Você pode escrever ou usar um documento.",
  linkedin: "Cole seu endereço do LinkedIn ou escolha o PDF exportado.",
  import:
    "Escolha um arquivo. Se for uma foto, confira a posição. Se houver duas colunas, compare as leituras. Marque só os dados que quiser usar.",
  write: "Conte onde trabalhou e o que fazia. Escreva do seu jeito.",
  tap: "Escolha uma área ou busque uma atividade. Marque só o que você fazia. O local e o período são opcionais.",
  suggest:
    "Confira a sugestão. Quando houver mais de uma atividade, experimente os formatos disponíveis. Você pode aceitar, editar ou manter o original.",
  edit: "Ajuste o texto e confirme quando terminar.",
  profile: "Preencha seu nome e as informações que deseja incluir.",
  details:
    "Confira seus dados. Para montar um resumo, escolha os trechos e revise antes de aceitar.",
  pictures:
    "Crie um projeto ou escolha fotos avulsas. Em cada projeto, marque Incluir no documento para mostrar o trabalho.",
  social: "Adicione os links que deseja mostrar.",
  models: "Toque em um modelo para ver a prévia e escolha o seu preferido.",
  export: "Confira o resultado antes de baixar ou compartilhar.",
  publish: "Confira o que ficará público antes de publicar.",
  privacy: "Escolha o tamanho do texto, o contraste, a leitura e o movimento.",
};
let active;
export const canSpeak = (step) =>
  state().speak && Object.hasOwn(guidance, step);
export function stopSpeech() {
  if (!active) return;
  if (native) native.postMessage(JSON.stringify({ action: "stopVoice" }));
  else window.speechSynthesis?.cancel();
  active?.();
  active = null;
}
export function readScreen(step, notice) {
  if (!canSpeak(step)) return;
  if (active) return stopSpeech();
  const b = document.querySelector('[data-action="listen"]');
  const label = b.textContent;
  const done = () => {
    if (active === done) {
      b.textContent = label;
      active = null;
    }
  };
  active = done;
  b.textContent = "Parar leitura";
  const unavailable = () => {
    done();
    notice("Confira se há uma voz em português instalada no aparelho.");
  };
  if (native) {
    window.voiceDone = (failed) => {
      if (active === done) failed ? unavailable() : done();
    };
    native.postMessage(
      JSON.stringify({ action: "voice", data: guidance[step] }),
    );
    return;
  }
  const synth = window.speechSynthesis;
  const voice = synth
    ?.getVoices()
    .find((v) => v.localService && /^pt(-BR)?$/i.test(v.lang));
  if (!voice) return unavailable();
  const message = new SpeechSynthesisUtterance(guidance[step]);
  message.voice = voice;
  message.lang = voice.lang;
  message.onend = done;
  message.onerror = () => {
    if (active === done) unavailable();
  };
  synth.speak(message);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopSpeech();
});
