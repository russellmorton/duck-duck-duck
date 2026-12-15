// The seasonal themes. Christmas: snow on the banks, Christmas trees, presents and snowmen, a Santa hat on
// the duck, sleigh bells, and falling snow; it comes on by itself from 12 November to 6 January. Halloween:
// an autumn river with jack-o'-lanterns, friendly ghosts and sweets on the banks, a witch's hat on the duck,
// spooky sounds and falling leaves; it comes on by itself all through October. The grown-ups' theme chooser
// on the title screen (Everyday, Halloween or Christmas, remembered) beats the date, and ?christmas=1 or
// ?halloween=1 in the address beats both. ?christmas=0 or ?halloween=0 turns that theme off.

export const isChristmas = date => {
  const month = date.getMonth(), day = date.getDate();
  return (month === 10 && day >= 12) || month === 11 || (month === 0 && day <= 6);
};
export const isHalloween = date => date.getMonth() === 9;

// choice: "everyday", "halloween" or "christmas", or null for Auto (by the date).
export function theme(date, search = "", choice = null) {
  const q = new URLSearchParams(search), off = name => q.get(name) === "0";
  if (q.get("christmas") === "1") return "christmas";
  if (q.get("halloween") === "1") return "halloween";
  if (["everyday", "halloween", "christmas"].includes(choice) && !off(choice)) return choice;
  if (choice == null && isChristmas(date) && !off("christmas")) return "christmas";
  if (choice == null && isHalloween(date) && !off("halloween")) return "halloween";
  return "everyday";
}

// Is it Christmas? choice: true (Christmas picked), false (Everyday picked) or null (Auto).
export function christmas(date, search = "", choice = null) {
  return theme(date, search, choice === true ? "christmas" : choice === false ? "everyday" : null) === "christmas";
}
