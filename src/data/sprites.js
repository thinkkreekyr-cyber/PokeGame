// Crisp 32x32 Pixel-Art Procedural Sprite Generator for all 18 Original Creatures
// Uses custom anatomy blueprints + automatic 1px pixel-art outline pass.

const spriteCache = new Map();

class PixelCanvas {
  constructor(size = 32) {
    this.size = size;
    this.canvas = document.createElement('canvas');
    this.canvas.width = size;
    this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
  }

  px(x, y, col) {
    this.ctx.fillStyle = col;
    this.ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  rect(x, y, w, h, col) {
    this.ctx.fillStyle = col;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  ellipse(cx, cy, rx, ry, col) {
    this.ctx.fillStyle = col;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          this.ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  tri(x0, y0, x1, y1, x2, y2, col) {
    const minX = Math.floor(Math.min(x0, x1, x2));
    const maxX = Math.ceil(Math.max(x0, x1, x2));
    const minY = Math.floor(Math.min(y0, y1, y2));
    const maxY = Math.ceil(Math.max(y0, y1, y2));
    this.ctx.fillStyle = col;
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 0.001) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const w0 = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area;
        const w1 = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 >= -0.02 && w1 >= -0.02 && w2 >= -0.02) {
          this.ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  eyes(lx, rx, y, iris = '#141824', pupil = '#ffffff', angry = false) {
    // Left eye
    this.rect(lx, y, 2, 3, iris);
    this.px(lx, y, pupil);
    // Right eye
    this.rect(rx, y, 2, 3, iris);
    this.px(rx, y, pupil);
    if (angry) {
      this.px(lx + 1, y - 1, '#181c28');
      this.px(rx, y - 1, '#181c28');
    }
  }

  applyOutline(outlineColor = [22, 24, 34, 255]) {
    const s = this.size;
    const img = this.ctx.getImageData(0, 0, s, s);
    const d = img.data;
    const out = new Uint8ClampedArray(d);
    const hasAlpha = (x, y) => {
      if (x < 0 || y < 0 || x >= s || y >= s) return false;
      return d[(y * s + x) * 4 + 3] > 20;
    };
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const idx = (y * s + x) * 4;
        if (d[idx + 3] > 20) continue;
        if (hasAlpha(x - 1, y) || hasAlpha(x + 1, y) || hasAlpha(x, y - 1) || hasAlpha(x, y + 1)) {
          out[idx] = outlineColor[0];
          out[idx + 1] = outlineColor[1];
          out[idx + 2] = outlineColor[2];
          out[idx + 3] = outlineColor[3];
        }
      }
    }
    img.data.set(out);
    this.ctx.putImageData(img, 0, 0);
  }
}

const DRAWERS = {
  embercub(p, back) {
    // Flame tail
    p.ellipse(24, 18, 4, 5, '#ff6826');
    p.ellipse(24, 17, 2.5, 3, '#ffd24c');
    // Body & legs
    p.ellipse(15, 21, 6, 5, '#e85a2a');
    p.ellipse(15, 22, 4, 3.2, '#ffdcb3');
    p.rect(10, 24, 3, 4, '#c7431a');
    p.rect(17, 24, 3, 4, '#c7431a');
    // Head & ears
    p.tri(9, 12, 11, 5, 14, 10, '#e85a2a');
    p.tri(17, 10, 20, 5, 22, 12, '#e85a2a');
    p.px(11, 8, '#ffd24c'); p.px(20, 8, '#ffd24c');
    p.ellipse(15.5, 13.5, 6.2, 5.2, '#f26a35');
    p.ellipse(15.5, 11, 4.2, 2.2, '#ff8e4d');
    if (!back) {
      p.eyes(12, 17, 13, '#1a1a28', '#ffffff');
      p.rect(15, 16, 2, 1, '#5e2010');
    } else {
      p.rect(14, 12, 3, 5, '#c7431a');
    }
  },

  pyrolynx(p, back) {
    // Blazing mane & tail
    p.tri(23, 21, 29, 10, 27, 23, '#ff5d1f');
    p.tri(25, 19, 28, 13, 27, 21, '#ffe066');
    // Muscular feline body + bronze armor plates
    p.ellipse(15, 20, 7.5, 5.5, '#d9481e');
    p.ellipse(14, 21, 4.5, 3.2, '#ffe0b3');
    p.rect(9, 23, 3, 5, '#b87638'); // bronze gauntlets
    p.rect(18, 23, 3, 5, '#b87638');
    p.rect(10, 23, 2, 2, '#f2be74');
    p.rect(19, 23, 2, 2, '#f2be74');
    // Flame ruff
    p.ellipse(15, 15, 7, 4, '#ff7b29');
    // Head & lynx ear tufts
    p.tri(8, 12, 9, 4, 13, 9, '#d9481e');
    p.tri(17, 9, 21, 4, 22, 12, '#d9481e');
    p.ellipse(15, 12, 6, 4.8, '#e85a2a');
    p.rect(13, 7, 4, 2, '#d99a4e'); // bronze brow crest
    if (!back) {
      p.eyes(12, 17, 11, '#1a1210', '#ffe066', true);
      p.rect(14, 14, 3, 1, '#4d180a');
    }
  },

  dewdrop(p, back) {
    // Otter tail
    p.ellipse(23, 22, 4.5, 2.5, '#2b77cc');
    // Plump aqua body
    p.ellipse(15, 21, 6.2, 5.5, '#3b95e8');
    p.ellipse(15, 22, 4.2, 3.6, '#d9f2ff');
    p.rect(10, 25, 3, 3, '#2567b3');
    p.rect(17, 25, 3, 3, '#2567b3');
    // Water droplet collar
    p.ellipse(15, 16.5, 6, 2.2, '#7ce0ff');
    // Round head & fin ears
    p.ellipse(9.5, 11, 2.5, 2, '#2b77cc');
    p.ellipse(20.5, 11, 2.5, 2, '#2b77cc');
    p.ellipse(15, 12.5, 6, 5, '#4aa4f5');
    p.tri(13, 7, 15, 4, 17, 7, '#8be8ff');
    if (!back) {
      p.eyes(12, 17, 12, '#102038', '#ffffff');
      p.rect(14, 15, 2, 1, '#1d518c');
    }
  },

  tidalox(p, back) {
    // Broad armored water/earth guardian
    p.ellipse(24, 22, 4.5, 3, '#2466ad');
    p.ellipse(15, 20, 8, 6.5, '#2e7ed1');
    p.ellipse(15, 21, 5.5, 4, '#c7ecff');
    // Stone shoulder plates
    p.rect(7, 15, 4, 5, '#967652');
    p.rect(19, 15, 4, 5, '#967652');
    p.rect(8, 16, 2, 2, '#c9ab85');
    p.rect(20, 16, 2, 2, '#c9ab85');
    p.rect(9, 24, 4, 4, '#215896');
    p.rect(17, 24, 4, 4, '#215896');
    // Head + tidal crest
    p.ellipse(15, 11.5, 6.2, 5, '#3b95e8');
    p.tri(11, 8, 15, 3, 19, 8, '#7ce8ff');
    if (!back) {
      p.eyes(12, 17, 11, '#102038', '#9ef0ff', true);
      p.rect(13, 14, 4, 1, '#184273');
    }
  },

  leafkit(p, back) {
    // Leaf tail
    p.tri(20, 21, 28, 14, 25, 23, '#38a852');
    p.px(24, 18, '#8ef09b');
    // Nimble body
    p.ellipse(15, 21, 5.5, 5, '#47bf60');
    p.ellipse(15, 22, 3.5, 3, '#d7f7c8');
    p.rect(10, 24, 3, 4, '#2f9144');
    p.rect(17, 24, 3, 4, '#2f9144');
    // Big leafy ears
    p.tri(7, 11, 7, 4, 13, 10, '#349e4b');
    p.tri(17, 10, 23, 4, 23, 11, '#349e4b');
    p.px(9, 7, '#9bf5a2'); p.px(21, 7, '#9bf5a2');
    // Head & sprout
    p.ellipse(15, 13.5, 5.8, 4.8, '#53cc6c');
    p.rect(14, 6, 2, 3, '#2d8a41');
    if (!back) {
      p.eyes(12, 17, 13, '#17291b', '#ffffff');
      p.px(15, 16, '#266934');
    }
  },

  floragale(p, back) {
    // Emerald wind wings
    p.tri(4, 17, 10, 12, 11, 21, '#7de0c8');
    p.tri(26, 17, 20, 12, 19, 21, '#7de0c8');
    p.tri(5, 16, 10, 14, 10, 19, '#c7fff2');
    p.tri(25, 16, 20, 14, 20, 19, '#c7fff2');
    // Body
    p.ellipse(15, 20, 6.2, 6, '#3eb557');
    p.ellipse(15, 21, 4, 3.8, '#e2ffd9');
    p.rect(11, 24, 3, 4, '#2b8a3f');
    p.rect(17, 24, 3, 4, '#2b8a3f');
    // Petal collar & head
    p.ellipse(15, 15.5, 6.5, 2.2, '#f5d45d');
    p.ellipse(15, 11.5, 5.5, 4.5, '#4ec766');
    p.tri(10, 9, 12, 3, 15, 8, '#38a852');
    p.tri(15, 8, 19, 3, 20, 9, '#38a852');
    if (!back) {
      p.eyes(12, 17, 11, '#122618', '#ffffff');
    }
  },

  breezlet(p, back) {
    // Sky finch
    p.tri(5, 17, 11, 13, 12, 20, '#5bc4d9');
    p.tri(26, 17, 20, 13, 19, 20, '#5bc4d9');
    p.ellipse(15.5, 19, 5.5, 5.2, '#6fd3e6');
    p.ellipse(15.5, 20.5, 3.8, 3.4, '#f0fbff');
    p.rect(13, 24, 1, 3, '#e09b34');
    p.rect(17, 24, 1, 3, '#e09b34');
    p.ellipse(15.5, 12.5, 5, 4.2, '#6fd3e6');
    p.tri(14, 9, 16, 5, 18, 9, '#a8f0ff');
    if (!back) {
      p.eyes(13, 17, 12, '#132430', '#ffffff');
      p.tri(14, 14, 17, 14, 15.5, 16.5, '#f2ad35'); // beak
    }
  },

  zephyrwyn(p, back) {
    // Sleek wind falcon
    p.tri(2, 13, 12, 13, 11, 22, '#4ab5cc');
    p.tri(29, 13, 19, 13, 20, 22, '#4ab5cc');
    p.tri(4, 14, 11, 15, 10, 19, '#d1f9ff');
    p.tri(27, 14, 20, 15, 21, 19, '#d1f9ff');
    p.ellipse(15.5, 19, 5.5, 6, '#399cb5');
    p.ellipse(15.5, 20, 3.5, 4, '#eefcff');
    p.ellipse(15.5, 11, 5, 4.2, '#5cc9de');
    p.tri(12, 8, 15.5, 3, 19, 8, '#ffe278');
    p.rect(13, 24, 2, 4, '#e09b34');
    p.rect(17, 24, 2, 4, '#e09b34');
    if (!back) {
      p.eyes(13, 17, 10.5, '#12202b', '#ffffff', true);
      p.tri(14, 12.5, 17, 12.5, 15.5, 15.5, '#f5b236');
    }
  },

  pebblin(p, back) {
    // Chunky rock sprite
    p.ellipse(16, 18, 8, 7.2, '#9e8364');
    p.ellipse(14, 15, 5, 4, '#bda17f');
    p.rect(7, 16, 3, 6, '#7d654b');
    p.rect(22, 16, 3, 6, '#7d654b');
    p.rect(11, 24, 4, 3, '#6e5740');
    p.rect(17, 24, 4, 3, '#6e5740');
    // Rock crags on top
    p.tri(10, 12, 13, 7, 16, 11, '#8c7254');
    p.tri(16, 11, 19, 8, 22, 12, '#8c7254');
    if (!back) {
      p.eyes(12, 18, 16, '#1f1812', '#ffd166', true);
      p.rect(14, 20, 4, 1, '#473624');
    }
  },

  cragolem(p, back) {
    // Heavy granite + bronze ore golem
    p.rect(6, 13, 5, 10, '#78624b');
    p.rect(21, 13, 5, 10, '#78624b');
    p.rect(7, 19, 4, 3, '#d99543'); // bronze knuckles
    p.rect(21, 19, 4, 3, '#d99543');
    p.ellipse(16, 17, 8.5, 8, '#8f755a');
    p.rect(11, 23, 4, 5, '#66523d');
    p.rect(17, 23, 4, 5, '#66523d');
    // Glowing bronze core & spikes
    p.tri(10, 10, 13, 4, 16, 9, '#c78338');
    p.tri(16, 9, 19, 4, 22, 10, '#c78338');
    p.rect(14, 17, 4, 4, '#f2b857');
    if (!back) {
      p.eyes(12, 18, 12, '#1f160c', '#ffdd75', true);
    }
  },

  sparkit(p, back) {
    // Lightning bolt tail
    p.rect(21, 19, 4, 2, '#f5c724');
    p.rect(23, 15, 4, 4, '#ffe159');
    p.rect(25, 11, 3, 4, '#fff099');
    // Nimble electric body
    p.ellipse(14.5, 20.5, 5.5, 5.2, '#f2c224');
    p.ellipse(14.5, 21.5, 3.5, 3.2, '#fff5bd');
    p.rect(10, 24, 3, 4, '#d19e15');
    p.rect(16, 24, 3, 4, '#d19e15');
    // Pointy black-tipped ears
    p.tri(9, 11, 8, 4, 13, 9, '#f2c224');
    p.tri(16, 9, 21, 4, 20, 11, '#f2c224');
    p.rect(8, 4, 2, 3, '#212430');
    p.rect(19, 4, 2, 3, '#212430');
    // Head & static cheeks
    p.ellipse(14.5, 13, 5.8, 4.8, '#ffd238');
    if (!back) {
      p.eyes(11.5, 16.5, 12, '#171924', '#ffffff');
      p.rect(10, 15, 2, 2, '#ff6e40');
      p.rect(17, 15, 2, 2, '#ff6e40');
    }
  },

  voltrix(p, back) {
    // Electric mane & tail bolts
    p.tri(21, 18, 29, 9, 26, 20, '#ffe159');
    p.ellipse(15, 19, 7, 5.5, '#e8b61e');
    p.ellipse(15, 14, 7.5, 4.2, '#fff08a'); // crackling mane
    p.rect(9, 23, 3, 5, '#2b3042');
    p.rect(18, 23, 3, 5, '#2b3042');
    p.tri(8, 11, 7, 3, 13, 9, '#2b3042');
    p.tri(17, 9, 23, 3, 22, 11, '#2b3042');
    p.ellipse(15, 11.5, 5.8, 4.6, '#ffd238');
    if (!back) {
      p.eyes(12, 17, 11, '#1a1e2e', '#7de8ff', true);
    }
  },

  nimbun(p, back) {
    // Fluffy bunny creature
    p.ellipse(22, 22, 3, 3, '#ffffff');
    p.ellipse(15, 21, 5.8, 5.5, '#d6cfc4');
    p.ellipse(15, 22, 4, 3.6, '#faf6f0');
    p.rect(10, 25, 3, 3, '#b5aca0');
    p.rect(17, 25, 3, 3, '#b5aca0');
    // Tall bunny ears
    p.ellipse(12, 6.5, 2.2, 4.8, '#d6cfc4');
    p.ellipse(18, 6.5, 2.2, 4.8, '#d6cfc4');
    p.rect(12, 5, 1, 4, '#f2a2b3');
    p.rect(18, 5, 1, 4, '#f2a2b3');
    p.ellipse(15, 14, 5.6, 4.8, '#e3ddd3');
    if (!back) {
      p.eyes(12, 17, 13, '#211c18', '#ffffff');
      p.px(15, 16, '#e68aa0');
    }
  },

  gloomoth(p, back) {
    // Mystic shadow moth wings
    p.ellipse(8.5, 15, 6.5, 6.8, '#6643ab');
    p.ellipse(23.5, 15, 6.5, 6.8, '#6643ab');
    p.ellipse(8, 14, 3, 3, '#c89eff');
    p.ellipse(24, 14, 3, 3, '#c89eff');
    p.ellipse(8, 14, 1.4, 1.4, '#ffeb85');
    p.ellipse(24, 14, 1.4, 1.4, '#ffeb85');
    // Body & antennae
    p.ellipse(16, 17, 4.5, 6.5, '#3b2566');
    p.ellipse(16, 12, 4.2, 3.6, '#50328a');
    p.tri(12, 9, 10, 4, 14, 8, '#c89eff');
    p.tri(18, 8, 22, 4, 20, 9, '#c89eff');
    if (!back) {
      p.eyes(13.5, 17.5, 11.5, '#ff5978', '#fff0f5');
    }
  },

  aquafin(p, back) {
    // Sleek brook drake
    p.tri(21, 21, 29, 16, 26, 25, '#2980cf');
    p.ellipse(15, 20, 6.8, 5.2, '#3498db');
    p.ellipse(14, 21.5, 4.5, 3, '#c8f0ff');
    // Dorsal crest
    p.tri(14, 15, 17, 9, 19, 16, '#67e0f5');
    p.ellipse(13, 12.5, 5.5, 4.5, '#46a8eb');
    p.rect(10, 24, 3, 4, '#246fb0');
    p.rect(17, 24, 3, 4, '#246fb0');
    if (!back) {
      p.eyes(10, 14.5, 11.5, '#102136', '#ffffff');
    }
  },

  ferrumite(p, back) {
    // Armored bronze beetle
    p.ellipse(16, 19, 8.2, 6.5, '#b5763a');
    p.ellipse(16, 16, 6.5, 4, '#d99b57');
    p.rect(15, 13, 2, 10, '#78481d'); // shell seam
    p.rect(8, 23, 3, 4, '#6e4520');
    p.rect(21, 23, 3, 4, '#6e4520');
    p.rect(13, 24, 6, 3, '#8f5a29');
    // Horn
    p.tri(13, 13, 16, 5, 19, 13, '#e8b66f');
    if (!back) {
      p.eyes(11.5, 18.5, 17, '#1a120a', '#7df0ff', true);
    }
  },

  cobalisk(p, back) {
    // Crystalline bronze lizard
    p.tri(21, 22, 30, 17, 25, 25, '#a86b32');
    p.ellipse(15, 20, 7, 5, '#bf7d3d');
    p.ellipse(15, 21.5, 4.8, 3, '#f0d2a8');
    p.rect(9, 23, 3, 5, '#8c5523');
    p.rect(18, 23, 3, 5, '#8c5523');
    // Spine crystals
    p.tri(11, 14, 13, 8, 15, 14, '#6ee7ff');
    p.tri(15, 14, 17, 7, 19, 14, '#6ee7ff');
    p.ellipse(13, 13, 5.8, 4.4, '#d49048');
    if (!back) {
      p.eyes(10, 14.5, 12, '#1c1208', '#8cf0ff', true);
    }
  },

  bronzodon(p, back) {
    // Boss Titan: hammered bronze armor + molten fire vents
    p.tri(22, 22, 30, 15, 27, 25, '#9e5d24');
    p.ellipse(15.5, 19, 9.2, 7.5, '#b87232');
    p.ellipse(15.5, 20.5, 6.2, 4.8, '#e8b268');
    // Molten fire vents on shoulders
    p.rect(6, 13, 5, 7, '#8f511d');
    p.rect(20, 13, 5, 7, '#8f511d');
    p.rect(7, 11, 3, 3, '#ff6a26');
    p.rect(21, 11, 3, 3, '#ff6a26');
    p.px(8, 10, '#ffe066'); p.px(22, 10, '#ffe066');
    // Heavy legs
    p.rect(9, 24, 5, 4, '#7d4416');
    p.rect(17, 24, 5, 4, '#7d4416');
    // Crowned armored head
    p.ellipse(15.5, 11.5, 6.5, 5, '#cf8842');
    p.tri(10, 9, 12, 3, 15, 8, '#f5c778');
    p.tri(16, 8, 19, 3, 21, 9, '#f5c778');
    p.rect(14, 17, 3, 3, '#ff6a26'); // molten chest core
    if (!back) {
      p.eyes(12, 17.5, 11, '#1a0e05', '#ffdd55', true);
      p.rect(13, 14, 5, 1, '#4d2308');
    }
  },
};

export function getCreatureSprite(speciesId, back = false) {
  const key = `${speciesId}_${back ? 'back' : 'front'}`;
  if (spriteCache.has(key)) return spriteCache.get(key);

  const p = new PixelCanvas(32);
  const fn = DRAWERS[speciesId] || DRAWERS.embercub;
  fn(p, back);
  p.applyOutline();

  if (back) {
    // Subtle mirror so back-facing sprites look toward top-right enemy platform
    const flipped = document.createElement('canvas');
    flipped.width = 32;
    flipped.height = 32;
    const fctx = flipped.getContext('2d');
    fctx.imageSmoothingEnabled = false;
    fctx.translate(32, 0);
    fctx.scale(-1, 1);
    fctx.drawImage(p.canvas, 0, 0);
    spriteCache.set(key, flipped);
    return flipped;
  }

  spriteCache.set(key, p.canvas);
  return p.canvas;
}

export function drawSpriteToCanvas(targetCanvas, speciesId, back = false, silhouette = false) {
  const src = getCreatureSprite(speciesId, back);
  const ctx = targetCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  if (silhouette) {
    const tmp = document.createElement('canvas');
    tmp.width = 32; tmp.height = 32;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(src, 0, 0);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = '#25314a';
    tctx.fillRect(0, 0, 32, 32);
    ctx.drawImage(tmp, 0, 0, targetCanvas.width, targetCanvas.height);
  } else {
    ctx.drawImage(src, 0, 0, targetCanvas.width, targetCanvas.height);
  }
}

export function getAlertSprite() {
  if (spriteCache.has('__alert')) return spriteCache.get('__alert');
  const p = new PixelCanvas(16);
  p.ellipse(8, 8, 6.5, 6.5, '#ff4d4d');
  p.rect(7, 3, 2, 6, '#ffffff');
  p.rect(7, 11, 2, 2, '#ffffff');
  p.applyOutline();
  spriteCache.set('__alert', p.canvas);
  return p.canvas;
}

export function getOrbSprite(color = '#e8564a') {
  const key = `__orb_${color}`;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const p = new PixelCanvas(16);
  p.ellipse(8, 8, 5.5, 5.5, '#f2f5fa');
  // Top half colored
  for (let y = 2; y <= 8; y++) {
    for (let x = 2; x <= 14; x++) {
      const dx = (x - 8) / 5.5, dy = (y - 8) / 5.5;
      if (dx * dx + dy * dy <= 1) p.px(x, y, color);
    }
  }
  p.rect(3, 7, 10, 2, '#1c202e');
  p.rect(7, 7, 2, 2, '#ffffff');
  p.applyOutline();
  spriteCache.set(key, p.canvas);
  return p.canvas;
}
