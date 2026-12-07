/* 精灵皮肤（原「换装小屋」）：星星的两条出口之一（另一条是家长配的现实奖励）。
 *
 * 红线，动这个文件之前先读一遍：
 *   1. 皮肤可以给「容错」，但绝不能给「伤害」或「题量」。
 *      shield = 1 表示每关一次免伤（答错不掉心），它只动 battle.js 的掉心分支，
 *      不碰 need / questions / enemyMax —— 「need = 这一关练几个词」的契约必须保住。
 *      反例：加攻击力会让 ceil(need/hitCost) 的血量折半，练词量跟着腰斩，
 *      这是 2026-12-03 算过的结论，别再走一次。
 *   2. 皮肤不进兑换记录（redeems）——那是家长要兑现的现实奖励流水，不能混虚拟资产。
 *   3. 提示券只免掉「提示扣星 + 断连击」，不给答案、不改题目难度。
 *
 * 容错只有 0 和 1 两档，做不出梯度：
 *   主线最多只能答错 questions-need = 3 题，所以「免伤 1 次」已经等于
 *   「本关不会因为心数提前判死」（第 4 次失误需要的题目根本不存在）。
 *   想再往上加只能加题量预算，那会稀释练习密度，得不偿失。
 *
 * 2026-12-03 重规划（A 方案）：免伤不再当价格梯度用——常规和精品都是 1 次，
 * 因为它在数学上没法升到 2 次。480 档改卖「看得见的身份」：穿精品时头像金框、
 * 战斗出场称号、换装卡金边。价格梯度对应身份梯度，不再对应战力梯度。
 * 收藏进度（集齐入门/常规/全部）也是纯外观成就，从 state.skins 实时派生，
 * 不新增存档字段、不落盘、不增发星星——老存档零迁移。
 *
 * 定价按 store.js 的口径（默认目标 12 词 ≈ 50 星/天，战斗上限 60 星/天）算：
 * 入门 120 ≈ 2 天（首购必须 2 天内可达，否则孩子不知道这机制存在），
 * 常规 260 ≈ 4 天，精品 480 ≈ 8 天。上线后按孩子实际速度再调。 */
var SKIN_LIST = [{
  id: "fox", name: "狐狸猎手", icon: "🦊", price: 0, shield: 0, tier: "free",
  tag: "初始伙伴 · 弓箭", note: "默认皮肤，人人都有"
}, {
  id: "rabbit", name: "兔子法师", icon: "🐰", price: 120, shield: 0, tier: "starter",
  tag: "入门 · 星辉法杖", note: "长耳朵，甩起来会晃"
}, {
  id: "panda", name: "熊猫武士", icon: "🐼", price: 260, shield: 1, tier: "regular",
  tag: "常规 · 长剑", note: "红甲头巾，砍起来最带劲"
}, {
  id: "slimeknight", name: "史莱姆骑士", icon: "🟢", price: 260, shield: 1, tier: "regular",
  tag: "常规 · 怪物同款", note: "打不过就加入，戴上头盔当主角"
}, {
  id: "owlmage", name: "猫头鹰法师", icon: "🦉", price: 480, shield: 1, tier: "elite",
  tag: "精品 · 星尘法术", note: "夜行法师，法杖会亮"
}, {
  id: "shiba", name: "柴犬剑客", icon: "🐕", price: 120, shield: 0, tier: "starter",
  tag: "入门 · 木刀", note: "卷尾巴，挥刀会晃"
}, {
  id: "penguin", name: "企鹅勇士", icon: "🐧", price: 260, shield: 1, tier: "regular",
  tag: "常规 · 冰晶矛", note: "红披风，扎起来带风"
}, {
  id: "tiger", name: "猛虎将军", icon: "🐯", price: 480, shield: 1, tier: "elite",
  tag: "精品 · 将星大刀", note: "金甲王字，气场最足"
}];

/* 档位 → 身份装扮。等级数字只用于取高，不进存档、不影响战斗数值 */
var TIER_INFO = {
  free:    { label: "初始", frame: 0, title: "" },
  starter: { label: "入门", frame: 0, title: "" },
  regular: { label: "常规", frame: 1, title: "百战" },
  elite:   { label: "精品", frame: 2, title: "精英" }
};
/* 收藏成就：集齐一档就永久升级身份，跟当前穿哪套无关。
   门槛按 SKIN_LIST 里该档总数算，加皮肤时不用改这里。 */
var COLLECT_ACHIEVES = [
  { tier: "starter", need: 2, frame: 1, title: "新手猎人" },
  { tier: "regular", need: 3, frame: 2, title: "百战老兵" },
  { tier: "elite",   need: 2, frame: 3, title: "图鉴大师" }
];

