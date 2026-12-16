/**
 * 2027 六年级专属盲盒系统（共 24 款：幸运签 / 亲子可兑现特权券 / 30 秒趣味挑战 / 隐藏预言 / UR 锦鲤烟花王）。
 * - 普通礼盒 + 15% 星光金盒加权
 * - 前 5 抽不重复；第 5 抽保底 SR+；第 10 抽保底 SSR+
 * - 含 3D 翻转开箱弹窗、24 格图鉴、高清 900×1260 PNG 盲盒晒图卡生成与「挂到树底心愿」
 */
import { setPersonalWish } from './personal.js';

const STORAGE_KEY = 'ny2027:blindbox:v1';

export const RARITY_META = {
    R: { label: 'R · 幸运签', short: 'R', color: '#84d8ff', bg: 'linear-gradient(150deg, #102046 0%, #091126 100%)', glow: 'rgba(132, 216, 255, 0.35)' },
    SR: { label: 'SR · 超值互动卡', short: 'SR', color: '#d7a8ff', bg: 'linear-gradient(150deg, #251548 0%, #0d0924 100%)', glow: 'rgba(215, 168, 255, 0.42)' },
    SSR: { label: 'SSR · 隐藏预言', short: 'SSR', color: '#ffb84d', bg: 'linear-gradient(150deg, #4f161b 0%, #150b24 100%)', glow: 'rgba(255, 184, 77, 0.50)' },
    UR: { label: 'UR · 典藏锦鲤王', short: 'UR', color: '#ffe588', bg: 'linear-gradient(145deg, #5e2412 0%, #2a113b 52%, #131c42 100%)', glow: 'rgba(255, 224, 120, 0.72)' },
};

