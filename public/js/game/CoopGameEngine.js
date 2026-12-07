(function (root) {
  'use strict';

  const C = root.DuplaConfig.GAME_CONSTANTS;

  const REGIONS = [
    {
      id: 'bairro',
      name: 'BAIRRO',
      minScore: 0,
      skyTop: [56, 189, 248],
      skyBot: [186, 230, 253],
      farCol: [100, 116, 139],
      walkCol: [148, 163, 184],
      roadCol: [51, 65, 85],
      lane1Col: [61, 77, 99],
      lane2Col: [71, 88, 112],
      obstacles: ['cone', 'pothole', 'pigeon']
    },
    {
      id: 'parque',
      name: 'PARQUE',
      minScore: 450,
      skyTop: [20, 184, 166],
      skyBot: [254, 240, 138],
      farCol: [22, 101, 52],
      walkCol: [74, 222, 128],
      roadCol: [68, 64, 60],
      lane1Col: [87, 83, 78],
      lane2Col: [97, 92, 86],
      obstacles: ['park_bench', 'bush', 'pigeon', 'cone']
    },
    {
      id: 'centro',
      name: 'CENTRO URBANO',
      minScore: 950,
      skyTop: [37, 99, 235],
      skyBot: [253, 186, 116],
      farCol: [49, 46, 129],
      walkCol: [100, 116, 139],
      roadCol: [30, 41, 59],
      lane1Col: [38, 51, 74],
      lane2Col: [45, 59, 86],
      obstacles: ['car', 'police', 'bandit', 'boleto', 'barrier']
    },
    {
      id: 'praia',
      name: 'PRAIA',
      minScore: 1600,
      skyTop: [234, 88, 12],
      skyBot: [253, 224, 71],
      farCol: [14, 116, 144],
      walkCol: [253, 230, 138],
      roadCol: [180, 145, 92],
      lane1Col: [196, 160, 106],
      lane2Col: [208, 172, 116],
      obstacles: ['sandcastle', 'umbrella', 'seagull', 'cone']
    },
    {
      id: 'noite',
      name: 'CIDADE À NOITE',
      skyTop: [7, 5, 18],
      skyBot: [97, 30, 97],
      farCol: [18, 10, 36],
      walkCol: [45, 33, 74],
      roadCol: [24, 19, 41],
      lane1Col: [32, 25, 54],
      lane2Col: [37, 29, 61],
      obstacles: ['police', 'bandit', 'boleto', 'car', 'barrier']
    },
    {
      id: 'industrial',
      name: 'REGIÃO INDUSTRIAL',
      skyTop: [51, 65, 85],
      skyBot: [217, 119, 6],
      farCol: [30, 41, 59],
      walkCol: [71, 85, 105],
      roadCol: [38, 38, 38],
      lane1Col: [52, 52, 52],
      lane2Col: [60, 60, 60],
      obstacles: ['barrier', 'car', 'pothole', 'boleto']
    },
    {
      id: 'natal',
      name: 'AMBIENTE NATALINO',
      skyTop: [12, 24, 54],
      skyBot: [30, 58, 138],
      farCol: [23, 37, 84],
      walkCol: [226, 232, 240],
      roadCol: [30, 41, 59],
      lane1Col: [42, 56, 80],
      lane2Col: [51, 67, 94],
      obstacles: ['cone', 'park_bench', 'pigeon', 'pothole']
    }
  ];

  const TIME_TIERS = [
    { minSec: 0, label: 'FÁCIL', speedMult: 1.0, spawnMult: 0.92 },
    { minSec: 30, label: 'FÁCIL / MODERADA', speedMult: 1.08, spawnMult: 1.02 },
    { minSec: 60, label: 'MODERADA', speedMult: 1.18, spawnMult: 1.12 },
    { minSec: 120, label: 'DIFÍCIL', speedMult: 1.28, spawnMult: 1.22 },
    { minSec: 180, label: 'MUITO DIFÍCIL', speedMult: 1.38, spawnMult: 1.32 },
    { minSec: 240, label: 'EXTREMA', speedMult: 1.48, spawnMult: 1.40 },
    { minSec: 300, label: 'DESAFIO MÁXIMO', speedMult: 1.58, spawnMult: 1.48 }
  ];

  const CHAOS_EVENTS = [
    { id: 'zero_gravity', label: 'GRAVIDADE ZERO!', tierMin: 0, durationMs: 7500, color: '#c084fc' },
    { id: 'giant_chicken', label: 'GALINHA GIGANTE NA PISTA!', tierMin: 0, durationMs: 6500, color: '#fde047' },
    { id: 'object_rain', label: 'CHUVA DE OBJETOS!', tierMin: 1, durationMs: 7500, color: '#fb923c' },
    { id: 'tied_together', label: 'AMARRADOS PELA CORDA!', tierMin: 1, durationMs: 8000, color: '#2dd4bf' },
    { id: 'meteor_shower', label: 'CHUVA DE METEOROS!', tierMin: 2, durationMs: 8000, color: '#f43f5e' },
    { id: 'ufo_abduction', label: 'OVNI! ABDUÇÃO EM CURSO!', tierMin: 2, durationMs: 7500, color: '#22d3ee' },
    { id: 'giant_boulder', label: 'PEDRA GIGANTE PERSEGUINDO!', tierMin: 2, durationMs: 7000, color: '#a8a29e' },
    { id: 'blackout', label: 'APAGÃO NA CIDADE!', tierMin: 3, durationMs: 7000, color: '#94a3b8' },
    { id: 'tsunami', label: 'TSUNAMI CHEGANDO!', tierMin: 3, durationMs: 7500, color: '#38bdf8' },
    { id: 'swap_controls', label: 'TROCA DE CONTROLES!', tierMin: 4, durationMs: 6500, color: '#f472b6' }
  ];

  function lerpRgb(a, b, t) {
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }

  class CoopGameEngine {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;

      this.mode = options.mode || 'online'; // 'online' | 'local'
      this.localSlot = options.localSlot || 0;
      this.difficulty = root.DuplaConfig.DIFFICULTIES[options.difficulty] || root.DuplaConfig.DIFFICULTIES.FACIL;
      this.seed = options.seed || 12345;
      this.startTime = options.startTime || Date.now();
      this.rng = root.DuplaConfig.createRng(this.seed);

      this.onLocalAction = options.onLocalAction || (() => {});
      this.onHudUpdate = options.onHudUpdate || (() => {});
      this.onMatchEnd = options.onMatchEnd || (() => {});

      this.players = (options.players || []).map((p, idx) => this.createPlayerState(p, idx));
      this.obstacles = [];
      this.items = [];
      this.projectiles = [];
      this.particles = [];
      this.shockwaves = [];
      this.floatingTexts = [];
      this.effects = [];

      this.scrollX = 0;
      this.elapsedMs = 0;
      this.nextSpawnX = 760;
      this.nextItemX = 640;
      this.obstacleSeq = 0;
      this.lastLaneType = ['ground', 'ground'];
      this.worldSegments = [];
      this.segmentSeq = 0;
      this.currentBiomeIdx = 0;
      this.prevBiomeIdx = 0;
      this.biomeBlend = 1;
      this.currentTierIdx = 0;
      this.nextSpecialAtMs = 22000;
      this.specialEventUntil = 0;
      this.specialEventType = null;
      this.chaosActive = null; // { id, label, color, until, targetSlot, nextDropAt }
      this.lastChaosId = null;
      this.hazards = []; // meteors, falling objects (sofa/tv/fridge)
      this.chickenX = -160;
      this.regionBannerText = 'BAIRRO RESIDENCIAL';
      this.regionBannerUntil = performance.now() + 2400;
      this.teamScore = 0;
      this.obstaclesDestroyed = 0;
      this.scoreMultiplier = 1;
      this.multiplierUntil = 0;

      // Seed initial procedural segments
      this.ensureWorldSegments();

      // FX & Rescue state
      this.shakeMag = 0;
      this.hitStopUntil = 0;
      this.rescueState = { active: false, fallenSlot: -1, fallenName: '', progress: 0, target: 100 };
      this.lastRescueTickAt = 0;
      this.revivedBannerUntil = 0;
      this.revivedBannerText = '';

      this.paused = false;
      this.finished = false;
      this.rafId = null;
      this.lastFrameTime = 0;
      this.lastSyncSent = 0;
      this.lastHudSent = 0;

      this.bindInputs();
    }

    createPlayerState(p, idx) {
      const charDef = root.DuplaConfig.getCharacterById(p.characterId);
      return {
        slot: idx,
        playerId: p.playerId || `p${idx + 1}`,
        nickname: p.nickname || `Jogador ${idx + 1}`,
        characterId: charDef.id,
        variantId: p.variantId || null,
        charDef,
        x: C.PLAYER_X + (idx === 1 ? 18 : 0),
        y: C.LANE_Y[idx],
        baseY: C.LANE_Y[idx],
        vy: 0,
        isJumping: false,
        isCrouching: false,
        crouchUntil: 0,
        alive: true,
        needsRescue: false,
        revivedCount: 0,
        invulnUntil: 0,
        scaleX: 1,
        scaleY: 1,
        tilt: 0,
        lastDustAt: 0,
        hitFlashUntil: 0,
        deathAnimAt: 0,
        skillActiveUntil: 0,
        skillCooldownUntil: 0,
        hasShield: false,
        score: 0,
        skillsUsed: 0,
        destroyed: 0,
        // Remote interpolation targets
        targetY: C.LANE_Y[idx],
        remoteState: 'run'
      };
    }

    bindInputs() {
      this._keyHandler = (e) => {
        if (this.finished) return;
        const code = e.code;

        if (code === 'Escape') {
          if (this.mode === 'local') {
            this.paused = !this.paused;
          }
          return;
        }

        if (this.paused) return;

        if (this.mode === 'local') {
          // Local 2P test controls: P1 = W/Space, S, X | P2 = ArrowUp, ArrowDown, E
          if (code === 'Space' || code === 'KeyW') {
            e.preventDefault();
            this.triggerJump(0);
          } else if (code === 'KeyS') {
            e.preventDefault();
            this.triggerCrouch(0);
          } else if (code === 'KeyX') {
            e.preventDefault();
            this.triggerSkill(0);
          } else if (code === 'ArrowUp') {
            e.preventDefault();
            this.triggerJump(1);
          } else if (code === 'ArrowDown') {
            e.preventDefault();
            this.triggerCrouch(1);
          } else if (code === 'KeyE') {
            e.preventDefault();
            this.triggerSkill(1);
          }
          return;
        }

        // Online mode: player controls ONLY their own character
        if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
          e.preventDefault();
          this.triggerJump(this.localSlot);
        } else if (code === 'KeyS' || code === 'ArrowDown') {
          e.preventDefault();
          this.triggerCrouch(this.localSlot);
        } else if (code === 'KeyX' || code === 'KeyE') {
          e.preventDefault();
          this.triggerSkill(this.localSlot);
        }
      };

      window.addEventListener('keydown', this._keyHandler);
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      window.removeEventListener('keydown', this._keyHandler);
    }

    start() {
      this.lastFrameTime = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
        this.lastFrameTime = now;
        if (!this.paused && !this.finished) {
          this.update(dt, now);
        }
        this.render(now);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    resolveControlSlot(defaultSlot) {
      if (this.mode === 'local') return defaultSlot;
      if (this.chaosActive && this.chaosActive.id === 'swap_controls' && performance.now() < this.chaosActive.until) {
        return defaultSlot === 0 ? 1 : 0;
      }
      return defaultSlot;
    }

    triggerJump(slot) {
      const targetSlot = (this.mode === 'online' && slot === this.localSlot) ? this.resolveControlSlot(slot) : slot;
      const p = this.players[targetSlot];
      if (!p || !p.alive || this.finished) return;
      if (!p.isJumping) {
        p.vy = C.JUMP_VELOCITY;
        p.isJumping = true;
        p.isCrouching = false;
        p.scaleX = 0.84;
        p.scaleY = 1.18;
        this.spawnDust(p.x + 24, p.y, '#e2e8f0', 6);
        if (targetSlot === this.localSlot || this.mode === 'local' || slot === this.localSlot) {
          root.RetroAudio.playJump();
          this.onLocalAction('player:jump', { slot: targetSlot, y: p.y, vy: p.vy });
        }
        // If tied together, partner gets a small sympathetic tug
        if (this.chaosActive && this.chaosActive.id === 'tied_together') {
          const partner = this.players[targetSlot === 0 ? 1 : 0];
          if (partner && partner.alive && !partner.isJumping) {
            partner.vy = C.JUMP_VELOCITY * 0.48;
            partner.isJumping = true;
          }
        }
      }
    }

    triggerCrouch(slot) {
      const targetSlot = (this.mode === 'online' && slot === this.localSlot) ? this.resolveControlSlot(slot) : slot;
      const p = this.players[targetSlot];
      if (!p || !p.alive || this.finished) return;
      if (p.isJumping) {
        p.vy = Math.max(p.vy, 540);
      } else {
        p.isCrouching = true;
        p.crouchUntil = performance.now() + C.CROUCH_DURATION_MS;
        p.scaleX = 1.12;
        p.scaleY = 0.88;
        this.spawnDust(p.x + 14, p.y, '#fde047', 5);
        if (targetSlot === this.localSlot || this.mode === 'local' || slot === this.localSlot) {
          root.RetroAudio.playSlide();
          this.onLocalAction('player:crouch', { slot: targetSlot });
        }
      }
    }

    triggerSkill(slot, fromRemote = false) {
      const p = this.players[slot];
      if (!p || !p.alive || this.finished) return;
      const now = performance.now();
      if (!fromRemote && now < p.skillCooldownUntil) return;

      p.skillCooldownUntil = now + p.charDef.cooldownMs;
      p.skillActiveUntil = now + p.charDef.durationMs;
      p.skillsUsed += 1;

      if (slot === this.localSlot || this.mode === 'local') {
        root.RetroAudio.playSkill();
        this.onLocalAction('player:skill', { slot, skillType: p.charDef.skillType });
      }

      this.executeSkillEffect(p, now);
    }

    executeSkillEffect(p, now) {
      const type = p.charDef.skillType;
      const pal = root.DuplaConfig.getCharacterPalette(p.characterId, p.variantId);

      this.spawnBurst(p.x + 16, p.y - 24, pal.accent, 14);

      if (type === 'shield') {
        p.hasShield = true;
      } else if (type === 'score_boost') {
        this.scoreMultiplier = 2;
        this.multiplierUntil = Math.max(this.multiplierUntil, now + p.charDef.durationMs);
        this.effects.push({
          type: 'banner',
          text: '2X PONTOS!',
          x: p.x,
          y: p.y - 68,
          color: '#fee440',
          until: now + 1400
        });
      } else if (type === 'projectile_ball' || type === 'projectile_comic' || type === 'projectile_burger') {
        this.projectiles.push({
          ownerSlot: p.slot,
          lane: p.slot,
          x: p.x + 30,
          y: p.baseY - 22,
          vx: 680,
          radius: type === 'projectile_burger' ? 28 : 16,
          wide: type === 'projectile_burger',
          color: pal.accent,
          kind: type
        });
      } else if (type === 'sword_slash' || type === 'dance_pulse' || type === 'nature_roots') {
        // Destroy obstacles ahead within 240px in same lane (or both for dance_pulse)
        const maxDist = 260;
        for (const obs of this.obstacles) {
          if (obs.destroyed) continue;
          const sameLane = type === 'dance_pulse' || obs.lane === p.slot;
          if (sameLane && obs.x >= p.x - 20 && obs.x <= p.x + maxDist) {
            this.destroyObstacle(obs, p);
          }
        }
        this.effects.push({
          type: 'slash',
          x: p.x + 36,
          y: p.baseY - 26,
          color: pal.accent,
          until: now + 380
        });
      } else if (type === 'wave_clear' || type === 'prism_beam') {
        // Clears upcoming obstacles on BOTH lanes
        for (const obs of this.obstacles) {
          if (!obs.destroyed && obs.x >= p.x - 10 && obs.x <= p.x + 560) {
            this.destroyObstacle(obs, p);
          }
        }
        this.effects.push({
          type: 'wave',
          x: p.x + 20,
          y: 300,
          color: pal.accent,
          until: now + 520
        });
      }
    }

    destroyObstacle(obs, byPlayer) {
      if (obs.destroyed) return;
      obs.destroyed = true;
      this.obstaclesDestroyed += 1;
      if (byPlayer) {
        const pts = C.POINTS_PER_DESTROYED * this.scoreMultiplier;
        byPlayer.score += pts;
        byPlayer.destroyed += 1;
      }
      root.RetroAudio.playDestroy();
      this.spawnBurst(obs.x + obs.w / 2, obs.y - obs.h / 2, '#00f5d4', 12);
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 80 + Math.random() * 190;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          color,
          size: 4 + Math.floor(Math.random() * 4)
        });
      }
    }

    spawnDust(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y - 2,
          vx: -60 - Math.random() * 80,
          vy: -25 - Math.random() * 55,
          life: 0.25 + Math.random() * 0.18,
          maxLife: 0.45,
          color,
          size: 3 + Math.floor(Math.random() * 3)
        });
      }
    }

    spawnShockwave(x, y, color) {
      this.shockwaves.push({ x, y, radius: 10, maxRadius: 72, color, life: 0.35, maxLife: 0.35 });
    }

    addFloatingText(x, y, text, color) {
      this.floatingTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
    }

    triggerImpactFx(p, now) {
      this.shakeMag = 11;
      this.hitStopUntil = now + 65;
      this.spawnShockwave(p.x + 28, p.y - 36, '#f43f5e');
      this.spawnBurst(p.x + 28, p.y - 36, '#fb7185', 22);
      this.addFloatingText(p.x + 12, p.y - 80, 'IMPACTO!', '#fb7185');
    }

    completeReviveFx(p, now, invulnMs = 2800) {
      p.alive = true;
      p.needsRescue = false;
      p.revivedCount += 1;
      p.invulnUntil = now + invulnMs;
      p.y = p.baseY;
      p.vy = 0;
      p.isJumping = false;
      p.scaleX = 0.8;
      p.scaleY = 1.25;
      this.rescueState = { active: false, fallenSlot: -1, fallenName: '', progress: 0, target: 100 };
      this.revivedBannerText = `PARCEIRO REVIVIDO! (${p.nickname})`;
      this.revivedBannerUntil = now + 2600;
      this.spawnShockwave(p.x + 28, p.y - 38, '#2dd4bf');
      this.spawnBurst(p.x + 28, p.y - 38, '#fde047', 26);
      this.addFloatingText(p.x + 10, p.y - 86, 'REVIVIDO!', '#2dd4bf');
      root.RetroAudio.playRevive();
    }

    applyRemoteEvent(event, payload) {
      if (!payload) return;
      const now = performance.now();

      if (event === 'rescue:started') {
        const fallen = this.players[payload.fallenSlot];
        if (fallen) fallen.needsRescue = true;
        this.rescueState = {
          active: true,
          fallenSlot: payload.fallenSlot,
          fallenName: payload.fallenName || fallen?.nickname || 'Parceiro',
          progress: 0,
          target: payload.target || 100
        };
        return;
      }

      if (event === 'rescue:update') {
        this.rescueState.progress = payload.progress || 0;
        return;
      }

      if (event === 'rescue:complete') {
        const revived = this.players[payload.revivedSlot];
        if (revived) {
          this.completeReviveFx(revived, now, payload.invulnMs || 2800);
        }
        return;
      }

      if (payload.slot === this.localSlot) return;
      const p = this.players[payload.slot];
      if (!p) return;

      if (event === 'player:jump') {
        if (!p.isJumping && p.alive) {
          p.vy = C.JUMP_VELOCITY;
          p.isJumping = true;
          p.isCrouching = false;
          p.scaleX = 0.84;
          p.scaleY = 1.18;
        }
      } else if (event === 'player:crouch') {
        if (p.alive) {
          if (p.isJumping) p.vy = Math.max(p.vy, 540);
          else {
            p.isCrouching = true;
            p.crouchUntil = now + C.CROUCH_DURATION_MS;
          }
        }
      } else if (event === 'player:skill') {
        this.triggerSkill(payload.slot, true);
      } else if (event === 'player:move') {
        p.targetY = payload.y ?? p.y;
        p.score = Math.max(p.score, Number(payload.score) || 0);
      } else if (event === 'player:hit' || event === 'player:death') {
        if (p.alive) {
          p.alive = false;
          p.needsRescue = Boolean(payload.needsRescue);
          p.deathAnimAt = now;
          this.triggerImpactFx(p, now);
          root.RetroAudio.playDeath();
        }
      }
    }

    getTimeTier() {
      const sec = this.elapsedMs / 1000;
      let idx = 0;
      for (let i = TIME_TIERS.length - 1; i >= 0; i--) {
        if (sec >= TIME_TIERS[i].minSec) {
          idx = i;
          break;
        }
      }
      if (idx > this.currentTierIdx) {
        this.currentTierIdx = idx;
        this.regionBannerText = `DIFICULDADE: ${TIME_TIERS[idx].label}`;
        this.regionBannerUntil = performance.now() + 2200;
        root.RetroAudio.playTierUp();
      }
      return TIME_TIERS[idx];
    }

    reportRescueDelta(delta, now) {
      if (!this.rescueState.active) return;
      if (this.mode === 'local') {
        this.rescueState.progress = Math.min(100, this.rescueState.progress + delta);
        if (this.rescueState.progress >= 100) {
          const fallen = this.players[this.rescueState.fallenSlot];
          if (fallen) this.completeReviveFx(fallen, now, 2800);
        }
      } else {
        this.onLocalAction('rescue:progress', { delta });
      }
    }

    update(dt, now) {
      if (now < this.hitStopUntil) return;

      this.elapsedMs += dt * 1000;
      if (this.shakeMag > 0.2) this.shakeMag *= Math.pow(0.05, dt);
      else this.shakeMag = 0;

      if (now > this.multiplierUntil) {
        this.scoreMultiplier = 1;
      }

      const tier = this.getTimeTier();
      const elapsedSec = this.elapsedMs / 1000;

      // CAOS ALEATÓRIO deterministic trigger (progressive by survival time + 1% secret event)
      if (this.elapsedMs >= this.nextSpecialAtMs && (!this.chaosActive || now >= this.chaosActive.until)) {
        this.nextSpecialAtMs = this.elapsedMs + 22000 + Math.floor(this.rng() * 10000);
        const secretRoll = this.rng();
        if (secretRoll < 0.01) {
          this.chaosActive = {
            id: 'secret_boss',
            label: 'RARO (1%): CHEFE DOURADO! CHUVA DE OURO!',
            color: '#fde047',
            until: now + 7000,
            targetSlot: 0,
            nextDropAt: now
          };
          this.specialEventType = 'items';
          this.specialEventUntil = now + 7000;
        } else {
          const maxTier = elapsedSec < 60 ? 0 : elapsedSec < 120 ? 1 : elapsedSec < 240 ? 2 : elapsedSec < 360 ? 3 : 4;
          const candidates = CHAOS_EVENTS.filter((ev) => ev.tierMin <= maxTier && ev.id !== this.lastChaosId);
          const picked = candidates[Math.floor(this.rng() * candidates.length)] || CHAOS_EVENTS[0];
          this.lastChaosId = picked.id;
          this.chaosActive = {
            id: picked.id,
            label: `CAOS: ${picked.label}`,
            color: picked.color,
            until: now + picked.durationMs,
            targetSlot: this.rng() < 0.5 ? 0 : 1,
            nextDropAt: now + 450
          };
          if (picked.id === 'giant_chicken') this.chickenX = -140;
          if (picked.id === 'giant_boulder' || picked.id === 'tsunami') this.shakeMag = 6;
        }
        this.regionBannerText = this.chaosActive.label;
        this.regionBannerUntil = now + 2600;
        root.RetroAudio.playTierUp();
      }

      if (this.chaosActive && now >= this.chaosActive.until) {
        this.chaosActive = null;
      }

      const chaosSpeedMult = this.chaosActive && (this.chaosActive.id === 'giant_boulder' || this.chaosActive.id === 'tsunami')
        ? 1.2
        : 1.0;

      const speed = Math.min(
        C.MAX_SPEED,
        (C.BASE_SPEED + elapsedSec * C.SPEED_ACCEL) * this.difficulty.speedMult * tier.speedMult * chaosSpeedMult
      );

      // Update active chaos hazard mechanics
      if (this.chaosActive) {
        if ((this.chaosActive.id === 'meteor_shower' || this.chaosActive.id === 'object_rain') && now >= this.chaosActive.nextDropAt) {
          this.chaosActive.nextDropAt = now + (this.chaosActive.id === 'meteor_shower' ? 850 : 950);
          const hLane = this.rng() < 0.5 ? 0 : 1;
          const hx = 220 + this.rng() * 520;
          this.hazards.push({
            kind: this.chaosActive.id === 'meteor_shower' ? 'meteor' : (['sofa', 'tv', 'fridge'][Math.floor(this.rng() * 3)]),
            lane: hLane,
            x: hx,
            y: -40,
            targetY: C.LANE_Y[hLane],
            vy: 340,
            exploded: false,
            life: 1.8
          });
        }
        if (this.chaosActive.id === 'giant_chicken') {
          this.chickenX += 310 * dt;
          for (const obs of this.obstacles) {
            if (!obs.destroyed && Math.abs(obs.x - this.chickenX) < 48) {
              this.destroyObstacle(obs, null);
            }
          }
        }
      }

      this.scrollX += speed * dt;

      // Scroll, prune & generate infinite procedural segments
      if (this.biomeBlend < 1) {
        this.biomeBlend = Math.min(1, this.biomeBlend + dt * 0.55);
      }
      for (const seg of this.worldSegments) {
        seg.x -= speed * 0.32 * dt;
      }
      while (this.worldSegments.length > 0 && this.worldSegments[0].x + this.worldSegments[0].w < -120) {
        this.worldSegments.shift();
      }
      this.ensureWorldSegments();

      // Spawn deterministic obstacles & collectible items
      while (this.scrollX + C.VIRTUAL_WIDTH + 180 > this.nextSpawnX) {
        this.spawnDeterministicObstacle();
      }
      while (this.scrollX + C.VIRTUAL_WIDTH + 120 > this.nextItemX) {
        this.spawnCollectibleItem(now);
      }

      // Passive rescue progress while survivor stays alive
      if (this.rescueState.active && now - this.lastRescueTickAt >= 1000) {
        this.lastRescueTickAt = now;
        const me = this.players[this.localSlot];
        if (this.mode === 'local' || (me && me.alive)) {
          this.reportRescueDelta(6, now);
        }
      }

      // Update players
      for (const p of this.players) {
        // Recover squash & stretch smoothly
        p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
        p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);

        if (!p.alive) continue;

        const isLocal = this.mode === 'local' || p.slot === this.localSlot;

        if (p.isJumping) {
          const gravMult = (this.chaosActive && this.chaosActive.id === 'zero_gravity') ? 0.48 : 1.0;
          p.y += p.vy * dt;
          p.vy += C.GRAVITY * gravMult * dt;
          p.tilt = Math.max(-0.14, Math.min(0.14, p.vy * 0.00018));
          if (p.y >= p.baseY) {
            p.y = p.baseY;
            p.vy = 0;
            p.isJumping = false;
            p.tilt = 0;
            p.scaleX = 1.2;
            p.scaleY = 0.82;
            this.spawnDust(p.x + 26, p.y, '#cbd5e1', 7);
            if (isLocal) root.RetroAudio.playLand();
          }
        } else {
          p.tilt = 0;
          if (!isLocal && Math.abs(p.y - p.targetY) > 2) {
            p.y += (p.targetY - p.y) * Math.min(1, dt * 14);
          }
          // Subtle running/sliding foot dust
          if (now - p.lastDustAt > (p.isCrouching ? 90 : 260)) {
            p.lastDustAt = now;
            this.spawnDust(p.x + 16, p.y, p.isCrouching ? '#fde047' : 'rgba(203,213,225,0.55)', 2);
          }
        }

        if (p.isCrouching && now >= p.crouchUntil) {
          p.isCrouching = false;
        }

        if (isLocal) {
          p.score += C.POINTS_PER_SECOND * this.scoreMultiplier * dt;
        }
      }

      // Update & collect items
      for (const item of this.items) {
        item.x -= speed * dt;
        if (item.collected) continue;
        for (const p of this.players) {
          if (!p.alive) continue;
          const isLocal = this.mode === 'local' || p.slot === this.localSlot;
          if (!isLocal) continue;
          if (item.lane === p.slot && Math.abs(item.x - (p.x + 28)) < 34 && Math.abs(item.y - (p.y - 32)) < 46) {
            item.collected = true;
            root.RetroAudio.playCollect();
            this.spawnShockwave(item.x, item.y, item.kind === 'rescue_orb' ? '#2dd4bf' : '#fde047');
            this.spawnBurst(item.x, item.y, item.kind === 'rescue_orb' ? '#2dd4bf' : '#fde047', 12);
            if (item.kind === 'rescue_orb' && this.rescueState.active) {
              this.addFloatingText(item.x - 10, item.y - 16, '+25 RESGATE!', '#2dd4bf');
              this.reportRescueDelta(25, now);
            } else {
              p.score += 30 * this.scoreMultiplier;
              this.addFloatingText(item.x - 10, item.y - 16, `+${30 * this.scoreMultiplier}`, '#fde047');
            }
          }
        }
      }
      this.items = this.items.filter((it) => !it.collected && it.x > -60);

      // Update projectiles
      for (const proj of this.projectiles) {
        proj.x += proj.vx * dt;
        for (const obs of this.obstacles) {
          if (obs.destroyed) continue;
          const laneMatch = proj.wide || obs.lane === proj.lane;
          if (laneMatch && Math.abs(proj.x - (obs.x + obs.w / 2)) < proj.radius + obs.w / 2) {
            this.destroyObstacle(obs, this.players[proj.ownerSlot]);
            if (!proj.wide) proj.dead = true;
          }
        }
      }
      this.projectiles = this.projectiles.filter((pr) => !pr.dead && pr.x < C.VIRTUAL_WIDTH + 60);

      // Move obstacles & check collisions
      for (const obs of this.obstacles) {
        obs.x -= speed * dt;
        if (obs.destroyed) continue;

        for (const p of this.players) {
          if (!p.alive) continue;
          if (obs.lane !== p.slot) continue;

          const isLocal = this.mode === 'local' || p.slot === this.localSlot;
          if (!isLocal) continue;

          if (this.checkCollision(p, obs)) {
            if (now < p.invulnUntil) continue;

            const isInvuln = now < p.skillActiveUntil && (
              p.charDef.skillType === 'dash_clear' ||
              p.charDef.skillType === 'turbo_kart' ||
              p.charDef.skillType === 'speed_invuln' ||
              p.charDef.skillType === 'moto_boost' ||
              p.charDef.skillType === 'stealth_phase'
            );

            if (isInvuln) {
              if (p.charDef.skillType !== 'stealth_phase') {
                this.destroyObstacle(obs, p);
              }
              continue;
            }

            if (p.hasShield) {
              p.hasShield = false;
              p.hitFlashUntil = now + 400;
              this.destroyObstacle(obs, p);
              root.RetroAudio.playHit();
              continue;
            }

            // Impact! Trigger hit-stop, shake, shockwave, and rescue or defeat
            p.alive = false;
            p.hitFlashUntil = now + 350;
            p.deathAnimAt = now;
            this.triggerImpactFx(p, now);
            root.RetroAudio.playDeath();

            const partnerAlive = this.players.some((pl) => pl.slot !== p.slot && pl.alive);
            if (this.mode === 'local' && p.revivedCount < 1 && partnerAlive) {
              p.needsRescue = true;
              this.rescueState = {
                active: true,
                fallenSlot: p.slot,
                fallenName: p.nickname,
                progress: 0,
                target: 100
              };
            }

            this.onLocalAction('player:death', {
              slot: p.slot,
              score: Math.floor(p.score),
              obstaclesDestroyed: this.obstaclesDestroyed
            });
          }
        }
      }

      this.obstacles = this.obstacles.filter((o) => o.x + o.w > -80);

      // Update falling chaos hazards (meteors & falling objects)
      for (const hz of this.hazards) {
        if (!hz.exploded) {
          hz.y += hz.vy * dt;
          if (hz.y >= hz.targetY) {
            hz.y = hz.targetY;
            hz.exploded = true;
            this.spawnShockwave(hz.x, hz.y - 10, hz.kind === 'meteor' ? '#f43f5e' : '#fb923c');
            this.spawnBurst(hz.x, hz.y - 10, '#fde047', 10);
            for (const p of this.players) {
              if (!p.alive || p.slot !== hz.lane) continue;
              const isLocal = this.mode === 'local' || p.slot === this.localSlot;
              if (!isLocal || now < p.invulnUntil) continue;
              if (Math.abs((p.x + 28) - hz.x) < 34 && Math.abs(p.y - hz.y) < 38) {
                if (p.hasShield) {
                  p.hasShield = false;
                  root.RetroAudio.playHit();
                } else {
                  p.alive = false;
                  p.deathAnimAt = now;
                  this.triggerImpactFx(p, now);
                  root.RetroAudio.playDeath();
                  this.onLocalAction('player:death', { slot: p.slot, score: Math.floor(p.score) });
                }
              }
            }
          }
        } else {
          hz.x -= speed * dt;
          hz.life -= dt;
        }
      }
      this.hazards = this.hazards.filter((hz) => hz.life > 0 && hz.x > -60);

      // Particles, shockwaves, floating texts & effects
      for (const pt of this.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 420 * dt;
        pt.life -= dt;
      }
      this.particles = this.particles.filter((pt) => pt.life > 0);

      for (const sw of this.shockwaves) {
        sw.life -= dt;
        sw.radius = sw.maxRadius * (1 - sw.life / sw.maxLife);
      }
      this.shockwaves = this.shockwaves.filter((sw) => sw.life > 0);

      for (const ft of this.floatingTexts) {
        ft.y -= 36 * dt;
        ft.life -= dt;
      }
      this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
      this.effects = this.effects.filter((ef) => now < ef.until);

      this.teamScore = Math.floor(this.players.reduce((sum, pl) => sum + pl.score, 0));

      if (this.mode === 'online' && now - this.lastSyncSent > 120) {
        this.lastSyncSent = now;
        const me = this.players[this.localSlot];
        if (me) {
          this.onLocalAction('player:move', {
            slot: this.localSlot,
            y: Math.round(me.y),
            score: Math.floor(me.score),
            destroyed: this.obstaclesDestroyed
          });
        }
      }

      if (now - this.lastHudSent > 80) {
        this.lastHudSent = now;
        this.onHudUpdate(this.getSnapshot(now));
      }

      if (this.players.every((pl) => !pl.alive)) {
        this.finishMatch(false);
      }
    }

    spawnCollectibleItem(now) {
      const isItemRain = now < this.specialEventUntil && this.specialEventType === 'items';
      const rescueActive = this.rescueState.active;
      const gap = isItemRain ? 140 + this.rng() * 80 : (rescueActive ? 220 + this.rng() * 140 : 340 + this.rng() * 200);
      const lane = this.rng() < 0.5 ? 0 : 1;
      const kind = rescueActive ? (this.rng() < 0.72 ? 'rescue_orb' : 'bonus_orb') : 'bonus_orb';

      this.items.push({
        lane,
        x: C.VIRTUAL_WIDTH + 60,
        y: C.LANE_Y[lane] - (this.rng() < 0.4 ? 54 : 20),
        kind,
        collected: false
      });

      this.nextItemX = this.scrollX + C.VIRTUAL_WIDTH + gap;
    }

    ensureWorldSegments() {
      const SEG_W = 480;
      while (this.worldSegments.length === 0 || this.worldSegments[this.worldSegments.length - 1].x + SEG_W < C.VIRTUAL_WIDTH + SEG_W) {
        const prev = this.worldSegments[this.worldSegments.length - 1];
        const x = prev ? prev.x + prev.w : 0;
        let biomeIdx = prev ? prev.biomeIdx : 0;
        if (this.segmentSeq > 0 && this.segmentSeq % 3 === 0) {
          let nextIdx = Math.floor(this.rng() * REGIONS.length);
          if (nextIdx === biomeIdx) nextIdx = (biomeIdx + 1) % REGIONS.length;
          biomeIdx = nextIdx;
        }
        this.worldSegments.push({
          id: ++this.segmentSeq,
          x,
          w: SEG_W,
          biomeIdx,
          variant: Math.floor(this.rng() * 3)
        });
      }
    }

    getActiveSegmentInfo() {
      const centerSeg = this.worldSegments.find((s) => s.x + s.w > 260) || this.worldSegments[0];
      const idx = centerSeg ? centerSeg.biomeIdx : 0;
      if (idx !== this.currentBiomeIdx) {
        this.prevBiomeIdx = this.currentBiomeIdx;
        this.currentBiomeIdx = idx;
        this.biomeBlend = 0;
        this.regionBannerText = REGIONS[idx].name;
        this.regionBannerUntil = performance.now() + 2400;
      }
      const cur = REGIONS[this.prevBiomeIdx] || REGIONS[0];
      const next = REGIONS[this.currentBiomeIdx] || REGIONS[0];
      return { idx: this.currentBiomeIdx, cur, next, t: this.biomeBlend };
    }

    spawnDeterministicObstacle() {
      const active = REGIONS[this.currentBiomeIdx] || REGIONS[0];
      const tier = this.getTimeTier();
      const isOpening = this.obstacleSeq < 4;
      const isRestBeat = this.obstacleSeq > 0 && this.obstacleSeq % 7 === 0;

      // Guaranteed fair reaction gap + breather stretch every 7 obstacles
      const minGap = isOpening ? 470 : 370;
      const randGap = isOpening ? 160 : 190;
      const restExtra = isRestBeat ? 260 : 0;
      const gapBase = (minGap + this.rng() * randGap) / (this.difficulty.spawnMult * tier.spawnMult) + restExtra;

      const lanePick = this.rng();
      const doubleChance = isOpening ? 0 : Math.min(0.24, 0.08 + (this.elapsedMs / 1000) * 0.0008);
      const lanes = lanePick < (1 - doubleChance) / 2 ? [0] : lanePick < (1 - doubleChance) ? [1] : [0, 1];

      const pool = isOpening ? ['cone', 'pothole'] : active.obstacles;
      let kind = pool[Math.floor(this.rng() * pool.length)];

      const specMap = {
        cone: { w: 26, h: 32, aerial: false },
        barrier: { w: 36, h: 34, aerial: false },
        pothole: { w: 44, h: 14, aerial: false },
        park_bench: { w: 48, h: 28, aerial: false },
        bush: { w: 36, h: 30, aerial: false },
        car: { w: 58, h: 34, aerial: false },
        police: { w: 62, h: 36, aerial: false },
        bandit: { w: 28, h: 40, aerial: false },
        sandcastle: { w: 36, h: 30, aerial: false },
        umbrella: { w: 44, h: 32, aerial: false },
        pigeon: { w: 32, h: 22, aerial: true },
        seagull: { w: 34, h: 22, aerial: true },
        boleto: { w: 30, h: 28, aerial: true }
      };

      // Avoid unfair ground -> aerial trap in short succession
      if (specMap[kind].aerial && lanes.some((l) => this.lastLaneType[l] === 'aerial')) {
        kind = pool.find((k) => !specMap[k].aerial) || 'cone';
      }

      const spec = specMap[kind] || specMap.cone;

      for (const lane of lanes) {
        const baseY = C.LANE_Y[lane];
        this.lastLaneType[lane] = spec.aerial ? 'aerial' : 'ground';
        this.obstacles.push({
          id: ++this.obstacleSeq,
          lane,
          x: C.VIRTUAL_WIDTH + 60,
          y: spec.aerial ? baseY - 34 : baseY,
          w: spec.w,
          h: spec.h,
          kind,
          destroyed: false
        });
      }

      this.nextSpawnX = this.scrollX + C.VIRTUAL_WIDTH + gapBase;
    }

    checkCollision(p, obs) {
      const pw = 24;
      const ph = p.isCrouching ? 24 : 40;
      const px1 = p.x + 4;
      const py1 = p.y - ph;
      const px2 = px1 + pw;
      const py2 = p.y;

      const ox1 = obs.x + 3;
      const oy1 = obs.y - obs.h + 3;
      const ox2 = obs.x + obs.w - 3;
      const oy2 = obs.y;

      return px1 < ox2 && px2 > ox1 && py1 < oy2 && py2 > oy1;
    }

    finishMatch(victory) {
      if (this.finished) return;
      this.finished = true;
      if (victory) root.RetroAudio.playVictory();
      this.onMatchEnd({
        victory,
        teamScore: this.teamScore,
        goal: this.difficulty.goal,
        difficulty: this.difficulty.id,
        durationMs: Math.round(this.elapsedMs),
        obstaclesDestroyed: this.obstaclesDestroyed,
        players: this.players.map((p) => ({
          slot: p.slot,
          playerId: p.playerId,
          nickname: p.nickname,
          characterId: p.characterId,
          variantId: p.variantId,
          score: Math.floor(p.score),
          skillsUsed: p.skillsUsed,
          alive: p.alive
        }))
      });
    }

    getSnapshot(now) {
      return {
        teamScore: this.teamScore,
        goal: this.difficulty.goal,
        elapsedMs: this.elapsedMs,
        obstaclesDestroyed: this.obstaclesDestroyed,
        scoreMultiplier: this.scoreMultiplier,
        difficultyLabel: TIME_TIERS[this.currentTierIdx]?.label || 'FÁCIL',
        biomeLabel: REGIONS[this.currentBiomeIdx]?.name || 'BAIRRO',
        rescue: { ...this.rescueState },
        revivedBannerActive: now < this.revivedBannerUntil,
        revivedBannerText: this.revivedBannerText,
        players: this.players.map((p) => ({
          slot: p.slot,
          nickname: p.nickname,
          characterId: p.characterId,
          variantId: p.variantId,
          score: Math.floor(p.score),
          alive: p.alive,
          needsRescue: p.needsRescue,
          hasShield: p.hasShield,
          cooldownRemainingMs: Math.max(0, p.skillCooldownUntil - now),
          cooldownTotalMs: p.charDef.cooldownMs
        }))
      };
    }

    render(now) {
      const ctx = this.ctx;
      const W = C.VIRTUAL_WIDTH;
      const H = C.VIRTUAL_HEIGHT;
      const { idx: regionIdx, cur, next, t } = this.getActiveSegmentInfo();

      ctx.save();
      if (this.shakeMag > 0.3) {
        const sx = (Math.random() - 0.5) * this.shakeMag;
        const sy = (Math.random() - 0.5) * this.shakeMag;
        ctx.translate(sx, sy);
      }

      // 1. Smoothly blended sky gradient across regions
      const sky = ctx.createLinearGradient(0, 0, 0, 286);
      sky.addColorStop(0, lerpRgb(cur.skyTop, next.skyTop, t));
      sky.addColorStop(1, lerpRgb(cur.skyBot, next.skyBot, t));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 286);

      // 2. Celestial body & atmosphere (Night/Christmas stars + Snow in Natal)
      if (regionIdx === 4 || regionIdx === 6) {
        for (let i = 0; i < 36; i++) {
          const sx = ((i * 113 - this.scrollX * 0.04) % W + W) % W;
          const sy = 16 + ((i * 47) % 145);
          const a = 0.35 + 0.45 * Math.sin(now * 0.003 + i);
          ctx.fillStyle = `rgba(224, 212, 255, ${a.toFixed(2)})`;
          ctx.fillRect(Math.floor(sx), sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
        }
        if (regionIdx === 6) {
          // Gentle falling pixel snow in Ambiente Natalino
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          for (let s = 0; s < 28; s++) {
            const fx = ((s * 89 + Math.sin(now * 0.002 + s) * 18 - this.scrollX * 0.1) % W + W) % W;
            const fy = (s * 43 + now * 0.05) % 275;
            ctx.fillRect(Math.floor(fx), Math.floor(fy), 3, 3);
          }
        }
      } else {
        // Soft pixel clouds drifting in daytime/park/downtown/beach
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        const clOff = (this.scrollX * 0.05) % 320;
        for (let cx = -clOff; cx < W + 320; cx += 320) {
          const x = Math.floor(cx + 40);
          ctx.fillRect(x, 42, 64, 16);
          ctx.fillRect(x + 14, 30, 36, 14);
          ctx.fillRect(x + 160, 74, 52, 14);
          ctx.fillRect(x + 170, 64, 28, 12);
        }
      }

      // Sun / Moon
      const sunGrad = ctx.createRadialGradient(755, 108, 14, 755, 108, 95);
      sunGrad.addColorStop(0, regionIdx === 4 ? 'rgba(244, 63, 94, 0.35)' : 'rgba(254, 240, 138, 0.45)');
      sunGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(640, 10, 230, 210);
      ctx.fillStyle = regionIdx === 4 ? '#fb7185' : '#fef08a';
      ctx.beginPath();
      ctx.arc(755, 108, 38, 0, Math.PI * 2);
      ctx.fill();

      // 3. Far Parallax Layer (0.10x): Hills / Ocean / Skyscrapers
      const farColor = lerpRgb(cur.farCol, next.farCol, t);
      if (regionIdx === 3) {
        // PRAIA: Ocean horizon + animated pixel waves
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 214, W, 62);
        ctx.fillStyle = '#bae6fd';
        const wOff = (this.scrollX * 0.14) % 90;
        for (let wx = -wOff; wx < W + 90; wx += 90) {
          ctx.fillRect(Math.floor(wx), 224 + (Math.floor(now / 350) % 2) * 3, 36, 3);
          ctx.fillRect(Math.floor(wx + 42), 244, 28, 3);
        }
      } else {
        const farOff = (this.scrollX * 0.10) % 240;
        const farHeights = regionIdx === 1 ? [62, 82, 54, 76, 66, 70] : [118, 162, 98, 178, 130, 150];
        for (let i = -1; i < 6; i++) {
          const bx = Math.floor(i * 180 - farOff);
          const h = farHeights[(i + 6) % farHeights.length];
          ctx.fillStyle = farColor;
          ctx.fillRect(bx, 276 - h, 164, h);
          if (regionIdx === 4 && i % 2 === 0) {
            ctx.fillRect(bx + 78, 276 - h - 20, 4, 20);
            ctx.fillStyle = (Math.floor(now / 500) % 2 === 0) ? '#f43f5e' : '#7f1d1d';
            ctx.fillRect(bx + 77, 276 - h - 23, 6, 4);
          }
        }
      }

      // 4. Mid-ground Parallax Layer (0.28x): Region-specific architecture & nature
      this.renderRegionMidground(ctx, W, regionIdx, now);

      // 5. Sidewalk / Sandboard + Streetlamps (0.60x)
      ctx.fillStyle = lerpRgb(cur.walkCol, next.walkCol, t);
      ctx.fillRect(0, 268, W, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, 281, W, 3);

      if (regionIdx === 0 || regionIdx === 2 || regionIdx === 4) {
        const lampOff = (this.scrollX * 0.6) % 260;
        for (let lx = -lampOff; lx < W + 260; lx += 260) {
          const x = Math.floor(lx);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x, 200, 5, 70);
          ctx.fillRect(x, 200, 16, 4);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x + 11, 204, 7, 4);
          if (regionIdx === 4) {
            const cone = ctx.createLinearGradient(x + 14, 208, x + 14, 282);
            cone.addColorStop(0, 'rgba(253, 224, 71, 0.18)');
            cone.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = cone;
            ctx.beginPath();
            ctx.moveTo(x + 10, 208);
            ctx.lineTo(x + 18, 208);
            ctx.lineTo(x + 42, 282);
            ctx.lineTo(x - 14, 282);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // 6. Two-lane cooperative road + foreground curb
      ctx.fillStyle = lerpRgb(cur.roadCol, next.roadCol, t);
      ctx.fillRect(0, 284, W, H - 284);

      for (let i = 0; i < 2; i++) {
        const ly = C.LANE_Y[i];
        ctx.fillStyle = i === 0 ? lerpRgb(cur.lane1Col, next.lane1Col, t) : lerpRgb(cur.lane2Col, next.lane2Col, t);
        ctx.fillRect(0, ly - 48, W, 52);

        ctx.fillStyle = i === 0 ? 'rgba(34, 211, 238, 0.72)' : 'rgba(244, 63, 94, 0.72)';
        ctx.fillRect(0, ly + 2, W, 3);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        const dashOff = this.scrollX % 76;
        for (let dx = -dashOff; dx < W; dx += 76) {
          ctx.fillRect(Math.floor(dx), ly - 22, 34, 3);
        }
      }

      // Foreground barrier / beach edge
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 456, W, H - 456);
      ctx.fillStyle = lerpRgb(cur.walkCol, next.walkCol, t);
      ctx.fillRect(0, 456, W, 5);

      // Subtle lane badges
      ctx.font = 'bold 11px "Silkscreen", monospace';
      ctx.fillStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.fillText('PISTA 1', 14, C.LANE_Y[0] - 28);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.85)';
      ctx.fillText('PISTA 2', 14, C.LANE_Y[1] - 28);

      // Obstacles
      for (const obs of this.obstacles) {
        if (obs.destroyed) continue;
        this.renderObstacle(ctx, obs);
      }

      // Collectible items (Rescue Orbs & Bonus Stars)
      for (const item of this.items) {
        if (item.collected) continue;
        const bob = Math.sin(now * 0.008 + item.x * 0.02) * 4;
        const iy = Math.floor(item.y + bob);
        const ix = Math.floor(item.x);
        if (item.kind === 'rescue_orb') {
          ctx.fillStyle = 'rgba(45, 212, 191, 0.28)';
          ctx.beginPath();
          ctx.arc(ix, iy, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2dd4bf';
          ctx.fillRect(ix - 8, iy - 8, 16, 16);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ix - 2, iy - 5, 4, 10);
          ctx.fillRect(ix - 5, iy - 2, 10, 4);
        } else {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
          ctx.beginPath();
          ctx.arc(ix, iy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ix - 6, iy - 6, 12, 12);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ix - 2, iy - 2, 4, 4);
        }
      }

      // Projectiles
      for (const pr of this.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.fillRect(Math.floor(pr.x - pr.radius / 2), Math.floor(pr.y - pr.radius / 2), pr.radius, pr.radius);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.floor(pr.x - pr.radius / 2), Math.floor(pr.y - pr.radius / 2), pr.radius, pr.radius);
      }

      // Characters
      for (const p of this.players) {
        this.renderPlayer(ctx, p, now);
      }

      // Render CAOS ALEATÓRIO visual overlays (Rope, UFO beam, Giant Chicken, Boulder, Tsunami, Hazards, Blackout)
      this.renderChaosEffects(ctx, W, H, now);

      // Effects
      for (const ef of this.effects) {
        if (ef.type === 'slash') {
          ctx.strokeStyle = ef.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(ef.x, ef.y, 46, -0.8, 0.8);
          ctx.stroke();
        } else if (ef.type === 'wave') {
          ctx.fillStyle = 'rgba(0, 245, 212, 0.25)';
          ctx.fillRect(ef.x, 280, 360, 180);
        } else if (ef.type === 'banner') {
          ctx.font = '12px "Press Start 2P", monospace';
          ctx.fillStyle = ef.color;
          ctx.fillText(ef.text, ef.x, ef.y);
        }
      }

      // Particles
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.floor(pt.x), Math.floor(pt.y), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Shockwaves & Floating Texts & Speed Lines
      for (const sw of this.shockwaves) {
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (this.currentTierIdx >= 2 || (now < this.specialEventUntil && this.specialEventType === 'turbo')) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        for (let i = 0; i < 6; i++) {
          const lx = ((W - ((now * 0.9 + i * 190) % (W + 120))));
          const ly = 290 + (i * 27) % 155;
          ctx.fillRect(Math.floor(lx), ly, 42, 2);
        }
      }

      for (const ft of this.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = 'bold 12px "Silkscreen", monospace';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.floor(ft.x), Math.floor(ft.y));
      }
      ctx.globalAlpha = 1;

      // Region / Tier / Special Event banner
      if (now < this.regionBannerUntil) {
        ctx.fillStyle = 'rgba(10, 7, 22, 0.84)';
        ctx.fillRect(W / 2 - 190, 16, 380, 32);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 190, 16, 380, 32);
        ctx.font = 'bold 13px "Silkscreen", monospace';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText(this.regionBannerText, W / 2, 37);
        ctx.textAlign = 'left';
      }

      if (this.paused) {
        ctx.fillStyle = 'rgba(9, 7, 20, 0.78)';
        ctx.fillRect(0, 0, W, H);
        ctx.font = '24px "Press Start 2P", monospace';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSADO', W / 2, H / 2);
        ctx.textAlign = 'left';
      }

      ctx.restore();
    }

    renderRegionMidground(ctx, W, _regionIdx, now) {
      for (const seg of this.worldSegments) {
        const baseX = seg.x;
        const rIdx = seg.biomeIdx;
        if (baseX + seg.w < -40 || baseX > W + 40) continue;

        if (rIdx === 0) {
          const houses = [
            { dx: 12, w: 96, h: 74, wall: '#e2e8f0', roof: '#ef4444' },
            { dx: 132, w: 108, h: 86, wall: '#fef3c7', roof: '#f97316' },
            { dx: 266, w: 92, h: 68, wall: '#dbeafe', roof: '#3b82f6' },
            { dx: 376, w: 96, h: 88, wall: '#fce7f3', roof: '#a855f7' }
          ];
          for (const hs of houses) {
            const x = Math.floor(baseX + hs.dx);
            ctx.fillStyle = hs.wall;
            ctx.fillRect(x, 268 - hs.h, hs.w, hs.h);
            ctx.fillStyle = hs.roof;
            ctx.fillRect(x - 6, 268 - hs.h - 14, hs.w + 12, 16);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(x + 16, 268 - hs.h + 16, 20, 20);
            ctx.fillRect(x + hs.w - 36, 268 - hs.h + 16, 20, 20);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(x + hs.w / 2 - 10, 268 - 32, 20, 32);
          }
        } else if (rIdx === 1) {
          for (let tIdx = 0; tIdx < 3; tIdx++) {
            const x = Math.floor(baseX + tIdx * 155 + 20);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(x + 22, 212, 14, 56);
            ctx.fillStyle = '#15803d';
            ctx.fillRect(x, 168, 58, 48);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(x + 8, 158, 42, 40);
            ctx.fillStyle = tIdx % 2 === 0 ? '#f43f5e' : '#facc15';
            ctx.fillRect(x + 76, 260, 6, 6);
            ctx.fillRect(x + 92, 262, 6, 6);
          }
        } else if (rIdx === 2) {
          const shops = [
            { dx: 10, w: 112, h: 128, col: '#334155', sign: '#f43f5e' },
            { dx: 138, w: 126, h: 148, col: '#1e293b', sign: '#22d3ee' },
            { dx: 280, w: 102, h: 116, col: '#475569', sign: '#facc15' },
            { dx: 394, w: 80, h: 136, col: '#1e1b4b', sign: '#a855f7' }
          ];
          for (const sh of shops) {
            const x = Math.floor(baseX + sh.dx);
            ctx.fillStyle = sh.col;
            ctx.fillRect(x, 268 - sh.h, sh.w, sh.h);
            ctx.fillStyle = sh.sign;
            ctx.fillRect(x + 10, 268 - 54, sh.w - 20, 12);
            ctx.fillStyle = '#fde047';
            for (let wy = 268 - sh.h + 14; wy < 204; wy += 20) {
              ctx.fillRect(x + 12, wy, 14, 10);
              ctx.fillRect(x + sh.w - 26, wy, 14, 10);
            }
          }
        } else if (rIdx === 3) {
          for (let pIdx = 0; pIdx < 3; pIdx++) {
            const x = Math.floor(baseX + pIdx * 160 + 18);
            ctx.fillStyle = '#92400e';
            ctx.fillRect(x + 20, 178, 10, 90);
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(x - 4, 164, 58, 14);
            ctx.fillRect(x + 6, 154, 38, 12);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(x + 90, 226, 4, 42);
            ctx.fillStyle = pIdx % 2 === 0 ? '#ef4444' : '#3b82f6';
            ctx.fillRect(x + 70, 214, 44, 14);
          }
        } else if (rIdx === 5) {
          // REGIÃO INDUSTRIAL: Galpões + chaminés + fumaça
          for (let f = 0; f < 3; f++) {
            const x = Math.floor(baseX + f * 160 + 14);
            ctx.fillStyle = '#334155';
            ctx.fillRect(x, 186, 124, 82);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(x, 186, 124, 6);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x + 92, 134, 18, 52);
            const smokeY = 122 - (Math.floor(now / 260) % 2) * 5;
            ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
            ctx.fillRect(x + 90, smokeY, 16, 10);
          }
        } else if (rIdx === 6) {
          // AMBIENTE NATALINO: Pinheiros iluminados e casas nevadas
          for (let n = 0; n < 3; n++) {
            const x = Math.floor(baseX + n * 160 + 24);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(x + 22, 232, 12, 36);
            ctx.fillStyle = '#15803d';
            ctx.fillRect(x + 4, 206, 48, 28);
            ctx.fillRect(x + 12, 182, 32, 26);
            ctx.fillRect(x + 20, 164, 16, 20);
            const lightCol = (Math.floor(now / 350 + n) % 2 === 0) ? '#fde047' : '#ef4444';
            ctx.fillStyle = lightCol;
            ctx.fillRect(x + 16, 196, 5, 5);
            ctx.fillRect(x + 34, 214, 5, 5);
            ctx.fillRect(x + 25, 158, 6, 6);
          }
        } else {
          // CIDADE À NOITE
          const buildings = [
            { dx: 8, w: 100, h: 122, col: '#1c1238', trim: '#3b256e', win: '#38bdf8' },
            { dx: 118, w: 86, h: 94, col: '#231542', trim: '#4c2c85', win: '#fde047' },
            { dx: 214, w: 116, h: 146, col: '#181030', trim: '#2e1e59', win: '#22d3ee' },
            { dx: 342, w: 124, h: 114, col: '#261747', trim: '#5b21b6', win: '#fb7185' }
          ];
          for (const bd of buildings) {
            const x = Math.floor(baseX + bd.dx);
            ctx.fillStyle = bd.col;
            ctx.fillRect(x, 268 - bd.h, bd.w, bd.h);
            ctx.fillStyle = bd.trim;
            ctx.fillRect(x, 268 - bd.h, bd.w, 5);
            for (let wy = 268 - bd.h + 14; wy < 254; wy += 16) {
              for (let wx = x + 12; wx < x + bd.w - 14; wx += 18) {
                const lit = ((wx * 7 + wy * 13) % 5) !== 0;
                ctx.fillStyle = lit ? bd.win : '#110a21';
                ctx.fillRect(wx, wy, 8, 9);
              }
            }
          }
        }
      }
    }

    renderChaosEffects(ctx, W, H, now) {
      // Falling meteors & objects with warning target markers
      for (const hz of this.hazards) {
        if (!hz.exploded) {
          ctx.strokeStyle = hz.kind === 'meteor' ? '#f43f5e' : '#fb923c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(hz.x, hz.targetY, 20, 6, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = hz.kind === 'meteor' ? '#ea580c' : '#94a3b8';
          ctx.fillRect(Math.floor(hz.x - 14), Math.floor(hz.y - 28), 28, 28);
          if (hz.kind === 'meteor') {
            ctx.fillStyle = '#fde047';
            ctx.fillRect(Math.floor(hz.x - 8), Math.floor(hz.y - 22), 16, 16);
          }
        }
      }

      if (!this.chaosActive) return;
      const cid = this.chaosActive.id;

      if (cid === 'tied_together' && this.players.length === 2) {
        const p1 = this.players[0];
        const p2 = this.players[1];
        if (p1.alive && p2.alive) {
          ctx.strokeStyle = '#2dd4bf';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(p1.x + 28, p1.y - 38);
          ctx.quadraticCurveTo((p1.x + p2.x) / 2 + 28, (p1.y + p2.y) / 2 - 20, p2.x + 28, p2.y - 38);
          ctx.stroke();
        }
      } else if (cid === 'ufo_abduction') {
        const tgt = this.players[this.chaosActive.targetSlot] || this.players[0];
        const ux = tgt.x + 28;
        const uy = 90 + Math.sin(now * 0.005) * 10;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.18)';
        ctx.beginPath();
        ctx.moveTo(ux - 16, uy + 14);
        ctx.lineTo(ux + 16, uy + 14);
        ctx.lineTo(ux + 42, tgt.y);
        ctx.lineTo(ux - 42, tgt.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.fillRect(ux - 28, uy, 56, 16);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(ux - 14, uy - 10, 28, 12);
      } else if (cid === 'giant_boulder') {
        const bx = 42 + Math.sin(now * 0.02) * 4;
        const by = 370;
        ctx.fillStyle = '#57534e';
        ctx.beginPath();
        ctx.arc(bx, by, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78716c';
        ctx.fillRect(bx - 24, by - 26, 20, 18);
      } else if (cid === 'tsunami') {
        const waveX = 18 + Math.sin(now * 0.01) * 8;
        ctx.fillStyle = 'rgba(2, 132, 199, 0.85)';
        ctx.beginPath();
        ctx.arc(waveX, 375, 84, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(waveX + 54, 296, 14, 150);
      } else if (cid === 'giant_chicken') {
        const cx = Math.floor(this.chickenX);
        const cy = 330 + Math.sin(now * 0.025) * 6;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cx, cy, 82, 74);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx + 56, cy - 14, 20, 16); // comb
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(cx + 80, cy + 20, 18, 12); // beak
        ctx.fillStyle = '#111111';
        ctx.fillRect(cx + 66, cy + 12, 6, 6);
      } else if (cid === 'blackout') {
        ctx.fillStyle = 'rgba(4, 3, 12, 0.78)';
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        for (const p of this.players) {
          const g = ctx.createRadialGradient(p.x + 28, p.y - 40, 20, p.x + 28, p.y - 40, 155);
          g.addColorStop(0, 'rgba(0,0,0,0.95)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(p.x - 140, p.y - 200, 340, 320);
        }
        ctx.restore();
      }
    }

    renderObstacle(ctx, obs) {
      const x = Math.floor(obs.x);
      const y = Math.floor(obs.y - obs.h);
      const blink = Math.floor(performance.now() / 160) % 2 === 0;

      if (obs.kind === 'pothole') {
        ctx.fillStyle = '#090714';
        ctx.fillRect(x, obs.y - 10, obs.w, 12);
        ctx.fillStyle = '#4a3b69';
        ctx.fillRect(x + 4, obs.y - 10, obs.w - 8, 3);
      } else if (obs.kind === 'park_bench') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x, y + 6, obs.w, 12);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x + 2, y, obs.w - 4, 6);
        ctx.fillStyle = '#334155';
        ctx.fillRect(x + 6, obs.y - 10, 6, 10);
        ctx.fillRect(x + obs.w - 12, obs.y - 10, 6, 10);
      } else if (obs.kind === 'bush') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y + 2, obs.w + 4, obs.h);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(x, y + 6, obs.w, obs.h - 6);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 6, y, obs.w - 12, obs.h - 10);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(x + 10, y + 10, 4, 4);
        ctx.fillRect(x + 22, y + 14, 4, 4);
      } else if (obs.kind === 'sandcastle') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x, y + 10, obs.w, obs.h - 10);
        ctx.fillRect(x + 8, y + 2, obs.w - 16, 10);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + obs.w / 2 - 2, y - 6, 6, 6);
      } else if (obs.kind === 'umbrella') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x, y + 4, obs.w, 14);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 12, y + 4, 18, 14);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + obs.w / 2 - 2, y + 18, 4, 14);
      } else if (obs.kind === 'pigeon' || obs.kind === 'seagull') {
        const isGull = obs.kind === 'seagull';
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = isGull ? '#f8fafc' : '#adb5bd';
        ctx.fillRect(x, y + 4, obs.w - 6, obs.h - 6);
        ctx.fillStyle = isGull ? '#cbd5e1' : '#dee2e6';
        ctx.fillRect(x + 6, blink ? y : y + 8, 12, 6);
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(x - 4, y + 8, 5, 4);
      } else if (obs.kind === 'boleto') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(x, y, obs.w, obs.h);
        ctx.fillStyle = '#e63946';
        ctx.fillRect(x + 4, y + 4, obs.w - 8, 4);
        ctx.fillStyle = '#120d1d';
        for (let bx = x + 4; bx < x + obs.w - 4; bx += 4) {
          ctx.fillRect(bx, y + 14, 2, 10); // barcode
        }
      } else if (obs.kind === 'police') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#1d3557';
        ctx.fillRect(x, y + 10, obs.w, obs.h - 16);
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(x + 12, y + 2, obs.w - 24, 12);
        ctx.fillStyle = blink ? '#ff003c' : '#00bbf9';
        ctx.fillRect(x + 24, y - 4, 14, 6); // siren
        ctx.fillStyle = '#111111';
        ctx.fillRect(x + 8, obs.y - 8, 12, 8);
        ctx.fillRect(x + obs.w - 20, obs.y - 8, 12, 8);
      } else if (obs.kind === 'car') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#6c757d';
        ctx.fillRect(x, y + 10, obs.w, obs.h - 16);
        ctx.fillRect(x + 10, y + 2, obs.w - 22, 10);
        ctx.fillStyle = '#00bbf9';
        ctx.fillRect(x + 14, y + 4, 12, 6);
        ctx.fillStyle = '#111111';
        ctx.fillRect(x + 8, obs.y - 8, 12, 8);
        ctx.fillRect(x + obs.w - 20, obs.y - 8, 12, 8);
      } else if (obs.kind === 'bandit') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#2b2d42';
        ctx.fillRect(x + 4, y + 14, obs.w - 8, obs.h - 14);
        ctx.fillStyle = '#f1c27d';
        ctx.fillRect(x + 5, y + 2, obs.w - 10, 12);
        ctx.fillStyle = '#111111';
        ctx.fillRect(x + 5, y + 5, obs.w - 10, 4); // mask
      } else if (obs.kind === 'cone') {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#fb5607';
        ctx.fillRect(x, y, obs.w, obs.h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 3, y + 10, obs.w - 6, 6);
      } else {
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x - 2, y - 2, obs.w + 4, obs.h + 4);
        ctx.fillStyle = '#ffbe0b';
        ctx.fillRect(x, y, obs.w, obs.h);
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(x + 4, y + 8, obs.w - 8, 6);
        ctx.fillRect(x + 4, y + 22, obs.w - 8, 6);
      }
    }

    renderPlayer(ctx, p, now) {
      const sheet = root.PixelSpriteGenerator.getSpriteSheet(p.characterId, p.variantId);
      let stateName = 'run';
      if (!p.alive) {
        stateName = 'death';
      } else if (now < p.hitFlashUntil) {
        stateName = 'hit';
      } else if (now < p.skillActiveUntil) {
        stateName = 'skill';
      } else if (p.isJumping) {
        stateName = p.vy < 0 ? 'jump' : 'fall';
      } else if (p.isCrouching) {
        stateName = 'crouch';
      }

      const stInfo = sheet.states[stateName] || sheet.states.run;
      const frameIdx = stateName === 'death'
        ? Math.min(stInfo.frames - 1, Math.floor((now - p.deathAnimAt) / 140))
        : Math.floor(now / 110) % stInfo.frames;

      ctx.save();
      if (p.alive && now < p.skillActiveUntil && p.charDef.skillType === 'stealth_phase') {
        ctx.globalAlpha = 0.45;
      } else if (p.alive && now < p.invulnUntil && Math.floor(now / 90) % 2 === 0) {
        ctx.globalAlpha = 0.65;
      }

      const drawW = 56;
      const drawH = 84;
      const cx = Math.floor(p.x + drawW / 2);
      const cy = Math.floor(p.y);

      ctx.save();
      ctx.translate(cx, cy);
      if (p.tilt) ctx.rotate(p.tilt);
      ctx.scale(p.scaleX || 1, p.scaleY || 1);
      ctx.drawImage(
        sheet.canvas,
        frameIdx * sheet.frameW,
        stInfo.row * sheet.frameH,
        sheet.frameW,
        sheet.frameH,
        -drawW / 2,
        -drawH,
        drawW,
        drawH
      );
      ctx.restore();

      // Temporary invulnerability aura after revive
      if (p.alive && now < p.invulnUntil) {
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x + drawW / 2, p.y - drawH / 2, 38, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Shield bubble
      if (p.alive && p.hasShield) {
        ctx.strokeStyle = '#c77dff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x + drawW / 2, p.y - drawH / 2, 38, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp pill nameplate above character
      const tagText = p.nickname.slice(0, 12);
      ctx.font = 'bold 11px "Silkscreen", monospace';
      const tw = ctx.measureText(tagText).width;
      const pillW = tw + 12;
      const pillX = Math.floor(p.x + drawW / 2 - pillW / 2);
      const pillY = Math.floor(p.y - drawH - 22);
      ctx.fillStyle = 'rgba(10, 7, 22, 0.86)';
      ctx.fillRect(pillX, pillY, pillW, 16);
      ctx.strokeStyle = p.slot === 0 ? '#22d3ee' : '#f43f5e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pillX, pillY, pillW, 16);

      ctx.textAlign = 'center';
      ctx.fillStyle = p.slot === 0 ? '#67e8f9' : '#fda4af';
      ctx.fillText(tagText, p.x + drawW / 2, pillY + 12);
      ctx.textAlign = 'left';

      ctx.restore();
    }
  }

  root.CoopGameEngine = CoopGameEngine;
}(typeof window !== 'undefined' ? window : this));
