// 3D Turn-Based Battle Scene & Engine for Bronze Chronicles
// Features: Brick-Bronze swooping battle intro, capsule-toss spawn, 10 bespoke 3D elemental move
// animations, smooth HP drain, dramatic multi-stage fainting animation, capturing, XP & evolutions.
import { SPECIES, grantXp } from '../data/creatures.js';
import { MOVES } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { TYPE_COLORS, getTypeMultiplier } from '../data/types.js';
import { getCreatureSprite, getOrbSprite } from '../data/sprites.js';
import { hexToRgb } from '../engine/webgl3d.js';
import { sound } from '../audio/sound.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const STAGE_MULT = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));

const PLAYER_PAD = [-3.2, 0.38, 2.8];
const ENEMY_PAD  = [3.4,  0.38, -2.8];

const ARENA_THEMES = {
  meadow: {
    sky: {
      top: [0.18, 0.48, 0.86], mid: [0.56, 0.80, 0.96], bot: [0.84, 0.92, 0.98],
      fog: [0.64, 0.83, 0.95], fogStart: 22, fogEnd: 65, sun: [0.5, 0.85, 0.4],
    },
    ground: [0.32, 0.66, 0.30],
    pad: [0.58, 0.76, 0.44],
    ring: [0.85, 0.68, 0.40],
    propType: 'trees',
  },
  forest: {
    sky: {
      top: [0.10, 0.30, 0.36], mid: [0.24, 0.50, 0.48], bot: [0.46, 0.66, 0.56],
      fog: [0.28, 0.48, 0.44], fogStart: 18, fogEnd: 54, sun: [0.4, 0.85, 0.35],
    },
    ground: [0.18, 0.42, 0.24],
    pad: [0.36, 0.56, 0.34],
    ring: [0.46, 0.85, 0.68],
    propType: 'forest',
  },
  gym: {
    sky: {
      top: [0.22, 0.14, 0.10], mid: [0.45, 0.27, 0.16], bot: [0.74, 0.48, 0.26],
      fog: [0.46, 0.28, 0.16], fogStart: 20, fogEnd: 58, sun: [0.3, 0.9, 0.5],
    },
    ground: [0.34, 0.24, 0.18],
    pad: [0.62, 0.42, 0.24],
    ring: [0.95, 0.74, 0.38],
    propType: 'gym',
  },
};

export class BattleController {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.busy = false;
    this.time = 0;
    this.introT = 1; // 0 -> 1 camera swoop on battle entry

    this.mode = 'wild';
    this.trainer = null;
    this.biome = 'meadow';
    this.enemyTeam = [];
    this.enemyIdx = 0;
    this.playerIdx = 0;

    this.pStages = { atk: 0, def: 0, spe: 0 };
    this.eStages = { atk: 0, def: 0, spe: 0 };

    // Displayed HP (smoothly drained)
    this.dispPlayerHp = 0;
    this.dispEnemyHp = 0;

    // 3D Sprite Transforms & Effects
    this.pOffset = [0, 0, 0];
    this.eOffset = [0, 0, 0];
    this.pScale = [1, 1]; // [sx, sy]
    this.eScale = [1, 1];
    this.pFlash = 0;
    this.eFlash = 0;
    this.pAlpha = 1;
    this.eAlpha = 1;
    this.shake = 0;
    this.skyFlash = 0;
    this.particles = [];
    this.moveFx = null; // Active 3D move animation state
    this.orbAnim = null;

