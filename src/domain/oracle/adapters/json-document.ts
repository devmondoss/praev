/**
 * Extrae el documento JSON que abre una respuesta. La API del BCRP a veces
 * añade tras el JSON un aviso HTML de PHP/xdebug (`<br /><font…>Notice…`); los
 * bytes se guardan tal cual como evidencia, pero el parser solo lee el JSON y
 * rechaza cualquier otra cola que no sea espacio o ese aviso HTML.
 */
export function extractJsonDocument(bytes: Uint8Array): unknown {
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const start = text.search(/\S/);
  if (start === -1 || text[start] !== "{") throw new Error("la respuesta no empieza con un objeto JSON");

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === "{") depth += 1;
    else if (c === "}" && --depth === 0) {
      const tail = text.slice(i + 1).trim();
      if (tail !== "" && !/^<(br|font|table|b)\b/i.test(tail)) {
        throw new Error("la respuesta trae datos inesperados tras el JSON");
      }
      return JSON.parse(text.slice(start, i + 1));
    }
  }
  throw new Error("JSON incompleto en la respuesta");
}