export const BLINDBOX_CATALOG = [
    // ---------- R · 幸运签 (10 张) ----------
    { id: 'r-01', rarity: 'R', category: '幸运签', title: '灵感开挂卡', wishLine: '2027 灵感开挂，做出超酷的小作品！', desc: '脑洞突然接通满格 Wi-Fi，做科学小实验、写作文还是用 AI 造工具，想法一蹦一个准。', tip: '顺手把闪过的奇思妙想记进备忘录，下周可能用得上！' },
    { id: 'r-02', rarity: 'R', category: '幸运签', title: '体育课顺风 Buff', wishLine: '2027 跑道顺风，每次冲刺都轻盈破纪录！', desc: '跑 800 米和 50 米冲刺像有人在背后轻轻推着你，跳绳、投篮也稳稳在线。', tip: '挑战一次自己之前卡住的体育小目标吧。' },
    { id: 'r-03', rarity: 'R', category: '幸运签', title: '社牛开关已解锁', wishLine: '2027 遇见同频酷朋友，随时开心开聊！', desc: '新学期想认识的厉害同学，刚好也觉得你超有趣，聊两句就能一拍即合。', tip: '下次遇见想交朋友的同学，试着用一个共同爱好打招呼。' },
    { id: 'r-04', rarity: 'R', category: '幸运签', title: '手感在线卡', wishLine: '2027 手感绝佳，画画投篮写字一次成型！', desc: '手绘、手工、字迹和投篮全员上分！连续三天「怎么做怎么顺手」的好状态。', tip: '趁手感这么好，去画一张贺卡或做个小手工！' },
    { id: 'r-05', rarity: 'R', category: '幸运签', title: '蒙题直觉 Max', wishLine: '2027 第六感在线，选择题稳稳避开坑！', desc: '遇到拿不准的二选一时，第一直觉悄悄帮你在脑海里划掉了错误选项。', tip: '当然啦，认真读完题干再相信直觉会更准。' },
    { id: 'r-06', rarity: 'R', category: '幸运签', title: '午休秒睡体验卡', wishLine: '2027 睡得香甜，下午上课精力充沛 2 倍速！', desc: '沾枕头就快速回血，下午数学和英语课脑袋清爽得像刚升级过芯片。', tip: '今晚早睡 15 分钟，把这份活力带到明天。' },
    { id: 'r-07', rarity: 'R', category: '幸运签', title: '同频好友雷达', wishLine: '2027 会遇见能一起搞大事的靠谱搭档！', desc: '小组合作永远不用一个人扛全队，搭档脑子转得快、脾气好，配合默契到飞起。', tip: '和最好的朋友约定一个 2027 一起完成的小计划。' },
    { id: 'r-08', rarity: 'R', category: '幸运签', title: '早起不赖床奇迹', wishLine: '2027 清晨从容不慌张，热早饭稳稳到手！', desc: '闹钟第一声就能利落坐起来，不用狂奔卡点进校门，还能多喝半碗热牛奶。', tip: '睡前把第二天书包提前放好，奇迹每天都会发生。' },
    { id: 'r-09', rarity: 'R', category: '幸运签', title: '寒假作业光速通关', wishLine: '2027 先写完再畅快玩，告别压线极限狂飙！', desc: '别人还在假期最后一天极限补写时，你已经提前收工，安安心心追番打球去啦！', tip: '每天搞定一小块，剩下的时间全归自己支配。' },
    { id: 'r-10', rarity: 'R', category: '幸运签', title: '幸运座位磁场', wishLine: '2027 换座位周边全是暖心又好玩的宝藏同学！', desc: '新同桌和前后桌既好相处又自带正能量，课间欢声笑语，有难还能互相拉一把。', tip: '也记得当别人眼里那个超级好相处的同桌呀！' },

    // ---------- SR · 亲子特权券 (4 张) + 30 秒趣味挑战 (4 张) ----------
    { id: 'sr-01', rarity: 'SR', category: '亲子特权券', title: '周末点菜总指挥', wishLine: '本周我家餐桌菜单由我全权拍板！', desc: '凭本卡截屏或保存图发给爸妈看：本周有 1 顿全家晚餐或外卖由你担任总指挥（合理范围内不得驳回）。', tip: '兑现玩法：点击上方或下方「保存盲盒卡」发给爸妈下单！' },
    { id: 'sr-02', rarity: 'SR', category: '亲子特权券', title: '写完作业免唠叨 30 分钟券', wishLine: '按时搞定作业后，解锁 30 分钟安静自由时光！', desc: '今天主动按时写完作业后，凭本券可兑换「30 分钟不催、不问、自由支配」黄金时间。', tip: '兑现规则：保存本卡当凭证，先干完正事再去开心用券。' },
    { id: 'sr-03', rarity: 'SR', category: '亲子特权券', title: '全家电影夜一票决定权', wishLine: '下一场家庭电影看什么，我的一票算数！', desc: '下一次周末全家看电影、选零食或挑公园散步路线，拥有 1 次最高优先拍板权。', tip: '快想想你最想安利给全家人一起看的电影是哪一部？' },
    { id: 'sr-04', rarity: 'SR', category: '亲子特权券', title: '爸妈认真夸我 30 秒券', wishLine: '2027 我值得被认真看见，被大大夸奖！', desc: '凭本券随时召唤爸爸妈妈放下手机，看着你的眼睛，具体夸出你最近做得最棒的 3 件小事。', tip: '不允许敷衍说「都很棒」，必须说出 3 个真实细节！' },
    { id: 'sr-05', rarity: 'SR', category: '30秒挑战', title: '三个词剧透初中生活', wishLine: '2027 用三个关键词剧透我最酷的初中第一年！', desc: '30 秒挑战：马上面对马上要来的新阶段，用 3 个词形容你期待的初中生活（例如：社团、夜跑、更酷的实验），讲给爸妈或朋友听！', tip: '讲完可以顺手把它写进树底的心愿栏里。' },
    { id: 'sr-06', rarity: 'SR', category: '30秒挑战', title: '冷知识考倒大人', wishLine: '2027 我的百科脑袋专门考倒爸爸妈妈！', desc: '30 秒挑战：立刻问身边大人一个只有你懂的科学/游戏/历史冷知识，他们答不上来就得送你一个「厉害」大拇指！', tip: '提示：章鱼有几个心脏？或者航天/游戏里的小冷知识~' },
    { id: 'sr-07', rarity: 'SR', category: '30秒挑战', title: '2027 主角开场台词', wishLine: '2027 这一局，看我稳稳拿下高光时刻！', desc: '30 秒挑战：如果 2027 是一部热血冒险动漫，给即将升级为「初中预备役」的自己写一句超燃主角开场白！', tip: '点一下下方「挂到树底心愿」，把这句话挂在树底吧。' },
    { id: 'sr-08', rarity: 'SR', category: '30秒挑战', title: '十秒设计未来小发明', wishLine: '2027 要把一个脑洞小发明变成真的！', desc: '30 秒挑战：闭眼 5 秒钟，想一件能帮小学生或家人解决小麻烦的神器（比如防忘带书包提醒徽章），并给它起个酷名字！', tip: '说不定用 AI 真的能把它做出来哦。' },

    // ---------- SSR · 隐藏预言 (4 张) ----------
    { id: 'ssr-01', rarity: 'SSR', category: '隐藏预言', title: '压轴题破译官', wishLine: '2027 难题卡壳三秒，灵光突然破冰而出！', desc: '超级隐藏预言：新的一年每逢卡壳的大题，大脑都会在深呼吸后「叮」一声亮起突破口，从容写出清晰步骤。', tip: '拿到这张卡的人，今年关键考试心态都会稳很多。' },
    { id: 'ssr-02', rarity: 'SSR', category: '隐藏预言', title: '全班最酷造物家', wishLine: '2027 用双手和 AI 造出能解决真问题的小作品！', desc: '超级隐藏预言：2027 年你会做出一个「同学追着问你怎么做的」专属网页、互动小工具或实体作品。', tip: '记住今天的创意火花，你比自己想象的更有创造力。' },
    { id: 'ssr-03', rarity: 'SSR', category: '隐藏预言', title: '跨年时间胶囊主理人', wishLine: '2027 年底拆封时，愿今天的心愿已悄悄兑现！', desc: '超级隐藏预言：你在 2027 元旦写下的那个小目标，会像一颗金种子一样慢慢长大，在年底给你一个意想不到的惊喜。', tip: '保存这张卡当「时间胶囊封面」，明年再翻出来对照！' },
    { id: 'ssr-04', rarity: 'SSR', category: '隐藏预言', title: '勇气满格守护星', wishLine: '2027 举手发言和上台展示时，稳稳接住掌声！', desc: '超级隐藏预言：哪怕上台前手心还有点紧，站上去开口那一秒气场全开，敢说、敢做、不内耗。', tip: '2027，勇敢的人先享受世界！' },

    // ---------- UR · 锦鲤王 (2 张) ----------
    { id: 'ur-01', rarity: 'UR', category: '锦鲤王 · 隐藏款', title: '2027 超级锦鲤烟花王', wishLine: '2027 锦鲤附体！满天金色烟花为你绽放！', desc: '千分之一级别的满级福气卡！全场已为你连放 5 朵跨年金色 3D 烟花大秀 —— 愿你 2027 好运爆棚、所遇皆惊喜！', tip: '全图鉴仅 2 张的 UR 典藏卡，快存图当 2027 开年好运壁纸！' },
    { id: 'ur-02', rarity: 'UR', category: '锦鲤王 · 隐藏款', title: '星穹许愿大收藏家', wishLine: '2027 星穹守护，闪闪发光做自己的大主角！', desc: '最闪亮的 2027 守岁金星！从六年级迈向更广阔的新一年，愿你的好奇心永远发亮，一路打怪升级超畅快！', tip: '快去把这枚 UR 卡晒到相册或挂上树底心愿吧！' },
];