/* 当前穿着的皮肤给几次免伤；认不出的 id 一律按 0 处理，永远不抛错 */
function shopShield(id) {
  var s = shopFind(id);
  return s && s.shield ? s.shield : 0;
}

var SHOP_ITEMS = [{
  id: "hint", name: "提示券", icon: "💡", price: 30,
  unit: "张", note: "拼写题点提示时自动用掉一张：不扣星，也不打断连击"
}];

var SHOP_TAB = "skin";
var SHOP_PENDING = "";
var SHOP_VIEW = "";

function shopFind(id) {
  for (var i = 0; i < SKIN_LIST.length; i += 1) {
    if (SKIN_LIST[i].id === id) return SKIN_LIST[i];
  }
  return null;
}
function shopOwned(id) {
  if (id === "fox") return true;
  return !!(state.skins && state.skins[id]);
}
function shopEquipped() {
  var id = state.skinUse || "fox";
  return shopFind(id) ? id : "fox";
}
function shopHintCount() {
  return (state.items && state.items.hint) || 0;
}

/* ---------- 身份装扮：全部从 state.skins 实时派生，不落盘 ----------
 * 最终等级 = max(当前穿着档位给的等级, 收藏成就给的等级)。
 * 所以穿入门套的孩子如果集齐了常规三套，依然顶着「百战老兵」——成就不会被换装抹掉。
 * 等级 0 无框 / 1 银 / 2 金 / 3 动态（图鉴大师）。 */
function shopTierCount(tier) {
  var n = 0;
  for (var i = 0; i < SKIN_LIST.length; i += 1) {
    if (SKIN_LIST[i].tier === tier && shopOwned(SKIN_LIST[i].id)) n += 1;
  }
  return n;
}
function shopTierTotal(tier) {
  var n = 0;
  for (var i = 0; i < SKIN_LIST.length; i += 1) {
    if (SKIN_LIST[i].tier === tier) n += 1;
  }
  return n;
}
function shopAchieve() {
  var best = null;
  for (var i = 0; i < COLLECT_ACHIEVES.length; i += 1) {
    var a = COLLECT_ACHIEVES[i];
    if (shopTierCount(a.tier) >= a.need && (!best || a.frame > best.frame)) best = a;
  }
  return best;
}
function shopIdentity() {
  var worn = shopFind(shopEquipped());
  var wornInfo = worn && TIER_INFO[worn.tier] ? TIER_INFO[worn.tier] : TIER_INFO.free;
  var ach = shopAchieve();
  var frame = wornInfo.frame;
  var title = wornInfo.title;
  if (ach) {
    if (ach.frame > frame) frame = ach.frame;
    if (ach.frame >= frame) title = ach.title;
  }
  return { frame: frame, title: title, achieve: ach, worn: wornInfo };
}
/* 战斗出场称号：无身份时空串，调用方负责 hidden */
function shopBattleTitle() {
  return shopIdentity().title;
}
function shopEl(id) {
  return document.getElementById(id);
}

/* 首页 Logo 跟着换：孩子在主界面就能看见自己买的皮肤，不用进战斗才生效。
 * 顺带把身份框挂上去——这是 480 档「看得见的身份」的主要展示位。 */
function shopSyncAvatar() {
  var icon = document.querySelector(".logo-icon");
  if (!icon) return;
  var s = shopFind(shopEquipped());
  if (s) icon.textContent = s.icon;
  var lv = shopIdentity().frame;
  icon.classList.remove("id-frame-1", "id-frame-2", "id-frame-3");
  if (lv > 0) icon.classList.add("id-frame-" + lv);
  icon.setAttribute("data-rank", String(lv));
}

function shopOpen() {
  if (document.body.classList.contains("gated")) return;
  SHOP_PENDING = "";
  SHOP_VIEW = shopEquipped();
  shopRender();
  shopEl("skinLayer").hidden = false;
  document.body.classList.add("skin-open");
}
function shopClose() {
  SHOP_PENDING = "";
  shopEl("skinLayer").hidden = true;
  document.body.classList.remove("skin-open");
  /* 3D 预览是 rAF 常驻的，关掉页面必须停，否则后台空转耗电 */
  if (typeof SKIN3D !== "undefined") SKIN3D.unmount();
  if (typeof sfx === "function") sfx("ok");
}

function shopSetTab(tab) {
  SHOP_TAB = tab === "item" ? "item" : "skin";
  SHOP_PENDING = "";
  shopRender();
}

