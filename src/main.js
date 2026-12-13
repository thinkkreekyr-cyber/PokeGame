// Bronze Chronicles — Main Entry & Game Controller
import { WebGL3D } from './engine/webgl3d.js';
import { World, getZoneAt, ENCOUNTER_TABLES } from './world/world.js';
import { BattleController } from './battle/battle.js';
import { MenuUI } from './ui/menus.js';
import { createCreature, healCreature, SPECIES } from './data/creatures.js';
import { drawSpriteToCanvas } from './data/sprites.js';
import { sound } from './audio/sound.js';

const SAVE_KEY = 'bronze_chronicles_save_v1';

class BronzeChroniclesGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new WebGL3D(this.canvas);
    this.world = new World();
    this.battle = new BattleController(this);
    this.menus = new MenuUI(this);

    this.mode = 'title'; // 'title' | 'overworld' | 'battle'
    this.time = 0;
    this.lastFrame = performance.now();

    // Camera orbit controls
    this.camYaw = 0;
    this.camDist = 12.2;
    this.camPitch = 0.60;
    this.dragging = false;
    this.lastMouseX = 0;

    // Player physical state
    this.player = { x: 0, z: 14.5, facing: Math.PI, walkPhase: 0 };
    this.keys = {};
    this.stepAccum = 0;
    this.grassCooldown = 0;
    this.currentZone = getZoneAt(0, 14.5);

    // Dialogue state
    this.dialogueQueue = [];
    this.dialogueCallback = null;

    // Persistent Save State
    this.state = this.createFreshState();

    this.bindEvents();
    this.checkSavedGame();
    requestAnimationFrame((t) => this.loop(t));
  }

  createFreshState() {
    return {
      starterId: null,
      coins: 500,
      badges: 0,
      party: [],
      box: [],
      bag: {
        captureOrb: 6,
        potion: 4,
        panacea: 2,
      },
      dex: {},
      defeatedTrainers: {},
      openedCrates: {},
      playerPos: { x: 0, z: 14.5 },
    };
  }

  checkSavedGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    const btnCont = document.getElementById('btn-continue');
    if (raw) {
      btnCont.classList.remove('hidden');
    } else {
      btnCont.classList.add('hidden');
    }
  }

  saveGame(silent = false) {
    this.state.playerPos = { x: this.player.x, z: this.player.z };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      if (!silent) this.showToast('Adventure saved!');
    } catch {
      if (!silent) this.showToast('Could not write save data.');
    }
  }

  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      this.state = { ...this.createFreshState(), ...parsed };
      if (this.state.playerPos) {
        this.player.x = this.state.playerPos.x;
        this.player.z = this.state.playerPos.z;
      }
      return true;
    } catch {
      return false;
    }
  }

  markDex(speciesId, level = 'seen') {
    if (this.state.dex[speciesId] === 'caught') return;
    this.state.dex[speciesId] = level;
  }

  bindEvents() {
    // Title buttons
    document.getElementById('btn-new-game').addEventListener('click', () => {
      sound.click();
      this.state = this.createFreshState();
      this.player = { x: 0, z: 14.5, facing: Math.PI, walkPhase: 0 };
      this.enterOverworld(true);
    });
    document.getElementById('btn-continue').addEventListener('click', () => {
      sound.click();
      if (this.loadGame()) this.enterOverworld(false);
    });

    // Overworld HUD Buttons
    document.getElementById('btn-open-party').addEventListener('click', () => { sound.click(); this.menus.openParty(); });
    document.getElementById('btn-open-bag').addEventListener('click', () => { sound.click(); this.menus.openBag(); });
    document.getElementById('btn-open-dex').addEventListener('click', () => { sound.click(); this.menus.openDex(); });
    document.getElementById('btn-save-game').addEventListener('click', () => { sound.click(); this.saveGame(false); });
    document.getElementById('btn-help').addEventListener('click', () => { sound.click(); this.menus.openHelp(); });
    document.getElementById('btn-audio').addEventListener('click', () => {
      const muted = sound.toggleMute();
      document.getElementById('btn-audio').textContent = muted ? '🔇' : '🔊';
    });

    // Dialogue click advance
    document.getElementById('dialogue-box').addEventListener('click', () => this.advanceDialogue());

    // Keyboard
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = true;

      if (this.mode !== 'overworld') return;

      if (k === 'escape') {
        if (this.menus.isOpen && !document.getElementById('starter-modal').classList.contains('active')) {
          this.menus.close();
        }
        return;
      }

      if (this.dialogueQueue.length > 0) {
        if (k === ' ' || k === 'enter' || k === 'e') {
          e.preventDefault();
          this.advanceDialogue();
        }
        return;
      }

      if (this.menus.isOpen) return;

      if (k === ' ' || k === 'e' || k === 'enter') {
        e.preventDefault();
        this.tryInteract();
      } else if (k === 'p') {
        sound.click(); this.menus.openParty();
      } else if (k === 'b') {
        sound.click(); this.menus.openBag();
      } else if (k === 'x') {
        sound.click(); this.menus.openDex();
      } else if (k === 'v') {
        sound.click(); this.saveGame(false);
      } else if (k === 'h') {
        sound.click(); this.menus.openHelp();
      } else if (k === 'm') {
        const muted = sound.toggleMute();
        document.getElementById('btn-audio').textContent = muted ? '🔇' : '🔊';
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    // Mouse camera drag & zoom
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'overworld') return;
      this.dragging = true;
      this.lastMouseX = e.clientX;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastMouseX;
      this.lastMouseX = e.clientX;
      this.camYaw -= dx * 0.007;
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    this.canvas.addEventListener('wheel', (e) => {
      if (this.mode !== 'overworld') return;
      this.camDist = Math.max(7.5, Math.min(18, this.camDist + e.deltaY * 0.01));
    }, { passive: true });
  }

  enterOverworld(isNew) {
    this.mode = 'overworld';
    document.getElementById('title-screen').classList.remove('active');
    document.getElementById('overworld-hud').classList.remove('hidden');

    this.currentZone = getZoneAt(this.player.x, this.player.z);
    sound.playBGM(this.currentZone.bgm);
    this.showZoneBanner(this.currentZone);
    this.updateOverworldHUD();

    if (isNew) {
      this.startDialogue([
        { speaker: 'Welcome to Bronze Chronicles', text: "You're starting your journey in Mitisvale! Walk over to Prof. Copper outside the teal-roofed Research Lab to the west (marked with !) to choose your first partner." },
      ]);
    }
  }

  onStarterChosen(speciesId) {
    const starter = createCreature(speciesId, 5);
    this.state.starterId = speciesId;
    this.state.party.push(starter);
    this.markDex(speciesId, 'caught');
    this.saveGame(true);
    this.updateOverworldHUD();

    this.startDialogue([
      { speaker: 'Prof. Copper', text: `Wonderful choice! ${starter.nickname} already looks eager to travel with you!` },
      { speaker: 'Prof. Copper', text: 'I packed 6 Capture Orbs and 4 Potions in your bag. Head north through the archway onto Sunbrick Trail to catch wild creatures, train in Whisperwood Grove to the east, and challenge Gym Leader Aurelia in Silvanburg!' },
    ]);
  }

  startDialogue(lines, onDone = null) {
    this.dialogueQueue = [...lines];
    this.dialogueCallback = onDone;
    this.showCurrentDialogue();
  }

  showCurrentDialogue() {
    const box = document.getElementById('dialogue-box');
    if (this.dialogueQueue.length === 0) {
      box.classList.add('hidden');
      const cb = this.dialogueCallback;
      this.dialogueCallback = null;
      if (cb) cb();
      return;
    }
    const item = this.dialogueQueue[0];
    document.getElementById('dialogue-speaker').textContent = item.speaker;
    document.getElementById('dialogue-text').textContent = item.text;
    box.classList.remove('hidden');
  }

  advanceDialogue() {
    if (this.dialogueQueue.length === 0) return;
    sound.click();
    this.dialogueQueue.shift();
    this.showCurrentDialogue();
  }

  getNearestInteractable() {
    const px = this.player.x, pz = this.player.z;

    // Check unopened crates
    for (const cr of this.world.crates) {
      if (this.state.openedCrates[cr.id]) continue;
      if (Math.hypot(px - cr.x, pz - cr.z) < 2.2) {
        return { kind: 'crate', target: cr, label: 'Open Item Crate' };
      }
    }

    // Check heal pads
    for (const hp of this.world.healPads) {
      if (Math.hypot(px - hp.x, pz - hp.z) < hp.radius + 0.6) {
        return { kind: 'healPad', target: hp, label: 'Heal Party' };
      }
    }

    // Check NPCs
    let best = null, bestD = 3.0;
    for (const npc of this.world.npcs) {
      const d = Math.hypot(px - npc.x, pz - npc.z);
      if (d < bestD) {
        bestD = d;
        const verb = npc.role === 'shop' ? 'Shop with'
          : npc.role === 'heal' ? 'Heal with'
          : (npc.role === 'trainer' || npc.role === 'rival' || npc.role === 'gym_leader') && !this.state.defeatedTrainers[npc.id]
            ? 'Battle' : 'Talk to';
        best = { kind: 'npc', target: npc, label: `${verb} ${npc.name}` };
      }
    }
    return best;
  }

  tryInteract() {
    const hit = this.getNearestInteractable();
    if (!hit) return;
    sound.click();

    if (hit.kind === 'crate') {
      const cr = hit.target;
      this.state.openedCrates[cr.id] = true;
      this.state.bag[cr.item] = (this.state.bag[cr.item] || 0) + cr.qty;
      sound.levelUp();
      this.saveGame(true);
      this.startDialogue([{ speaker: 'Item Crate', text: `You found ${cr.label}! Stored safely in your bag.` }]);
      return;
    }

    if (hit.kind === 'healPad') {
      this.healWholeParty(hit.target.x, hit.target.z, 'Aether Pad', 'Warm light restores your entire party to full health and PP!');
      return;
    }

    if (hit.kind === 'npc') {
      this.interactWithNPC(hit.target);
    }
  }

  healWholeParty(x, z, speaker, msg) {
    if (this.state.party.length === 0) {
      this.startDialogue([{ speaker, text: 'Visit Prof. Copper at the west lab first to receive your first partner!' }]);
      return;
    }
    this.state.party.forEach(healCreature);
    sound.heal();
    this.world.spawnHealParticles(x, z);
    this.saveGame(true);
    this.updateOverworldHUD();
    this.startDialogue([{ speaker, text: msg }]);
  }

  interactWithNPC(npc) {
    // Turn NPC toward player
    npc.facing = Math.atan2(this.player.x - npc.x, this.player.z - npc.z);

    if (npc.role === 'starter') {
      if (!this.state.starterId) {
        this.startDialogue(
          [{ speaker: 'Prof. Copper', text: 'Welcome! Ready to pick your very first partner creature for your Bronze Frontier expedition?' }],
          () => this.menus.openStarterSelection()
        );
      } else {
        const caught = Object.values(this.state.dex).filter((v) => v === 'caught').length;
        this.startDialogue([
          { speaker: 'Prof. Copper', text: `Your Bronze Dex shows ${caught} caught species out of 18! Keep exploring Sunbrick Trail, Whisperwood Grove, and Silvanburg!` },
        ]);
      }
      return;
    }

    if (npc.role === 'heal') {
      this.healWholeParty(npc.x, npc.z, npc.name, 'Welcome to the Aether Center! Your creatures are rested, healed, and ready for action!');
      return;
    }

    if (npc.role === 'mom') {
      this.healWholeParty(npc.x, npc.z, 'Mom', 'Take a quick breather at home, sweetheart! Your party is completely rested. Good luck out there!');
      return;
    }

    if (npc.role === 'shop') {
      this.menus.openShop(npc.name === 'Forgemaster Orin' ? 'Silvanburg Bronze Outfitter' : 'Mitisvale Item Mart');
      return;
    }

    if (npc.role === 'talk') {
      this.startDialogue(npc.lines.map((t) => ({ speaker: npc.name, text: t })));
      return;
    }

    if (npc.role === 'trainer' || npc.role === 'rival' || npc.role === 'gym_leader') {
      if (this.state.party.length === 0) {
        this.startDialogue([{ speaker: npc.name, text: "You don't have a partner creature yet! Visit Prof. Copper in Mitisvale first." }]);
        return;
      }
      if (this.state.defeatedTrainers[npc.id]) {
        if (npc.role === 'gym_leader') {
          this.startDialogue([
            { speaker: `Gym Leader ${npc.name}`, text: 'Champion of the Bronze Sanctum! Would you like to test your team against my champions again?' },
          ], () => this.launchTrainerBattle(npc));
        } else {
          this.startDialogue([{ speaker: `${npc.title} ${npc.name}`, text: npc.defeat }]);
        }
        return;
      }
      this.startDialogue(
        [{ speaker: `${npc.title} ${npc.name}`, text: npc.intro }],
        () => this.launchTrainerBattle(npc)
      );
    }
  }

  buildTrainerTeam(npc) {
    if (npc.role === 'rival') {
      const counter = this.state.starterId === 'embercub' ? 'dewdrop'
        : this.state.starterId === 'dewdrop' ? 'leafkit' : 'embercub';
      return [createCreature('sparkit', 8), createCreature(counter, 9)];
    }
    return npc.team.map(([spId, lv]) => createCreature(spId, lv));
  }

  async transitionFade(fn) {
    const curtain = document.getElementById('transition-curtain');
    curtain.classList.add('active');
    await new Promise((r) => setTimeout(r, 260));
    fn();
    await new Promise((r) => setTimeout(r, 80));
    curtain.classList.remove('active');
  }

  launchTrainerBattle(npc) {
    sound.encounter();
    const team = this.buildTrainerTeam(npc);
    this.transitionFade(() => {
      this.mode = 'battle';
      document.getElementById('overworld-hud').classList.add('hidden');
      this.battle.start({
        mode: 'trainer',
        trainer: npc,
        enemyTeam: team,
        biome: npc.biome || this.currentZone.biome,
        onComplete: (result) => this.onBattleEnded(result, npc),
      });
    });
  }

  launchWildBattle(tableKey) {
    const table = ENCOUNTER_TABLES[tableKey] || ENCOUNTER_TABLES.sunbrick;
    const totalW = table.reduce((a, b) => a + b.weight, 0);
    let roll = Math.random() * totalW;
    let pick = table[0];
    for (const row of table) {
      roll -= row.weight;
      if (roll <= 0) { pick = row; break; }
    }
    const lv = pick.minLv + Math.floor(Math.random() * (pick.maxLv - pick.minLv + 1));
    const wildMon = createCreature(pick.speciesId, lv);

    sound.encounter();
    this.transitionFade(() => {
      this.mode = 'battle';
      document.getElementById('overworld-hud').classList.add('hidden');
      this.battle.start({
        mode: 'wild',
        enemyTeam: [wildMon],
        biome: this.currentZone.biome,
        onComplete: (result) => this.onBattleEnded(result, null),
      });
    });
  }

  onBattleEnded(result, trainerNpc) {
    this.transitionFade(() => {
      this.mode = 'overworld';
      document.getElementById('overworld-hud').classList.remove('hidden');

      if (result === 'lose') {
        // Blackout -> return healed to Mitisvale Aether Center
        this.player.x = 12.5;
        this.player.z = 9.5;
        this.state.party.forEach(healCreature);
        this.currentZone = getZoneAt(this.player.x, this.player.z);
        sound.playBGM(this.currentZone.bgm);
        this.updateOverworldHUD();
        this.saveGame(true);
        this.startDialogue([{ speaker: 'Nurse Aria', text: 'Your creatures are all patched up! Train a little more in tall grass before challenging tough trainers.' }]);
        return;
      }

      sound.playBGM(this.currentZone.bgm);

      if (trainerNpc && result === 'win') {
        const firstWin = !this.state.defeatedTrainers[trainerNpc.id];
        this.state.defeatedTrainers[trainerNpc.id] = true;

        if (firstWin && trainerNpc.gift) {
          this.state.bag[trainerNpc.gift.item] = (this.state.bag[trainerNpc.gift.item] || 0) + trainerNpc.gift.qty;
        }
        if (firstWin && trainerNpc.role === 'gym_leader') {
          this.state.badges = 1;
          this.state.bag.bronzeOrb = (this.state.bag.bronzeOrb || 0) + 3;
          this.world.spawnHealParticles(this.player.x, this.player.z);
          this.updateOverworldHUD();
          this.saveGame(true);
          this.startDialogue([
            { speaker: `Gym Leader ${trainerNpc.name}`, text: trainerNpc.defeat },
            { speaker: 'BRONZE EMBLEM EARNED!', text: 'You received the Bronze Emblem Badge and 3× Bronze Orbs! Keep exploring to evolve your team and complete all 18 entries in your Bronze Dex!' },
          ]);
          return;
        }
        this.startDialogue([{ speaker: `${trainerNpc.title} ${trainerNpc.name}`, text: trainerNpc.defeat }]);
      }

      this.updateOverworldHUD();
      this.saveGame(true);
    });
  }

  showZoneBanner(zone) {
    const el = document.getElementById('zone-banner');
    document.getElementById('zone-banner-title').textContent = zone.name;
    document.getElementById('zone-banner-sub').textContent = zone.sub;
    el.classList.remove('hidden');
    // Restart animation cleanly
    el.style.animation = 'none';
    el.offsetHeight;
    el.style.animation = '';
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => el.classList.add('hidden'), 3050);
  }

  showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  updateOverworldHUD() {
    document.getElementById('hud-zone-name').textContent = this.currentZone.name;
    document.getElementById('hud-coins').textContent = String(this.state.coins);

    const badgePill = document.getElementById('hud-badge-pill');
    badgePill.classList.toggle('earned', this.state.badges > 0);
    document.getElementById('hud-badges').textContent = `${this.state.badges} / 1 Badge`;

    // Dynamic Objective
    const caught = Object.values(this.state.dex).filter((v) => v === 'caught').length;
    let obj = 'Visit Prof. Copper (West Lab)';
    if (this.state.badges > 0) obj = `Bronze Champion! Dex: ${caught} / 18`;
    else if (this.state.starterId) {
      const leadLv = this.state.party[0]?.level || 5;
      obj = leadLv < 9 ? 'Train on Sunbrick & Whisperwood' : 'Challenge Aurelia in Silvanburg (North)';
    }
    document.getElementById('hud-objective').textContent = obj;

    // Party Mini-Strip
    const strip = document.getElementById('hud-party-strip');
    strip.innerHTML = '';
    this.state.party.forEach((mon, idx) => {
      const slot = document.createElement('div');
      slot.className = `party-slot${idx === 0 ? ' lead' : ''}${mon.hp <= 0 ? ' fainted' : ''}`;
      slot.title = `${mon.nickname} Lv.${mon.level} (${mon.hp}/${mon.maxHp} HP)`;

      const c = document.createElement('canvas');
      c.width = 40; c.height = 40;
      drawSpriteToCanvas(c, mon.speciesId, false);
      slot.appendChild(c);

      const lv = document.createElement('div');
      lv.className = 'party-slot-lv';
      lv.textContent = `Lv.${mon.level}`;
      slot.appendChild(lv);

      const bar = document.createElement('div');
      bar.className = 'party-slot-hp';
      const fill = document.createElement('div');
      const pct = Math.max(0, Math.min(100, (mon.hp / mon.maxHp) * 100));
      fill.style.width = `${pct}%`;
      fill.style.background = pct <= 22 ? '#f05a5a' : pct <= 50 ? '#f4c94e' : '#48d67f';
      bar.appendChild(fill);
      slot.appendChild(bar);

      slot.addEventListener('click', () => { sound.click(); this.menus.openParty(); });
      strip.appendChild(slot);
    });
  }

  updateOverworld(dt) {
    this.world.update(dt);

    // Camera keyboard rotation
    if (this.keys['q']) this.camYaw += dt * 1.9;
    if (this.keys['r']) this.camYaw -= dt * 1.9;

    const locked = this.dialogueQueue.length > 0 || this.menus.isOpen;
    if (!locked) {
      let mx = 0, mz = 0;
      if (this.keys['w'] || this.keys['arrowup']) mz -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) mz += 1;
      if (this.keys['a'] || this.keys['arrowleft']) mx -= 1;
      if (this.keys['d'] || this.keys['arrowright']) mx += 1;

      if (mx !== 0 || mz !== 0) {
        const len = Math.hypot(mx, mz);
        mx /= len; mz /= len;

        // Rotate input by camera yaw so W always moves away from camera
        const cos = Math.cos(this.camYaw), sin = Math.sin(this.camYaw);
        const wx = mx * cos + mz * sin;
        const wz = -mx * sin + mz * cos;

        const speed = this.keys['shift'] ? 10.4 : 6.6;
        const prevX = this.player.x, prevZ = this.player.z;
        const next = this.world.resolveMovement(prevX, prevZ, wx * speed * dt, wz * speed * dt);

        // Gently gate Sunbrick Trail until starter is chosen
        if (!this.state.starterId && next.z < -2.2) {
          this.player.z = -2.0;
          this.startDialogue([
            { speaker: 'Guide Finn', text: "Hold on! Wild creatures live beyond this archway. Visit Prof. Copper outside the teal-roofed Research Lab to the west to get your first partner!" },
          ]);
        } else {
          this.player.x = next.x;
          this.player.z = next.z;
          this.player.facing = Math.atan2(wx, wz);
          const moved = Math.hypot(next.x - prevX, next.z - prevZ);
          if (moved > 0.001) {
            this.player.walkPhase += moved * 2.5;
            this.checkStepEvents(moved);
          }
        }
      } else {
        // Settle limbs smoothly when idle
        this.player.walkPhase *= Math.max(0, 1 - dt * 10);
      }

      // Update zone transitions
      const zone = getZoneAt(this.player.x, this.player.z);
      if (zone.id !== this.currentZone.id) {
        this.currentZone = zone;
        sound.playBGM(zone.bgm);
        this.showZoneBanner(zone);
        this.updateOverworldHUD();
      }

      // Interaction prompt
      const prompt = document.getElementById('interact-prompt');
      const near = this.getNearestInteractable();
      if (near) {
        document.getElementById('interact-prompt-text').textContent = near.label;
        prompt.classList.remove('hidden');
      } else {
        prompt.classList.add('hidden');
      }
    } else {
      document.getElementById('interact-prompt').classList.add('hidden');
    }

    this.grassCooldown = Math.max(0, this.grassCooldown - dt);
    this.world.drawMinimap(document.getElementById('minimap-canvas'), this.player, this.state);
  }

  checkStepEvents(moved) {
    // 1. Tall grass wild encounter check
    const patch = this.world.getGrassAt(this.player.x, this.player.z);
    if (patch && this.state.party.some((c) => c.hp > 0) && this.grassCooldown <= 0) {
      this.stepAccum += moved;
      if (this.stepAccum >= 1.45) {
        this.stepAccum = 0;
        sound.stepGrass();
        if (Math.random() < 0.24) {
          this.grassCooldown = 2.5;
          this.launchWildBattle(patch.table);
          return;
        }
      }
    }

    // 2. Undefeated route/gym trainer proximity challenge (walking right past them)
    if (this.state.party.some((c) => c.hp > 0)) {
      for (const npc of this.world.npcs) {
        if (npc.role !== 'trainer' && npc.role !== 'rival') continue;
        if (this.state.defeatedTrainers[npc.id]) continue;
        const d = Math.hypot(this.player.x - npc.x, this.player.z - npc.z);
        if (d < 2.65) {
          this.interactWithNPC(npc);
          return;
        }
      }
    }
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.time += dt;

    if (this.mode === 'title') {
      // Live orbiting 3D showcase over Mitisvale
      const ang = this.time * 0.22;
      const eye = [Math.sin(ang) * 20, 11.5, 8 + Math.cos(ang) * 20];
      const target = [0, 1.8, 7];
      this.renderer.beginFrame(eye, target, this.time, this.currentZone.sky);
      this.world.render(this.renderer, this.player, this.state, this.time, eye);
    } else if (this.mode === 'overworld') {
      this.updateOverworld(dt);
      const horiz = Math.cos(this.camPitch) * this.camDist;
      const eye = [
        this.player.x + Math.sin(this.camYaw) * horiz,
        1.6 + Math.sin(this.camPitch) * this.camDist,
        this.player.z + Math.cos(this.camYaw) * horiz,
      ];
      const target = [this.player.x, 1.3, this.player.z];
      this.renderer.beginFrame(eye, target, this.time, this.currentZone.sky);
      this.world.render(this.renderer, this.player, this.state, this.time, eye);
    } else if (this.mode === 'battle') {
      this.battle.update(dt);
      this.battle.render(this.renderer);
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__bronzeGame = new BronzeChroniclesGame();
});
