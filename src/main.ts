import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import './style.css';
import { SoundFX } from './game/audio';
import { ControlsManager } from './game/controls';
import { GameEngine, PRESET_GFX_DEFAULTS } from './game/engine';
import { ModelRegistry } from './game/modelLoader';
import { fetchLanRooms, getDefaultServerUrl, MultiplayerClient } from './game/network';
import { PERMANENT_UPGRADES, ROOM_TIERS, SaveManager } from './game/progression';
import { SHOP_ITEMS } from './game/shop';
import {
  AccessoryKind,
  AuraStyle,
  CameraMode,
  FpsCap,
  HudState,
  OutfitStyle,
  PopupEvent,
  QualityPreset,
  RentalDuration,
  ShadowQuality,
  ShowcasePose,
  SpeechBubbleEvent,
  TouchLayoutPreset
} from './game/types';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const loadingScreen = $('loading-screen');
const loadFill = $('load-fill');
const loadText = $('load-text');
const splashScreen = $('splash-screen');
const btnSplashStart = $('btn-splash-start');
const whiteTeleport = $('white-teleport');
const popupLayer = $('popup-layer');
const bubbleLayer = $('bubble-layer');

const introOverlay = $('intro-overlay');
const introSubtitle = $('intro-subtitle');
const introProgressFill = $('intro-progress-fill');
const btnIntroVoice = $('btn-intro-voice');
const btnIntroPause = $('btn-intro-pause');
const btnIntroSkip = $('btn-intro-skip');

const profileCluster = $('profile-cluster');
const profileMiniBox = $('profile-mini-box');
const btnMiniShop = $('btn-mini-shop');
const miniAvatar = $('mini-avatar');
const miniName = $('mini-name');
const miniMeta = $('mini-meta');
const miniGold = $('mini-gold');

const hudEl = $('hud');
const crosshairEl = $('crosshair');
const menuOverlay = $('menu-overlay');
const showcaseStage = $('showcase-stage');
const shopModal = $('shop-modal');
const gfxModal = $('gfx-modal');
const touchSettingsModal = $('touch-settings-modal');
const layoutEditBar = $('layout-edit-bar');
const btnSaveLayout = $('btn-save-layout');
const profileModal = $('profile-modal');
const endFlash = $('end-flash');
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
const btnQuickMatch = $('btn-quick-match');

const outfitChips = $('outfit-chips');
const accChips = $('acc-chips');
const auraChips = $('aura-chips');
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

const btnOpenGfx = $('btn-open-gfx');
const btnOpenTouchCfg = $('btn-open-touch-cfg');
const btnMuteMenu = $('btn-mute-menu');

const shopGold = $('shop-gold');
const shopTabPerm = $('shop-tab-perm');
const shopTabRent = $('shop-tab-rent');
const shopPanelPerm = $('shop-panel-perm');
const shopPanelRent = $('shop-panel-rent');
const upgradeList = $('upgrade-list');
const shopDurations = $('shop-durations');
const shopList = $('shop-list');
const shopFeedback = $('shop-feedback');
const btnCloseShop = $('btn-close-shop');

const btnCloseGfx = $('btn-close-gfx');
const gfxPresetBtns = $('gfx-preset-btns');
const gfxShadowBtns = $('gfx-shadow-btns');
const gfxFpsBtns = $('gfx-fps-btns');
const gfxResVal = $('gfx-res-val');
const gfxResSlider = $<HTMLInputElement>('gfx-res-slider');
const btnGfxAuto = $('btn-gfx-auto');
const gfxStatus = $('gfx-status');

const btnCloseTouchCfg = $('btn-close-touch-cfg');
const touchPresetBtns = $('touch-preset-btns');
const tcfgScaleVal = $('tcfg-scale-val');
const tcfgScaleSlider = $<HTMLInputElement>('tcfg-scale-slider');
const tcfgSensVal = $('tcfg-sens-val');
const tcfgSensSlider = $<HTMLInputElement>('tcfg-sens-slider');
const btnEditLayout = $('btn-edit-layout');
const btnResetLayout = $('btn-reset-layout');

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
const sbGold = $('sb-gold');
const btnRetry = $('btn-retry');
const btnEndMenu = $('btn-end-menu');