let state = loadState();
let currentCard = null;
let flipTimer = 0;

let revealModal = null;
let cardFlipEl = null;
let albumModal = null;
let albumBtn = null;
let onWishAppliedCb = null;
let onDrawMoreCb = null;

function loadState() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (raw && Array.isArray(raw.unlocked)) {
            return {
                draws: Number(raw.draws) || 0,
                unlocked: raw.unlocked.filter((id) => BLINDBOX_CATALOG.some((c) => c.id === id)),
                hadSrPlus: !!raw.hadSrPlus,
            };
        }
    } catch {
        // ignore storage error
    }
    return { draws: 0, unlocked: [], hadSrPlus: false };
}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // ignore storage error
    }
}

function updateAlbumButtonLabel() {
    if (!albumBtn) return;
    const countEl = albumBtn.querySelector('.album-count');
    if (countEl) countEl.textContent = `${state.unlocked.length}/${BLINDBOX_CATALOG.length}`;
}

function pickWeightedRarity(isGolden, drawNumber) {
    // 第 10 抽保底 SSR+，第 5 抽保底 SR+
    if (drawNumber === 10) return Math.random() < 0.25 ? 'UR' : 'SSR';
    if (drawNumber === 5 && !state.hadSrPlus) {
        return Math.random() < 0.72 ? 'SR' : 'SSR';
    }

    const r = Math.random();
    if (isGolden) {
        if (r < 0.12) return 'UR';
        if (r < 0.45) return 'SSR';
        if (r < 0.85) return 'SR';
        return 'R';
    }
    if (r < 0.04) return 'UR';
    if (r < 0.18) return 'SSR';
    if (r < 0.50) return 'SR';
    return 'R';
}

