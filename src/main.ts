import './style.css';
import { SoundFX } from './game/audio';
import { ControlsManager } from './game/controls';
import { GameEngine } from './game/engine';
import { ModelRegistry } from './game/modelLoader';
import { fetchLanRooms, getDefaultServerUrl, MultiplayerClient } from './game/network';
import { ROOM_TIERS, SaveManager, UPGRADE_COSTS } from './game/progression';
import { SHOP_ITEMS } from './game/shop';
import {
  AccessoryKind,
  AuraStyle,
  CameraMode,
  CharacterUpgrades,
  HudState,
  OutfitStyle,
  PopupEvent,
  QualityPreset,
  RentalDuration,
  ShowcasePose,
  SpeechBubbleEvent
} from './game/types';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const loadingScreen = $('loading-screen');
const loadFill = $('load-fill');
const loadText = $('load-text');
const whiteTeleport = $('white-teleport');
const popupLayer = $('popup-layer');
const bubbleLayer = $('bubble-layer');

const introOverlay = $('intro-overlay');
const introSubtitle = $('intro-subtitle');
const introProgressFill = $('intro-progress-fill');
const btnIntroVoice = $('btn-intro-voice');
const btnIntroPause = $('btn-intro-pause');
const btnIntroSkip = $('btn-intro-skip');

const profileMiniBox = $('profile-mini-box');
const miniAvatar = $('mini-avatar');
const miniName = $('mini-name');
const miniMeta = $('mini-meta');
const miniKizil = $('mini-kizil');

const hudEl = $('hud');
const menuOverlay = $('menu-overlay');
const showcaseStage = $('showcase-stage');
const shopModal = $('shop-modal');
const profileModal = $('profile-modal');
const endModal = $('end-modal');

const p1NameEl = $('hud-p1-name');
const p2NameEl = $('hud-p2-name');
const hudStr = $('hud-str');
const p1ArmorFill = $('p1-armor-fill');
const p1ArmorText = $('p1-armor-text');
const p1HpFill = $('p1-hp-fill');
const p1HpText = $('p1-hp-text');
const p2ArmorFill = $('p2-armor-fill');
const p2ArmorText = $('p2-armor-text');
const p2HpFill = $('p2-hp-fill');
const p2HpText = $('p2-hp-text');

const hudRoomBadge = $('hud-room-badge');
const hudPing = $('hud-ping');
const hudMedCnt = $('hud-med-cnt');
const btnCamCycle = $('btn-cam-cycle');
const btnMedkitHud = $('btn-medkit-hud');
const btnMuteHud = $('btn-mute-hud');
const btnLeaveHud = $('btn-leave-hud');

const inspectBox = $('inspect-box');
const inspectName = $('inspect-name');
const inspectMeta = $('inspect-meta');
const heldStrip = $('held-strip');
const heldTitle = $('held-title');
const heldHp = $('held-hp');
const chargeFill = $('charge-fill');
const doorCallout = $('door-callout');
const centerBanner = $('center-banner');
const bannerCd = $('banner-cd');
const bannerTitle = $('banner-title');
const bannerSub = $('banner-sub');

const roleMale = $('role-male');
const roleFemale = $('role-female');
const btnOpenShop = $('btn-open-shop');
const tabTower = $('tab-tower');
const tabWardrobe = $('tab-wardrobe');
const tabOnline = $('tab-online');
const panelTower = $('panel-tower');
const panelWardrobe = $('panel-wardrobe');
const panelOnline = $('panel-online');
const roomCards = $('room-cards');
const btnStartRoom1 = $('btn-start-room1');
const btnContinueBest = $('btn-continue-best');

const outfitChips = $('outfit-chips');
const accChips = $('acc-chips');
const auraChips = $('aura-chips');
const upgradeList = $('upgrade-list');
const upgradeFeedback = $('upgrade-feedback');
const btnReplayIntro = $('btn-replay-intro');

const netName = $<HTMLInputElement>('net-name');
const netUrl = $<HTMLInputElement>('net-url');
const roomCodeIn = $<HTMLInputElement>('room-code-in');
const btnScanLan = $('btn-scan-lan');
const lanRoomsList = $('lan-rooms-list');
const btnCreateRoom = $('btn-create-room');
const btnJoinRoom = $('btn-join-room');
const lobbyActions = $('lobby-actions');
const waitingBox = $('waiting-box');
const waitingCode = $('waiting-code');
const btnCancelRoom = $('btn-cancel-room');
const onlineStatus = $('online-status');

