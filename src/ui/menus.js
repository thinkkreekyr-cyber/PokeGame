// Modal Panels: Starter Selection, Party + Storage Box, Bag, Shop, Bronze Dex, Help
import { SPECIES, SPECIES_LIST, STARTER_IDS, createCreature } from '../data/creatures.js';
import { ITEMS, SHOP_STOCK } from '../data/items.js';
import { TYPE_COLORS } from '../data/types.js';
import { drawSpriteToCanvas } from '../data/sprites.js';
import { sound } from '../audio/sound.js';

export class MenuUI {
  constructor(game) {
    this.game = game;
    this.modal = document.getElementById('panel-modal');
    this.eyebrow = document.getElementById('modal-eyebrow');
    this.title = document.getElementById('modal-title');
    this.body = document.getElementById('modal-body');

    this.starterModal = document.getElementById('starter-modal');
    this.starterGrid = document.getElementById('starter-grid');
    this.btnConfirmStarter = document.getElementById('btn-confirm-starter');
    this.selectedStarter = null;

    document.getElementById('btn-close-modal').addEventListener('click', () => {
      sound.click();
      this.close();
    });
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    this.btnConfirmStarter.addEventListener('click', () => {
      if (!this.selectedStarter) return;
      sound.catchSuccess();
      this.starterModal.classList.remove('active');
      this.game.onStarterChosen(this.selectedStarter);
    });
  }

  get isOpen() {
    return this.modal.classList.contains('active') || this.starterModal.classList.contains('active');
  }

  close() {
    this.modal.classList.remove('active');
    this.activePanel = null;
  }

