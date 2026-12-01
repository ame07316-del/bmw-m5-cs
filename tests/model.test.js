import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const MODELS = [
  { file: '../public/models/m4.glb', maxTexture: 1024 },
  { file: '../public/models/m4-mobile.glb', maxTexture: 512 },
  { file: '../public/models/m4-mini.glb', maxTexture: 256 },
];

function readGlb(path) {
  const buffer = readFileSync(new URL(path, import.meta.url));
  assert.equal(buffer.readUInt32LE(0), 0x46546c67); // glTF magic
  assert.equal(buffer.readUInt32LE(4), 2);
  assert.equal(buffer.readUInt32LE(8), buffer.length);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  return { buffer, json, binStart: 20 + jsonLength + 8 };
}

/** Width and height straight out of a WebP header, so the test needs no image library. */
function webpSize(bytes) {
  const riff = bytes.toString('latin1', 0, 4);
  assert.equal(riff, 'RIFF');
  assert.equal(bytes.toString('latin1', 8, 12), 'WEBP');
  const chunk = bytes.toString('latin1', 12, 16);
  if (chunk === 'VP8X') {
    return {
      width: 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)),
      height: 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)),
    };
  }
  if (chunk === 'VP8 ') {
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  throw new Error(`Unknown WebP chunk ${chunk}`);
}

test('every model is a compressed, self-contained GLB', () => {
  for (const { file } of MODELS) {
    const { buffer, json } = readGlb(file);
    assert.ok(json.extensionsRequired.includes('EXT_meshopt_compression'), file);
    assert.ok(json.extensionsRequired.includes('EXT_texture_webp'), file);
    assert.ok(json.meshes.length > 0);
    assert.ok(json.images.every((image) => image.bufferView !== undefined));
    assert.ok(buffer.length < 8_000_000, file);
  }
  const size = (file) => statSync(new URL(file, import.meta.url)).size;
  assert.ok(size(MODELS[1].file) < size(MODELS[0].file));
  assert.ok(size(MODELS[2].file) < size(MODELS[1].file));
});

test('each build keeps its texture budget, which is where the memory goes', () => {
  for (const { file, maxTexture } of MODELS) {
    const { buffer, json, binStart } = readGlb(file);
    let pixels = 0;
    for (const image of json.images) {
      const view = json.bufferViews[image.bufferView];
      const bytes = buffer.subarray(binStart + view.byteOffset, binStart + view.byteOffset + view.byteLength);
      const { width, height } = webpSize(bytes);
      assert.ok(Math.max(width, height) <= maxTexture, `${file} ships a ${width}x${height} texture (limit ${maxTexture}px)`);
      pixels += width * height;
    }
    // RGBA + mipmaps; this is the number a phone has to keep on the GPU.
    const megabytes = (pixels * 4 * 1.33) / 1e6;
    const budget = { 1024: 130, 512: 50, 256: 16 }[maxTexture];
    assert.ok(megabytes <= budget, `${file} would hold ${megabytes.toFixed(0)} MB of textures (budget ${budget} MB)`);
  }
});

test('the phone models carry fewer triangles than the desktop car', () => {
  const triangles = (file) => {
    const { json } = readGlb(file);
    return json.meshes
      .flatMap((mesh) => mesh.primitives)
      .reduce((total, primitive) => total + json.accessors[primitive.indices ?? primitive.attributes.POSITION].count / 3, 0);
  };
  const full = triangles(MODELS[0].file);
  const mobile = triangles(MODELS[1].file);
  const mini = triangles(MODELS[2].file);
  assert.ok(full > 500_000);
  assert.ok(mobile < full / 2);
  assert.ok(mini < mobile);
});

test('the loading artwork and all three local M4 recordings exist', () => {
  for (const path of ['../public/images/m4-poster.png', '../public/images/m4-outline.png', '../public/audio/m4-start.mp3', '../public/audio/m4-idle.mp3', '../public/audio/m4-rev.mp3']) {
    assert.ok(statSync(new URL(path, import.meta.url)).size > 1000, path);
  }
});

test('the linked asset credits retain the model attribution and license', () => {
  const credits = readFileSync(new URL('../public/credits.html', import.meta.url), 'utf8');
  assert.match(credits, /VTDAT23/);
  assert.match(credits, /creativecommons\.org\/licenses\/by\/4\.0/);
  assert.match(credits, /optimized for the web/);
  assert.match(credits, /Amr Eskander/);
});