const btnThermal = $('btn-thermal');
const btnTouchOpt = $('btn-touch-opt');
const btnMuteMenu = $('btn-mute-menu');

const shopKizil = $('shop-kizil');
const shopDurations = $('shop-durations');
const shopList = $('shop-list');
const shopFeedback = $('shop-feedback');
const btnCloseShop = $('btn-close-shop');

const profNameInput = $<HTMLInputElement>('prof-name-input');
const profStats = $('prof-stats');
const profRentals = $('prof-rentals');
const btnCloseProfile = $('btn-close-profile');
const btnSaveProf = $('btn-save-prof');

const endTitle = $('end-title');
const endSub = $('end-sub');
const mkKicker = $('mk-kicker');
const mkP1Name = $('mk-p1-name');
const mkP1Hp = $('mk-p1-hp');
const mkP2Name = $('mk-p2-name');
const mkP2Hp = $('mk-p2-hp');
const sbDmgP1 = $('sb-dmg-p1');
const sbDmgP2 = $('sb-dmg-p2');
const sbHitsP1 = $('sb-hits-p1');
const sbHitsP2 = $('sb-hits-p2');
const sbMaxHit = $('sb-max-hit');
const sbPropsBroken = $('sb-props-broken');
const sbKizil = $('sb-kizil');
const btnRetry = $('btn-retry');
const btnEndMenu = $('btn-end-menu');

const CAM_LABELS: Record<CameraMode, string> = {
  shoulder: '📷 Omuz',
  fps: '📷 1. Şahıs',
  side: '📷 Kenar',
  corner: '📷 Köşe'
};

const QUALITY_CYCLE: QualityPreset[] = ['cool', 'balanced', 'ultra'];
const QUALITY_LABELS: Record<QualityPreset, string> = {
  cool: '❄️ Isınma Koruma: Serin (40 FPS)',
  balanced: '⚡ Grafik: Dengeli (50 FPS)',
  ultra: '✨ Grafik: Ultra 3D (60 FPS)'
};

const saveMgr = new SaveManager();
const models = new ModelRegistry();
const sfx = new SoundFX();
const net = new MultiplayerClient();

const dummyCanvas = document.createElement('canvas');
const controls = new ControlsManager(dummyCanvas, () => sfx.unlock());
controls.attachTouchDom({
  touchLayer: $('touch-layer'),
  joyZone: $('joy-zone'),
  joyKnob: $('joy-knob'),
  btnThrow: $('t-throw'),
  btnGrab: $('t-grab'),
  btnKick: $('t-kick'),
  btnDash: $('t-dash'),
  btnJump: $('t-jump'),
  btnHeal: $('t-heal')
});

let selectedDuration: RentalDuration = 1;
let touchOverride: boolean | null = null;
let endShown = false;
let introVoiceOn = true;

const spawnPopup = (p: PopupEvent) => {
  const el = document.createElement('div');
  el.className = 'dmg-popup';
  el.textContent = p.text;
  el.style.left = `${p.screenX}px`;
  el.style.top = `${p.screenY}px`;
  el.style.color = p.color;
  el.style.fontSize = `${Math.round(20 * p.scale)}px`;
  popupLayer.appendChild(el);
  window.setTimeout(() => el.remove(), 920);
};

const spawnBubble = (b: SpeechBubbleEvent) => {
  const el = document.createElement('div');
  el.className = 'speech-bubble';
  el.textContent = b.text;
  el.style.left = `${b.screenX}px`;
  el.style.top = `${b.screenY}px`;
  bubbleLayer.appendChild(el);
  window.setTimeout(() => el.remove(), 2400);
};