function shopRender() {
  if (!shopEl("skinLayer")) return;
  var stars = state.stars || 0;
  shopEl("skinStars").textContent = "⭐ " + stars;
  var head = document.getElementById("starCount");
  if (head) head.textContent = stars;
  var tabs = shopEl("skinTabs").querySelectorAll("button");
  for (var i = 0; i < tabs.length; i += 1) {
    tabs[i].classList.toggle("on", tabs[i].getAttribute("data-tab") === SHOP_TAB);
  }
  shopEl("skinHeroWrap").hidden = SHOP_TAB !== "skin";
  var grid = shopEl("skinGrid");
  grid.innerHTML = "";
  grid.className = "skin-grid" + (SHOP_TAB === "item" ? " items" : "");
  if (SHOP_TAB === "item") {
    shopRenderItems(grid);
    shopEl("skinNote").textContent = "提示券：看到拼写题不会时点提示，会自动用掉一张，不扣星、不断连击。";
    return;
  }
  shopSyncHeroPane();
  shopRenderCollect();
  for (var j = 0; j < SKIN_LIST.length; j += 1) {
    grid.appendChild(shopSkinCard(SKIN_LIST[j]));
  }
  shopEl("skinNote").textContent = "皮肤不影响伤害、题量和星星。常规和精品都带「🛡️ 免伤 1 次」（每关第一次答错不掉心）；" +
    "精品额外有金框和出场称号。买下就是永久的，换设备登录同一个账号也在。";
}

/* 收藏进度条：只展示，不领奖——集齐自动生效，孩子不用记着来点一下。
   三档里程碑对应三个身份，让买齐 8 套之后仍有看得见的目标。 */
function shopRenderCollect() {
  var box = document.getElementById("skinCollect");
  if (!box) return;
  var parts = [];
  var ach = shopAchieve();
  for (var i = 0; i < COLLECT_ACHIEVES.length; i += 1) {
    var a = COLLECT_ACHIEVES[i];
    var have = shopTierCount(a.tier);
    var total = shopTierTotal(a.tier);
    var done = have >= a.need;
    var label = a.tier === "elite" ? "全皮肤" : TIER_INFO[a.tier].label + "套";
    parts.push('<span class="collect-item' + (done ? " got" : "") + '">' +
      '<b>' + (done ? "★ " : "☆ ") + esc(a.title) + "</b>" +
      "<em>" + label + " " + have + "/" + a.need + "</em></span>");
  }
  box.innerHTML = '<span class="collect-label">收藏成就</span>' + parts.join("");
  box.title = ach ? "当前身份：「" + ach.title + "」" : "集齐一档皮肤，自动解锁对应身份";
}

/* 顶部大图：点哪张卡就放大哪一套，相当于「试穿预览」 */
/* 3D 预览开关：只放内存，刷新回到默认（精致 SVG 大图）；WebGL 不可用时按钮不出现。
   默认走 SVG 是因为它才是这套美术的主视觉 —— 手绘插画仍是主视角。
   想看立体效果时由孩子自己点「3D 立体」。
   HAS_3D 是已有 GLB 模型的皮肤白名单：没模型的皮肤直接藏起按钮，
   而不是让用户点了才报「加载失败」（shiba/penguin/tiger 待后续补齐）。 */
var SHOP_3D = false;
var HAS_3D = { fox: 1, rabbit: 1, panda: 1, slimeknight: 1, owlmage: 1 };

function shopPaintHeroArt(id, tier) {
  var box = shopEl("skinHeroArt");
  var toggle = document.getElementById("skin3dToggle");
  var has3d = typeof SKIN3D !== "undefined" && SKIN3D.supported() && !!HAS_3D[id];
  /* 切到没 3D 模型的皮肤时，重置开关，免得下次切回来还停在 3D 态 */
  if (!has3d && SHOP_3D) SHOP_3D = false;
  if (toggle) toggle.hidden = !has3d;
  function paintSVG() {
    box.innerHTML = typeof BATTLE_ART !== "undefined" ? BATTLE_ART.heroSvg(id) : "";
    box.className = "skin-hero-art rank-" + tier;
    if (toggle) { toggle.textContent = "3D 立体"; toggle.setAttribute("aria-pressed", "false"); }
  }
  if (has3d && SHOP_3D) {
    if (toggle) { toggle.textContent = "2D 平面"; toggle.setAttribute("aria-pressed", "true"); }
    box.className = "skin-hero-art is-3d rank-" + tier;
    /* 两阶段异步：先按需加载 Three.js 运行时（约 594KB），再 fetch GLB 模型。
       先留占位，成功由 mount 放 canvas，任一步失败都回退 SVG。 */
    box.innerHTML = '<div class="skin3d-loading">3D 引擎加载中…</div>';
    var ok = SKIN3D.mount(box, id, function (success) {
      if (!success) {
        SKIN3D.unmount();
        paintSVG();
        if (typeof toast === "function") toast("3D 模型没加载出来，先看平面吧", "warn");
      }
    });
    if (!ok) paintSVG();
    return;
  }
  SKIN3D.unmount();
  paintSVG();
}

