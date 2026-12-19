let engine;
export function validAddress(mail) {
  const [local, domain, ...extra] = mail.split("@");
  return (
    !extra.length &&
    !!domain &&
    local.length > 0 &&
    local.length <= 64 &&
    mail.length <= 254 &&
    !local.startsWith(".") &&
    !local.endsWith(".") &&
    !local.includes("..") &&
    !/\s/.test(mail) &&
    domain.includes(".") &&
    domain
      .split(".")
      .every((x) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(x)) &&
    /\.[a-z]{2,63}$/i.test(domain)
  );
}
export async function evaluate(pass, email) {
  if ([...pass].length < 15)
    return "Use pelo menos 15 caracteres. Tente combinar palavras sem relação.";
  if (new TextEncoder().encode(pass).length > 72)
    return "Encurte a senha. O limite é de 72 bytes e alguns símbolos ocupam mais espaço.";
  const name = email.split("@")[0].toLowerCase();
  if (name.length >= 4 && pass.toLowerCase().includes(name))
    return "Evite incluir seu e-mail na senha.";
  if (!engine) {
    const [{ ZxcvbnFactory }, common, pt] = await Promise.all([
      import("@zxcvbn-ts/core"),
      import("@zxcvbn-ts/language-common"),
      import("@zxcvbn-ts/language-pt-br"),
    ]);
    engine = new ZxcvbnFactory({
      dictionary: { ...common.dictionary, ...pt.dictionary },
      graphs: common.adjacencyGraphs,
      translations: pt.translations,
    });
  }
  const score = engine.check(pass, ["dobli", name, email]).score;
  return score < 3
    ? "Senha previsível. Evite sequências, repetições e expressões comuns."
    : "";
}