function renderWardrobeAndUpgrades() {
  const d = saveMgr.data;
  outfitChips.querySelectorAll('.w-chip').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-outfit') === d.customization.outfitStyle);
  });
  accChips.querySelectorAll('.w-chip').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-acc') === d.customization.accessory);
  });
  auraChips.querySelectorAll('.w-chip').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-aura') === d.customization.aura);
  });

  const defs: { key: keyof CharacterUpgrades; title: string; desc: string }[] = [
    { key: 'strength', title: '💪 Kaldırma Gücü', desc: 'Ağır eşyaları daha erken aç' },
    { key: 'armor', title: '🛡️ Kalıcı Zırh (+15)', desc: 'Maça ekstra zırhla başla' },
    { key: 'speed', title: '⚡ Çeviklik (+%7 Hız)', desc: 'Daha hızlı kaç ve yaklaş' }
  ];

  upgradeList.innerHTML = '';
  for (const def of defs) {
    const lv = d.upgrades[def.key];
    const row = document.createElement('div');
    row.className = 'upg-row';
    const left = document.createElement('div');
    left.innerHTML = `<strong>${def.title} (Sv.${lv}/3)</strong><br><small>${def.desc}</small>`;
    const btn = document.createElement('button');
    btn.className = 'upg-btn';
    btn.type = 'button';
    if (lv >= 3) {
      btn.textContent = 'MAX';
      btn.disabled = true;
    } else {
      const cost = UPGRADE_COSTS[lv];
      btn.textContent = `Geliştir: ${cost} 🔴`;
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        const res = saveMgr.upgradeStat(def.key);
        upgradeFeedback.textContent = res.msg;
        if (res.ok) sfx.playShopBuy();
        renderMiniProfileAndTower();
        renderWardrobeAndUpgrades();
      });
    }
    row.append(left, btn);
    upgradeList.appendChild(row);
  }
}

function renderMiniProfileAndTower() {
  saveMgr.pruneExpiredRentals();
  const d = saveMgr.data;
  miniAvatar.textContent = d.gender === 'male' ? '👨' : '👩';
  miniName.textContent = d.name;
  const strLv = saveMgr.getPlayerStrengthLevel(d.bestRoom);
  miniMeta.textContent = `Oda ${d.bestRoom}/7 • Güç Lv.${strLv}`;
  miniKizil.textContent = String(d.kizil);
  netName.value = d.name;

  roleMale.classList.toggle('active', d.gender === 'male');
  roleFemale.classList.toggle('active', d.gender === 'female');
  btnContinueBest.textContent = `${d.bestRoom}. ODADAN DEVAM ET`;

  roomCards.innerHTML = '';
  for (const t of ROOM_TIERS) {
    const card = document.createElement('div');
    const unlocked = t.roomNumber <= d.bestRoom;
    card.className = `room-card ${unlocked ? 'unlocked' : ''} ${t.roomNumber === 7 ? 'boss' : ''}`;
    card.innerHTML = `<strong>${t.roomNumber}. ${t.roomTitle}</strong><span>${t.tierName} • ${t.enemyHp}+${t.enemyArmor}</span>`;
    roomCards.appendChild(card);
  }
}

function renderShop() {
  saveMgr.pruneExpiredRentals();
  shopKizil.textContent = String(saveMgr.data.kizil);
  shopList.innerHTML = '';

  for (const item of SHOP_ITEMS) {
    const active = saveMgr.isItemActive(item.id);
    const rem = saveMgr.getRemainingLabel(item.id);
    const price = item.prices[selectedDuration];
    const isEquipped = item.weaponKind && saveMgr.data.equippedWeapon === item.weaponKind;

    const row = document.createElement('div');
    row.className = 'shop-row';

    const info = document.createElement('div');
    info.innerHTML = `<strong>${item.name} ${active ? `(${rem})` : ''}</strong><small>${item.description}</small>`;

    const act = document.createElement('div');
    act.className = 'shop-act';

    const buyBtn = document.createElement('button');
    buyBtn.className = 'buy-btn';
    buyBtn.type = 'button';
    buyBtn.textContent = `${selectedDuration} Gün: ${price} 🔴`;
    buyBtn.addEventListener('click', () => {
      sfx.playUiClick();
      const res = saveMgr.rentItem(item.id, selectedDuration);
      shopFeedback.textContent = res.msg;
      if (res.ok) sfx.playShopBuy();
      renderShop();
      renderMiniProfileAndTower();
    });
    act.appendChild(buyBtn);

    if (item.weaponKind && active) {
      const eq = document.createElement('button');
      eq.className = 'equip-btn';
      eq.type = 'button';
      eq.textContent = isEquipped ? '✓ Kuşanıldı' : 'Kuşan';
      eq.addEventListener('click', () => {
        sfx.playUiClick();
        saveMgr.equipWeapon(isEquipped ? 'none' : item.weaponKind!);
        renderShop();
      });
      act.appendChild(eq);
    }

    row.append(info, act);
    shopList.appendChild(row);
  }
}