function pickCardFromPool(rarity, drawNumber) {
    const unlockedSet = new Set(state.unlocked);
    const tierCards = BLINDBOX_CATALOG.filter((c) => c.rarity === rarity);
    const uncollectedTier = tierCards.filter((c) => !unlockedSet.has(c.id));

    if (uncollectedTier.length) {
        return uncollectedTier[Math.floor(Math.random() * uncollectedTier.length)];
    }

    // 前 5 抽绝不重复：若当前档已集齐，改从未解锁池挑一张
    if (drawNumber <= 5 || uncollectedTier.length === 0) {
        const allUncollected = BLINDBOX_CATALOG.filter((c) => !unlockedSet.has(c.id));
        if (allUncollected.length) {
            return allUncollected[Math.floor(Math.random() * allUncollected.length)];
        }
    }

    return tierCards[Math.floor(Math.random() * tierCards.length)];
}

export function drawBlindBox({ isGolden = false } = {}) {
    const nextDraw = state.draws + 1;
    const rarity = pickWeightedRarity(isGolden, nextDraw);
    const card = pickCardFromPool(rarity, nextDraw);
    const isNew = !state.unlocked.includes(card.id);

    state.draws = nextDraw;
    if (card.rarity !== 'R') state.hadSrPlus = true;
    if (isNew) state.unlocked.push(card.id);
    saveState();
    updateAlbumButtonLabel();

    return { card, isNew, isGolden, draws: state.draws, unlockedCount: state.unlocked.length };
}

function populateRevealCard(card, { isNew = false, isGolden = false } = {}) {
    currentCard = card;
    const meta = RARITY_META[card.rarity];

    const front = document.getElementById('bb-card-front');
    if (front) {
        front.dataset.rarity = card.rarity;
        front.style.background = meta.bg;
        front.style.setProperty('--rarity-color', meta.color);
        front.style.setProperty('--rarity-glow', meta.glow);
    }

    const rarityEl = document.getElementById('bb-rarity');
    if (rarityEl) rarityEl.textContent = meta.label;

    const catEl = document.getElementById('bb-category');
    if (catEl) catEl.textContent = card.category;

    const newBadge = document.getElementById('bb-new-badge');
    if (newBadge) {
        if (isNew) {
            newBadge.textContent = isGolden ? '金盒 · NEW!' : 'NEW!';
            newBadge.hidden = false;
        } else if (isGolden) {
            newBadge.textContent = '星光金盒';
            newBadge.hidden = false;
        } else {
            newBadge.hidden = true;
        }
    }

    const titleEl = document.getElementById('bb-title');
    if (titleEl) titleEl.textContent = card.title;

    const descEl = document.getElementById('bb-desc');
    if (descEl) descEl.textContent = card.desc;

    const tipEl = document.getElementById('bb-tip');
    if (tipEl) tipEl.textContent = card.tip;

    const countEl = document.getElementById('bb-progress');
    if (countEl) countEl.textContent = `图鉴进度 ${state.unlocked.length} / ${BLINDBOX_CATALOG.length}`;
}

export function showRevealModal(result) {
    if (!revealModal) return;
    populateRevealCard(result.card, { isNew: result.isNew, isGolden: result.isGolden });
    if (cardFlipEl) cardFlipEl.classList.remove('is-flipped');
    revealModal.hidden = false;
    if (flipTimer) clearTimeout(flipTimer);
    flipTimer = setTimeout(() => {
        if (cardFlipEl) cardFlipEl.classList.add('is-flipped');
    }, 90);
}

export function closeBlindBoxModals() {
    if (revealModal) revealModal.hidden = true;
    if (albumModal) albumModal.hidden = true;
}

