import assert from "node:assert/strict";
import test from "node:test";
import { parseProjects } from "./giving.js";

const card = `<div class="card cardhover">
  <a href="/projects/cfi-student-projects/rover"><h3>Rover &amp; team</h3></a>
  <input type="range" value="105.25" max="200">
</div>`;
test("imports the project's own destination and INR values", () => {
  assert.deepEqual(parseProjects(card + "</html>"), [
    { title: "Rover & team", slug: "rover", raised: 105.25, goal: 200 },
  ]);
});
test("rejects missing, incomplete, untrusted or duplicate cards", () => {
  for (const html of ["", card + card, card.replace("105.25", "-5"),
    card.replace("/projects/", "https://example.org/projects/"),
    card.replace("rover", "../other"), card + '<a rel="next">']) {
    assert.throws(() => parseProjects(html + "</html>"));
  }
  assert.throws(() => parseProjects(card));
});
