/* 换装小屋：星星的两条出口之一（另一条是家长配的现实奖励）。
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
 * 定价按 store.js 的口径（默认目标 12 词 ≈ 50 星/天，战斗上限 60 星/天）算：
 * 入门 120 ≈ 2 天（首购必须 2 天内可达，否则孩子不知道这机制存在），
 * 常规 260 ≈ 4 天，精品 480 ≈ 8 天。上线后按孩子实际速度再调。
 * 免伤从 260 档开始给：120 是纯外观的入门档，260 才是第一个「变强」目标，
 * 这样价格阶梯和强度阶梯是对齐的。 */
var SKIN_LIST = [{
  id: "fox", name: "狐狸猎手", icon: "🦊", price: 0, shield: 0,
  tag: "初始伙伴 · 弓箭", note: "默认皮肤，人人都有"
}, {
  id: "rabbit", name: "兔子法师", icon: "🐰", price: 120, shield: 0,
  tag: "入门 · 星辉法杖", note: "长耳朵，甩起来会晃"
}, {
  id: "panda", name: "熊猫武士", icon: "🐼", price: 260, shield: 1,
  tag: "常规 · 长剑", note: "红甲头巾，砍起来最带劲"
}, {
  id: "slimeknight", name: "史莱姆骑士", icon: "🟢", price: 260, shield: 1,
  tag: "常规 · 怪物同款", note: "打不过就加入，戴上头盔当主角"
}, {
  id: "owlmage", name: "猫头鹰法师", icon: "🦉", price: 480, shield: 1,
  tag: "精品 · 星尘法术", note: "夜行法师，法杖会亮"
}, {
  id: "shiba", name: "柴犬剑客", icon: "🐕", price: 120, shield: 0,
  tag: "入门 · 木刀", note: "卷尾巴，挥刀会晃"
}, {
  id: "penguin", name: "企鹅勇士", icon: "🐧", price: 260, shield: 1,
  tag: "常规 · 冰晶矛", note: "红披风，扎起来带风"
}, {
  id: "tiger", name: "猛虎将军", icon: "🐯", price: 480, shield: 1,
  tag: "精品 · 将星大刀", note: "金甲王字，气场最足"
}];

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
function shopEl(id) {
  return document.getElementById(id);
}

/* 首页 Logo 跟着换：孩子在主界面就能看见自己买的皮肤，不用进战斗才生效 */
function shopSyncAvatar() {
  var icon = document.querySelector(".logo-icon");
  if (!icon) return;
  var s = shopFind(shopEquipped());
  if (s) icon.textContent = s.icon;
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
  for (var j = 0; j < SKIN_LIST.length; j += 1) {
    grid.appendChild(shopSkinCard(SKIN_LIST[j]));
  }
  shopEl("skinNote").textContent = "皮肤不影响伤害、题量和星星。260⭐ 以上的皮肤带「🛡️ 免伤」：每关第一次答错不掉心。" +
    "买下就是永久的，换设备登录同一个账号也在。";
}

/* 顶部大图：点哪张卡就放大哪一套，相当于「试穿预览」 */
function shopSyncHeroPane() {
  var id = shopFind(SHOP_VIEW) ? SHOP_VIEW : shopEquipped();
  var s = shopFind(id);
  shopEl("skinHeroArt").innerHTML = typeof BATTLE_ART !== "undefined" ? BATTLE_ART.heroSvg(id) : "";
  shopEl("skinHeroName").textContent = s.name;
  shopEl("skinHeroTag").textContent = s.tag + " · " + s.note +
    (s.shield ? " · 🛡️ 每关免伤 " + s.shield + " 次" : "");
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
  art.className = "skin-art";
  art.innerHTML = typeof BATTLE_ART !== "undefined" ? BATTLE_ART.heroSvg(s.id) : "";
  card.appendChild(art);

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
