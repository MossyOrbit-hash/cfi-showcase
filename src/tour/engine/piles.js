// Furniture: many pieces with the same surface become one mesh, so that a full workshop takes a few draw calls, not a thousand.
import { Box3, BufferAttribute, BufferGeometry, Float16BufferAttribute, Matrix3, Sphere } from "three";

const TAKEN = { uv: Float32Array, color: Uint8Array, surface: Uint8Array };

/**
 * pieces: [{ geometry, matrix, light }], light: function that returns the piece's light, four half floats per vertex.
 * The largest pieces come first: what is too small to be seen from afar can then be left out by drawing less of the mesh.
 */
export function pile(pieces) {
  for (const piece of pieces) {
    const { geometry } = piece;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    piece.ball = geometry.boundingSphere.clone().applyMatrix4(piece.matrix);
  }
  pieces.sort((a, b) => b.ball.radius - a.ball.radius);

  // the simpler shapes for a look from afar come behind the full ones
  const simple = (geometry) => geometry.userData.far ?? geometry.index.array;
  let vertices = 0;
  let whole = 0;
  let corners = 0;
  for (const { geometry } of pieces) {
    vertices += geometry.attributes.position.count;
    whole += geometry.index.count;
    corners += simple(geometry).length;
  }
  corners += whole;
  const position = new Float32Array(vertices * 3);
  const normal = new Int16Array(vertices * 4);
  const light = new Uint16Array(vertices * 4);
  const index = new Uint32Array(corners);
  const first = pieces[0].geometry.attributes;
  const others = Object.keys(TAKEN).filter((name) => first[name]).map((name) => {
    const size = first[name].itemSize;
    return { name, size, normalized: first[name].normalized, array: new TAKEN[name](vertices * size) };
  });

  const box = new Box3();
  const turn = new Matrix3();
  const steps = [];
  const far = [];
  let v = 0;
  let c = 0;
  let d = whole;
  for (const { geometry, matrix, light: lightOf, ball } of pieces) {
    const { position: p, normal: q, ...rest } = geometry.attributes;
    const n = p.count;
    const m = matrix.elements;
    const r = turn.getNormalMatrix(matrix).elements;
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [p.array[i * 3], p.array[i * 3 + 1], p.array[i * 3 + 2]];
      const at = (v + i) * 3;
      position[at] = m[0] * x + m[4] * y + m[8] * z + m[12];
      position[at + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      position[at + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const [a, b, e] = [q.array[i * 4], q.array[i * 4 + 1], q.array[i * 4 + 2]];
      const nx = r[0] * a + r[3] * b + r[6] * e;
      const ny = r[1] * a + r[4] * b + r[7] * e;
      const nz = r[2] * a + r[5] * b + r[8] * e;
      const long = 32767 / (Math.hypot(nx, ny, nz) || 1);
      const to = (v + i) * 4;
      normal[to] = Math.round(nx * long);
      normal[to + 1] = Math.round(ny * long);
      normal[to + 2] = Math.round(nz * long);
    }
    for (const { name, size, array } of others) array.set(rest[name].array, v * size);
    light.set(lightOf(), v * 4);
    const mirrored = matrix.determinant() < 0;
    for (const [corner, to] of [[geometry.index.array, c], [simple(geometry), d]]) {
      for (let i = 0; i < corner.length; i += 3) {
        index[to + i] = v + corner[i];
        index[to + i + 1] = v + corner[i + (mirrored ? 2 : 1)];
        index[to + i + 2] = v + corner[i + (mirrored ? 1 : 2)];
      }
    }
    v += n;
    c += geometry.index.count;
    d += simple(geometry).length;
    box.union(ball.getBoundingBox(new Box3()));
    steps.push({ wide: ball.radius * 2, end: c });
    far.push({ wide: ball.radius * 2, end: d });
  }

  const g = new BufferGeometry();
  g.setIndex(new BufferAttribute(index, 1));
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("normal", new BufferAttribute(normal, 4, true));
  g.setAttribute("bakedLight", new Float16BufferAttribute(light, 4));
  for (const { name, size, array, normalized } of others) g.setAttribute(name, new BufferAttribute(array, size, normalized));
  g.boundingBox = box;
  g.boundingSphere = box.getBoundingSphere(new Sphere());
  g.setDrawRange(0, whole);
  g.userData = { steps, far, whole };
  return g;
}

/** Draws only the pieces of a pile that are at least so many metres wide. simple: in their simpler shape. */
export function atLeast(geometry, wide, simple) {
  const { far, whole } = geometry.userData;
  const steps = simple ? far : geometry.userData.steps;
  const start = simple ? whole : 0;
  let low = 0;
  let high = steps.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (steps[middle].wide >= wide) low = middle + 1;
    else high = middle;
  }
  geometry.setDrawRange(start, low ? steps[low - 1].end - start : 0);
}
