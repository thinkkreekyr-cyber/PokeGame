// 3D Turn-Based Battle Scene & Engine for Bronze Chronicles
import { SPECIES, grantXp } from '../data/creatures.js';
import { MOVES } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { TYPE_COLORS, getTypeMultiplier } from '../data/types.js';
import { getCreatureSprite, getOrbSprite } from '../data/sprites.js';
import { hexToRgb } from '../engine/webgl3d.js';
import { sound } from '../audio/sound.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const STAGE_MULT = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));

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

    this.mode = 'wild'; // 'wild' | 'trainer'
    this.trainer = null;
    this.biome = 'meadow';
    this.enemyTeam = [];
    this.enemyIdx = 0;
    this.playerIdx = 0;

    this.pStages = { atk: 0, def: 0, spe: 0 };
    this.eStages = { atk: 0, def: 0, spe: 0 };

    // 3D Animation state
    this.pOffset = [0, 0, 0];
    this.eOffset = [0, 0, 0];
    this.pFlash = 0;
    this.eFlash = 0;
    this.pAlpha = 1;
    this.eAlpha = 1;
    this.shake = 0;
    this.particles = [];
    this.orbAnim = null; // { x, y, z, color, active, wobble }

    this.bindUI();
  }

  bindUI() {
    const $ = (id) => document.getElementById(id);
    this.els = {
      hud: $('battle-hud'),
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
    this.mode = mode;
    this.trainer = trainer;
    this.biome = biome;
    this.enemyTeam = enemyTeam;
    this.enemyIdx = 0;
    this.onComplete = onComplete;

    // Pick first healthy party creature
    this.playerIdx = this.game.state.party.findIndex((c) => c.hp > 0);
    if (this.playerIdx < 0) this.playerIdx = 0;

    this.pStages = { atk: 0, def: 0, spe: 0 };
    this.eStages = { atk: 0, def: 0, spe: 0 };
    this.pOffset = [0, 0, 0];
    this.eOffset = [0, 0, 0];
    this.pFlash = 0;
    this.eFlash = 0;
    this.pAlpha = 1;
    this.eAlpha = 1;
    this.particles = [];
    this.orbAnim = null;

    // Mark enemy seen in Dex
    this.game.markDex(this.enemyMon.speciesId, 'seen');

    this.els.hud.classList.remove('hidden');
    this.els.btnRun.disabled = mode === 'trainer';
    this.showSubmenu('none');
    this.refreshHUD();

    sound.playBGM(trainer && trainer.isGym ? 'gym' : 'battle');

    const intro = mode === 'wild'
      ? `A wild ${this.enemyMon.nickname} (Lv. ${this.enemyMon.level}) appeared!`
      : `${trainer.title} ${trainer.name} challenges you! Sent out ${this.enemyMon.nickname}!`;
    await this.say(intro, 1100);
    await this.say(`Go, ${this.playerMon.nickname}!`, 650);

    this.busy = false;
    this.showSubmenu('main');
  }

  async say(text, delayMs = 850) {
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
    this.setStatusTag(this.els.playerStatus, p.status);
    this.setTypeBadges(this.els.playerTypes, pSp.types);
    this.setHpBar(this.els.playerHpFill, this.els.playerHpText, p.hp, p.maxHp);

    const prevLvXp = Math.floor(14 * p.level * p.level);
    const xpPct = Math.max(0, Math.min(100, ((p.xp - prevLvXp) / Math.max(1, p.nextXp - prevLvXp)) * 100));
    this.els.playerXpFill.style.width = `${xpPct}%`;

    this.els.enemyName.textContent = e.nickname;
    this.els.enemyLevel.textContent = `Lv. ${e.level}`;
    this.setStatusTag(this.els.enemyStatus, e.status);
    this.setTypeBadges(this.els.enemyTypes, eSp.types);
    this.setHpBar(this.els.enemyHpFill, this.els.enemyHpText, e.hp, e.maxHp);

    // Trainer remaining dots
    this.els.enemyDots.innerHTML = '';
    if (this.mode === 'trainer') {
      for (const mon of this.enemyTeam) {
        const dot = document.createElement('span');
        dot.className = `trainer-dot${mon.hp <= 0 ? ' fainted' : ''}`;
        this.els.enemyDots.appendChild(dot);
      }
    }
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

    // Weight moves slightly toward super-effective damaging attacks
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

  async performMove(side, moveSlot) {
    const isPlayer = side === 'player';
    const atkMon = isPlayer ? this.playerMon : this.enemyMon;
    const defMon = isPlayer ? this.enemyMon : this.playerMon;
    const atkStages = isPlayer ? this.pStages : this.eStages;
    const defStages = isPlayer ? this.eStages : this.pStages;
    if (atkMon.hp <= 0 || defMon.hp <= 0) return;

    // Status checks
    if (atkMon.status === 'SLP') {
      atkMon.sleepTurns -= 1;
      if (atkMon.sleepTurns > 0) {
        await this.say(`${atkMon.nickname} is fast asleep!`, 800);
        return;
      } else {
        atkMon.status = null;
        this.refreshHUD();
        await this.say(`${atkMon.nickname} woke up!`, 650);
      }
    }
    if (atkMon.status === 'PAR' && Math.random() < 0.25) {
      await this.say(`${atkMon.nickname} is paralyzed and can't move!`, 850);
      return;
    }

    const move = MOVES[moveSlot.id];
    moveSlot.pp = Math.max(0, moveSlot.pp - 1);

    await this.say(`${isPlayer ? '' : 'Foe '}${atkMon.nickname} used ${move.name}!`, 480);

    // Lunge animation
    await this.animateLunge(isPlayer);

    // Accuracy check
    if (Math.random() * 100 > move.acc) {
      await this.say(`${atkMon.nickname}'s attack missed!`, 750);
      return;
    }

    // Spawn 3D particles toward target
    const targetPos = isPlayer ? [3.4, 1.5, -2.8] : [-3.2, 1.5, 2.8];
    this.spawnVFX(targetPos, TYPE_COLORS[move.type] || '#ffffff', 22);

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
      this.shake = mult >= 2 ? 0.42 : 0.22;
      if (isPlayer) this.eFlash = 1;
      else this.pFlash = 1;

      defMon.hp = Math.max(0, defMon.hp - dmg);
      this.refreshHUD();
      await wait(420);

      if (crit) await this.say('A critical hit!', 600);
      if (mult >= 2) await this.say("It's super effective!", 650);
      else if (mult < 1) await this.say("It's not very effective...", 600);
    }

    // Secondary effects
    if (move.selfBuff && (!move.selfBuff.chance || Math.random() < move.selfBuff.chance)) {
      for (const [k, delta] of Object.entries(move.selfBuff)) {
        if (k === 'chance') continue;
        atkStages[k] = Math.max(-6, Math.min(6, atkStages[k] + delta));
        await this.say(`${atkMon.nickname}'s ${k.toUpperCase()} rose!`, 600);
      }
    }
    if (defMon.hp > 0 && move.foeDebuff && (!move.foeDebuff.chance || Math.random() < move.foeDebuff.chance)) {
      for (const [k, delta] of Object.entries(move.foeDebuff)) {
        if (k === 'chance') continue;
        defStages[k] = Math.max(-6, Math.min(6, defStages[k] + delta));
        await this.say(`${defMon.nickname}'s ${k.toUpperCase()} fell!`, 600);
      }
    }
    if (defMon.hp > 0 && move.status && !defMon.status && Math.random() < move.status.chance) {
      defMon.status = move.status.kind;
      if (defMon.status === 'SLP') defMon.sleepTurns = 2 + Math.floor(Math.random() * 2);
      this.refreshHUD();
      const names = { BRN: 'burned', PAR: 'paralyzed', PSN: 'poisoned', SLP: 'put to sleep' };
      await this.say(`${defMon.nickname} was ${names[defMon.status]}!`, 700);
    }
  }

  async applyEndOfTurnStatus() {
    for (const [mon, isP] of [[this.playerMon, true], [this.enemyMon, false]]) {
      if (mon.hp <= 0) continue;
      if (mon.status === 'BRN' || mon.status === 'PSN') {
        const dmg = Math.max(1, Math.floor(mon.maxHp / 10));
        mon.hp = Math.max(0, mon.hp - dmg);
        if (isP) this.pFlash = 0.7;
        else this.eFlash = 0.7;
        this.refreshHUD();
        await this.say(`${mon.nickname} took ${mon.status === 'BRN' ? 'burn' : 'poison'} damage!`, 650);
      }
    }
  }

  async checkAfterAction() {
    // Enemy fainted?
    if (this.enemyMon.hp <= 0) {
      this.eAlpha = 0.05;
      await this.say(`${this.mode === 'wild' ? 'Wild ' : 'Foe '}${this.enemyMon.nickname} fainted!`, 850);

      // Grant XP to player's active creature
      const eSp = SPECIES[this.enemyMon.speciesId];
      const xpGain = Math.max(18, Math.round((eSp.xpYield * this.enemyMon.level) / 4.2 * (this.mode === 'trainer' ? 1.35 : 1)));
      const events = grantXp(this.playerMon, xpGain);
      this.refreshHUD();
      await this.say(`${this.playerMon.nickname} gained ${xpGain} XP!`, 800);

      for (const ev of events) {
        if (ev.type === 'level') {
          sound.levelUp();
          this.spawnVFX([-3.2, 1.4, 2.8], '#ffd24c', 26);
          this.refreshHUD();
          await this.say(`${this.playerMon.nickname} grew to Level ${ev.level}!`, 950);
        } else if (ev.type === 'move') {
          await this.say(`${this.playerMon.nickname} learned ${ev.moveName}!`, 950);
        } else if (ev.type === 'evolve') {
          sound.catchSuccess();
          this.spawnVFX([-3.2, 1.5, 2.8], '#ffe38f', 42);
          this.game.markDex(ev.speciesId, 'caught');
          this.refreshHUD();
          await this.say(`Amazing! ${ev.from} evolved into ${ev.to}!`, 1450);
        }
      }

      // Next trainer creature?
      const nextIdx = this.enemyTeam.findIndex((c) => c.hp > 0);
      if (nextIdx >= 0) {
        this.enemyIdx = nextIdx;
        this.eStages = { atk: 0, def: 0, spe: 0 };
        this.eAlpha = 1;
        this.game.markDex(this.enemyMon.speciesId, 'seen');
        this.refreshHUD();
        await this.say(`${this.trainer.name} sent out ${this.enemyMon.nickname}!`, 950);
        this.busy = false;
        this.showSubmenu('main');
        return true;
      }

      // Battle won!
      sound.victory();
      let reward = 0;
      if (this.mode === 'trainer' && this.trainer) {
        reward = this.trainer.reward || 300;
        this.game.state.coins += reward;
        await this.say(`You defeated ${this.trainer.title} ${this.trainer.name}! Earned ${reward} Bronze Coins!`, 1350);
      } else {
        reward = 35 + this.enemyMon.level * 10;
        this.game.state.coins += reward;
        await this.say(`Victory! Found ${reward} Bronze Coins.`, 900);
      }
      this.finish('win');
      return true;
    }

    // Player creature fainted?
    if (this.playerMon.hp <= 0) {
      this.pAlpha = 0.05;
      await this.say(`${this.playerMon.nickname} fainted!`, 850);
      const alive = this.game.state.party.some((c) => c.hp > 0);
      if (!alive) {
        await this.say('All of your creatures fainted! Scurrying back to Mitisvale Aether Center...', 1400);
        this.finish('lose');
        return true;
      }
      await this.say('Choose your next creature!', 450);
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
      p.hp = Math.min(p.maxHp, p.hp + item.healAmount);
      sound.heal();
      this.spawnVFX([-3.2, 1.4, 2.8], '#52f094', 18);
      this.refreshHUD();
      await this.say(`Used ${item.name}! ${p.nickname} recovered HP!`, 850);
    } else if (item.category === 'cure') {
      this.playerMon.status = null;
      sound.heal();
      this.refreshHUD();
      await this.say(`Used ${item.name}! ${this.playerMon.nickname} feels refreshed!`, 850);
    }

    // Enemy takes its turn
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
    await this.say(`You threw a ${item.name}!`, 450);

    // 3D arc animation
    this.orbAnim = { x: -2.4, y: 1.5, z: 2.2, color: item.color, wobble: 0 };
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      this.orbAnim.x = -2.4 + (3.4 - -2.4) * t;
      this.orbAnim.z = 2.2 + (-2.8 - 2.2) * t;
      this.orbAnim.y = 1.4 + Math.sin(t * Math.PI) * 3.4;
      await wait(24);
    }
    this.eAlpha = 0.0;
    this.orbAnim.y = 0.85;

    // Catch probability (generous & fun)
    const hpFactor = (3 * e.maxHp - 2 * e.hp) / (3 * e.maxHp);
    const statusBonus = e.status === 'SLP' ? 1.55 : e.status ? 1.25 : 1.0;
    const prob = Math.min(0.96, ((sp.catchRate / 245) * hpFactor * item.catchMult * statusBonus) + 0.14);

    let caught = true;
    for (let shake = 1; shake <= 3; shake++) {
      sound.orbShake();
      this.orbAnim.wobble = 1;
      await wait(460);
      this.orbAnim.wobble = 0;
      await wait(220);
      if (Math.random() > Math.pow(prob, 1 / 3)) {
        caught = false;
        break;
      }
    }

    if (caught) {
      sound.catchSuccess();
      this.spawnVFX([3.4, 1.3, -2.8], '#ffe169', 36);
      this.game.markDex(e.speciesId, 'caught');
      if (this.game.state.party.length < 6) {
        this.game.state.party.push(e);
        await this.say(`Gotcha! ${e.nickname} was caught and joined your party!`, 1400);
      } else {
        this.game.state.box.push(e);
        await this.say(`Gotcha! ${e.nickname} was caught and sent to your Storage Box!`, 1400);
      }
      this.orbAnim = null;
      this.finish('caught');
      return;
    }

    // Escaped!
    this.orbAnim = null;
    this.eAlpha = 1;
    this.spawnVFX([3.4, 1.2, -2.8], '#ffffff', 16);
    await this.say(`Oh no! ${e.nickname} broke free!`, 850);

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
    this.pAlpha = 1;
    this.refreshHUD();
    await this.say(`Go, ${this.playerMon.nickname}!`, 750);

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

  async animateLunge(isPlayer) {
    const dir = isPlayer ? [1.2, 0.35, -1.0] : [-1.2, 0.35, 1.0];
    for (let i = 0; i <= 6; i++) {
      const t = Math.sin((i / 6) * Math.PI);
      const off = [dir[0] * t, dir[1] * t, dir[2] * t];
      if (isPlayer) this.pOffset = off;
      else this.eOffset = off;
      await wait(24);
    }
    if (isPlayer) this.pOffset = [0, 0, 0];
    else this.eOffset = [0, 0, 0];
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
        maxLife: 0.8,
        size: 0.16 + Math.random() * 0.22,
        color: rgb,
      });
    }
  }

  update(dt) {
    this.time += dt;
    this.pFlash = Math.max(0, this.pFlash - dt * 3.2);
    this.eFlash = Math.max(0, this.eFlash - dt * 3.2);
    this.shake = Math.max(0, this.shake - dt * 1.6);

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

  render(renderer) {
    const theme = ARENA_THEMES[this.biome] || ARENA_THEMES.meadow;

    // Gentle Brick-Bronze style cinematic orbiting camera
    const sway = Math.sin(this.time * 0.45) * 1.4;
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const eye = [-6.8 + sway + sx, 4.4 + sy, 8.6];
    const target = [0.6, 1.35, -0.4];

    renderer.beginFrame(eye, target, this.time, theme.sky);

    // Arena floor
    renderer.drawBox(0, -0.6, 0, 56, 1.2, 56, theme.ground, this.biome === 'gym' ? 3 : 2);

    // Player & Enemy 3D Battle Platforms
    this.drawPlatform(renderer, -3.2, 2.8, theme.pad, theme.ring);
    this.drawPlatform(renderer, 3.4, -2.8, theme.pad, theme.ring);

    // Biome background props
    if (theme.propType === 'gym') {
      const pillars = [[-11, -10], [0, -13], [11, -10], [-12, 2], [12, 2]];
      for (const [px, pz] of pillars) {
        renderer.drawBox(px, 3.5, pz, 1.6, 7, 1.6, [0.58, 0.36, 0.20], 3);
        renderer.drawBox(px, 7.2, pz, 2.1, 0.6, 2.1, [0.88, 0.66, 0.34], 1);
        // Glowing brazier flame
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

    // 3D Particles
    for (const pt of this.particles) {
      renderer.drawBox(pt.x, Math.max(0.1, pt.y), pt.z, pt.size, pt.size, pt.size, pt.color, 7, this.time * 4);
    }

    // Player creature billboard (back sprite)
    if (this.playerMon && this.pAlpha > 0.06) {
      const bob = Math.sin(this.time * 4.2) * 0.08;
      const pSpr = getCreatureSprite(this.playerMon.speciesId, true);
      renderer.drawBillboard(
        `b_p_${this.playerMon.speciesId}`,
        pSpr,
        -3.2 + this.pOffset[0],
        0.38 + this.pOffset[1] + bob,
        2.8 + this.pOffset[2],
        3.2,
        3.2,
        [1, 1, 1, this.pAlpha],
        this.pFlash
      );
    }

    // Enemy creature billboard (front sprite)
    if (this.enemyMon && this.eAlpha > 0.06) {
      const bob = Math.sin(this.time * 3.8 + 1.2) * 0.09;
      const eSpr = getCreatureSprite(this.enemyMon.speciesId, false);
      renderer.drawBillboard(
        `b_e_${this.enemyMon.speciesId}`,
        eSpr,
        3.4 + this.eOffset[0],
        0.38 + this.eOffset[1] + bob,
        -2.8 + this.eOffset[2],
        3.3,
        3.3,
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