const CAM_LABELS: Record<CameraMode, string> = {
  arena: '📷 Arena',
  third: '📷 3. Şahıs',
  first: '📷 1. Şahıs'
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
  aimJoyZone: $('aim-joy-zone'),
  aimJoyKnob: $('aim-joy-knob'),
  btnThrow: $('t-throw'),
  btnGrab: $('t-grab'),
  btnKick: $('t-kick'),
  btnDash: $('t-dash'),
  btnJump: $('t-jump'),
  btnHeal: $('t-heal')
});

// Show "Kontrol Ayarları" button only on touch-capable devices
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
if (isTouchDevice) {
  btnOpenTouchCfg.classList.remove('hidden');
}

let selectedDuration: RentalDuration = 1;
let endShown = false;
let introVoiceOn = true;

function animateCountUp(el: HTMLElement, target: number, prefix = '', suffix = '', durationMs = 680) {
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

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

function renderWardrobe() {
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
}

function renderMiniProfileAndTower() {
  saveMgr.pruneExpiredRentals();
  const d = saveMgr.data;
  miniAvatar.textContent = d.gender === 'male' ? '👨' : '👩';
  miniName.textContent = d.name;
  const strLv = saveMgr.getPlayerStrengthLevel(d.bestRoom);
  miniMeta.textContent = `Kat ${d.bestRoom}/7 • Güç Lv.${strLv}`;
  miniGold.textContent = String(d.kizil);
  netName.value = d.name;

  roleMale.classList.toggle('active', d.gender === 'male');
  roleFemale.classList.toggle('active', d.gender === 'female');
  btnContinueBest.textContent = `${d.bestRoom}. KATTAN DEVAM`;

  roomCards.innerHTML = '';
  for (const t of ROOM_TIERS) {
    const card = document.createElement('div');
    const unlocked = t.roomNumber <= d.bestRoom;
    card.className = `room-card ${unlocked ? 'unlocked' : ''} ${t.roomNumber === 7 ? 'boss' : ''}`;
    card.innerHTML = `<strong>${t.roomNumber}. ${t.enemyName}</strong><span>${t.roomTitle} • ${t.enemyHp}+${t.enemyArmor}</span>`;
    roomCards.appendChild(card);
  }
}

function renderShop() {
  saveMgr.pruneExpiredRentals();
  shopGold.textContent = String(saveMgr.data.kizil);

  // Permanent Upgrades (fixed prices: 50 / 100 / 60 Altın)
  upgradeList.innerHTML = '';
  for (const def of PERMANENT_UPGRADES) {
    const lv = saveMgr.data.upgrades[def.key];
    const row = document.createElement('div');
    row.className = 'upg-row';
    const left = document.createElement('div');
    left.innerHTML = `<strong>${def.title} (Sv.${lv}/${def.maxLevel})</strong><br><small>${def.desc}</small>`;
    const btn = document.createElement('button');
    btn.className = 'upg-btn';
    btn.type = 'button';
    if (lv >= def.maxLevel) {
      btn.textContent = 'MAX';
      btn.disabled = true;
    } else {
      btn.textContent = `${def.cost} 🪙`;
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        const res = saveMgr.upgradeStat(def.key);
        shopFeedback.textContent = res.msg;
        if (res.ok) sfx.playShopBuy();
        renderShop();
        renderMiniProfileAndTower();
      });
    }
    row.append(left, btn);
    upgradeList.appendChild(row);
  }

  // Timed Rental Items (40 / 100 / 200 / 650 Altın)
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
    buyBtn.textContent = `${selectedDuration} Gün: ${price} 🪙`;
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

