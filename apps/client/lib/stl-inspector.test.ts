import assert from "node:assert/strict";
import test from "node:test";
import { inspect3DMeshBuffer } from "./stl-inspector.ts";

function buildBinaryStlCube(): ArrayBuffer {
  // 2 triangles forming a 20mm x 30mm x 10mm prism corner
  const triCount = 2;
  const buf = new ArrayBuffer(84 + triCount * 50);
  const view = new DataView(buf);
  view.setUint32(80, triCount, true);

  const tris = [
    [0, 0, 0, 20, 0, 0, 20, 30, 0],
    [0, 0, 10, 20, 30, 10, 0, 30, 10],
  ];

  tris.forEach((verts, idx) => {
    const base = 84 + idx * 50 + 12;
    verts.forEach((v, i) => {
      view.setFloat32(base + i * 4, v, true);
    });
  });

  return buf;
}

test("inspect3DMeshBuffer parses binary STL bounding box and triangles", () => {
  const res = inspect3DMeshBuffer("gearbox.stl", buildBinaryStlCube());
  assert.equal(res.valid, true);
  assert.equal(res.format, "stl");
  assert.equal(res.triangleCount, 2);
  assert.deepEqual(res.dimensionsMm, { x: 20, y: 30, z: 10 });
  assert.ok(res.volumeCm3 >= 1);
});

test("inspect3DMeshBuffer parses ASCII STL files", () => {
  const ascii = [
    "solid test_part",
    "  facet normal 0 0 1",
    "    outer loop",
    "      vertex 0 0 0",
    "      vertex 40 0 0",
    "      vertex 40 20 15",
    "    endloop",
    "  endfacet",
    "endsolid test_part",
  ].join("\n");
  const encoded = new TextEncoder().encode(ascii).buffer;

  const res = inspect3DMeshBuffer("part.stl", encoded);
  assert.equal(res.valid, true);
  assert.equal(res.format, "stl");
  assert.equal(res.triangleCount, 1);
  assert.deepEqual(res.dimensionsMm, { x: 40, y: 20, z: 15 });
});

test("inspect3DMeshBuffer validates GLB v2 binary magic header", () => {
  const json = '{"asset":{"version":"2.0"}} ';
  const totalLen = 12 + 8 + json.length;
  const buf = new ArrayBuffer(totalLen);
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);
  bytes.set([0x67, 0x6c, 0x54, 0x46], 0); // "glTF"
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLen, true);

  const res = inspect3DMeshBuffer("lamp.glb", buf);
  assert.equal(res.valid, true);
  assert.equal(res.format, "glb");
});

test("inspect3DMeshBuffer rejects disguised PHP script renamed to .stl", () => {
  const evil = new TextEncoder().encode("<?php echo shell_exec('id'); ?>").buffer;
  const res = inspect3DMeshBuffer("payload.stl", evil);
  assert.equal(res.valid, false);
  assert.match(res.error ?? "", /Security check failed/i);
});