async function boot() {
  await models.loadAll((pct, label) => {
    loadFill.style.width = `${pct}%`;
    loadText.textContent = `3D Model yükleniyor (${label})... %${pct}`;
  });

  loadingScreen.classList.add('hidden');
  netUrl.value = getDefaultServerUrl();
  renderMiniProfileAndTower();
  renderWardrobeAndUpgrades();

  const engine = new GameEngine($('canvas-wrap'), models, saveMgr, sfx, controls, net, {
    onPopup: spawnPopup,
    onBubble: spawnBubble,
    onWhiteFlash: (alpha) => {
      whiteTeleport.style.opacity = String(alpha);
    },
    onIntroFrame: (frame) => {
      introSubtitle.textContent = frame.subtitle;
      introProgressFill.style.width = `${Math.round(frame.progress * 100)}%`;
    },
    onHud: (hud: HudState) => {
      const inIntro = hud.phase === 'intro';
      const inMenu = hud.phase === 'menu';
      introOverlay.classList.toggle('hidden', !inIntro);
      menuOverlay.classList.toggle('hidden', !inMenu);
      profileMiniBox.classList.toggle('hidden', !inMenu);
      hudEl.classList.toggle('hidden', inMenu || inIntro);

      if (inMenu || inIntro) {
        endModal.classList.add('hidden');
        endShown = false;
        return;
      }

      p1NameEl.textContent = hud.p1Name;
      p2NameEl.textContent = hud.p2Name;
      hudStr.textContent = `Güç Lv.${hud.strengthLevel}`;

      p1ArmorFill.style.width = `${Math.max(0, (hud.p1Armor / hud.p1MaxArmor) * 100)}%`;
      p1ArmorText.textContent = `ZIRH ${Math.ceil(hud.p1Armor)}`;
      p1HpFill.style.width = `${Math.max(0, (hud.p1Hp / hud.p1MaxHp) * 100)}%`;
      p1HpText.textContent = `CAN ${Math.ceil(hud.p1Hp)}`;

      p2ArmorFill.style.width = `${Math.max(0, (hud.p2Armor / hud.p2MaxArmor) * 100)}%`;
      p2ArmorText.textContent = `ZIRH ${Math.ceil(hud.p2Armor)}`;
      p2HpFill.style.width = `${Math.max(0, (hud.p2Hp / hud.p2MaxHp) * 100)}%`;
      p2HpText.textContent = `CAN ${Math.ceil(hud.p2Hp)}`;

      hudRoomBadge.textContent = `ODA ${hud.roomNumber}/${hud.totalRooms} • ${hud.tierName.toUpperCase()}`;
      hudMedCnt.textContent = String(hud.medkitsLeft);
      btnCamCycle.textContent = CAM_LABELS[hud.cameraMode];

      if (hud.mode === 'tower') hudPing.classList.add('hidden');
      else {
        hudPing.classList.remove('hidden');
        hudPing.textContent = `${hud.pingMs || '--'} ms`;
      }

      if (hud.inspectProp) {
        inspectBox.classList.remove('hidden');
        inspectBox.classList.toggle('locked', hud.inspectProp.locked);
        inspectName.textContent = hud.inspectProp.name;
        inspectMeta.textContent = hud.inspectProp.locked
          ? `🔒 KİLİTLİ (Güç Lv.${hud.inspectProp.requiredStrength} Gerekli) • Can: ${hud.inspectProp.hp}/${hud.inspectProp.maxHp}`
          : `[E] AL • Can: ${hud.inspectProp.hp}/${hud.inspectProp.maxHp} • Hasar: ${hud.inspectProp.damage}`;
      } else {
        inspectBox.classList.add('hidden');
      }

      if (hud.heldPropName) {
        heldStrip.classList.remove('hidden');
        heldTitle.textContent = hud.heldPropName;
        heldHp.textContent = `Eşya Canı: ${hud.heldPropHp}/${hud.heldPropMaxHp} • ${hud.heldPropDamage} Hasar`;
        chargeFill.style.width = `${Math.round(hud.chargeRatio * 100)}%`;
      } else {
        heldStrip.classList.add('hidden');
      }

      doorCallout.classList.toggle('hidden', !hud.doorUnlocked);

      const showBanner = Boolean(hud.countdownText || hud.bannerTitle) && hud.phase !== 'match_end';
      centerBanner.classList.toggle('hidden', !showBanner);
      bannerCd.textContent = hud.countdownText;
      bannerTitle.textContent = hud.bannerTitle;
      bannerSub.textContent = hud.bannerSub;

      if (hud.phase === 'match_end' && !endShown) {
        endShown = true;
        const localSlot = hud.mode === 'guest' ? 2 : 1;
        const won = hud.winnerSlot === localSlot;
        mkKicker.textContent = won ? `ODA ${hud.roomNumber}/${hud.totalRooms} • ZAFER` : `ODA ${hud.roomNumber}/${hud.totalRooms} • NAKAVT`;
        endTitle.textContent = won ? 'NAKAVT • ZAFER!' : 'YERE SERİLDİN!';
        endSub.textContent = hud.bannerSub;
        mkP1Name.textContent = hud.p1Name;
        mkP1Hp.textContent = `${Math.ceil(hud.p1Hp)} CAN • ${Math.ceil(hud.p1Armor)} ZIRH`;
        mkP2Name.textContent = hud.p2Name;
        mkP2Hp.textContent = `${Math.ceil(hud.p2Hp)} CAN • ${Math.ceil(hud.p2Armor)} ZIRH`;
        sbDmgP1.textContent = String(hud.scoreboard.p1Damage);
        sbDmgP2.textContent = String(hud.scoreboard.p2Damage);
        sbHitsP1.textContent = String(hud.scoreboard.p1Hits);
        sbHitsP2.textContent = String(hud.scoreboard.p2Hits);
        sbMaxHit.textContent = String(hud.scoreboard.maxSingleHit);
        sbPropsBroken.textContent = `${hud.scoreboard.propsBroken} Eşya`;
        sbKizil.textContent = `+${hud.scoreboard.kizilEarned} KIZIL`;
        endModal.classList.remove('hidden');
        renderMiniProfileAndTower();
      }
    }
  });

  btnThermal.textContent = QUALITY_LABELS[engine.quality];

  // Play Intro Greeting Video on first launch!
  if (!saveMgr.data.seenIntro) {
    engine.startIntro();
  } else {
    engine.returnToMenu();
  }

  // Intro Video Controls
  btnIntroSkip.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    engine.skipIntro();
  });
  btnIntroPause.addEventListener('click', () => {
    const next = !engine.isIntroPaused();
    engine.setIntroPaused(next);
    btnIntroPause.textContent = next ? '▶ Devam' : '⏸ Duraklat';
  });
  btnIntroVoice.addEventListener('click', () => {
    introVoiceOn = !introVoiceOn;
    engine.setIntroVoice(introVoiceOn);
    btnIntroVoice.textContent = introVoiceOn ? '🔊 Sesli Anlatım' : '🔇 Anlatım Kapalı';
  });
  btnReplayIntro.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    engine.startIntro();
  });

  // Left Showcase 360° Drag Spin & Pose Bar
  let spinDragging = false;
  let lastSpinX = 0;
  showcaseStage.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    spinDragging = true;
    lastSpinX = e.clientX;
  });
  window.addEventListener('pointermove', (e) => {
    if (!spinDragging) return;
    const dx = e.clientX - lastSpinX;
    lastSpinX = e.clientX;
    engine.addShowcaseYaw(dx * 0.014);
  });
  window.addEventListener('pointerup', () => {
    spinDragging = false;
  });

  showcaseStage.querySelectorAll('.pose-btn[data-pose]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      showcaseStage.querySelectorAll('.pose-btn[data-pose]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      engine.setShowcasePose((b.getAttribute('data-pose') as ShowcasePose) || 'idle');
    });
  });

  // Role & Wardrobe Customization
  roleMale.addEventListener('click', () => {
    sfx.playUiClick();
    saveMgr.setGender('male');
    engine.refreshShowcaseCharacter();
    renderMiniProfileAndTower();
  });
  roleFemale.addEventListener('click', () => {
    sfx.playUiClick();
    saveMgr.setGender('female');
    engine.refreshShowcaseCharacter();
    renderMiniProfileAndTower();
  });

  outfitChips.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      saveMgr.setCustomization({ outfitStyle: b.getAttribute('data-outfit') as OutfitStyle });
      engine.refreshShowcaseCharacter();
      renderWardrobeAndUpgrades();
    });
  });
  accChips.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      saveMgr.setCustomization({ accessory: b.getAttribute('data-acc') as AccessoryKind });
      engine.refreshShowcaseCharacter();
      renderWardrobeAndUpgrades();
    });
  });
  auraChips.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      saveMgr.setCustomization({ aura: b.getAttribute('data-aura') as AuraStyle });
      engine.refreshShowcaseCharacter();
      renderWardrobeAndUpgrades();
    });
  });

  // Menu Tabs
  const switchTab = (which: 'tower' | 'wardrobe' | 'online') => {
    sfx.playUiClick();
    tabTower.classList.toggle('active', which === 'tower');
    tabWardrobe.classList.toggle('active', which === 'wardrobe');
    tabOnline.classList.toggle('active', which === 'online');
    panelTower.classList.toggle('hidden', which !== 'tower');
    panelWardrobe.classList.toggle('hidden', which !== 'wardrobe');
    panelOnline.classList.toggle('hidden', which !== 'online');
  };
  tabTower.addEventListener('click', () => switchTab('tower'));
  tabWardrobe.addEventListener('click', () => switchTab('wardrobe'));
  tabOnline.addEventListener('click', () => switchTab('online'));

  btnStartRoom1.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    endShown = false;
    endModal.classList.add('hidden');
    engine.startTowerRun(1);
  });

  btnContinueBest.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    endShown = false;
    endModal.classList.add('hidden');
    engine.startTowerRun(saveMgr.data.bestRoom);
  });

  // Shop & Profile Modals
  btnOpenShop.addEventListener('click', () => {
    sfx.playUiClick();
    shopFeedback.textContent = '';
    renderShop();
    shopModal.classList.remove('hidden');
  });
  btnCloseShop.addEventListener('click', () => shopModal.classList.add('hidden'));
  shopDurations.querySelectorAll('.dur-btn').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      shopDurations.querySelectorAll('.dur-btn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      selectedDuration = Number(b.getAttribute('data-days')) as RentalDuration;
      renderShop();
    });
  });

  profileMiniBox.addEventListener('click', () => {
    sfx.playUiClick();
    const d = saveMgr.data;
    profNameInput.value = d.name;
    profStats.innerHTML = `En Yüksek Oda: <b>${d.bestRoom}/7</b> • Galibiyet: <b>${d.totalWins}</b> • Kızıl: <b>${d.kizil}</b>`;
    const activeRows = SHOP_ITEMS.filter((it) => saveMgr.isItemActive(it.id)).map(
      (it) => `<div>• <b>${it.name}</b> — ${saveMgr.getRemainingLabel(it.id)}</div>`
    );
    profRentals.innerHTML = activeRows.length ? activeRows.join('') : 'Aktif süreli ürün yok.';
    profileModal.classList.remove('hidden');
  });
  btnCloseProfile.addEventListener('click', () => profileModal.classList.add('hidden'));
  btnSaveProf.addEventListener('click', () => {
    saveMgr.data.name = profNameInput.value.trim() || 'Kavgacı';
    saveMgr.save();
    renderMiniProfileAndTower();
    profileModal.classList.add('hidden');
  });

  // Thermal, Touch & Audio Toggles
  btnThermal.addEventListener('click', () => {
    sfx.playUiClick();
    const next = QUALITY_CYCLE[(QUALITY_CYCLE.indexOf(engine.quality) + 1) % QUALITY_CYCLE.length];
    engine.applyQuality(next);
    btnThermal.textContent = QUALITY_LABELS[next];
  });

  btnTouchOpt.addEventListener('click', () => {
    sfx.playUiClick();
    touchOverride = touchOverride === null ? true : touchOverride === true ? false : null;
    const auto = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    controls.setTouchEnabled(touchOverride === null ? auto : touchOverride);
    btnTouchOpt.textContent =
      touchOverride === null
        ? '🎮 Dokunmatik: Oto'
        : touchOverride
        ? '🎮 Dokunmatik: Açık'
        : '🎮 Dokunmatik: Kapalı';
  });

  const toggleMute = () => {
    const m = !sfx.isMuted();
    sfx.setMuted(m);
    btnMuteMenu.textContent = m ? '🔇 Ses: Kapalı' : '🔊 Ses: Açık';
    btnMuteHud.textContent = m ? '🔇' : '🔊';
  };
  btnMuteMenu.addEventListener('click', toggleMute);
  btnMuteHud.addEventListener('click', toggleMute);

  btnCamCycle.addEventListener('click', () => {
    sfx.playUiClick();
    const mode = engine.cycleCamera();
    btnCamCycle.textContent = CAM_LABELS[mode];
  });

  btnMedkitHud.addEventListener('click', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' }));
  });

  const leaveToMenu = () => {
    sfx.playUiClick();
    if (engine.mode !== 'tower') net.leaveRoom();
    engine.returnToMenu();
    renderMiniProfileAndTower();
  };
  btnLeaveHud.addEventListener('click', leaveToMenu);
  btnEndMenu.addEventListener('click', leaveToMenu);
  btnRetry.addEventListener('click', () => {
    endShown = false;
    endModal.classList.add('hidden');
    engine.startTowerRun(saveMgr.data.bestRoom);
  });

  // Wi-Fi LAN Scan & Online 1v1
  btnScanLan.addEventListener('click', async () => {
    sfx.playUiClick();
    onlineStatus.textContent = 'Aynı Wi-Fi üzerindeki odalar taranıyor...';
    lanRoomsList.innerHTML = '';
    try {
      const openRooms = await fetchLanRooms(netUrl.value);
      if (openRooms.length === 0) {
        onlineStatus.textContent = 'Şu an açık oda yok — "ODA KUR" ile sen başlatabilirsin!';
        return;
      }
      onlineStatus.textContent = `${openRooms.length} açık oda bulundu!`;
      for (const r of openRooms) {
        const item = document.createElement('div');
        item.className = 'lan-room-item';
        item.innerHTML = `<span><b>${r.hostName}</b> (Kod: ${r.code})</span>`;
        const jbtn = document.createElement('button');
        jbtn.className = 'lan-join-mini';
        jbtn.type = 'button';
        jbtn.textContent = 'KATIL';
        jbtn.addEventListener('click', async () => {
          const pName = netName.value.trim() || saveMgr.data.name;
          await net.joinRoom(netUrl.value, r.code, pName);
        });
        item.appendChild(jbtn);
        lanRoomsList.appendChild(item);
      }
    } catch (e) {
      onlineStatus.textContent = (e as Error).message;
    }
  });

  net.callbacks.onRoomCreated = (code) => {
    lobbyActions.classList.add('hidden');
    waitingBox.classList.remove('hidden');
    waitingCode.textContent = code;
    onlineStatus.textContent = 'Oda kuruldu, arkadaşın bekleniyor...';
  };
  net.callbacks.onMatchReady = (_c, hostName, guestName) => {
    lobbyActions.classList.remove('hidden');
    waitingBox.classList.add('hidden');
    onlineStatus.textContent = '';
    engine.startOnlineMatch(net.role === 'guest' ? 'guest' : 'host', hostName, guestName);
  };
  net.callbacks.onError = (m) => {
    onlineStatus.textContent = `Hata: ${m}`;
  };
  net.callbacks.onOpponentLeft = (r) => {
    engine.returnToMenu();
    switchTab('online');
    onlineStatus.textContent = r;
  };

  btnCreateRoom.addEventListener('click', async () => {
    sfx.unlock();
    const pName = netName.value.trim() || saveMgr.data.name;
    onlineStatus.textContent = 'Sunucuya bağlanılıyor...';
    try {
      await net.createRoom(netUrl.value, pName);
    } catch (e) {
      onlineStatus.textContent = (e as Error).message;
    }
  });

  btnJoinRoom.addEventListener('click', async () => {
    sfx.unlock();
    const code = roomCodeIn.value.trim().toUpperCase();
    if (code.length < 4) {
      onlineStatus.textContent = '4 haneli oda kodu gir.';
      return;
    }
    const pName = netName.value.trim() || saveMgr.data.name;
    onlineStatus.textContent = 'Odaya bağlanılıyor...';
    try {
      await net.joinRoom(netUrl.value, code, pName);
    } catch (e) {
      onlineStatus.textContent = (e as Error).message;
    }
  });

  btnCancelRoom.addEventListener('click', () => {
    net.leaveRoom();
    waitingBox.classList.add('hidden');
    lobbyActions.classList.remove('hidden');
    onlineStatus.textContent = '';
  });
}

boot();