function renderGfxModal(engine: GameEngine) {
  const s = engine.gfxSettings;
  gfxPresetBtns.querySelectorAll('.w-chip').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-preset') === s.preset);
  });
  gfxShadowBtns.querySelectorAll('.w-chip').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-shadow') === s.shadows);
  });
  gfxFpsBtns.querySelectorAll('.w-chip').forEach((b) => {
    b.classList.toggle('active', Number(b.getAttribute('data-fps')) === s.fpsCap);
  });
  gfxResSlider.value = String(s.resScale);
  gfxResVal.textContent = `${s.resScale}%`;
}

function renderTouchCfgModal() {
  const s = controls.touchSettings;
  touchPresetBtns.querySelectorAll('.w-chip').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-tp') === s.preset);
  });
  const scalePct = Math.round(s.scale * 100);
  const sensPct = Math.round(s.sensitivity * 100);
  tcfgScaleSlider.value = String(scalePct);
  tcfgScaleVal.textContent = `${scalePct}%`;
  tcfgSensSlider.value = String(sensPct);
  tcfgSensVal.textContent = `${sensPct}%`;
}

async function boot() {
  await models.loadAll((pct, label) => {
    loadFill.style.width = `${pct}%`;
    loadText.textContent = `3D Modeller yükleniyor (${label})... %${pct}`;
  });

  loadingScreen.classList.add('hidden');
  netUrl.value = getDefaultServerUrl();
  renderMiniProfileAndTower();
  renderWardrobe();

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
      const inSplash = hud.phase === 'splash';
      const inIntro = hud.phase === 'intro';
      const inMenu = hud.phase === 'menu';
      splashScreen.classList.toggle('hidden', !inSplash);
      introOverlay.classList.toggle('hidden', !inIntro);
      menuOverlay.classList.toggle('hidden', !inMenu);
      profileCluster.classList.toggle('hidden', !inMenu);
      hudEl.classList.toggle('hidden', inMenu || inIntro || inSplash);

      if (inMenu || inIntro || inSplash) {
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

      hudRoomBadge.textContent =
        hud.mode === 'quick'
          ? 'HIZLI MAÇ'
          : hud.mode === 'host' || hud.mode === 'guest'
          ? 'ONLINE 1v1'
          : `KAT ${hud.roomNumber}/${hud.totalRooms} • ${hud.roomTitle.toUpperCase()}`;

      hudMedCnt.textContent = String(hud.medkitsLeft);
      btnCamCycle.textContent = CAM_LABELS[hud.cameraMode];
      crosshairEl.classList.toggle('hidden', hud.cameraMode === 'arena');

      if (hud.mode === 'tower' || hud.mode === 'quick') hudPing.classList.add('hidden');
      else {
        hudPing.classList.remove('hidden');
        hudPing.textContent = `${hud.pingMs || '--'} ms`;
      }

      if (hud.inspectProp) {
        inspectBox.classList.remove('hidden');
        inspectBox.classList.toggle('locked', hud.inspectProp.locked);
        inspectName.textContent = hud.inspectProp.name;
        inspectMeta.textContent = hud.inspectProp.locked
          ? `🔒 Güç Lv.${hud.inspectProp.requiredStrength} Gerekli • Can: ${hud.inspectProp.hp}/${hud.inspectProp.maxHp}`
          : `Can: ${hud.inspectProp.hp}/${hud.inspectProp.maxHp} • Hasar: ${hud.inspectProp.damage}`;
      } else {
        inspectBox.classList.add('hidden');
      }

      if (hud.heldPropName) {
        heldStrip.classList.remove('hidden');
        heldTitle.textContent = hud.heldPropName;
        heldHp.textContent = `Can: ${hud.heldPropHp}/${hud.heldPropMaxHp} • ${hud.heldPropDamage} Hasar`;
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

        endFlash.classList.remove('go');
        void endFlash.offsetWidth;
        endFlash.classList.add('go');

        mkKicker.textContent =
          hud.mode === 'quick'
            ? won ? 'HIZLI MAÇ • KAZANDIN' : 'HIZLI MAÇ • KAYBETTİN'
            : hud.mode === 'host' || hud.mode === 'guest'
            ? 'ONLINE 1v1 SONUCU'
            : `KAT ${hud.roomNumber}/${hud.totalRooms} • ${won ? 'ZAFER' : 'KOVULDUN'}`;
        endTitle.textContent = hud.bannerTitle || (won ? 'ZAFER' : 'KOVULDUN');
        endSub.textContent = hud.bannerSub;
        mkP1Name.textContent = hud.p1Name;
        mkP1Hp.textContent = `${Math.ceil(hud.p1Hp)} CAN • ${Math.ceil(hud.p1Armor)} ZIRH`;
        mkP2Name.textContent = hud.p2Name;
        mkP2Hp.textContent = `${Math.ceil(hud.p2Hp)} CAN • ${Math.ceil(hud.p2Armor)} ZIRH`;

        animateCountUp(sbDmgP1, hud.scoreboard.p1Damage);
        animateCountUp(sbDmgP2, hud.scoreboard.p2Damage);
        animateCountUp(sbHitsP1, hud.scoreboard.p1Hits);
        animateCountUp(sbHitsP2, hud.scoreboard.p2Hits);
        animateCountUp(sbMaxHit, hud.scoreboard.maxSingleHit);
        animateCountUp(sbPropsBroken, hud.scoreboard.propsBroken, '', ' Eşya');
        animateCountUp(sbGold, hud.scoreboard.kizilEarned, '+', ' ALTIN');

        btnRetry.textContent =
          hud.mode === 'host' || hud.mode === 'guest' ? 'RÖVANŞ İSTE' : 'TEKRAR SAVAŞ';
        endModal.classList.remove('hidden');
        renderMiniProfileAndTower();
      }
    }
  });

  // Start on Opening Splash Screen ("DOKUN VE BAŞLA")
  engine.enterSplash();
  const dismissSplash = () => {
    sfx.unlock();
    sfx.playUiClick();
    engine.returnToMenu();
  };
  btnSplashStart.addEventListener('click', (e) => {
    e.stopPropagation();
    dismissSplash();
  });
  splashScreen.addEventListener('click', dismissSplash);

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
    btnIntroVoice.textContent = introVoiceOn ? '🔊 Sesli' : '🔇 Sessiz';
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

  // Gender & Wardrobe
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
      renderWardrobe();
    });
  });
  accChips.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      saveMgr.setCustomization({ accessory: b.getAttribute('data-acc') as AccessoryKind });
      engine.refreshShowcaseCharacter();
      renderWardrobe();
    });
  });
  auraChips.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      saveMgr.setCustomization({ aura: b.getAttribute('data-aura') as AuraStyle });
      engine.refreshShowcaseCharacter();
      renderWardrobe();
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
  btnQuickMatch.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    endShown = false;
    endModal.classList.add('hidden');
    engine.startQuickMatch();
  });

  // Shop Modal (both buttons open Shop)
  const openShop = () => {
    sfx.playUiClick();
    shopFeedback.textContent = '';
    renderShop();
    shopModal.classList.remove('hidden');
  };
  btnOpenShop.addEventListener('click', openShop);
  btnMiniShop.addEventListener('click', openShop);
  btnCloseShop.addEventListener('click', () => shopModal.classList.add('hidden'));

  shopTabPerm.addEventListener('click', () => {
    sfx.playUiClick();
    shopTabPerm.classList.add('active');
    shopTabRent.classList.remove('active');
    shopPanelPerm.classList.remove('hidden');
    shopPanelRent.classList.add('hidden');
  });
  shopTabRent.addEventListener('click', () => {
    sfx.playUiClick();
    shopTabRent.classList.add('active');
    shopTabPerm.classList.remove('active');
    shopPanelRent.classList.remove('hidden');
    shopPanelPerm.classList.add('hidden');
  });

  shopDurations.querySelectorAll('.dur-btn').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      shopDurations.querySelectorAll('.dur-btn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      selectedDuration = Number(b.getAttribute('data-days')) as RentalDuration;
      renderShop();
    });
  });

  // Graphics Settings Modal + 2s OTOMATİK Benchmark
  btnOpenGfx.addEventListener('click', () => {
    sfx.playUiClick();
    gfxStatus.textContent = '';
    renderGfxModal(engine);
    gfxModal.classList.remove('hidden');
  });
  btnCloseGfx.addEventListener('click', () => gfxModal.classList.add('hidden'));

  gfxPresetBtns.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      const preset = (b.getAttribute('data-preset') as QualityPreset) || 'medium';
      engine.applyGraphicsSettings({ ...PRESET_GFX_DEFAULTS[preset] });
      renderGfxModal(engine);
    });
  });
  gfxShadowBtns.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      const shadows = (b.getAttribute('data-shadow') as ShadowQuality) || 'low';
      engine.applyGraphicsSettings({ ...engine.gfxSettings, shadows });
      renderGfxModal(engine);
    });
  });
  gfxFpsBtns.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      const fpsCap = (Number(b.getAttribute('data-fps')) as FpsCap) || 30;
      engine.applyGraphicsSettings({ ...engine.gfxSettings, fpsCap });
      renderGfxModal(engine);
    });
  });
  gfxResSlider.addEventListener('input', () => {
    const val = Number(gfxResSlider.value);
    gfxResVal.textContent = `${val}%`;
    engine.applyGraphicsSettings({ ...engine.gfxSettings, resScale: val });
  });
  btnGfxAuto.addEventListener('click', () => {
    sfx.playUiClick();
    btnGfxAuto.setAttribute('disabled', 'true');
    gfxStatus.textContent = '2 saniye Ultra FPS ölçülüyor...';
    engine.runAutoBenchmark((fps, picked) => {
      btnGfxAuto.removeAttribute('disabled');
      const labels: Record<QualityPreset, string> = {
        low: 'Düşük',
        medium: 'Orta',
        high: 'Yüksek',
        ultra: 'Ultra'
      };
      gfxStatus.textContent = `Ölçüm: ${fps} FPS → Otomatik: ${labels[picked.preset]} (${picked.fpsCap} FPS, %${picked.resScale})`;
      renderGfxModal(engine);
    });
  });

  // Phone-only Touch Control Settings Modal & Layout Editor
  btnOpenTouchCfg.addEventListener('click', () => {
    sfx.playUiClick();
    renderTouchCfgModal();
    touchSettingsModal.classList.remove('hidden');
  });
  btnCloseTouchCfg.addEventListener('click', () => touchSettingsModal.classList.add('hidden'));

  touchPresetBtns.querySelectorAll('.w-chip').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.playUiClick();
      controls.applyPreset((b.getAttribute('data-tp') as TouchLayoutPreset) || 'classic');
      renderTouchCfgModal();
    });
  });
  tcfgScaleSlider.addEventListener('input', () => {
    const pct = Number(tcfgScaleSlider.value);
    tcfgScaleVal.textContent = `${pct}%`;
    controls.setButtonScale(pct / 100);
  });
  tcfgSensSlider.addEventListener('input', () => {
    const pct = Number(tcfgSensSlider.value);
    tcfgSensVal.textContent = `${pct}%`;
    controls.setSensitivity(pct / 100);
  });
  btnEditLayout.addEventListener('click', () => {
    sfx.playUiClick();
    touchSettingsModal.classList.add('hidden');
    menuOverlay.classList.add('hidden');
    profileCluster.classList.add('hidden');
    layoutEditBar.classList.remove('hidden');
    controls.setEditLayoutMode(true);
  });
  btnSaveLayout.addEventListener('click', () => {
    sfx.playUiClick();
    controls.setEditLayoutMode(false);
    controls.saveTouchSettings();
    controls.syncTouchVisibility(false);
    layoutEditBar.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
    profileCluster.classList.remove('hidden');
  });
  btnResetLayout.addEventListener('click', () => {
    sfx.playUiClick();
    controls.resetTouchLayout();
    renderTouchCfgModal();
  });

  // Profile Modal
  profileMiniBox.addEventListener('click', () => {
    sfx.playUiClick();
    const d = saveMgr.data;
    profNameInput.value = d.name;
    profStats.innerHTML = `En Yüksek Kat: <b>${d.bestRoom}/7</b> • Galibiyet: <b>${d.totalWins}</b> • Altın: <b>${d.kizil}</b>`;
    const activeRows = SHOP_ITEMS.filter((it) => saveMgr.isItemActive(it.id)).map(
      (it) => `<div>• <b>${it.name}</b> — ${saveMgr.getRemainingLabel(it.id)}</div>`
    );
    profRentals.innerHTML = activeRows.length ? activeRows.join('') : 'Aktif kiralık eşya yok.';
    profileModal.classList.remove('hidden');
  });
  btnCloseProfile.addEventListener('click', () => profileModal.classList.add('hidden'));
  btnSaveProf.addEventListener('click', () => {
    saveMgr.data.name = profNameInput.value.trim() || 'Çalışan';
    saveMgr.save();
    renderMiniProfileAndTower();
    profileModal.classList.add('hidden');
  });

  // Audio & In-match Controls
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
    crosshairEl.classList.toggle('hidden', mode === 'arena');
  });

  btnMedkitHud.addEventListener('click', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' }));
  });

  const leaveToMenu = () => {
    sfx.playUiClick();
    if (engine.mode !== 'tower' && engine.mode !== 'quick') net.leaveRoom();
    engine.returnToMenu();
    renderMiniProfileAndTower();
  };
  btnLeaveHud.addEventListener('click', leaveToMenu);
  btnEndMenu.addEventListener('click', leaveToMenu);
  btnRetry.addEventListener('click', () => {
    if (engine.mode === 'host' || engine.mode === 'guest') {
      net.sendRematch();
      btnRetry.textContent = 'RAKİP BEKLENİYOR...';
      return;
    }
    endShown = false;
    endModal.classList.add('hidden');
    if (engine.mode === 'quick') engine.startQuickMatch();
    else engine.startTowerRun(saveMgr.data.bestRoom);
  });

  // Wi-Fi LAN Scan & Online 1v1
  btnScanLan.addEventListener('click', async () => {
    sfx.playUiClick();
    onlineStatus.textContent = 'Aynı Wi-Fi odaları taranıyor...';
    lanRoomsList.innerHTML = '';
    try {
      const openRooms = await fetchLanRooms(netUrl.value);
      if (openRooms.length === 0) {
        onlineStatus.textContent = 'Açık oda yok — "ODA KUR" ile sen başlatabilirsin.';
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

  let lastHostName = 'Oyuncu 1';
  let lastGuestName = 'Oyuncu 2';

  net.callbacks.onRoomCreated = (code) => {
    lobbyActions.classList.add('hidden');
    waitingBox.classList.remove('hidden');
    waitingCode.textContent = code;
    onlineStatus.textContent = 'Oda kuruldu, rakip bekleniyor...';
  };
  net.callbacks.onMatchReady = (_c, hostName, guestName) => {
    lastHostName = hostName;
    lastGuestName = guestName;
    lobbyActions.classList.remove('hidden');
    waitingBox.classList.add('hidden');
    onlineStatus.textContent = '';
    engine.startOnlineMatch(net.role === 'guest' ? 'guest' : 'host', hostName, guestName);
  };
  net.callbacks.onRematchStart = () => {
    endShown = false;
    endModal.classList.add('hidden');
    engine.startOnlineMatch(net.role === 'guest' ? 'guest' : 'host', lastHostName, lastGuestName);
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
