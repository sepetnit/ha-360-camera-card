import fs from "node:fs";

const required = [
  "README.md",
  "hacs.json",
  "dist/ha-360-camera-card.js",
  "src/ha-360-camera-card.js",
  "LICENSE",
];

for (const file of required) {
  if (!fs.existsSync(file)) {
    throw new Error(`Missing required file: ${file}`);
  }
}

const hacs = JSON.parse(fs.readFileSync("hacs.json", "utf8"));
if (hacs.filename !== "ha-360-camera-card.js") {
  throw new Error("hacs.json filename must be ha-360-camera-card.js");
}

const dist = fs.readFileSync("dist/ha-360-camera-card.js", "utf8");
if (!dist.includes('customElements.define("ha-360-camera-card"')) {
  throw new Error("Distribution does not register ha-360-camera-card");
}

if (!dist.includes("ha-360-camera-card-editor")) throw new Error("Visual editor missing");
if (!dist.includes("1.2.2.2")) throw new Error("Distribution does not contain version 1.2.2.2");
if (!dist.includes("image_url")) throw new Error("Distribution does not contain static image support");
if (!dist.includes("u_mount_pitch")) throw new Error("Distribution does not contain mounting shader uniforms");
for (const marker of [
  'data-tab="profile">${this._t("camera_profile")}',
  "data-reset-camera-profile",
  'if (["camera_profile", "mounting_mode", "source_type"].includes(element.dataset.key)) this._render()',
  "yaw: -84",
  "pitch: 70",
  "pitch_min: 195",
  "pitch_max: 348",
  "control_invert_x: false",
  "control_invert_y: true",
  'this.config.mounting_mode === "wall" ? -1 : 1',
  'checkbox("invert_x",this._t("invert_mouse_x"))',
  'checkbox("invert_y",this._t("invert_mouse_y"))',
  "Math.max(10, this._fov)",
  "this._activeEditorTab = name",
  "event?.detail?.value??el.value",
  "mdi:help-circle-outline",
  'number("yaw_min","Yaw min")}${number("pitch_min","Pitch min")}',
]) {
  if (!dist.includes(marker)) throw new Error(`Distribution is missing corrected calibration marker: ${marker}`);
}
// Every language must define the same keys, and every key the code asks for must exist.
const dictStart = dist.indexOf("const HA360_TRANSLATIONS = ");
const dictEnd = dist.indexOf("const HA360_LANGUAGE_NAMES");
const translations = new Function(`${dist.slice(dictStart, dictEnd)}; return HA360_TRANSLATIONS;`)();
const englishKeys = Object.keys(translations.en).sort();
for (const [language, strings] of Object.entries(translations)) {
  const keys = Object.keys(strings).sort();
  const missing = englishKeys.filter((key) => !keys.includes(key));
  const extra = keys.filter((key) => !englishKeys.includes(key));
  if (missing.length || extra.length) {
    throw new Error(`Translation "${language}" differs from "en": missing ${missing.join(", ") || "-"}; extra ${extra.join(", ") || "-"}`);
  }
}
for (const required of ["de", "en", "he"]) {
  if (!translations[required]) throw new Error(`Missing translation: ${required}`);
}
const usedKeys = new Set([...dist.matchAll(/_t\("([a-z0-9_]+)"/g)].map((match) => match[1]));
const unknown = [...usedKeys].filter((key) => !englishKeys.includes(key));
if (unknown.length) throw new Error(`Unknown translation keys used: ${unknown.join(", ")}`);
const unused = englishKeys.filter((key) => !usedKeys.has(key) && key !== "err_no_source");
if (unused.length) throw new Error(`Unused translation keys: ${unused.join(", ")}`);

console.log("Repository checks passed.");