function shopSyncHeroPane() {
  var id = shopFind(SHOP_VIEW) ? SHOP_VIEW : shopEquipped();
  var s = shopFind(id);
  var info = s && TIER_INFO[s.tier] ? TIER_INFO[s.tier] : TIER_INFO.free;
  shopPaintHeroArt(id, s.tier);
  shopEl("skinHeroName").textContent = s.name;
  shopEl("skinHeroTag").textContent = s.tag + " · " + s.note +
    (s.shield ? " · 🛡️ 每关免伤 " + s.shield + " 次" : "") +
    (info.title ? " · 穿上得「" + info.title + "」称号" : "");
  var owned = shopOwned(id);
  var badge = shopEl("skinHeroBadge");
  badge.textContent = id === shopEquipped() ? "✓ 使用中" : owned ? "已拥有" : "还没拥有";
  badge.className = "skin-badge" + (id === shopEquipped() ? " on" : owned ? " own" : "");
}

function shopSkinCard(s) {
  var card = document.createElement("div");
  var owned = shopOwned(s.id);
  var using = s.id === shopEquipped();
  var can = (state.stars || 0) >= s.price;
  var pending = SHOP_PENDING === s.id;
  card.className = "skin-card" + (using ? " using" : "") + (owned ? " owned" : "") +
    (s.id === SHOP_VIEW ? " view" : "") + (pending ? " pending" : "");
  var art = document.createElement("div");
  art.className = "skin-art rank-" + (s.tier || "free");
  art.innerHTML = typeof BATTLE_ART !== "undefined" ? BATTLE_ART.heroSvg(s.id) : "";
  card.appendChild(art);

  /* 档位角标：精品金边、常规银边；入门不加，避免卡片太吵 */
  var rankInfo = TIER_INFO[s.tier] || TIER_INFO.free;
  if (s.tier === "elite" || s.tier === "regular") {
    var rankTag = document.createElement("div");
    rankTag.className = "skin-rank rank-" + s.tier;
    rankTag.textContent = rankInfo.label + (rankInfo.title ? " · " + rankInfo.title : "");
    card.appendChild(rankTag);
  }

  var meta = document.createElement("div");
  meta.className = "skin-meta";
  meta.innerHTML = "<b>" + esc(s.name) + "</b><span>" + esc(s.tag) + "</span>";
  card.appendChild(meta);

  /* 容错角标：只在有免伤时出现，让孩子一眼看出贵的那套强在哪 */
  if (s.shield) {
    var shieldTag = document.createElement("div");
    shieldTag.className = "skin-shield";
    shieldTag.textContent = "🛡️ 每关免伤 " + s.shield + " 次";
    card.appendChild(shieldTag);
  }

  var row = document.createElement("div");
  row.className = "skin-actions";
  if (pending) {
    var ask = document.createElement("button");
    ask.type = "button";
    ask.className = "skin-btn buy confirm";
    ask.textContent = "确定花 " + s.price + "⭐";
    ask.addEventListener("click", function () { shopBuy(s.id); });
    row.appendChild(ask);
    var no = document.createElement("button");
    no.type = "button";
    no.className = "skin-btn ghost";
    no.textContent = "再想想";
    no.addEventListener("click", function () { SHOP_PENDING = ""; shopRender(); });
    row.appendChild(no);
  } else if (using) {
    var on = document.createElement("button");
    on.type = "button";
    on.className = "skin-btn on";
    on.textContent = "✓ 使用中";
    on.disabled = true;
    row.appendChild(on);
  } else if (owned) {
    var eq = document.createElement("button");
    eq.type = "button";
    eq.className = "skin-btn";
    eq.textContent = "穿上它";
    eq.addEventListener("click", function () { shopEquip(s.id); });
    row.appendChild(eq);
  } else {
    var buy = document.createElement("button");
    buy.type = "button";
    buy.className = "skin-btn buy" + (can ? "" : " poor");
    buy.textContent = can ? s.price + "⭐ 买下" : "还差 " + (s.price - (state.stars || 0)) + "⭐";
    buy.disabled = !can;
    buy.addEventListener("click", function () {
      if (!can) {
        toast("星星还不够，去战斗里打一局吧", "oops");
        return;
      }
      SHOP_PENDING = s.id;
      shopRender();
    });
    row.appendChild(buy);
  }
  card.appendChild(row);

  card.addEventListener("click", function (e) {
    if (e.target && e.target.tagName === "BUTTON") return;
    SHOP_VIEW = s.id;
    shopSyncHeroPane();
    var cards = shopEl("skinGrid").querySelectorAll(".skin-card");
    for (var k = 0; k < cards.length; k += 1) cards[k].classList.remove("view");
    card.classList.add("view");
  });
  return card;
}

