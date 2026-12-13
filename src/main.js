// Bronze Chronicles — Main Entry & Episode-1 Story + 3D Interiors + Overworld Controller
import { WebGL3D } from './engine/webgl3d.js';
import { World, getZoneAt, ENCOUNTER_TABLES } from './world/world.js';
import { buildInteriors, renderInterior, resolveInteriorMovement } from './world/interiors.js';
import { BattleController } from './battle/battle.js';
import { MenuUI } from './ui/menus.js';
import { createCreature, healCreature } from './data/creatures.js';
import { drawSpriteToCanvas } from './data/sprites.js';
import { sound } from './audio/sound.js';

const SAVE_KEY = 'bronze_chronicles_save_v2';

class BronzeChroniclesGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new WebGL3D(this.canvas);
    this.world = new World();
    this.interiors = buildInteriors();
    this.battle = new BattleController(this);
    this.menus = new MenuUI(this);

    this.mode = 'title'; // 'title' | 'overworld' | 'battle'
    this.location = 'overworld'; // 'overworld' | interior room id
    this.portalCooldown = 0;
    this.healGlow = 0;
    this.transitioning = false;

    this.time = 0;
    this.lastFrame = performance.now();

    // Camera orbit controls
    this.camYaw = 0;
    this.camDist = 12.2;
    this.camPitch = 0.60;
    this.dragging = false;
    this.lastMouseX = 0;

    // Player physical state
    this.player = { x: 0, z: 1.5, facing: 0, walkPhase: 0 };
    this.keys = {};
    this.stepAccum = 0;
    this.grassCooldown = 0;
    this.currentZone = getZoneAt(0, 14.5);

    // Dialogue state
    this.dialogueQueue = [];
    this.dialogueCallback = null;

    this.state = this.createFreshState();

    this.bindEvents();
    this.checkSavedGame();
    requestAnimationFrame((t) => this.loop(t));
  }

  createFreshState() {
    return {
      starterId: null,
      talkedToMom: false,
      metRivalInTown: false,
      didCaptureTutorial: false,
      coins: 500,
      badges: 0,
      playSeconds: 0,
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
      gymSwitches: {},
      location: 'player_bedroom',
      playerPos: { x: -1.4, z: -1.2 },
    };
  }

  checkSavedGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    document.getElementById('btn-continue').classList.toggle('hidden', !raw);
  }

  saveGame(silent = false) {
    this.state.location = this.location;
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
      this.location = this.state.location || 'overworld';
      if (this.location !== 'overworld' && !this.interiors[this.location]) {
        this.location = 'overworld';
      }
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
    document.getElementById('btn-new-game').addEventListener('click', () => {
      sound.click();
      this.state = this.createFreshState();
      this.location = 'player_bedroom';
      this.player = { x: -1.4, z: -1.2, facing: 0, walkPhase: 0 };
      this.camYaw = 0;
      this.enterOverworld(true);
    });
    document.getElementById('btn-continue').addEventListener('click', () => {
      sound.click();
      if (this.loadGame()) this.enterOverworld(false);
    });

    // Side menu drawer toggle & links
    const drawer = document.getElementById('side-menu-drawer');
    document.getElementById('btn-toggle-menu').addEventListener('click', () => {
      sound.click();
      drawer.classList.toggle('open');
    });
    const bindMenu = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => { sound.click(); drawer.classList.remove('open'); fn(); });
    };
    bindMenu('sm-party', () => this.menus.openParty());
    bindMenu('sm-bag', () => this.menus.openBag());
    bindMenu('sm-dex', () => this.menus.openDex());
    bindMenu('sm-card', () => this.menus.openTrainerCard());
    bindMenu('sm-save', () => this.saveGame(false));
    bindMenu('sm-help', () => this.menus.openHelp());

    // Bottom HUD shortcuts
    bindMenu('btn-open-party', () => this.menus.openParty());
    bindMenu('btn-open-bag', () => this.menus.openBag());
    bindMenu('btn-open-dex', () => this.menus.openDex());
    bindMenu('btn-open-card', () => this.menus.openTrainerCard());
    bindMenu('btn-save-game', () => this.saveGame(false));
    bindMenu('btn-help', () => this.menus.openHelp());

    document.getElementById('btn-audio').addEventListener('click', () => {
      const muted = sound.toggleMute();
      document.getElementById('btn-audio').textContent = muted ? '🔇' : '🔊';
    });

    document.getElementById('dialogue-box').addEventListener('click', () => this.advanceDialogue());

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
      } else if (k === 'c') {
        sound.click(); this.menus.openTrainerCard();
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

  getActiveAreaInfo() {
    if (this.location !== 'overworld') {
      const r = this.interiors[this.location];
      return { id: r.id, name: r.name, sub: r.sub, bgm: r.bgm, biome: r.biome, sky: r.sky };
    }
    return getZoneAt(this.player.x, this.player.z);
  }

  enterOverworld(isNew) {
    this.mode = 'overworld';
    document.getElementById('title-screen').classList.remove('active');
    document.getElementById('overworld-hud').classList.remove('hidden');

    this.currentZone = this.getActiveAreaInfo();
    sound.playBGM(this.currentZone.bgm);
    this.showZoneBanner(this.currentZone);
    this.updateOverworldHUD();

    if (isNew) {
      this.startDialogue([
        { speaker: 'Episode 1 · A New Dawn', text: "You wake up in your Mitisvale bedroom! Today is the day you receive your first partner creature from Prof. Copper." },
        { speaker: 'Episode 1 · A New Dawn', text: "Walk over to the glowing golden stairs mat on the east side of your room to head downstairs and talk to Mom!" },
      ]);
    }
  }

  travelTo(targetLoc, spawnX, spawnZ) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.portalCooldown = 1.1;
    sound.door();
    this.transitionFade(() => {
      this.location = targetLoc;
      this.player.x = spawnX;
      this.player.z = spawnZ;
      this.player.walkPhase = 0;
      if (targetLoc !== 'overworld') this.camYaw = 0;
      this.currentZone = this.getActiveAreaInfo();
      sound.playBGM(this.currentZone.bgm);
      this.showZoneBanner(this.currentZone);
      this.updateOverworldHUD();
      this.transitioning = false;
    });
  }

  onStarterChosen(speciesId) {
    const starter = createCreature(speciesId, 5);
    this.state.starterId = speciesId;
    this.state.party.push(starter);
    this.markDex(speciesId, 'caught');
    this.saveGame(true);
    this.updateOverworldHUD();

    // Immediately trigger Episode-1 First Rival Battle with Kael right inside the Lab!
    const counter = speciesId === 'embercub' ? 'dewdrop'
      : speciesId === 'dewdrop' ? 'leafkit' : 'embercub';

    this.startDialogue([
      { speaker: 'Prof. Copper', text: `Excellent choice! ${starter.nickname} looks thrilled to join you! I've also loaded your bag with 6 Capture Orbs and 4 Potions.` },
      { speaker: 'Rival Kael', text: `Awesome! Then I'll pick the partner right beside it! Hey—since we both just got our first creatures, let's break them in with a battle right here!` },
    ], () => {
      const labKael = {
        id: 'rival_kael_lab',
        name: 'Kael',
        title: 'Rival',
        role: 'rival_lab',
        biome: 'meadow',
        reward: 250,
        defeat: "Whoa, that was intense! You've got real talent. I'm heading north to Sunbrick Trail and Whisperwood Grove—don't fall behind!",
        team: [[counter, 4]],
        tutorialMoves: ['tackle', 'leerGlare'],
      };
      this.launchTrainerBattle(labKael);
    });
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

    if (this.location !== 'overworld') {
      const room = this.interiors[this.location];
      for (const p of room.portals) {
        if (Math.hypot(px - p.x, pz - p.z) < p.r + 0.5) {
          return { kind: 'portal', target: p, label: p.label };
        }
      }
      for (const inter of room.interactables) {
        if (Math.hypot(px - inter.x, pz - inter.z) < inter.r) {
          return { kind: 'room_obj', target: inter, label: inter.label };
        }
      }
      for (const npc of room.npcs) {
        if (npc.role === 'rival_lab' && this.state.defeatedTrainers.rival_kael_lab) continue;
        if (Math.hypot(px - npc.x, pz - npc.z) < 2.9) {
          const verb = npc.role === 'shop' ? 'Shop with' : npc.role === 'heal' ? 'Heal with' : 'Talk to';
          return { kind: 'npc', target: npc, label: `${verb} ${npc.name}` };
        }
      }
      return null;
    }

    // Overworld Doors
    for (const d of this.world.doors) {
      if (Math.hypot(px - d.x, pz - d.z) < d.r + 0.45) {
        return { kind: 'portal', target: d, label: d.label };
      }
    }
    // Crates
    for (const cr of this.world.crates) {
      if (this.state.openedCrates[cr.id]) continue;
      if (Math.hypot(px - cr.x, pz - cr.z) < 2.2) {
        return { kind: 'crate', target: cr, label: 'Open Item Crate' };
      }
    }
    // Heal pads (Whisperwood Spring Crystal)
    for (const hp of this.world.healPads) {
      if (Math.hypot(px - hp.x, pz - hp.z) < hp.radius + 0.6) {
        return { kind: 'healPad', target: hp, label: 'Heal at Spring Crystal' };
      }
    }
    // Overworld NPCs
    let best = null, bestD = 3.0;
    for (const npc of this.world.npcs) {
      if (npc.role === 'rival_greet' && (this.state.starterId || this.state.metRivalInTown)) continue;
      const d = Math.hypot(px - npc.x, pz - npc.z);
      if (d < bestD) {
        bestD = d;
        const verb = (npc.role === 'trainer' || npc.role === 'rival') && !this.state.defeatedTrainers[npc.id]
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

    if (hit.kind === 'portal') {
      const p = hit.target;
      if (p.to === 'overworld' && this.location === 'player_home_1f' && !this.state.talkedToMom) {
        this.startDialogue([{ speaker: 'Mom', text: "Wait before you dash outside! Come talk to me by the table first—I have your Sprint Boots!" }]);
        return;
      }
      this.travelTo(p.to, p.spawnX, p.spawnZ);
      return;
    }

    if (hit.kind === 'room_obj') {
      const obj = hit.target;
      if (obj.role === 'starter_table') {
        if (!this.state.starterId) {
          this.menus.openStarterSelection();
        } else {
          this.startDialogue([{ speaker: 'Research Table', text: 'The remaining capsules rest safely on Prof. Copper’s pedestal.' }]);
        }
      } else if (obj.role === 'heal_counter') {
        this.healGlow = 2.0;
        this.healWholeParty(0, -1.6, 'Aether Center', 'The healing machine chimes softly—your party is restored to 100% HP and PP!');
      } else if (obj.role === 'open_party') {
        this.menus.openParty();
      } else if (obj.role === 'shop_counter') {
        this.menus.openShop(obj.shopName);
      } else {
        this.startDialogue([{ speaker: obj.speaker, text: obj.text }]);
      }
      return;
    }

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
      this.healWholeParty(hit.target.x, hit.target.z, 'Whisperwood Spring', 'Cool emerald spring light restores your entire party to full health and PP!');
      return;
    }

    if (hit.kind === 'npc') {
      this.interactWithNPC(hit.target);
    }
  }

  healWholeParty(x, z, speaker, msg) {
    if (this.state.party.length === 0) {
      this.startDialogue([{ speaker, text: 'Visit Prof. Copper inside the teal-roofed Research Lab first to receive your starter!' }]);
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
    npc.facing = Math.atan2(this.player.x - npc.x, this.player.z - npc.z);

    if (npc.role === 'mom_story') {
      if (!this.state.talkedToMom) {
        this.state.talkedToMom = true;
        sound.levelUp();
        this.saveGame(true);
        this.updateOverworldHUD();
        this.startDialogue([
          { speaker: 'Mom', text: "Good morning! Your dad sent a letter from the Bronze Ruins—he's so proud you're starting your journey today." },
          { speaker: 'Mom', text: "Here are your Sprint Boots (hold Shift to run)! Head out the front door and enter Prof. Copper's teal-roofed Research Lab just north of our cottage!" },
        ]);
      } else {
        this.healWholeParty(npc.x, npc.z, 'Mom', 'Take a quick rest at home! Your creatures are completely healed and full of energy!');
      }
      return;
    }

    if (npc.role === 'rival_greet') {
      this.state.metRivalInTown = true;
      this.saveGame(true);
      this.startDialogue([
        { speaker: 'Rival Kael', text: "Hey! Took you long enough! Prof. Copper already unlocked the Research Lab right up ahead." },
        { speaker: 'Rival Kael', text: "I'll race you inside—let's pick our first partners from the capsule table!" },
      ]);
      return;
    }

    if (npc.role === 'rival_lab') {
      this.startDialogue([{ speaker: 'Rival Kael', text: "Go ahead—walk up to the glowing table and pick your starter first! I'll battle you right after!" }]);
      return;
    }

    if (npc.role === 'guide_tutorial') {
      if (!this.state.starterId) {
        this.startDialogue([{ speaker: 'Guide Finn', text: "Hold on! Step inside Prof. Copper's Research Lab (the teal-roofed building west of the fountain) to get your first partner first!" }]);
      } else if (!this.state.didCaptureTutorial) {
        this.state.didCaptureTutorial = true;
        this.state.bag.captureOrb = (this.state.bag.captureOrb || 0) + 5;
        sound.levelUp();
        this.saveGame(true);
        this.startDialogue([
          { speaker: 'Guide Finn', text: "Nice starter! Before you dive into Sunbrick Trail's swaying tall grass, here's a quick catching tip:" },
          { speaker: 'Guide Finn', text: "Weaken a wild creature into yellow/red HP (or inflict Sleep/Paralyze), then open BAG and toss a Capture Orb! Take 5 extra Capture Orbs on me!" },
        ]);
      } else {
        this.startDialogue([{ speaker: 'Guide Finn', text: 'Train in Sunbrick Trail and Whisperwood Grove to the east, then challenge Silvanburg’s Bronze Sanctum Gym far to the north!' }]);
      }
      return;
    }

    if (npc.role === 'starter') {
      if (!this.state.starterId) {
        this.startDialogue(
          [{ speaker: 'Prof. Copper', text: 'Welcome to my Research Lab! Step up to the capsule pedestal—or choose right now—to pick your first partner!' }],
          () => this.menus.openStarterSelection()
        );
      } else {
        const caught = Object.values(this.state.dex).filter((v) => v === 'caught').length;
        this.startDialogue([
          { speaker: 'Prof. Copper', text: `Your Bronze Dex shows ${caught} caught out of 18 species! Keep exploring Sunbrick Trail, Whisperwood Grove, and Silvanburg!` },
        ]);
      }
      return;
    }

    if (npc.role === 'heal') {
      this.healGlow = 2.0;
      this.healWholeParty(npc.x, npc.z, npc.name, 'Welcome to the Aether Center! Your creatures are completely rested and healed!');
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
        this.startDialogue([{ speaker: npc.name, text: "You don't have a partner creature yet! Visit Prof. Copper's Lab in Mitisvale first." }]);
        return;
      }
      if (this.state.defeatedTrainers[npc.id]) {
        if (npc.role === 'gym_leader') {
          this.startDialogue([
            { speaker: `Gym Leader ${npc.name}`, text: 'Champion of the Bronze Sanctum! Ready for an exhibition rematch against my Bronze Champions?' },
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
    const team = npc.team.map(([spId, lv]) => createCreature(spId, lv));
    if (npc.tutorialMoves && team[0]) {
      team[0].moves = npc.tutorialMoves.map((id) => ({ id, pp: 30, maxPp: 30 }));
    }
    return team;
  }

  async transitionFade(fn) {
    const curtain = document.getElementById('transition-curtain');
    curtain.classList.add('active');
    await new Promise((r) => setTimeout(r, 240));
    fn();
    await new Promise((r) => setTimeout(r, 70));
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
        // First lab rival battle heals you right in the lab so Episode-1 keeps rolling!
        if (trainerNpc && trainerNpc.id === 'rival_kael_lab') {
          this.state.defeatedTrainers.rival_kael_lab = true;
          this.state.party.forEach(healCreature);
          sound.heal();
          this.updateOverworldHUD();
          this.saveGame(true);
          this.startDialogue([
            { speaker: 'Prof. Copper', text: 'What a spirited first match! I healed both of your partners right up.' },
            { speaker: 'Rival Kael', text: "Haha, close call! I'm heading north to Sunbrick Trail—catch up whenever you're ready!" },
          ]);
          return;
        }
        // Normal blackout -> Mitisvale Aether Center interior
        this.location = 'aether_center_mitis';
        this.player.x = 0;
        this.player.z = 0.6;
        this.state.party.forEach(healCreature);
        this.healGlow = 2.0;
        this.currentZone = this.getActiveAreaInfo();
        sound.playBGM(this.currentZone.bgm);
        this.updateOverworldHUD();
        this.saveGame(true);
        this.startDialogue([{ speaker: 'Nurse Aria', text: 'Your creatures are all patched up! Train a little more in tall grass before challenging tough trainers.' }]);
        return;
      }

      this.currentZone = this.getActiveAreaInfo();
      sound.playBGM(this.currentZone.bgm);

      if (trainerNpc && result === 'win') {
        const firstWin = !this.state.defeatedTrainers[trainerNpc.id];
        this.state.defeatedTrainers[trainerNpc.id] = true;

        if (trainerNpc.id === 'rival_kael_lab') {
          this.state.party.forEach(healCreature);
          sound.heal();
          this.updateOverworldHUD();
          this.saveGame(true);
          this.startDialogue([
            { speaker: 'Rival Kael', text: trainerNpc.defeat },
            { speaker: 'Prof. Copper', text: 'Bravo! I healed your partner after that great battle. Step outside and head north to Sunbrick Trail to begin your Bronze Frontier adventure!' },
          ]);
          return;
        }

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
            { speaker: 'BRONZE EMBLEM EARNED!', text: 'You received the Bronze Emblem Badge and 3× Bronze Orbs! Check your Trainer Card (C) and keep exploring to complete all 18 entries in your Bronze Dex!' },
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
    const area = this.getActiveAreaInfo();
    document.getElementById('hud-zone-name').textContent = area.name;
    document.getElementById('hud-coins').textContent = String(this.state.coins);

    const badgePill = document.getElementById('hud-badge-pill');
    badgePill.classList.toggle('earned', this.state.badges > 0);
    document.getElementById('hud-badges').textContent = `${this.state.badges} / 1 Badge`;

    // Hide minimap when inside compact indoor rooms
    document.getElementById('minimap-canvas').classList.toggle('hidden', this.location !== 'overworld');

    const caught = Object.values(this.state.dex).filter((v) => v === 'caught').length;
    let obj = 'Go downstairs & talk to Mom';
    if (this.state.badges > 0) obj = `Bronze Champion! Dex: ${caught} / 18`;
    else if (!this.state.talkedToMom) obj = 'Head downstairs & talk to Mom';
    else if (!this.state.starterId) obj = "Enter Prof. Copper's Lab (NW Mitisvale)";
    else if (this.location === 'bronze_gym_hall') {
      const n = Object.keys(this.state.gymSwitches || {}).length;
      obj = n < 2 ? `Activate Bronze Conduits (${n}/2)` : 'Challenge Gym Leader Aurelia!';
    } else {
      const leadLv = this.state.party[0]?.level || 5;
      obj = leadLv < 9 ? 'Explore Sunbrick Trail & Whisperwood' : 'Enter Bronze Sanctum Gym (North Silvanburg)';
    }
    document.getElementById('hud-objective').textContent = obj;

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
    this.state.playSeconds = (this.state.playSeconds || 0) + dt;
    this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    this.healGlow = Math.max(0, this.healGlow - dt);

    if (this.keys['q']) this.camYaw += dt * 1.9;
    if (this.keys['r']) this.camYaw -= dt * 1.9;

    const locked = this.dialogueQueue.length > 0 || this.menus.isOpen || this.transitioning;
    if (!locked) {
      let mx = 0, mz = 0;
      if (this.keys['w'] || this.keys['arrowup']) mz -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) mz += 1;
      if (this.keys['a'] || this.keys['arrowleft']) mx -= 1;
      if (this.keys['d'] || this.keys['arrowright']) mx += 1;

      if (mx !== 0 || mz !== 0) {
        const len = Math.hypot(mx, mz);
        mx /= len; mz /= len;

        const cos = Math.cos(this.camYaw), sin = Math.sin(this.camYaw);
        const wx = mx * cos + mz * sin;
        const wz = -mx * sin + mz * cos;

        const canSprint = this.state.talkedToMom;
        const speed = (this.keys['shift'] && canSprint) ? 10.4 : 6.4;
        const prevX = this.player.x, prevZ = this.player.z;

        let next;
        if (this.location === 'overworld') {
          next = this.world.resolveMovement(prevX, prevZ, wx * speed * dt, wz * speed * dt, 0.55, this.state);
        } else {
          const room = this.interiors[this.location];
          next = resolveInteriorMovement(room, this.state, prevX, prevZ, wx * speed * dt, wz * speed * dt);
        }

        if (this.location === 'overworld' && !this.state.starterId && next.z < -2.2) {
          this.player.z = -2.0;
          this.startDialogue([
            { speaker: 'Guide Finn', text: "Hold on! Wild creatures live beyond this archway. Step inside Prof. Copper's teal-roofed Research Lab (west of the fountain) to get your first partner!" },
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
        this.player.walkPhase *= Math.max(0, 1 - dt * 10);
      }

      // Check auto-step doorway / stair portals
      if (this.portalCooldown <= 0) {
        this.checkStepPortals();
      }

      if (this.location === 'overworld') {
        const zone = getZoneAt(this.player.x, this.player.z);
        if (zone.id !== this.currentZone.id) {
          this.currentZone = zone;
          sound.playBGM(zone.bgm);
          this.showZoneBanner(zone);
          this.updateOverworldHUD();
        }
      }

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
    if (this.location === 'overworld') {
      this.world.drawMinimap(document.getElementById('minimap-canvas'), this.player, this.state);
    }
  }

  checkStepPortals() {
    const px = this.player.x, pz = this.player.z;
    if (this.location !== 'overworld') {
      const room = this.interiors[this.location];
      for (const p of room.portals) {
        if (Math.hypot(px - p.x, pz - p.z) < p.r * 0.78) {
          if (p.to === 'overworld' && this.location === 'player_home_1f' && !this.state.talkedToMom) {
            this.player.z = 2.6;
            this.startDialogue([{ speaker: 'Mom', text: "Wait before you head out! Talk to me first so I can give you your Sprint Boots!" }]);
            return;
          }
          this.travelTo(p.to, p.spawnX, p.spawnZ);
          return;
        }
      }
      // Gym Conduit Pressure Switches!
      if (room.gymPuzzle) {
        for (const sw of room.gymPuzzle.switches) {
          if (!this.state.gymSwitches[sw.id] && Math.hypot(px - sw.x, pz - sw.z) < 1.15) {
            this.state.gymSwitches[sw.id] = true;
            sound.switchClick();
            this.world.spawnHealParticles(sw.x, sw.z);
            this.saveGame(true);
            this.updateOverworldHUD();
            const allOn = room.gymPuzzle.switches.every((s) => this.state.gymSwitches[s.id]);
            if (allOn) {
              this.showToast('Both Conduits active! Energy Gate lowered!');
              this.startDialogue([{ speaker: 'Bronze Sanctum', text: 'Both Bronze Conduits hum to life! The glowing barrier drops—Gym Leader Aurelia awaits ahead!' }]);
            } else {
              this.showToast(`${sw.label} activated! (1/2)`);
            }
          }
        }
      }
      return;
    }

    // Overworld building doorways
    for (const d of this.world.doors) {
      if (Math.hypot(px - d.x, pz - d.z) < d.r * 0.78) {
        this.travelTo(d.to, d.spawnX, d.spawnZ);
        return;
      }
    }
  }

  checkStepEvents(moved) {
    if (this.location !== 'overworld') {
      // Gym hall trainers challenge if you walk past them
      const room = this.interiors[this.location];
      if (this.state.party.some((c) => c.hp > 0)) {
        for (const npc of room.npcs) {
          if (npc.role !== 'trainer') continue;
          if (this.state.defeatedTrainers[npc.id]) continue;
          if (Math.hypot(this.player.x - npc.x, this.player.z - npc.z) < 2.35) {
            this.interactWithNPC(npc);
            return;
          }
        }
      }
      return;
    }

    // 1. Auto-trigger Rival Kael greeting in Mitisvale when walking past fountain
    if (!this.state.starterId && !this.state.metRivalInTown) {
      const kael = this.world.npcs.find((n) => n.role === 'rival_greet');
      if (kael && Math.hypot(this.player.x - kael.x, this.player.z - kael.z) < 3.4) {
        this.interactWithNPC(kael);
        return;
      }
    }

    // 2. Tall grass wild encounter check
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

    // 3. Undefeated route/rival trainer proximity challenge
    if (this.state.party.some((c) => c.hp > 0)) {
      for (const npc of this.world.npcs) {
        if (npc.role !== 'trainer' && npc.role !== 'rival') continue;
        if (this.state.defeatedTrainers[npc.id]) continue;
        if (Math.hypot(this.player.x - npc.x, this.player.z - npc.z) < 2.65) {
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
      const ang = this.time * 0.22;
      const eye = [Math.sin(ang) * 20, 11.5, 8 + Math.cos(ang) * 20];
      const target = [0, 1.8, 7];
      this.renderer.beginFrame(eye, target, this.time, getZoneAt(0, 14).sky);
      this.world.render(this.renderer, { x: 0, z: 14, facing: 0, walkPhase: 0 }, this.state, this.time, eye);
    } else if (this.mode === 'overworld') {
      this.updateOverworld(dt);
      const dist = this.location === 'overworld' ? this.camDist : Math.min(10.5, this.camDist);
      const pitch = this.location === 'overworld' ? this.camPitch : 0.68;
      const horiz = Math.cos(pitch) * dist;
      const eye = [
        this.player.x + Math.sin(this.camYaw) * horiz,
        1.6 + Math.sin(pitch) * dist,
        this.player.z + Math.cos(this.camYaw) * horiz,
      ];
      const target = [this.player.x, 1.25, this.player.z];
      const area = this.getActiveAreaInfo();
      this.renderer.beginFrame(eye, target, this.time, area.sky);
      if (this.location === 'overworld') {
        this.world.render(this.renderer, this.player, this.state, this.time, eye);
      } else {
        renderInterior(this.renderer, this.world, this.interiors[this.location], this.player, this.state, this.time, this.healGlow);
      }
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