export function renderAlbum() {
    const grid = document.getElementById('album-grid');
    const summary = document.getElementById('album-summary');
    if (!grid) return;

    const unlockedSet = new Set(state.unlocked);
    if (summary) {
        summary.textContent = `已解锁 ${state.unlocked.length} / ${BLINDBOX_CATALOG.length} 款（累计拆开 ${state.draws} 个盲盒）`;
    }

    grid.innerHTML = '';
    for (const card of BLINDBOX_CATALOG) {
        const unlocked = unlockedSet.has(card.id);
        const meta = RARITY_META[card.rarity];
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `album-slot ${unlocked ? 'is-unlocked' : 'is-locked'}`;
        cell.dataset.rarity = card.rarity;
        cell.style.setProperty('--rarity-color', meta.color);

        if (unlocked) {
            cell.innerHTML = `
                <span class="slot-rarity">${meta.short}</span>
                <span class="slot-cat">${card.category}</span>
                <strong class="slot-title">${card.title}</strong>
            `;
            cell.addEventListener('click', () => {
                if (albumModal) albumModal.hidden = true;
                showRevealModal({ card, isNew: false, isGolden: false });
            });
        } else {
            cell.disabled = true;
            cell.innerHTML = `
                <span class="slot-rarity">${meta.short}</span>
                <span class="slot-lock">?</span>
                <span class="slot-cat">未解锁</span>
            `;
        }
        grid.appendChild(cell);
    }
}

export function openAlbumModal() {
    if (!albumModal) return;
    renderAlbum();
    albumModal.hidden = false;
}

function wrapLines(ctx, text, maxWidth) {
    const lines = [];
    let current = '';
    for (const ch of String(text || '')) {
        const test = current + ch;
        if (ctx.measureText(test).width > maxWidth && current) {
            lines.push(current);
            current = ch;
        } else {
            current = test;
        }
    }
    if (current) lines.push(current);
    return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

export function renderBlindBoxCardCanvas(card) {
    const w = 900;
    const h = 1260;
    const meta = RARITY_META[card.rarity] || RARITY_META.R;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const paletteMap = {
        R: ['#0f234d', '#060a1c'],
        SR: ['#2d1457', '#0a081e'],
        SSR: ['#5b181f', '#120a24'],
        UR: ['#682814', '#16113a'],
    };
    const [topC, botC] = paletteMap[card.rarity] || paletteMap.R;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, topC);
    bg.addColorStop(1, botC);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.36, 20, w * 0.5, h * 0.36, 460);
    glow.addColorStop(0, meta.glow);
    glow.addColorStop(1, 'rgba(6, 9, 24, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // 星空细点（伪随机打散，避免等距斜线）
    for (let i = 0; i < 65; i++) {
        const h1 = Math.abs(Math.sin(i * 127.1 + 31.7) * 43758.5453) % 1;
        const h2 = Math.abs(Math.sin(i * 269.5 + 18.3) * 28461.9123) % 1;
        const sx = 72 + h1 * (w - 144);
        const sy = 76 + h2 * (h - 152);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 156, 0.58)' : 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) * 0.7 + 1.1, 0, Math.PI * 2);
        ctx.fill();
    }

    // 双层卡框
    drawRoundedRect(ctx, 42, 42, w - 84, h - 84, 34);
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 5;
    ctx.stroke();

    drawRoundedRect(ctx, 64, 64, w - 128, h - 128, 24);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 顶部标注
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 240, 208, 0.72)';
    ctx.font = '600 26px "Cinzel", "Noto Sans CJK SC", sans-serif';
    ctx.fillText('2027 新年心愿盲盒 · 六年级限定', w / 2, 146);

    // 稀有度徽章
    drawRoundedRect(ctx, w / 2 - 155, 186, 310, 62, 31);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.fill();
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = meta.color;
    ctx.font = '700 28px "Noto Sans CJK SC", sans-serif';
    ctx.fillText(meta.label, w / 2, 227);

    // 四芒大星徽章
    ctx.fillStyle = meta.color;
    ctx.beginPath();
    const sx = w / 2;
    const sy = 368;
    ctx.moveTo(sx, sy - 64);
    ctx.lineTo(sx + 16, sy - 16);
    ctx.lineTo(sx + 64, sy);
    ctx.lineTo(sx + 16, sy + 16);
    ctx.lineTo(sx, sy + 64);
    ctx.lineTo(sx - 16, sy + 16);
    ctx.lineTo(sx - 64, sy);
    ctx.lineTo(sx - 16, sy - 16);
    ctx.closePath();
    ctx.fill();

    // 分类
    ctx.fillStyle = 'rgba(255, 244, 224, 0.78)';
    ctx.font = '600 28px "Noto Sans CJK SC", sans-serif';
    ctx.fillText(`「 ${card.category} 」`, w / 2, 488);

    // 主标题（自动缩放防止过长折行）
    ctx.fillStyle = '#fff9ed';
    const titleFontSize = card.title.length > 9 ? 54 : 66;
    ctx.font = `700 ${titleFontSize}px "Noto Serif CJK SC", "Songti SC", serif`;
    ctx.fillText(card.title, w / 2, 578, w - 160);

    // 正文卡片区域
    drawRoundedRect(ctx, 108, 646, w - 216, 326, 24);
    ctx.fillStyle = 'rgba(6, 9, 24, 0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f8f0e2';
    ctx.font = '400 34px "Noto Sans CJK SC", sans-serif';
    const descLines = wrapLines(ctx, card.desc, w - 280);
    let dy = 720;
    for (const line of descLines.slice(0, 4)) {
        ctx.fillText(line, w / 2, dy);
        dy += 54;
    }

    ctx.fillStyle = meta.color;
    ctx.font = '500 25px "Noto Sans CJK SC", sans-serif';
    const tipLines = wrapLines(ctx, card.tip, w - 280);
    let ty = 924;
    for (const line of tipLines.slice(0, 2)) {
        ctx.fillText(line, w / 2, ty);
        ty += 34;
    }

    // 底部祝福语与图章
    ctx.fillStyle = 'rgba(255, 226, 156, 0.85)';
    ctx.font = '600 28px "Noto Serif CJK SC", serif';
    ctx.fillText(card.wishLine, w / 2, 1068, w - 160);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.font = '500 22px "Cinzel", "Noto Sans CJK SC", sans-serif';
    ctx.fillText('HAPPY NEW YEAR · 2027 WISH TREE', w / 2, 1148);

    return canvas;
}

