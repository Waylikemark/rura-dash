// Copying text. On a plain http address (at home, often in the Home Assistant app) a browser gives no access to the clipboard; then the old
// way still works, from a text field in the same shadow root. root: where that field may be. Returns whether it worked.
export async function copyText(text, root = document.body) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* no access: the old way */
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true; // no keyboard on a phone
  field.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
  root.appendChild(field);
  try {
    field.select();
    field.setSelectionRange(0, text.length); // select() alone does nothing on some iPhones
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
  }
}