  openStarterSelection() {
    this.selectedStarter = null;
    this.btnConfirmStarter.disabled = true;
    this.starterGrid.innerHTML = '';

    for (const id of STARTER_IDS) {
      const sp = SPECIES[id];
      const card = document.createElement('div');
      card.className = 'starter-card';
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 96;
      drawSpriteToCanvas(canvas, id, false);

      const typeHtml = sp.types
        .map((t) => `<span class="type-badge" style="background:${TYPE_COLORS[t]}">${t}</span>`)
        .join(' ');

      card.appendChild(canvas);
      const info = document.createElement('div');
      info.innerHTML = `
        <h3>${sp.name}</h3>
        <div>${typeHtml}</div>
        <p>${sp.desc}</p>
      `;
      card.appendChild(info);

      card.addEventListener('click', () => {
        sound.click();
        this.selectedStarter = id;
        this.btnConfirmStarter.disabled = false;
        this.btnConfirmStarter.textContent = `Choose ${sp.name}`;
        this.starterGrid.querySelectorAll('.starter-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
      });
      this.starterGrid.appendChild(card);
    }

    this.starterModal.classList.add('active');
  }

  openPanel(eyebrow, title, panelKey) {
    this.eyebrow.textContent = eyebrow;
    this.title.textContent = title;
    this.body.innerHTML = '';
    this.activePanel = panelKey;
    this.modal.classList.add('active');
  }

  openParty() {
    this.openPanel('TRAINER TEAM', `Party (${this.game.state.party.length}/6) & Storage Box`, 'party');
    const st = this.game.state;

    const pLabel = document.createElement('div');
    pLabel.className = 'section-label';
    pLabel.textContent = 'Active Party';
    this.body.appendChild(pLabel);

    if (st.party.length === 0) {
      this.body.innerHTML += `<p style="color:#9aa7c2;font-size:14px;">You don't have any creatures yet! Talk to Prof. Copper in Mitisvale Lab.</p>`;
      return;
    }

    const pGrid = document.createElement('div');
    pGrid.className = 'grid-2';

    st.party.forEach((mon, idx) => {
      const sp = SPECIES[mon.speciesId];
      const box = document.createElement('div');
      box.className = `card-box${idx === 0 ? ' lead' : ''}`;
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      drawSpriteToCanvas(c, mon.speciesId, false);
      box.appendChild(c);

      const pct = Math.max(0, Math.min(100, (mon.hp / mon.maxHp) * 100));
      const typesHtml = sp.types
        .map((t) => `<span class="type-badge" style="background:${TYPE_COLORS[t]}">${t}</span>`)
        .join(' ');

      const info = document.createElement('div');
      info.className = 'card-info';
      info.innerHTML = `
        <div class="card-title-row">
          <strong>${mon.nickname} ${idx === 0 ? '★' : ''}</strong>
          <span style="color:#f7c57c;font-weight:800;font-size:12px;">Lv. ${mon.level}</span>
        </div>
        <div style="margin-bottom:6px;">${typesHtml} ${mon.status ? `<span class="status-tag status-${mon.status}">${mon.status}</span>` : ''}</div>
        <div class="hp-bar-wrap" style="height:8px;"><div class="hp-bar-fill ${pct <= 22 ? 'low' : pct <= 50 ? 'mid' : ''}" style="width:${pct}%"></div></div>
        <div style="font-size:11px;color:#9aa7c2;margin-top:4px;">HP ${mon.hp}/${mon.maxHp} · ATK ${mon.atk} · DEF ${mon.def} · SPE ${mon.spe}</div>
      `;

      const acts = document.createElement('div');
      acts.className = 'card-actions';
      if (idx > 0) {
        const btnLead = document.createElement('button');
        btnLead.className = 'btn btn-secondary btn-sm';
        btnLead.textContent = 'Set Lead';
        btnLead.addEventListener('click', () => {
          sound.click();
          const [picked] = st.party.splice(idx, 1);
          st.party.unshift(picked);
          this.game.updateOverworldHUD();
          this.openParty();
        });
        acts.appendChild(btnLead);
      }
      if (st.party.length > 1) {
        const btnBox = document.createElement('button');
        btnBox.className = 'btn btn-secondary btn-sm';
        btnBox.textContent = 'Move to Box';
        btnBox.addEventListener('click', () => {
          sound.click();
          const [removed] = st.party.splice(idx, 1);
          st.box.push(removed);
          this.game.updateOverworldHUD();
          this.openParty();
        });
        acts.appendChild(btnBox);
      }
      info.appendChild(acts);
      box.appendChild(info);
      pGrid.appendChild(box);
    });
    this.body.appendChild(pGrid);

    // Storage Box Section
    if (st.box.length > 0) {
      const bLabel = document.createElement('div');
      bLabel.className = 'section-label';
      bLabel.textContent = `Storage Box (${st.box.length})`;
      this.body.appendChild(bLabel);

      const bGrid = document.createElement('div');
      bGrid.className = 'grid-2';
      st.box.forEach((mon, idx) => {
        const box = document.createElement('div');
        box.className = 'card-box';
        const c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        drawSpriteToCanvas(c, mon.speciesId, false);
        box.appendChild(c);

        const info = document.createElement('div');
        info.className = 'card-info';
        info.innerHTML = `
          <div class="card-title-row">
            <strong>${mon.nickname}</strong>
            <span style="color:#f7c57c;font-size:12px;font-weight:800;">Lv. ${mon.level}</span>
          </div>
          <div style="font-size:11px;color:#9aa7c2;">HP ${mon.hp}/${mon.maxHp}</div>
        `;
        const btnAdd = document.createElement('button');
        btnAdd.className = 'btn btn-primary btn-sm';
        btnAdd.style.marginTop = '6px';
        btnAdd.disabled = st.party.length >= 6;
        btnAdd.textContent = st.party.length >= 6 ? 'Party Full' : 'Add to Party';
        btnAdd.addEventListener('click', () => {
          sound.click();
          const [m] = st.box.splice(idx, 1);
          st.party.push(m);
          this.game.updateOverworldHUD();
          this.openParty();
        });
        info.appendChild(btnAdd);
        box.appendChild(info);
        bGrid.appendChild(box);
      });
      this.body.appendChild(bGrid);
    }
  }

  openBag() {
    this.openPanel('INVENTORY', `Trainer Bag · ◈ ${this.game.state.coins} Coins`, 'bag');
    const bag = this.game.state.bag;
    const entries = Object.entries(bag).filter(([, q]) => q > 0);
    if (entries.length === 0) {
      this.body.innerHTML = `<p style="color:#9aa7c2;font-size:14px;">Your bag is empty. Visit Mitisvale Mart or Silvanburg Outfitter to restock!</p>`;
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'grid-2';

    for (const [id, qty] of entries) {
      const item = ITEMS[id];
      if (!item) continue;
      const box = document.createElement('div');
      box.className = 'card-box';
      const info = document.createElement('div');
      info.className = 'card-info';
      info.innerHTML = `
        <div class="card-title-row">
          <strong style="color:${item.color}">${item.name}</strong>
          <span style="font-weight:800;">×${qty}</span>
        </div>
        <div style="font-size:12px;color:#9aa7c2;">${item.desc}</div>
      `;

      if (item.category === 'heal' || item.category === 'revive' || item.category === 'cure') {
        const acts = document.createElement('div');
        acts.className = 'card-actions';
        this.game.state.party.forEach((mon) => {
          const valid = (item.category === 'heal' && mon.hp > 0 && mon.hp < mon.maxHp)
            || (item.category === 'revive' && mon.hp <= 0)
            || (item.category === 'cure' && Boolean(mon.status));
          if (!valid) return;
          const btn = document.createElement('button');
          btn.className = 'btn btn-secondary btn-sm';
          btn.textContent = `Use on ${mon.nickname}`;
          btn.addEventListener('click', () => {
            sound.heal();
            bag[id] -= 1;
            if (item.category === 'heal') mon.hp = Math.min(mon.maxHp, mon.hp + item.healAmount);
            if (item.category === 'revive') mon.hp = Math.max(1, Math.floor(mon.maxHp / 2));
            if (item.category === 'cure') mon.status = null;
            this.game.showToast(`Used ${item.name} on ${mon.nickname}!`);
            this.game.updateOverworldHUD();
            this.openBag();
          });
          acts.appendChild(btn);
        });
        if (acts.children.length > 0) info.appendChild(acts);
      }

      box.appendChild(info);
      grid.appendChild(box);
    }
    this.body.appendChild(grid);
  }

  openShop(shopName = 'Mitisvale Item Mart') {
    this.openPanel('BRONZE OUTFITTER', `${shopName} · ◈ ${this.game.state.coins} Coins`, 'shop');
    const grid = document.createElement('div');
    grid.className = 'grid-2';

    for (const id of SHOP_STOCK) {
      const item = ITEMS[id];
      const owned = this.game.state.bag[id] || 0;
      const box = document.createElement('div');
      box.className = 'card-box';
      const info = document.createElement('div');
      info.className = 'card-info';
      info.innerHTML = `
        <div class="card-title-row">
          <strong style="color:${item.color}">${item.name}</strong>
          <span style="color:#f4c94e;font-weight:800;">◈ ${item.price}</span>
        </div>
        <div style="font-size:12px;color:#9aa7c2;margin-bottom:8px;">${item.desc} <span style="color:#fff;">(Owned: ${owned})</span></div>
      `;
      const btn = document.createElement('button');
      btn.className = 'btn btn-accent btn-sm';
      btn.textContent = `Buy ×1 (◈ ${item.price})`;
      btn.disabled = this.game.state.coins < item.price;
      btn.addEventListener('click', () => {
        if (this.game.state.coins < item.price) return;
        sound.click();
        this.game.state.coins -= item.price;
        this.game.state.bag[id] = (this.game.state.bag[id] || 0) + 1;
        this.game.saveGame(true);
        this.game.updateOverworldHUD();
        this.game.showToast(`Purchased ${item.name}!`);
        this.openShop(shopName);
      });
      info.appendChild(btn);
      box.appendChild(info);
      grid.appendChild(box);
    }
    this.body.appendChild(grid);
  }

  openDex() {
    const dex = this.game.state.dex;
    const caught = Object.values(dex).filter((v) => v === 'caught').length;
    const seen = Object.keys(dex).length;
    this.openPanel('CREATURE ENCYCLOPEDIA', `Bronze Dex · ${caught} Caught / ${seen} Seen / ${SPECIES_LIST.length} Total`, 'dex');

    const grid = document.createElement('div');
    grid.className = 'grid-3';

    for (const sp of SPECIES_LIST) {
      const status = dex[sp.id]; // undefined | 'seen' | 'caught'
      const card = document.createElement('div');
      card.className = `dex-card${!status ? ' unseen' : ''}`;

      const c = document.createElement('canvas');
      c.width = 72; c.height = 72;
      drawSpriteToCanvas(c, sp.id, false, !status);
      card.appendChild(c);

      const typesHtml = status
        ? sp.types.map((t) => `<span class="type-badge" style="background:${TYPE_COLORS[t]}">${t}</span>`).join(' ')
        : '';

      const meta = document.createElement('div');
      meta.innerHTML = `
        <div style="font-size:11px;color:#9aa7c2;font-weight:800;">#${String(sp.num).padStart(3, '0')} ${status === 'caught' ? '★ CAUGHT' : status === 'seen' ? '• SEEN' : ''}</div>
        <div style="font-weight:800;font-size:15px;margin:2px 0 5px;">${status ? sp.name : '???'}</div>
        <div style="margin-bottom:6px;">${typesHtml}</div>
        <div style="font-size:11px;color:#9aa7c2;line-height:1.35;">${status ? sp.desc : 'Explore tall grass and challenge trainers to discover this creature.'}</div>
      `;
      card.appendChild(meta);
      grid.appendChild(card);
    }
    this.body.appendChild(grid);
  }

  openTrainerCard() {
    const st = this.game.state;
    const caught = Object.values(st.dex).filter((v) => v === 'caught').length;
    const seen = Object.keys(st.dex).length;
    const wins = Object.keys(st.defeatedTrainers || {}).length;
    const rank = st.badges > 0 ? 'Bronze Sanctum Champion' : st.starterId ? 'Frontier Explorer' : 'New Adventurer';
    const mins = Math.floor((st.playSeconds || 0) / 60);
    const secs = Math.floor((st.playSeconds || 0) % 60);
    const timeStr = `${mins}m ${String(secs).padStart(2, '0')}s`;

    this.openPanel('BRONZE FRONTIER LICENSE', 'Trainer Card & Badge Case', 'card');
    this.body.innerHTML = `
      <div class="trainer-card-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <div style="font-size:11px;color:#f7c57c;font-weight:800;letter-spacing:0.14em;">OFFICIAL TRAINER ID</div>
            <div style="font-size:22px;font-weight:900;">Explorer · <span style="color:#f7c57c;">${rank}</span></div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:12px;color:#9aa7c2;">Playtime: <strong style="color:#fff;">${timeStr}</strong></div>
            <div style="font-size:14px;color:#f4c94e;font-weight:800;">◈ ${st.coins} Bronze Coins</div>
          </div>
        </div>
        <div class="grid-3">
          <div class="dex-card"><div style="font-size:22px;font-weight:900;color:#48d67f;">${caught} / 18</div><div style="font-size:12px;color:#9aa7c2;">Species Caught</div></div>
          <div class="dex-card"><div style="font-size:22px;font-weight:900;color:#46a8ff;">${seen} / 18</div><div style="font-size:12px;color:#9aa7c2;">Species Seen</div></div>
          <div class="dex-card"><div style="font-size:22px;font-weight:900;color:#f7c57c;">${wins}</div><div style="font-size:12px;color:#9aa7c2;">Trainers Defeated</div></div>
        </div>
        <div>
          <div class="section-label" style="margin-top:0;">Gym Badge Case</div>
          <div class="badge-case">
            <div class="badge-medal ${st.badges > 0 ? 'earned' : ''}">⬡</div>
            <div>
              <div style="font-weight:800;font-size:15px;">Bronze Emblem Badge ${st.badges > 0 ? '✓ EARNED' : '(Locked)'}</div>
              <div style="font-size:12px;color:#9aa7c2;">Awarded by Gym Leader Aurelia inside the Silvanburg Bronze Sanctum Gym.</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  openHelp() {
    this.openPanel('ADVENTURER GUIDE', 'Controls & Episode-1 Journey', 'help');
    this.body.innerHTML = `
      <div style="display:grid;gap:14px;font-size:14px;line-height:1.55;color:#d8e1f2;">
        <div class="card-box" style="display:block;">
          <div class="section-label" style="margin-top:0;">Controls</div>
          <p><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or <kbd>Arrow Keys</kbd> — Walk around 3D towns, routes & interiors</p>
          <p><kbd>Shift</kbd> — Sprint (unlocked after talking to Mom downstairs!)</p>
          <p><kbd>Space</kbd> / <kbd>E</kbd> — Talk, inspect starter capsules, heal, shop, open crates</p>
          <p><kbd>Mouse Drag</kbd> or <kbd>Q</kbd> / <kbd>R</kbd> — Orbit 3D camera · <kbd>Scroll</kbd> — Zoom</p>
          <p><kbd>P</kbd> Creatures · <kbd>B</kbd> Bag · <kbd>X</kbd> Dex · <kbd>C</kbd> Trainer Card · <kbd>V</kbd> Save · <kbd>M</kbd> Audio</p>
        </div>
        <div class="card-box" style="display:block;">
          <div class="section-label" style="margin-top:0;">Episode-1 Journey</div>
          <p><strong>1. Mitisvale Home:</strong> Go downstairs from your bedroom and talk to Mom for your Sprint Boots, then step out the glowing green door mat.</p>
          <p><strong>2. Prof. Copper's Research Lab:</strong> Enter the teal-roofed lab in NW Mitisvale, inspect the 3D capsule table to pick your partner, and battle Rival Kael!</p>
          <p><strong>3. Sunbrick Trail & Whisperwood Grove:</strong> Catch wild creatures in swaying tall grass, heal inside Aether Centers or at Whisperwood's Spring Crystal, and level up.</p>
          <p><strong>4. Silvanburg Bronze Sanctum Gym:</strong> Step inside the grand temple, activate both glowing Bronze Conduit tiles to drop the energy gate, and defeat Gym Leader Aurelia!</p>
        </div>
      </div>
    `;
  }
}
