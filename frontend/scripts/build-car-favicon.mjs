/**
 * Rebuild car-only tab icon from public/ba-logo-nb3.svg (graphic paths 0–4, no lettering).
 * Adjust CAR_VIEWBOX to frame the vehicle (source art is 400×220).
 *
 *   npm run favicon:car
 */
import fs from "fs";
import { execSync } from "child_process";

const raw = fs.readFileSync("public/ba-logo-nb3.svg", "utf8");

/**
 * Frame the whole vehicle: include roof to tires (art goes to ~y=219) and full width of the car
 * before the wordmark (~x<235). Slight padding so nothing clips at the tab edge.
 */
const CAR_VIEWBOX = { x: 74, y: 62, w: 158, h: 158 };

function slicePathBlock(n) {
  const start = raw.indexOf(`<path id="path${n}"`);
  if (start < 0) return null;
  const next = raw.indexOf(`<path id="path${n + 1}"`, start + 1);
  const end = next > 0 ? next : raw.indexOf("</g>", start);
  return raw.slice(start, end);
}

function attrsFromBlock(block) {
  const dM = block.match(/\bd="([^"]*)"/);
  const fillM = block.match(/\bfill="(#[0-9a-fA-F]+)"/);
  const strokeM = block.match(/\bstroke="([^"]*)"/);
  const fillRuleM = block.match(/\bfill-rule="([^"]+)"/);
  if (!dM) return null;
  return {
    d: dM[1],
    fill: fillM?.[1] ?? "#000",
    stroke: strokeM ? ` stroke="${strokeM[1]}"` : "",
    fillRule: fillRuleM ? ` fill-rule="${fillRuleM[1]}"` : ' fill-rule="evenodd"',
  };
}

const inner = [];
for (let id = 0; id <= 4; id++) {
  const block = slicePathBlock(id);
  if (!block) {
    console.error("Missing path", id);
    process.exit(1);
  }
  const a = attrsFromBlock(block);
  if (!a) {
    console.error("Bad path", id);
    process.exit(1);
  }
  inner.push(`<path fill="${a.fill}"${a.fillRule}${a.stroke} d="${a.d}"/>`);
}

const { x, y, w, h } = CAR_VIEWBOX;
const outH = Math.round((512 * h) / w);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="512" height="${outH}"><g>${inner.join("")}</g></svg>`;

const tmp = "public/favicon-mark.raw.svg";
fs.writeFileSync(tmp, svg);
execSync(`npx --yes svgo "${tmp}" -o public/favicon-mark.svg --multipass`, {
  stdio: "inherit",
  cwd: process.cwd(),
});
fs.unlinkSync(tmp);
console.log("Wrote public/favicon-mark.svg");