/* 买皮肤：扣星 → 记进 skins → 直接换上。二次确认由卡片上的「确定」按钮完成 */
function shopBuy(id) {
  var s = shopFind(id);
  if (!s || shopOwned(id)) return;
  if ((state.stars || 0) < s.price) {
    toast("星星还不够，去战斗里打一局吧", "oops");
    SHOP_PENDING = "";
    shopRender();
    return;
  }
  state.stars -= s.price;
  if (!state.skins || typeof state.skins !== "object") state.skins = {};
  state.skins[id] = { at: Date.now(), price: s.price };
  state.skinSpent = (state.skinSpent || 0) + s.price;
  state.skinUse = id;
  SHOP_PENDING = "";
  SHOP_VIEW = id;
  save();
  shopSyncAvatar();
  shopRender();
  if (typeof render === "function") render();
  if (typeof sfx === "function") sfx("combo");
  toast("🎉 买到「" + s.name + "」，已经穿上了", "good");
}

function shopEquip(id) {
  if (!shopOwned(id)) return;
  state.skinUse = id;
  save();
  shopSyncAvatar();
  shopRender();
  if (typeof sfx === "function") sfx("ok");
  toast("已换上「" + shopFind(id).name + "」", "good");
}

function shopRenderItems(grid) {
  for (var i = 0; i < SHOP_ITEMS.length; i += 1) {
    (function (it) {
      var have = shopHintCount();
      var can = (state.stars || 0) >= it.price;
      var card = document.createElement("div");
      card.className = "skin-card item-card" + (can ? "" : " locked");
      card.innerHTML = '<div class="item-face">' + it.icon + '</div>' +
        '<div class="skin-meta"><b>' + esc(it.name) + '</b><span>持有 ' + have + " " + it.unit + "</span></div>" +
        '<div class="item-note">' + esc(it.note) + "</div>";
      var row = document.createElement("div");
      row.className = "skin-actions";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "skin-btn buy" + (can ? "" : " poor");
      btn.textContent = can ? it.price + "⭐ 买 1 张" : "还差 " + (it.price - (state.stars || 0)) + "⭐";
      btn.disabled = !can;
      btn.addEventListener("click", function () { shopBuyItem(it.id); });
      row.appendChild(btn);
      card.appendChild(row);
      grid.appendChild(card);
    })(SHOP_ITEMS[i]);
  }
}

function shopBuyItem(id) {
  var it = null;
  for (var i = 0; i < SHOP_ITEMS.length; i += 1) {
    if (SHOP_ITEMS[i].id === id) it = SHOP_ITEMS[i];
  }
  if (!it) return;
  if ((state.stars || 0) < it.price) {
    toast("星星还不够，去战斗里打一局吧", "oops");
    return;
  }
  state.stars -= it.price;
  if (!state.items || typeof state.items !== "object") state.items = {};
  state.items[id] = (state.items[id] || 0) + 1;
  save();
  shopRender();
  if (typeof render === "function") render();
  if (typeof sfx === "function") sfx("ok");
  toast("拿到 1 张" + it.name + "，现在有 " + state.items[id] + " 张", "good");
}

(function bindShop() {
  var layer = shopEl("skinLayer");
  if (!layer) return;
  shopEl("skinBack").addEventListener("click", shopClose);
  var toggle = document.getElementById("skin3dToggle");
  if (toggle) toggle.addEventListener("click", function () {
    SHOP_3D = !SHOP_3D;
    shopSyncHeroPane();
    if (typeof sfx === "function") sfx("tap");
  });
  shopEl("skinGoBattle").addEventListener("click", function () {
    shopClose();
    if (typeof battleOpenFromShop === "function") battleOpenFromShop();
  });
  var tabs = shopEl("skinTabs").querySelectorAll("button");
  for (var i = 0; i < tabs.length; i += 1) {
    (function (btn) {
      btn.addEventListener("click", function () { shopSetTab(btn.getAttribute("data-tab")); });
    })(tabs[i]);
  }
})();