export function renderBlindBoxCardDataURL(card = currentCard || BLINDBOX_CATALOG[0]) {
    return renderBlindBoxCardCanvas(card).toDataURL('image/png');
}

async function downloadCurrentCard(showToast) {
    if (!currentCard) return;
    const canvas = renderBlindBoxCardCanvas(currentCard);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
        if (showToast) showToast('生成盲盒图失败');
        return;
    }
    const url = URL.createObjectURL(blob);
    const ua = navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (isIOS) {
        window.open(url, '_blank');
    } else {
        const a = document.createElement('a');
        a.download = `newyear-2027-${currentCard.id}.png`;
        a.href = url;
        a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    if (showToast) showToast(`已保存「${currentCard.title}」盲盒卡`);
}

export function initBlindBox({ showToast, onDrawMore, onUrJackpot } = {}) {
    revealModal = document.getElementById('blindbox-modal');
    cardFlipEl = document.getElementById('bb-flip');
    albumModal = document.getElementById('album-modal');
    albumBtn = document.getElementById('album-btn');
    onWishAppliedCb = showToast;
    onDrawMoreCb = onDrawMore;

    updateAlbumButtonLabel();

    albumBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        openAlbumModal();
    });

    document.getElementById('album-close')?.addEventListener('click', () => {
        if (albumModal) albumModal.hidden = true;
    });
    albumModal?.addEventListener('click', (e) => {
        if (e.target === albumModal) albumModal.hidden = true;
    });

    document.getElementById('bb-close')?.addEventListener('click', () => {
        if (revealModal) revealModal.hidden = true;
    });
    revealModal?.addEventListener('click', (e) => {
        if (e.target === revealModal) revealModal.hidden = true;
    });

    document.getElementById('bb-save-btn')?.addEventListener('click', () => downloadCurrentCard(showToast));

    document.getElementById('bb-wish-btn')?.addEventListener('click', () => {
        if (!currentCard) return;
        setPersonalWish(currentCard.wishLine);
        if (onWishAppliedCb) onWishAppliedCb(`已把「${currentCard.title}」心愿挂到树底`);
    });

    document.getElementById('bb-more-btn')?.addEventListener('click', () => {
        if (revealModal) revealModal.hidden = true;
        if (onDrawMoreCb) onDrawMoreCb();
    });

    return {
        openFromGift(giftInfo = {}) {
            const res = drawBlindBox({ isGolden: !!giftInfo.isGolden });
            showRevealModal(res);
            if (res.card.rarity === 'UR' && onUrJackpot) onUrJackpot();
            return res;
        },
        getState() {
            return {
                draws: state.draws,
                unlockedCount: state.unlocked.length,
                total: BLINDBOX_CATALOG.length,
                unlocked: [...state.unlocked],
                currentCardId: currentCard ? currentCard.id : null,
            };
        },
    };
}
