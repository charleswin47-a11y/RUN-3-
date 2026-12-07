(function (root) {
  'use strict';

  // 16-bit Pixel Art Sprite Generator (32x48 base pixels per frame)
  // Studio-grade 2-tone pixel shading, dark outlines, expressive faces, and character accessories.
  const FRAME_W = 32;
  const FRAME_H = 48;
  const OUTLINE = '#120d1d';

  const STATES = [
    { name: 'idle', frames: 2 },
    { name: 'run', frames: 4 },
    { name: 'jump', frames: 2 },
    { name: 'fall', frames: 2 },
    { name: 'hit', frames: 2 },
    { name: 'death', frames: 3 },
    { name: 'skill', frames: 3 },
    { name: 'crouch', frames: 2 }
  ];

  const cache = new Map();

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawOutlinedRect(ctx, x, y, w, h, fill) {
    px(ctx, x - 1, y, w + 2, h, OUTLINE);
    px(ctx, x, y - 1, w, h + 2, OUTLINE);
    px(ctx, x, y, w, h, fill);
  }

  function drawCharacterFrame(ctx, ox, oy, charId, variantId, state, frameIdx) {
    const cfg = root.DuplaConfig;
    const pal = cfg.getCharacterPalette(charId, variantId);

    ctx.save();
    ctx.translate(ox, oy);

    // Soft grounded shadow
    if (state !== 'death') {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(7, 44, 18, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(5, 45, 22, 2);
    }

    // Death pose: 3-stage stagger -> fall -> lying down
    if (state === 'death') {
      if (frameIdx === 0) {
        // Frame 0: Impact recoil stagger
        drawOutlinedRect(ctx, 7, 16, 12, 13, pal.primary);
        drawOutlinedRect(ctx, 5, 4, 14, 12, pal.skin);
        drawOutlinedRect(ctx, 4, 2, 16, 5, pal.hair);
        px(ctx, 9, 9, 2, 2, '#ff006e');
        px(ctx, 14, 9, 2, 2, '#ff006e');
        drawOutlinedRect(ctx, 9, 29, 5, 11, pal.secondary);
        drawOutlinedRect(ctx, 15, 29, 5, 11, pal.secondary);
      } else if (frameIdx === 1) {
        // Frame 1: Mid-fall losing balance
        px(ctx, 4, 24, 22, 12, OUTLINE);
        px(ctx, 5, 25, 11, 10, pal.primary);
        px(ctx, 16, 23, 10, 10, pal.skin);
        px(ctx, 18, 21, 8, 4, pal.hair);
        px(ctx, 18, 27, 2, 2, '#ff3366');
        px(ctx, 22, 27, 2, 2, '#ff3366');
      } else {
        // Frame 2: Lying on the track waiting for rescue
        px(ctx, 3, 35, 26, 10, OUTLINE);
        px(ctx, 4, 36, 13, 8, pal.primary);
        px(ctx, 17, 36, 11, 8, pal.skin);
        px(ctx, 20, 35, 8, 4, pal.hair);
        px(ctx, 19, 39, 2, 2, '#ff3366');
        px(ctx, 23, 39, 2, 2, '#ff3366');
      }
      ctx.restore();
      return;
    }

    const isCrouch = state === 'crouch';

    // Dynamic Slide Pose (Deslizar)
    if (isCrouch) {
      const slideBob = frameIdx % 2 === 1 ? 1 : 0;
      // Extended front leg sliding forward
      drawOutlinedRect(ctx, 15, 38 + slideBob, 12, 5, pal.secondary);
      drawOutlinedRect(ctx, 25, 36 + slideBob, 4, 7, pal.shoes);
      px(ctx, 28, 36 + slideBob, 1, 7, '#e2e8f0');
      // Bent back leg
      drawOutlinedRect(ctx, 6, 37 + slideBob, 8, 6, pal.secondary);
      drawOutlinedRect(ctx, 5, 40 + slideBob, 5, 4, pal.shoes);
      // Reclined torso
      drawOutlinedRect(ctx, 8, 27 + slideBob, 13, 11, pal.primary);
      px(ctx, 10, 30 + slideBob, 8, 2, pal.accent);
      // Arm swept back
      drawOutlinedRect(ctx, 4, 28 + slideBob, 5, 4, pal.primary);
      // Head tucked forward
      drawOutlinedRect(ctx, 10, 15 + slideBob, 14, 12, pal.skin);
      drawOutlinedRect(ctx, 9, 13 + slideBob, 15, 5, pal.hair);
      px(ctx, 16, 19 + slideBob, 3, 3, '#ffffff');
      px(ctx, 20, 19 + slideBob, 3, 3, '#ffffff');
      px(ctx, 17, 20 + slideBob, 2, 2, pal.eyes);
      px(ctx, 21, 20 + slideBob, 2, 2, pal.eyes);
      ctx.restore();
      return;
    }
    const bobY = state === 'idle' ? (frameIdx % 2 === 1 ? 1 : 0) :
                 state === 'run' ? (frameIdx % 2 === 1 ? -1 : 0) :
                 state === 'jump' ? -2 :
                 state === 'fall' ? 1 :
                 state === 'hit' ? -1 :
                 isCrouch ? 8 : 0;

    const leanX = state === 'run' ? 1 : state === 'hit' ? -2 : 0;
    const legStride = state === 'run' ? [-3, 0, 3, 0][frameIdx % 4] :
                      state === 'jump' ? -2 :
                      state === 'fall' ? 2 : 0;

    const bodyY = (isCrouch ? 24 : 18) + bobY;
    const headY = (isCrouch ? 11 : 4) + bobY;
    const armSwing = state === 'run' ? -legStride : state === 'skill' ? -5 : 0;

    // Back arm with shading
    drawOutlinedRect(ctx, 9 + leanX + armSwing * 0.4, bodyY + 2, 4, isCrouch ? 6 : 9, pal.secondary);

    // Legs & detailed shoes with white sole
    if (!isCrouch) {
      drawOutlinedRect(ctx, 11 + legStride * 0.5, 31 + bobY * 0.5, 4, 9, pal.secondary);
      drawOutlinedRect(ctx, 17 - legStride * 0.5, 31 + bobY * 0.5, 4, 9, pal.secondary);
      drawOutlinedRect(ctx, 10 + legStride * 0.5, 40, 6, 4, pal.shoes);
      drawOutlinedRect(ctx, 17 - legStride * 0.5, 40, 6, 4, pal.shoes);
      px(ctx, 10 + legStride * 0.5, 43, 6, 1, '#e2e8f0');
      px(ctx, 17 - legStride * 0.5, 43, 6, 1, '#e2e8f0');
    } else {
      drawOutlinedRect(ctx, 10, 36, 6, 6, pal.secondary);
      drawOutlinedRect(ctx, 17, 36, 6, 6, pal.secondary);
      drawOutlinedRect(ctx, 10, 41, 6, 3, pal.shoes);
      drawOutlinedRect(ctx, 17, 41, 6, 3, pal.shoes);
    }

    // Torso with 2-tone cel highlight
    drawOutlinedRect(ctx, 10 + leanX, bodyY, 12, isCrouch ? 10 : 13, pal.primary);
    px(ctx, 10 + leanX, bodyY, 12, 2, 'rgba(255,255,255,0.18)');
    px(ctx, 10 + leanX, bodyY + (isCrouch ? 8 : 11), 12, 2, 'rgba(0,0,0,0.22)');

    // Character-specific torso details
    if (charId === 'muniz') {
      px(ctx, 11 + leanX, bodyY + 1, 3, 3, '#111111');
      px(ctx, 14 + leanX, bodyY + 4, 3, 3, '#111111');
      px(ctx, 17 + leanX, bodyY + 7, 3, 3, '#111111');
      px(ctx, 15 + leanX, bodyY + 3, 2, 2, '#e63946');
    } else if (charId === 'emily') {
      px(ctx, 13 + leanX, bodyY + 4, 6, 2, '#ffb703');
      px(ctx, 13 + leanX, bodyY + 6, 6, 1, '#52b788');
      px(ctx, 13 + leanX, bodyY + 7, 6, 2, '#9b2226');
    } else if (charId === 'vitor' && variantId === 'mario') {
      px(ctx, 11 + leanX, bodyY + 5, 10, 7, pal.secondary);
      px(ctx, 12 + leanX, bodyY + 5, 2, 2, pal.accent);
      px(ctx, 18 + leanX, bodyY + 5, 2, 2, pal.accent);
    } else {
      px(ctx, 12 + leanX, bodyY + 4, 8, 2, pal.accent);
    }

    // Front arm
    drawOutlinedRect(ctx, 18 + leanX - armSwing * 0.4, bodyY + 2, 4, isCrouch ? 6 : 9, pal.primary);
    px(ctx, 18 + leanX - armSwing * 0.4, bodyY + (isCrouch ? 7 : 10), 4, 2, pal.skin);

    // Douglas sword
    if (charId === 'douglas') {
      const swordY = state === 'skill' ? bodyY - 6 : bodyY + 2;
      px(ctx, 22 + leanX, swordY, 2, 11, '#e0fbfc');
      px(ctx, 22 + leanX, swordY, 1, 8, '#ffffff');
      px(ctx, 21 + leanX, swordY + 9, 4, 2, '#ffb703');
    }

    // Head with chin shading
    drawOutlinedRect(ctx, 9 + leanX, headY, 14, 13, pal.skin);
    px(ctx, 9 + leanX, headY + 11, 14, 2, 'rgba(0,0,0,0.12)');

    // Hair / Helmet / Cap
    if (charId === 'joao' || charId === 'julya') {
      drawOutlinedRect(ctx, 8 + leanX, headY - 2, 16, 9, pal.primary);
      px(ctx, 15 + leanX, headY + 2, 8, 4, pal.accent);
      px(ctx, 16 + leanX, headY + 2, 5, 1, '#ffffff');
    } else if (charId === 'vitor' && variantId === 'mario') {
      drawOutlinedRect(ctx, 8 + leanX, headY - 2, 16, 5, '#e63946');
      px(ctx, 18 + leanX, headY + 1, 7, 2, '#e63946');
      px(ctx, 15 + leanX, headY - 1, 4, 2, '#ffffff');
      px(ctx, 16 + leanX, headY + 8, 6, 2, '#3d2210');
    } else if (charId === 'vitor') {
      drawOutlinedRect(ctx, 8 + leanX, headY - 2, 15, 6, pal.hair);
      px(ctx, 5 + leanX, headY + 1, 4, 3, pal.hair);
      px(ctx, 4 + leanX, headY + 5, 5, 3, pal.hair);
    } else {
      drawOutlinedRect(ctx, 8 + leanX, headY - 2, 16, 5, pal.hair);
      px(ctx, 9 + leanX, headY - 1, 12, 1, 'rgba(255,255,255,0.22)');
      px(ctx, 8 + leanX, headY + 2, 3, 5, pal.hair);
      if (['nalu', 'beatriz', 'clarinha', 'lais', 'emily', 'taynara'].includes(charId)) {
        px(ctx, 7 + leanX, headY + 4, 3, 7, pal.hair);
      }
    }

    // Eyes & Facial Expression
    if (state === 'hit') {
      px(ctx, 14 + leanX, headY + 5, 2, 2, '#ff006e');
      px(ctx, 19 + leanX, headY + 5, 2, 2, '#ff006e');
      px(ctx, 16 + leanX, headY + 9, 4, 2, '#120d1d');
    } else {
      px(ctx, 14 + leanX, headY + 5, 3, 3, '#ffffff');
      px(ctx, 19 + leanX, headY + 5, 3, 3, '#ffffff');
      px(ctx, 15 + leanX, headY + 6, 2, 2, pal.eyes);
      px(ctx, 20 + leanX, headY + 6, 2, 2, pal.eyes);
      px(ctx, 15 + leanX, headY + 5, 1, 1, '#e2e8f0');
      px(ctx, 20 + leanX, headY + 5, 1, 1, '#e2e8f0');
      if (charId === 'junior') {
        px(ctx, 16 + leanX, headY + 10, 5, 2, '#ffffff');
      } else {
        px(ctx, 16 + leanX, headY + 10, 3, 1, '#9e5c45');
      }
    }

    // Di5 cigarette + tiny smoke pixel
    if (charId === 'di5') {
      px(ctx, 21 + leanX, headY + 10, 5, 1, '#f8f9fa');
      px(ctx, 25 + leanX, headY + 10, 1, 1, '#ff5400');
      if (frameIdx % 2 === 0) {
        px(ctx, 26 + leanX, headY + 8, 1, 1, 'rgba(255,255,255,0.55)');
      }
    }

    if (state === 'skill') {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(4, headY - 3, 24, 42 - headY);
    }

    if (state === 'hit' && frameIdx % 2 === 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255, 80, 120, 0.55)';
      ctx.fillRect(0, 0, FRAME_W, FRAME_H);
    }

    ctx.restore();
  }

  function getSpriteSheet(charId, variantId) {
    const key = `${charId}:${variantId || 'default'}`;
    if (cache.has(key)) return cache.get(key);

    const maxFrames = 4;
    const canvas = document.createElement('canvas');
    canvas.width = FRAME_W * maxFrames;
    canvas.height = FRAME_H * STATES.length;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const stateMap = {};
    STATES.forEach((st, rowIdx) => {
      stateMap[st.name] = { row: rowIdx, frames: st.frames };
      for (let f = 0; f < st.frames; f++) {
        drawCharacterFrame(ctx, f * FRAME_W, rowIdx * FRAME_H, charId, variantId, st.name, f);
      }
    });

    const sheet = { canvas, frameW: FRAME_W, frameH: FRAME_H, states: stateMap };
    cache.set(key, sheet);
    return sheet;
  }

  function drawPortrait(canvasEl, charId, variantId) {
    if (!canvasEl) return;
    const sheet = getSpriteSheet(charId, variantId);
    const ctx = canvasEl.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    ctx.drawImage(
      sheet.canvas,
      0, 0, FRAME_W, FRAME_H,
      0, 0, canvasEl.width, canvasEl.height
    );
  }

  root.PixelSpriteGenerator = {
    FRAME_W,
    FRAME_H,
    getSpriteSheet,
    drawPortrait
  };
}(typeof window !== 'undefined' ? window : this));
