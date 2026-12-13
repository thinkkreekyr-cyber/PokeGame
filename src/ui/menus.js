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

  openHelp() {
    this.openPanel('ADVENTURER GUIDE', 'Controls & Journey Roadmap', 'help');
    this.body.innerHTML = `
      <div style="display:grid;gap:14px;font-size:14px;line-height:1.55;color:#d8e1f2;">
        <div class="card-box" style="display:block;">
          <div class="section-label" style="margin-top:0;">Controls</div>
          <p><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or <kbd>Arrow Keys</kbd> — Walk around the 3D world</p>
          <p><kbd>Shift</kbd> — Hold to sprint</p>
          <p><kbd>Space</kbd> / <kbd>E</kbd> — Talk to NPCs, heal on glowing pads, open golden item crates</p>
          <p><kbd>Mouse Drag</kbd> or <kbd>Q</kbd> / <kbd>R</kbd> — Orbit 3D camera · <kbd>Scroll</kbd> — Zoom</p>
          <p><kbd>P</kbd> Party & Box · <kbd>B</kbd> Bag · <kbd>X</kbd> Bronze Dex · <kbd>V</kbd> Save · <kbd>M</kbd> Audio</p>
        </div>
        <div class="card-box" style="display:block;">
          <div class="section-label" style="margin-top:0;">World Guide</div>
          <p><strong>1. Mitisvale:</strong> Visit Prof. Copper (west teal-roofed lab) to choose your starter, heal at the crimson Aether Center (east), and buy Orbs/Potions at the Mart (southeast).</p>
          <p><strong>2. Sunbrick Trail (North):</strong> Walk through swaying tall grass to encounter wild creatures and battle Scouts & Hikers.</p>
          <p><strong>3. Whisperwood Grove (East off Sunbrick):</strong> Catch rarer Shadow, Water, Electric, and Bronze creatures, heal at the glowing Spring Crystal, and battle Rival Kael.</p>
          <p><strong>4. Silvanburg & Bronze Sanctum (Far North):</strong> Defeat the Sanctum Guardians and Gym Leader Aurelia to win the <strong>Bronze Emblem Badge</strong>!</p>
        </div>
      </div>
    `;
  }
}