    this.bindUI();
  }

  bindUI() {
    const $ = (id) => document.getElementById(id);
    this.els = {
      hud: $('battle-hud'),
      enemyCard: document.querySelector('.enemy-card'),
      playerCard: document.querySelector('.player-card'),
      enemyName: $('enemy-name'),
      enemyLevel: $('enemy-level'),
      enemyStatus: $('enemy-status'),
      enemyTypes: $('enemy-types'),
      enemyHpFill: $('enemy-hp-fill'),
      enemyHpText: $('enemy-hp-text'),
      enemyDots: $('enemy-trainer-dots'),
      playerName: $('player-name'),
      playerLevel: $('player-level'),
      playerStatus: $('player-status'),
      playerTypes: $('player-types'),
      playerHpFill: $('player-hp-fill'),
      playerHpText: $('player-hp-text'),
      playerXpFill: $('player-xp-fill'),
      message: $('battle-message'),
      menuMain: $('battle-menu-main'),
      menuMoves: $('battle-menu-moves'),
      menuBag: $('battle-menu-bag'),
      menuParty: $('battle-menu-party'),
      movesGrid: $('battle-moves-grid'),
      bagList: $('battle-bag-list'),
      partyList: $('battle-party-list'),
      btnRun: $('b-btn-run'),
    };

    $('b-btn-fight').addEventListener('click', () => {
      if (this.busy) return;
      sound.click();
      this.showSubmenu('moves');
    });
    $('b-btn-bag').addEventListener('click', () => {
      if (this.busy) return;
      sound.click();
      this.showSubmenu('bag');
    });
    $('b-btn-party').addEventListener('click', () => {
      if (this.busy) return;
      sound.click();
      this.showSubmenu('party');
    });
    $('b-btn-run').addEventListener('click', () => {
      if (this.busy) return;
      sound.click();
      this.tryRun();
    });
    $('b-btn-moves-back').addEventListener('click', () => { sound.click(); this.showSubmenu('main'); });
    $('b-btn-bag-back').addEventListener('click', () => { sound.click(); this.showSubmenu('main'); });
    $('b-btn-party-back').addEventListener('click', () => { sound.click(); this.showSubmenu('main'); });
  }

  get playerMon() { return this.game.state.party[this.playerIdx]; }
  get enemyMon() { return this.enemyTeam[this.enemyIdx]; }

  async start({ mode = 'wild', enemyTeam, trainer = null, biome = 'meadow', onComplete = null }) {
    this.active = true;
    this.busy = true;
    this.time = 0;
    this.introT = 0;
    this.mode = mode;
    this.trainer = trainer;
    this.biome = biome;
    this.enemyTeam = enemyTeam;
    this.enemyIdx = 0;
    this.onComplete = onComplete;

    this.playerIdx = this.game.state.party.findIndex((c) => c.hp > 0);
    if (this.playerIdx < 0) this.playerIdx = 0;

    this.pStages = { atk: 0, def: 0, spe: 0 };
    this.eStages = { atk: 0, def: 0, spe: 0 };
    this.dispPlayerHp = this.playerMon.hp;
    this.dispEnemyHp = this.enemyMon.hp;

    this.pOffset = [0, 0, 0];
    this.eOffset = [0, 0, 0];
    this.pScale = [0.01, 0.01]; // Spawned via capsule toss!
    this.eScale = [1, 1];
    this.pFlash = 0;
    this.eFlash = 0;
    this.pAlpha = 0;
    this.eAlpha = 1;
    this.shake = 0;
    this.skyFlash = 0;
    this.particles = [];
    this.moveFx = null;
    this.orbAnim = null;

    this.game.markDex(this.enemyMon.speciesId, 'seen');

    this.els.hud.classList.remove('hidden');
    this.els.btnRun.disabled = mode === 'trainer';
    this.showSubmenu('none');
    this.refreshHUD();

    sound.playBGM(trainer && trainer.isGym ? 'gym' : 'battle');

    const intro = mode === 'wild'
      ? `A wild ${this.enemyMon.nickname} (Lv. ${this.enemyMon.level}) appeared!`
      : `${trainer.title} ${trainer.name} challenges you! Sent out ${this.enemyMon.nickname}!`;
    await this.say(intro, 850);

    // Brick-Bronze capsule toss & summon animation for player's creature
    await this.say(`Go, ${this.playerMon.nickname}!`, 150);
    await this.animateCapsuleSummon(true);

    this.busy = false;
    this.showSubmenu('main');
  }

  async animateCapsuleSummon(isPlayer) {
    const pad = isPlayer ? PLAYER_PAD : ENEMY_PAD;
    const start = isPlayer ? [-6.5, 2.2, 6.0] : [7.2, 2.4, -6.2];
    sound.orbThrow();
    this.orbAnim = { x: start[0], y: start[1], z: start[2], color: isPlayer ? '#e8564a' : '#e09f52', wobble: 0 };
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      this.orbAnim.x = start[0] + (pad[0] - start[0]) * t;
      this.orbAnim.z = start[2] + (pad[2] - start[2]) * t;
      this.orbAnim.y = 1.0 + Math.sin(t * Math.PI) * 2.4;
      await wait(22);
    }
    this.orbAnim = null;
    sound.capsuleOpen();
    this.spawnVFX([pad[0], 1.4, pad[2]], '#fff3b8', 24);
    if (isPlayer) {
      this.pAlpha = 1;
      this.pFlash = 1;
      this.pOffset = [0, 0, 0];
    } else {
      this.eAlpha = 1;
      this.eFlash = 1;
      this.eOffset = [0, 0, 0];
    }
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      const overshoot = t < 0.7 ? (t / 0.7) * 1.12 : 1.12 - ((t - 0.7) / 0.3) * 0.12;
      if (isPlayer) this.pScale = [overshoot, overshoot];
      else this.eScale = [overshoot, overshoot];
      await wait(24);
    }
    if (isPlayer) this.pScale = [1, 1];
    else this.eScale = [1, 1];
  }

  async say(text, delayMs = 800) {
    this.els.message.textContent = text;
    if (delayMs > 0) await wait(delayMs);
  }

  showSubmenu(which) {
    this.els.menuMain.classList.toggle('hidden', which !== 'main');
    this.els.menuMoves.classList.toggle('hidden', which !== 'moves');
    this.els.menuBag.classList.toggle('hidden', which !== 'bag');
    this.els.menuParty.classList.toggle('hidden', which !== 'party');

    if (which === 'main') {
      this.els.message.textContent = `What will ${this.playerMon.nickname} do?`;
    } else if (which === 'moves') {
      this.renderMovesMenu();
    } else if (which === 'bag') {
      this.renderBagMenu();
    } else if (which === 'party') {
      this.renderPartyMenu(false);
    }
  }

  refreshHUD() {
    const p = this.playerMon;
    const e = this.enemyMon;
    const pSp = SPECIES[p.speciesId];
    const eSp = SPECIES[e.speciesId];

    this.els.playerName.textContent = p.nickname;
    this.els.playerLevel.textContent = `Lv. ${p.level}`;
    this.setStatusTag(this.els.playerStatus, p.hp <= 0 ? 'FNT' : p.status);
    this.setTypeBadges(this.els.playerTypes, pSp.types);
    this.setHpBar(this.els.playerHpFill, this.els.playerHpText, this.dispPlayerHp, p.maxHp);

    const prevLvXp = Math.floor(14 * p.level * p.level);
    const xpPct = Math.max(0, Math.min(100, ((p.xp - prevLvXp) / Math.max(1, p.nextXp - prevLvXp)) * 100));
    this.els.playerXpFill.style.width = `${xpPct}%`;

    this.els.enemyName.textContent = e.nickname;
    this.els.enemyLevel.textContent = `Lv. ${e.level}`;
    this.setStatusTag(this.els.enemyStatus, e.hp <= 0 ? 'FNT' : e.status);
    this.setTypeBadges(this.els.enemyTypes, eSp.types);
    this.setHpBar(this.els.enemyHpFill, this.els.enemyHpText, this.dispEnemyHp, e.maxHp);

    this.els.enemyDots.innerHTML = '';
    if (this.mode === 'trainer') {
      for (const mon of this.enemyTeam) {
        const dot = document.createElement('span');
        dot.className = `trainer-dot${mon.hp <= 0 ? ' fainted' : ''}`;
        this.els.enemyDots.appendChild(dot);
      }
    }
  }

  async animateHpDrain(isPlayer, fromHp, toHp) {
    const steps = 14;
    for (let i = 1; i <= steps; i++) {
      const val = fromHp + (toHp - fromHp) * (i / steps);
      if (isPlayer) this.dispPlayerHp = val;
      else this.dispEnemyHp = val;
      this.refreshHUD();
      await wait(24);
    }
    if (isPlayer) this.dispPlayerHp = toHp;
    else this.dispEnemyHp = toHp;
    this.refreshHUD();
  }

  setStatusTag(el, status) {
    if (!status) {
      el.className = 'status-tag hidden';
      el.textContent = '';
    } else {
      el.className = `status-tag status-${status}`;
      el.textContent = status;
    }
  }

  setTypeBadges(container, types) {
    container.innerHTML = '';
    for (const t of types) {
      const span = document.createElement('span');
      span.className = 'type-badge';
      span.style.background = TYPE_COLORS[t] || '#777';
      span.textContent = t;
      container.appendChild(span);
    }
  }

  setHpBar(fillEl, textEl, hp, maxHp) {
    const pct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
    fillEl.style.width = `${pct}%`;
    fillEl.classList.toggle('mid', pct <= 50 && pct > 22);
    fillEl.classList.toggle('low', pct <= 22);
    textEl.textContent = `${Math.max(0, Math.ceil(hp))} / ${maxHp}`;
  }

  renderMovesMenu() {
    const p = this.playerMon;
    const eTypes = SPECIES[this.enemyMon.speciesId].types;
    this.els.movesGrid.innerHTML = '';

    p.moves.forEach((mSlot, idx) => {
      const m = MOVES[mSlot.id];
      const mult = m.power > 0 ? getTypeMultiplier(m.type, eTypes) : 1;
      const btn = document.createElement('button');
      btn.className = 'move-btn';
      btn.style.background = `linear-gradient(135deg, ${TYPE_COLORS[m.type]}, #1e273d)`;
      btn.disabled = mSlot.pp <= 0;

      let effHtml = '';
      if (m.power > 0 && mult >= 2) effHtml = `<span class="eff-tag eff-super">2× SUPER</span>`;
      else if (m.power > 0 && mult < 1) effHtml = `<span class="eff-tag eff-resist">½× RESIST</span>`;

      btn.innerHTML = `
        <div class="move-btn-top"><span>${m.name}</span>${effHtml}</div>
        <div class="move-btn-meta"><span>${m.type} · ${m.power ? `PWR ${m.power}` : 'STATUS'}</span><span>PP ${mSlot.pp}/${mSlot.maxPp}</span></div>
      `;
      btn.addEventListener('click', () => {
        sound.click();
        this.executePlayerMove(idx);
      });
      this.els.movesGrid.appendChild(btn);
    });
  }

  renderBagMenu() {
    const bag = this.game.state.bag;
    this.els.bagList.innerHTML = '';
    const entries = Object.entries(bag).filter(([, qty]) => qty > 0);
    if (entries.length === 0) {
      this.els.bagList.innerHTML = `<div style="color:#9aa7c2;font-size:13px;">Your bag is empty!</div>`;
      return;
    }
    for (const [id, qty] of entries) {
      const item = ITEMS[id];
      if (!item) continue;
      const btn = document.createElement('button');
      btn.className = 'sub-item-btn';
      const cantUse = (item.category === 'orb' && this.mode === 'trainer')
        || (item.category === 'revive');
      btn.disabled = cantUse;
      btn.innerHTML = `<span><strong>${item.name}</strong></span><span>×${qty}</span>`;
      btn.title = item.desc;
      btn.addEventListener('click', () => {
        sound.click();
        this.useBattleItem(id);
      });
      this.els.bagList.appendChild(btn);
    }
  }

  renderPartyMenu(forced = false) {
    this.els.partyList.innerHTML = '';
    document.getElementById('b-btn-party-back').classList.toggle('hidden', forced);
    this.game.state.party.forEach((mon, idx) => {
      const btn = document.createElement('button');
      btn.className = 'sub-item-btn';
      btn.disabled = mon.hp <= 0 || idx === this.playerIdx;
      btn.innerHTML = `
        <span><strong>${mon.nickname}</strong> Lv.${mon.level}</span>
        <span>${mon.hp}/${mon.maxHp} HP</span>
      `;
      btn.addEventListener('click', () => {
        sound.click();
        this.switchPlayerMon(idx, forced);
      });
      this.els.partyList.appendChild(btn);
    });
  }

  async executePlayerMove(moveIndex) {
    if (this.busy) return;
    this.busy = true;
    this.showSubmenu('none');

    const pMoveSlot = this.playerMon.moves[moveIndex];
    const eMoveSlot = this.chooseEnemyMove();
    const pMove = MOVES[pMoveSlot.id];
    const eMove = MOVES[eMoveSlot.id];

    const pPri = pMove.priority || 0;
    const ePri = eMove.priority || 0;
    const pSpe = this.playerMon.spe * STAGE_MULT(this.pStages.spe) * (this.playerMon.status === 'PAR' ? 0.5 : 1);
    const eSpe = this.enemyMon.spe * STAGE_MULT(this.eStages.spe) * (this.enemyMon.status === 'PAR' ? 0.5 : 1);

    const playerFirst = pPri !== ePri ? pPri > ePri : pSpe >= eSpe;

    if (playerFirst) {
      await this.performMove('player', pMoveSlot);
      if (await this.checkAfterAction()) return;
      await this.performMove('enemy', eMoveSlot);
      if (await this.checkAfterAction()) return;
    } else {
      await this.performMove('enemy', eMoveSlot);
      if (await this.checkAfterAction()) return;
      await this.performMove('player', pMoveSlot);
      if (await this.checkAfterAction()) return;
    }

    await this.applyEndOfTurnStatus();
    if (await this.checkAfterAction()) return;

    this.busy = false;
    this.showSubmenu('main');
  }

  chooseEnemyMove() {
    const e = this.enemyMon;
    const pTypes = SPECIES[this.playerMon.speciesId].types;
    const usable = e.moves.filter((m) => m.pp > 0);
    if (usable.length === 0) return e.moves[0];

    let best = usable[0];
    let bestScore = -1;
    for (const slot of usable) {
      const m = MOVES[slot.id];
      const mult = m.power > 0 ? getTypeMultiplier(m.type, pTypes) : 0.8;
      const score = (m.power || 35) * mult * (0.7 + Math.random() * 0.6);
      if (score > bestScore) {
        bestScore = score;
        best = slot;
      }
    }
    return best;
  }

  // ========================================================
  // BESPOKE 3D MOVE ANIMATION SEQUENCER
  // ========================================================
  async playMoveAnimation(move, isPlayer) {
    const from = isPlayer ? [...PLAYER_PAD] : [...ENEMY_PAD];
    const to   = isPlayer ? [...ENEMY_PAD]  : [...PLAYER_PAD];
    from[1] = 1.6;
    to[1] = 1.6;

    const kind = move.cat === 'stat' ? 'stat' : (move.vfx || 'impact');
    const color = hexToRgb(TYPE_COLORS[move.type] || '#ffffff');
    sound.moveSfx(kind);

    this.moveFx = {
      kind,
      isSelf: Boolean(move.selfBuff && !move.power),
      isSpore: move.id === 'sporeCloud',
      from,
      to,
      color,
      t: 0,
    };

    const frames = kind === 'impact' ? 16 : 22;
    for (let i = 1; i <= frames; i++) {
      const t = i / frames;
      this.moveFx.t = t;

      // Attacker physical body motion
      if (kind === 'impact') {
        // Dramatic full dash slam toward target
        const dash = t < 0.55 ? (t / 0.55) : Math.max(0, 1 - (t - 0.55) / 0.45);
        const dx = (to[0] - from[0]) * 0.62 * dash;
        const dz = (to[2] - from[2]) * 0.62 * dash;
        const hop = Math.sin(dash * Math.PI) * 0.65;
        if (isPlayer) this.pOffset = [dx, hop, dz];
        else this.eOffset = [dx, hop, dz];
      } else if (kind === 'stat' && this.moveFx.isSelf) {
        const stretch = 1 + Math.sin(t * Math.PI) * 0.18;
        if (isPlayer) this.pScale = [1 / Math.sqrt(stretch), stretch];
        else this.eScale = [1 / Math.sqrt(stretch), stretch];
      } else {
        // Cast recoil / leap
        const pulse = Math.sin(t * Math.PI);
        const dx = (to[0] - from[0]) * 0.14 * pulse;
        const dz = (to[2] - from[2]) * 0.14 * pulse;
        if (isPlayer) this.pOffset = [dx, pulse * 0.35, dz];
        else this.eOffset = [dx, pulse * 0.35, dz];
      }

      // Mid-animation lightning flash or heavy quake
      if (kind === 'electric' && t > 0.35 && t < 0.72) {
        this.skyFlash = 0.65;
        this.shake = 0.28;
      }
      if ((kind === 'earth' || kind === 'bronze') && t > 0.65) {
        this.shake = 0.38;
      }

      // Defender hit recoil near end of animation
      if (move.power > 0 && t >= 0.72) {
        const k = Math.sin(((t - 0.72) / 0.28) * Math.PI);
        const rx = (to[0] - from[0]) * 0.12 * k;
        const rz = (to[2] - from[2]) * 0.12 * k;
        if (isPlayer) this.eOffset = [rx, k * 0.15, rz];
        else this.pOffset = [rx, k * 0.15, rz];
      }

      await wait(24);
    }

    this.moveFx = null;
    this.pOffset = [0, 0, 0];
    this.eOffset = [0, 0, 0];
    this.pScale = [1, 1];
    this.eScale = [1, 1];
  }

  // ========================================================
  // DRAMATIC MULTI-STAGE FAINTING ANIMATION
  // ========================================================
  async animateFaint(isPlayer) {
    sound.faint();
    const pad = isPlayer ? PLAYER_PAD : ENEMY_PAD;

    // Stage 1: Distress shudder & flash (220ms)
    for (let i = 0; i < 8; i++) {
      const wob = (i % 2 === 0 ? 1 : -1) * 0.28;
      if (isPlayer) {
        this.pOffset = [wob, 0, 0];
        this.pFlash = i % 2 === 0 ? 0.9 : 0.15;
      } else {
        this.eOffset = [wob, 0, 0];
        this.eFlash = i % 2 === 0 ? 0.9 : 0.15;
      }
      await wait(28);
    }

    // Puff of knockout smoke cubes
    this.spawnVFX([pad[0], 1.1, pad[2]], '#e6ecf5', 22);

    // Stage 2: Collapse, squash, sink down into the battle pad, fade out (540ms)
    const steps = 18;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const ease = t * t;
      const dropY = -1.85 * ease;
      const sy = Math.max(0.08, 1 - 0.88 * ease);
      const sx = 1 + Math.sin(t * Math.PI) * 0.24 - 0.35 * ease;
      const alpha = Math.max(0, 1 - ease * 1.15);

      if (isPlayer) {
        this.pOffset = [0, dropY, 0];
        this.pScale = [sx, sy];
        this.pAlpha = alpha;
        this.pFlash = 0;
      } else {
        this.eOffset = [0, dropY, 0];
        this.eScale = [sx, sy];
        this.eAlpha = alpha;
        this.eFlash = 0;
      }
      await wait(28);
    }

    if (isPlayer) {
      this.pAlpha = 0;
      this.pOffset = [0, 0, 0];
      this.pScale = [1, 1];
    } else {
      this.eAlpha = 0;
      this.eOffset = [0, 0, 0];
      this.eScale = [1, 1];
    }
    this.refreshHUD();
  }

  async performMove(side, moveSlot) {
    const isPlayer = side === 'player';
    const atkMon = isPlayer ? this.playerMon : this.enemyMon;
    const defMon = isPlayer ? this.enemyMon : this.playerMon;
    const atkStages = isPlayer ? this.pStages : this.eStages;
    const defStages = isPlayer ? this.eStages : this.pStages;
    if (atkMon.hp <= 0 || defMon.hp <= 0) return;

    if (atkMon.status === 'SLP') {
      atkMon.sleepTurns -= 1;
      if (atkMon.sleepTurns > 0) {
        this.spawnVFX(isPlayer ? [-3.2, 2.2, 2.8] : [3.4, 2.2, -2.8], '#89b4ff', 10);
        await this.say(`${atkMon.nickname} is fast asleep!`, 780);
        return;
      } else {
        atkMon.status = null;
        this.refreshHUD();
        await this.say(`${atkMon.nickname} woke up!`, 620);
      }
    }
    if (atkMon.status === 'PAR' && Math.random() < 0.25) {
      this.spawnVFX(isPlayer ? [-3.2, 1.5, 2.8] : [3.4, 1.5, -2.8], '#f5d442', 12);
      await this.say(`${atkMon.nickname} is paralyzed and can't move!`, 820);
      return;
    }

    const move = MOVES[moveSlot.id];
    moveSlot.pp = Math.max(0, moveSlot.pp - 1);

    await this.say(`${isPlayer ? '' : 'Foe '}${atkMon.nickname} used ${move.name}!`, 300);

    // Accuracy check before impact
    const missed = Math.random() * 100 > move.acc;

    // Play full bespoke 3D move animation!
    await this.playMoveAnimation(move, isPlayer);

    if (missed) {
      await this.say(`${atkMon.nickname}'s attack missed!`, 700);
      return;
    }

    const targetPos = isPlayer ? [ENEMY_PAD[0], 1.5, ENEMY_PAD[2]] : [PLAYER_PAD[0], 1.5, PLAYER_PAD[2]];
    this.spawnVFX(targetPos, TYPE_COLORS[move.type] || '#ffffff', 24);

    if (move.power > 0) {
      const atkSp = SPECIES[atkMon.speciesId];
      const defSp = SPECIES[defMon.speciesId];
      const isPhys = move.cat === 'phys';
      const A = (isPhys ? atkMon.atk * STAGE_MULT(atkStages.atk) : atkMon.spa) * (isPhys && atkMon.status === 'BRN' ? 0.72 : 1);
      const D = isPhys ? defMon.def * STAGE_MULT(defStages.def) : defMon.spd;
      const stab = atkSp.types.includes(move.type) ? 1.5 : 1.0;
      const mult = getTypeMultiplier(move.type, defSp.types);
      const crit = Math.random() < (move.critHigh ? 0.18 : 0.065);
      const rand = 0.90 + Math.random() * 0.14;
      const raw = ((((2 * atkMon.level) / 5 + 2) * move.power * (A / Math.max(1, D))) / 46 + 2) * stab * mult * (crit ? 1.5 : 1) * rand;
      const dmg = Math.max(1, Math.round(raw));

      sound.hit(mult);
      this.shake = mult >= 2 ? 0.48 : 0.25;
      if (isPlayer) this.eFlash = 1;
      else this.pFlash = 1;

      const prevHp = defMon.hp;
      defMon.hp = Math.max(0, defMon.hp - dmg);
      await this.animateHpDrain(!isPlayer, prevHp, defMon.hp);

      if (crit) await this.say('A critical hit!', 580);
      if (mult >= 2) await this.say("It's super effective!", 620);
      else if (mult < 1) await this.say("It's not very effective...", 580);
    }

    // Secondary effects
    if (move.selfBuff && (!move.selfBuff.chance || Math.random() < move.selfBuff.chance)) {
      for (const [k, delta] of Object.entries(move.selfBuff)) {
        if (k === 'chance') continue;
        atkStages[k] = Math.max(-6, Math.min(6, atkStages[k] + delta));
        await this.say(`${atkMon.nickname}'s ${k.toUpperCase()} rose!`, 560);
      }
    }
    if (defMon.hp > 0 && move.foeDebuff && (!move.foeDebuff.chance || Math.random() < move.foeDebuff.chance)) {
      for (const [k, delta] of Object.entries(move.foeDebuff)) {
        if (k === 'chance') continue;
        defStages[k] = Math.max(-6, Math.min(6, defStages[k] + delta));
        await this.say(`${defMon.nickname}'s ${k.toUpperCase()} fell!`, 560);
      }
    }
    if (defMon.hp > 0 && move.status && !defMon.status && Math.random() < move.status.chance) {
      defMon.status = move.status.kind;
      if (defMon.status === 'SLP') defMon.sleepTurns = 2 + Math.floor(Math.random() * 2);
      this.refreshHUD();
      const names = { BRN: 'burned', PAR: 'paralyzed', PSN: 'poisoned', SLP: 'put to sleep' };
      await this.say(`${defMon.nickname} was ${names[defMon.status]}!`, 650);
    }
  }

  async applyEndOfTurnStatus() {
    for (const [mon, isP] of [[this.playerMon, true], [this.enemyMon, false]]) {
      if (mon.hp <= 0) continue;
      if (mon.status === 'BRN' || mon.status === 'PSN') {
        const dmg = Math.max(1, Math.floor(mon.maxHp / 10));
        const prev = mon.hp;
        mon.hp = Math.max(0, mon.hp - dmg);
        const pos = isP ? [-3.2, 1.5, 2.8] : [3.4, 1.5, -2.8];
        this.spawnVFX(pos, mon.status === 'BRN' ? '#ff6229' : '#a84de6', 14);
        if (isP) this.pFlash = 0.7;
        else this.eFlash = 0.7;
        await this.say(`${mon.nickname} took ${mon.status === 'BRN' ? 'burn' : 'poison'} damage!`, 250);
        await this.animateHpDrain(isP, prev, mon.hp);
      }
    }
  }

  async checkAfterAction() {
    // Enemy fainted?
    if (this.enemyMon.hp <= 0) {
      await this.say(`${this.mode === 'wild' ? 'Wild ' : 'Foe '}${this.enemyMon.nickname} fainted!`, 180);
      await this.animateFaint(false);
      await wait(240);

      const eSp = SPECIES[this.enemyMon.speciesId];
      const xpGain = Math.max(18, Math.round((eSp.xpYield * this.enemyMon.level) / 4.2 * (this.mode === 'trainer' ? 1.35 : 1)));
      const events = grantXp(this.playerMon, xpGain);
      this.dispPlayerHp = this.playerMon.hp;
      this.refreshHUD();
      await this.say(`${this.playerMon.nickname} gained ${xpGain} XP!`, 750);

      for (const ev of events) {
        if (ev.type === 'level') {
          sound.levelUp();
          this.spawnVFX([PLAYER_PAD[0], 1.4, PLAYER_PAD[2]], '#ffd24c', 28);
          this.dispPlayerHp = this.playerMon.hp;
          this.refreshHUD();
          await this.say(`${this.playerMon.nickname} grew to Level ${ev.level}!`, 900);
        } else if (ev.type === 'move') {
          await this.say(`${this.playerMon.nickname} learned ${ev.moveName}!`, 900);
        } else if (ev.type === 'evolve') {
          sound.catchSuccess();
          this.spawnVFX([PLAYER_PAD[0], 1.5, PLAYER_PAD[2]], '#ffe38f', 44);
          this.game.markDex(ev.speciesId, 'caught');
          this.dispPlayerHp = this.playerMon.hp;
          this.refreshHUD();
          await this.say(`Amazing! ${ev.from} evolved into ${ev.to}!`, 1400);
        }
      }

      // Next trainer creature?
      const nextIdx = this.enemyTeam.findIndex((c) => c.hp > 0);
      if (nextIdx >= 0) {
        this.enemyIdx = nextIdx;
        this.eStages = { atk: 0, def: 0, spe: 0 };
        this.dispEnemyHp = this.enemyMon.hp;
        this.game.markDex(this.enemyMon.speciesId, 'seen');
        this.refreshHUD();
        await this.say(`${this.trainer.name} sent out ${this.enemyMon.nickname}!`, 240);
        await this.animateCapsuleSummon(false);
        this.busy = false;
        this.showSubmenu('main');
        return true;
      }

      sound.victory();
      let reward = 0;
      if (this.mode === 'trainer' && this.trainer) {
        reward = this.trainer.reward || 300;
        this.game.state.coins += reward;
        await this.say(`You defeated ${this.trainer.title} ${this.trainer.name}! Earned ${reward} Bronze Coins!`, 1250);
      } else {
        reward = 35 + this.enemyMon.level * 10;
        this.game.state.coins += reward;
        await this.say(`Victory! Found ${reward} Bronze Coins.`, 850);
      }
      this.finish('win');
      return true;
    }

    // Player creature fainted?
    if (this.playerMon.hp <= 0) {
      await this.say(`${this.playerMon.nickname} fainted!`, 180);
      await this.animateFaint(true);
      await wait(240);

      const alive = this.game.state.party.some((c) => c.hp > 0);
      if (!alive) {
        await this.say('All of your creatures fainted! Returning to Mitisvale Aether Center...', 1300);
        this.finish('lose');
        return true;
      }
      await this.say('Choose your next creature!', 400);
      this.busy = false;
      this.showSubmenu('party');
      this.renderPartyMenu(true);
      return true;
    }

    return false;
  }

  async useBattleItem(itemId) {
    if (this.busy) return;
    const item = ITEMS[itemId];
    if (!item || (this.game.state.bag[itemId] || 0) <= 0) return;

    this.busy = true;
    this.showSubmenu('none');
    this.game.state.bag[itemId] -= 1;

    if (item.category === 'orb') {
      await this.tryCapture(item);
      return;
    }

    if (item.category === 'heal') {
      const p = this.playerMon;
      const prev = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + item.healAmount);
      sound.heal();
      this.spawnVFX([PLAYER_PAD[0], 1.4, PLAYER_PAD[2]], '#52f094', 20);
      await this.say(`Used ${item.name}! ${p.nickname} recovered HP!`, 250);
      await this.animateHpDrain(true, prev, p.hp);
    } else if (item.category === 'cure') {
      this.playerMon.status = null;
      sound.heal();
      this.refreshHUD();
      await this.say(`Used ${item.name}! ${this.playerMon.nickname} feels refreshed!`, 800);
    }

    const eSlot = this.chooseEnemyMove();
    await this.performMove('enemy', eSlot);
    if (await this.checkAfterAction()) return;
    await this.applyEndOfTurnStatus();
    if (await this.checkAfterAction()) return;

    this.busy = false;
    this.showSubmenu('main');
  }

  async tryCapture(item) {
    const e = this.enemyMon;
    const sp = SPECIES[e.speciesId];
    sound.orbThrow();
    await this.say(`You threw a ${item.name}!`, 400);

    this.orbAnim = { x: -2.4, y: 1.5, z: 2.2, color: item.color, wobble: 0 };
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      this.orbAnim.x = -2.4 + (ENEMY_PAD[0] - -2.4) * t;
      this.orbAnim.z = 2.2 + (ENEMY_PAD[2] - 2.2) * t;
      this.orbAnim.y = 1.4 + Math.sin(t * Math.PI) * 3.4;
      await wait(22);
    }
    this.eAlpha = 0.0;
    this.orbAnim.y = 0.85;

    const hpFactor = (3 * e.maxHp - 2 * e.hp) / (3 * e.maxHp);
    const statusBonus = e.status === 'SLP' ? 1.55 : e.status ? 1.25 : 1.0;
    const prob = Math.min(0.96, ((sp.catchRate / 245) * hpFactor * item.catchMult * statusBonus) + 0.14);

    let caught = true;
    for (let shake = 1; shake <= 3; shake++) {
      sound.orbShake();
      this.orbAnim.wobble = 1;
      await wait(440);
      this.orbAnim.wobble = 0;
      await wait(200);
      if (Math.random() > Math.pow(prob, 1 / 3)) {
        caught = false;
        break;
      }
    }

    if (caught) {
      sound.catchSuccess();
      this.spawnVFX([ENEMY_PAD[0], 1.3, ENEMY_PAD[2]], '#ffe169', 36);
      this.game.markDex(e.speciesId, 'caught');
      if (this.game.state.party.length < 6) {
        this.game.state.party.push(e);
        await this.say(`Gotcha! ${e.nickname} was caught and joined your party!`, 1350);
      } else {
        this.game.state.box.push(e);
        await this.say(`Gotcha! ${e.nickname} was caught and sent to your Storage Box!`, 1350);
      }
      this.orbAnim = null;
      this.finish('caught');
      return;
    }

    this.orbAnim = null;
    this.eAlpha = 1;
    this.spawnVFX([ENEMY_PAD[0], 1.2, ENEMY_PAD[2]], '#ffffff', 16);
    await this.say(`Oh no! ${e.nickname} broke free!`, 800);

    const eSlot = this.chooseEnemyMove();
    await this.performMove('enemy', eSlot);
    if (await this.checkAfterAction()) return;
    await this.applyEndOfTurnStatus();
    if (await this.checkAfterAction()) return;

    this.busy = false;
    this.showSubmenu('main');
  }

  async switchPlayerMon(newIdx, forced) {
    this.busy = true;
    this.showSubmenu('none');
    this.playerIdx = newIdx;
    this.pStages = { atk: 0, def: 0, spe: 0 };
    this.dispPlayerHp = this.playerMon.hp;
    this.pAlpha = 0;
    this.refreshHUD();
    await this.say(`Go, ${this.playerMon.nickname}!`, 200);
    await this.animateCapsuleSummon(true);

    if (!forced) {
      const eSlot = this.chooseEnemyMove();
      await this.performMove('enemy', eSlot);
      if (await this.checkAfterAction()) return;
    }
    this.busy = false;
    this.showSubmenu('main');
  }

  async tryRun() {
    if (this.mode === 'trainer') {
      await this.say("You can't run from a trainer battle!", 700);
      return;
    }
    this.busy = true;
    this.showSubmenu('none');
    await this.say('Got away safely!', 650);
    this.finish('run');
  }

  finish(result) {
    this.active = false;
    this.busy = false;
    this.els.hud.classList.add('hidden');
    if (this.onComplete) this.onComplete(result);
  }

  spawnVFX(pos, hex, count = 20) {
    const rgb = hexToRgb(hex);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 4.5;
      this.particles.push({
        x: pos[0] + (Math.random() - 0.5) * 0.6,
        y: pos[1] + (Math.random() - 0.5) * 0.6,
        z: pos[2] + (Math.random() - 0.5) * 0.6,
        vx: Math.cos(ang) * spd,
        vy: 1.5 + Math.random() * 3.8,
        vz: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.35,
        size: 0.16 + Math.random() * 0.24,
        color: rgb,
      });
    }
  }

  update(dt) {
    this.time += dt;
    this.introT = Math.min(1, this.introT + dt * 1.35);
    this.pFlash = Math.max(0, this.pFlash - dt * 3.2);
    this.eFlash = Math.max(0, this.eFlash - dt * 3.2);
    this.shake = Math.max(0, this.shake - dt * 1.7);
    this.skyFlash = Math.max(0, this.skyFlash - dt * 4.0);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      pt.vy -= 7.5 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  renderMoveFX(renderer) {
    const fx = this.moveFx;
    if (!fx) return;
    const { kind, from, to, t, color } = fx;
    const lerp = (a, b, u) => a + (b - a) * u;

    if (kind === 'fire') {
      // Streaming fireballs + blazing vortex at target
      for (let i = 0; i < 8; i++) {
        const u = Math.max(0, Math.min(1, t * 1.45 - i * 0.08));
        const x = lerp(from[0], to[0], u) + Math.sin(u * 10 + i) * 0.35;
        const z = lerp(from[2], to[2], u) + Math.cos(u * 10 + i) * 0.35;
        const y = lerp(from[1], to[1], u) + Math.sin(u * Math.PI) * 1.3;
        const sz = 0.42 + (i % 2) * 0.18;
        const col = i % 2 === 0 ? [1.0, 0.38, 0.12] : [1.0, 0.82, 0.24];
        renderer.drawBox(x, y, z, sz, sz, sz, col, 7, this.time * 8 + i);
      }
      if (t > 0.55) {
        const ringT = (t - 0.55) / 0.45;
        for (let k = 0; k < 6; k++) {
          const a = k * (Math.PI / 3) + ringT * 6;
          renderer.drawBox(
            to[0] + Math.cos(a) * (1.4 - ringT * 0.5),
            0.7 + ringT * 2.2,
            to[2] + Math.sin(a) * (1.4 - ringT * 0.5),
            0.45, 0.75, 0.45, [1.0, 0.55, 0.14], 7, a
          );
        }
      }
    } else if (kind === 'water') {
      // Surging wave + bubbles splashing upward
      for (let i = 0; i < 9; i++) {
        const u = Math.max(0, Math.min(1, t * 1.4 - i * 0.06));
        const x = lerp(from[0], to[0], u) + Math.sin(i * 2.1) * 0.45;
        const z = lerp(from[2], to[2], u) + Math.cos(i * 1.7) * 0.45;
        const y = 0.7 + Math.sin(u * Math.PI) * 1.7;
        const col = i % 3 === 0 ? [0.76, 0.96, 1.0] : [0.22, 0.64, 0.98];
        renderer.drawBox(x, y, z, 0.52, 0.52, 0.52, col, 7, u * 5);
      }
      if (t > 0.6) {
        const sp = (t - 0.6) / 0.4;
        renderer.drawBox(to[0], 0.5 + sp * 1.8, to[2], 2.2 * (1 - sp * 0.3), 0.35 + sp * 1.6, 2.2 * (1 - sp * 0.3), [0.42, 0.85, 1.0, 0.75], 7, sp * 3);
      }
    } else if (kind === 'grass') {
      // Whirling razor leaves spiraling toward target
      for (let i = 0; i < 7; i++) {
        const u = Math.max(0, Math.min(1, t * 1.35 - i * 0.06));
        const ang = u * 12 + i * 0.9;
        const rad = 0.9 * (1 - u * 0.5);
        const x = lerp(from[0], to[0], u) + Math.cos(ang) * rad;
        const z = lerp(from[2], to[2], u) + Math.sin(ang) * rad;
        const y = lerp(from[1], to[1], u) + Math.sin(ang * 1.5) * 0.5;
        const col = i % 2 === 0 ? [0.28, 0.86, 0.38] : [0.68, 0.98, 0.52];
        renderer.drawBox(x, y, z, 0.65, 0.14, 0.35, col, 7, ang, 0.4);
      }
    } else if (kind === 'electric') {
      // Jagged 3D lightning bolt striking straight from the sky!
      if (t > 0.18 && t < 0.86) {
        let bx = to[0], bz = to[2];
        for (let seg = 0; seg < 7; seg++) {
          const y = 8.6 - seg * 1.15;
          const jx = Math.sin(seg * 4.3 + Math.floor(t * 24)) * 0.55;
          const jz = Math.cos(seg * 3.7 + Math.floor(t * 24)) * 0.55;
          renderer.drawBox(bx + jx, y, bz + jz, 0.36, 1.25, 0.36, [1.0, 0.94, 0.35], 7, seg);
          renderer.drawBox(bx + jx, y, bz + jz, 0.62, 1.1, 0.62, [0.55, 0.90, 1.0, 0.45], 7, seg);
        }
        // Ground electric shock ring
        for (let k = 0; k < 6; k++) {
          const a = k * (Math.PI / 3) + t * 12;
          renderer.drawBox(to[0] + Math.cos(a) * 1.35, 0.6, to[2] + Math.sin(a) * 1.35, 0.35, 0.35, 0.35, [1.0, 0.90, 0.25], 7);
        }
      }
    } else if (kind === 'earth') {
      // Lobbed granite boulders + erupting ground spikes
      for (let i = 0; i < 5; i++) {
        const u = Math.max(0, Math.min(1, t * 1.3 - i * 0.08));
        const x = lerp(from[0], to[0], u) + (i - 2) * 0.28;
        const z = lerp(from[2], to[2], u) + (i % 2 === 0 ? 0.25 : -0.25);
        const y = 0.8 + Math.sin(u * Math.PI) * 3.1;
        renderer.drawBox(x, y, z, 0.62, 0.62, 0.62, [0.64, 0.48, 0.32], 3, u * 7, u * 5);
      }
      if (t > 0.52) {
        const rise = Math.sin(((t - 0.52) / 0.48) * Math.PI);
        for (let k = 0; k < 5; k++) {
          const a = k * (Math.PI * 2 / 5);
          renderer.drawBox(to[0] + Math.cos(a) * 1.15, 0.8 * rise, to[2] + Math.sin(a) * 1.15, 0.55, 2.2 * rise, 0.55, [0.56, 0.42, 0.28], 3, a);
        }
      }
    } else if (kind === 'wind') {
      // Swirling cyan tornado rings enveloping target
      for (let ring = 0; ring < 4; ring++) {
        const y = 0.4 + ring * 0.72 + Math.sin(t * 10 + ring) * 0.15;
        const r = 0.7 + ring * 0.36;
        for (let k = 0; k < 5; k++) {
          const a = t * 14 + ring * 1.2 + k * (Math.PI * 2 / 5);
          renderer.drawBox(to[0] + Math.cos(a) * r, y, to[2] + Math.sin(a) * r, 0.52, 0.20, 0.28, [0.72, 0.96, 1.0], 7, a);
        }
      }
    } else if (kind === 'bronze') {
      // Heavy gleaming bronze anvil crashing down from sky + metallic shards
      const drop = Math.min(1, t * 1.45);
      const y = 6.5 * (1 - drop * drop) + 0.9;
      renderer.drawBox(to[0], y, to[2], 1.7, 1.1, 1.3, [0.88, 0.62, 0.28], 1, t * 3);
      renderer.drawBox(to[0], y + 0.55, to[2], 2.0, 0.3, 1.5, [1.0, 0.82, 0.44], 7, t * 3);
      if (t > 0.6) {
        const sp = (t - 0.6) / 0.4;
        for (let k = 0; k < 6; k++) {
          const a = k * (Math.PI / 3);
          renderer.drawBox(to[0] + Math.cos(a) * sp * 2.2, 0.5 + (1 - sp) * 1.2, to[2] + Math.sin(a) * sp * 2.2, 0.38, 0.38, 0.38, [1.0, 0.76, 0.30], 7);
        }
      }
    } else if (kind === 'shadow') {
      // Eerie orbiting shadow spheres converging inward
      for (let k = 0; k < 7; k++) {
        const a = t * 10 + k * (Math.PI * 2 / 7);
        const rad = 2.4 * (1 - t * 0.8);
        const y = 1.4 + Math.sin(a * 2) * 0.65;
        renderer.drawBox(to[0] + Math.cos(a) * rad, y, to[2] + Math.sin(a) * rad, 0.5, 0.5, 0.5, [0.46, 0.22, 0.78], 7, a);
      }
    } else if (kind === 'impact') {
      // Expanding white shockwave ring at moment of physical slam
      if (t > 0.48) {
        const sp = (t - 0.48) / 0.52;
        for (let k = 0; k < 8; k++) {
          const a = k * (Math.PI / 4);
          renderer.drawBox(to[0] + Math.cos(a) * sp * 2.0, 1.25, to[2] + Math.sin(a) * sp * 2.0, 0.36, 0.36, 0.36, [1.0, 0.98, 0.92], 7);
        }
      }
    } else if (kind === 'stat') {
      const center = fx.isSelf ? from : to;
      const col = fx.isSpore ? [0.58, 0.95, 0.48] : fx.isSelf ? [0.42, 0.88, 1.0] : [1.0, 0.40, 0.40];
      for (let k = 0; k < 8; k++) {
        const a = t * 9 + k * (Math.PI / 4);
        const y = fx.isSelf ? (0.4 + t * 2.6 + (k % 2) * 0.3) : (3.0 - t * 2.4 + (k % 2) * 0.3);
        renderer.drawBox(center[0] + Math.cos(a) * 1.25, y, center[2] + Math.sin(a) * 1.25, 0.34, 0.34, 0.34, col, 7, a);
      }
    }
  }

  render(renderer) {
    const theme = ARENA_THEMES[this.biome] || ARENA_THEMES.meadow;

    // Sky flash tint for lightning attacks
    let sky = theme.sky;
    if (this.skyFlash > 0.02) {
      const f = this.skyFlash;
      sky = {
        ...theme.sky,
        top: theme.sky.top.map((c) => Math.min(1, c + f)),
        mid: theme.sky.mid.map((c) => Math.min(1, c + f)),
        bot: theme.sky.bot.map((c) => Math.min(1, c + f)),
      };
    }

    // Swooping Brick-Bronze entry camera -> gentle orbiting battle camera
    const ease = 1 - Math.pow(1 - this.introT, 3);
    const sway = Math.sin(this.time * 0.45) * 1.35 * ease;
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const eye = [
      (5.0 * (1 - ease)) + (-6.8 * ease) + sway + sx,
      (9.5 * (1 - ease)) + (4.4 * ease) + sy,
      (13.5 * (1 - ease)) + (8.6 * ease),
    ];
    const target = [0.6, 1.35, -0.4];

    renderer.beginFrame(eye, target, this.time, sky);

    // Arena floor
    renderer.drawBox(0, -0.6, 0, 56, 1.2, 56, theme.ground, this.biome === 'gym' ? 3 : 2);

    // 3D Battle Platforms
    this.drawPlatform(renderer, PLAYER_PAD[0], PLAYER_PAD[2], theme.pad, theme.ring);
    this.drawPlatform(renderer, ENEMY_PAD[0], ENEMY_PAD[2], theme.pad, theme.ring);

    // Biome background props
    if (theme.propType === 'gym') {
      const pillars = [[-11, -10], [0, -13], [11, -10], [-12, 2], [12, 2]];
      for (const [px, pz] of pillars) {
        renderer.drawBox(px, 3.5, pz, 1.6, 7, 1.6, [0.58, 0.36, 0.20], 3);
        renderer.drawBox(px, 7.2, pz, 2.1, 0.6, 2.1, [0.88, 0.66, 0.34], 1);
        const f = 0.5 + Math.sin(this.time * 9 + px) * 0.14;
        renderer.drawBox(px, 7.9, pz, f, f * 1.2, f, [1.0, 0.58, 0.18], 7);
      }
    } else {
      const trees = [[-10, -8], [-4, -12], [5, -13], [12, -9], [13, -1], [-12, -1], [10, 6]];
      for (const [tx, tz] of trees) {
        renderer.drawBox(tx, 1.4, tz, 0.9, 2.8, 0.9, [0.46, 0.30, 0.18], 4);
        const leafCol = theme.propType === 'forest' ? [0.16, 0.48, 0.28] : [0.24, 0.62, 0.26];
        renderer.drawBox(tx, 3.6, tz, 3.2, 2.4, 3.2, leafCol, 1);
        renderer.drawBox(tx, 5.1, tz, 2.1, 1.4, 2.1, [leafCol[0] + 0.06, leafCol[1] + 0.08, leafCol[2] + 0.04], 1);
      }
    }

    // Active 3D Move Animation Geometry
    this.renderMoveFX(renderer);

    // 3D Impact / Faint / Sparkle Particles
    for (const pt of this.particles) {
      renderer.drawBox(pt.x, Math.max(0.1, pt.y), pt.z, pt.size, pt.size, pt.size, pt.color, 7, this.time * 4);
    }

    // Player creature billboard
    if (this.playerMon && this.pAlpha > 0.02) {
      const bob = this.playerMon.hp > 0 ? Math.sin(this.time * 4.2) * 0.08 : 0;
      const pSpr = getCreatureSprite(this.playerMon.speciesId, true);
      renderer.drawBillboard(
        `b_p_${this.playerMon.speciesId}`,
        pSpr,
        PLAYER_PAD[0] + this.pOffset[0],
        PLAYER_PAD[1] + this.pOffset[1] + bob,
        PLAYER_PAD[2] + this.pOffset[2],
        3.2 * this.pScale[0],
        3.2 * this.pScale[1],
        [1, 1, 1, this.pAlpha],
        this.pFlash
      );
    }

    // Enemy creature billboard
    if (this.enemyMon && this.eAlpha > 0.02) {
      const bob = this.enemyMon.hp > 0 ? Math.sin(this.time * 3.8 + 1.2) * 0.09 : 0;
      const eSpr = getCreatureSprite(this.enemyMon.speciesId, false);
      renderer.drawBillboard(
        `b_e_${this.enemyMon.speciesId}`,
        eSpr,
        ENEMY_PAD[0] + this.eOffset[0],
        ENEMY_PAD[1] + this.eOffset[1] + bob,
        ENEMY_PAD[2] + this.eOffset[2],
        3.3 * this.eScale[0],
        3.3 * this.eScale[1],
        [1, 1, 1, this.eAlpha],
        this.eFlash
      );
    }

    // Capture Orb billboard
    if (this.orbAnim) {
      const wobX = this.orbAnim.wobble ? Math.sin(this.time * 28) * 0.22 : 0;
      const oSpr = getOrbSprite(this.orbAnim.color);
      renderer.drawBillboard(
        `orb_${this.orbAnim.color}`,
        oSpr,
        this.orbAnim.x + wobX,
        this.orbAnim.y,
        this.orbAnim.z,
        0.85,
        0.85,
        [1, 1, 1, 1],
        0
      );
    }
  }

  drawPlatform(renderer, x, z, padCol, ringCol) {
    renderer.drawBox(x, 0.14, z, 4.4, 0.28, 4.4, ringCol, 1);
    renderer.drawBox(x, 0.24, z, 3.8, 0.24, 3.8, padCol, 1);
  }
}
