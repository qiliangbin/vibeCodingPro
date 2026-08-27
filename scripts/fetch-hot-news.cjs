#!/usr/bin/env node
/**
 * 每日搞笑/奇葩新闻抓取工具（抖音自媒体素材）
 *
 * 功能：
 *   1. 从公开热榜源抓取当天热点新闻（百度热搜、今日头条、抖音）
 *   2. 用"搞笑/奇葩倾向词典"从标题中筛选出适合做搞笑短视频的真实新闻
 *   3. 为每条筛选出的新闻自动生成"轻松吐槽风"口播文案
 *   4. 汇总输出为一个 Markdown 文件，按日期保存到 news/markdown/
 *
 * 依赖：Node.js 18+（内置 https，无第三方依赖）
 *
 * 运行：npm run fetch  或  node scripts/fetch-hot-news.cjs
 * 可用参数：
 *   node fetch-funny-news.js --date 2025-08-21  指定日期（默认今天，用于补历史/测试）
 *   node fetch-funny-news.js --top 40           最多保留前 N 条（默认 40，供下拉分批加载）
 */
"use strict";

const https = require("https");
const http = require("http");
const fs = require("fs");
const path = require("path");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

/* ------------------------------------------------------------------ *
 *  抓取
 * ------------------------------------------------------------------ */
function httpGet(url, { headers = {}, timeout = 20000 } = {}) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith("https") ? https : http;
    const req = mod.get(
      url,
      { headers: { "User-Agent": UA, Accept: "*/*", ...headers } },
      (res) => {
        // 处理重定向
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const next = res.headers.location.startsWith("http")
            ? res.headers.location
            : new URL(res.headers.location, url).toString();
          return resolve(httpGet(next, { headers, timeout }));
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          resolve({ status: res.statusCode, headers: res.headers, body: buf });
        });
      }
    );
    req.setTimeout(timeout, () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
}

/** 让脚本持有完整中文状态，用于展示抓取状态 */
function log(msg) {
  const now = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  console.log(`[${now}] ${msg}`);
}

/* ------------------------------------------------------------------ *
 *  各数据源解析
 * ------------------------------------------------------------------ */

/** 百度热搜榜（无需登录，返回 HTML） */
async function fetchBaiduHot() {
  const r = await httpGet("https://top.baidu.com/board?platform=pc&sa=pcindex_entry");
  const html = r.body.toString("utf8");
  const items = [];
  // 百度移动/部分版本会给 c-single-text-ellipsis；兼容多种写法
  const re = /c-single-text-ellipsis[^>]*>([^<]{2,60})</g;
  let m;
  while ((m = re.exec(html))) {
    const t = m[1].trim();
    if (t.length >= 2) items.push(t);
  }
  // 兜底：如果是其它结构，尝试找 title span
  if (items.length === 0) {
    const re2 = /<span[^>]*class="[^"]*title[^"]*"[^>]*>([^<]{2,40})</g;
    while ((m = re2.exec(html))) {
      const t = m[1].trim();
      if (t.length >= 2) items.push(t);
    }
  }
  return dedupe(items).map((title) => ({ title, source: "百度热搜" }));
}

/** 今日头条热榜（JSON API，真实热点新闻） */
async function fetchToutiao() {
  const r = await httpGet(
    "https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc",
    { headers: { Referer: "https://www.toutiao.com/" } }
  );
  const j = JSON.parse(r.body.toString("utf8"));
  const list = (j.data && Array.isArray(j.data)) ? j.data : [];
  return list.map((v) => ({
    title: (v.Title || v.title || "").trim(),
    source: "今日头条",
    url: "",
  }));
}

/** 抖音热榜（JSON API，真实热点话题） */
async function fetchDouyin() {
  const url =
    "https://www.douyin.com/aweme/v1/web/hot/search/list/?device_platform=webapp&aid=6383&channel=channel_pc_web&detail_list=1&source=6&pc_client_type=1&version_code=170400&version_name=17.4.0";
  const r = await httpGet(url, { headers: { Referer: "https://www.douyin.com/" } });
  const j = JSON.parse(r.body.toString("utf8"));
  const list = (j.data && (j.data.word_list || j.data.hot_list)) || [];
  const items = [];
  for (const x of list) {
    const t = (x.word || x.sentence || "").toString().trim();
    if (t.length >= 2) items.push({ title: t, source: "抖音", url: "" });
  }
  return dedupe(items.map((i) => i.title)).map((title) => ({ title, source: "抖音", url: "" }));
}

function dedupe(arr) {
  const seen = new Set();
  return arr.filter((x) => {
    if (seen.has(x)) return false;
    seen.add(x);
    return true;
  });
}

/* ------------------------------------------------------------------ *
 *  搞笑/奇葩倾向筛选词典
 * ------------------------------------------------------------------ */

// 命中任一词即视为"搞笑/奇葩/离谱/话题向"，从真实热点新闻里筛
const FUNNY_PATTERN = [
  "走红", "爆火", "出圈", "离谱", "奇葩", "魔性", "无语", "神操作", "骚操作",
  "沙雕", "整活", "迷惑", "惊呆", "太好笑", "翻车", "社死", "小丑", "神回复",
  "脑洞", "网友炸锅", "网友评论", "怒怼", "吐槽",
  "1元", "一块钱", "免费", "省钱",
  // 民生/社会向的"奇葩/趣闻"常见词
  "该不该", "能否", "为何", "竟然", "居然", "没想到", "后悔", "惹", "坑",
  "违", "禁", "官方解答", "男子", "女子", "大爷", "大妈", "老人", "太爷爷", "小伙",
  "外卖", "摊", "相亲", "结婚", "离婚", "出轨", "家长", "孩子", "小学生", "中学生",
  "狗狗", "猫咪", "宠物", "老板", "打工人", "辞职", "中奖", "彩票", "摆摊",
  "自驾", "进藏", "爆改", "改造", "争议", "热议", "网友",
];

/** 判定一条标题是否偏向搞笑/奇葩 */
function isFunny(title) {
  if (!title) return false;
  return FUNNY_PATTERN.some((kw) => title.includes(kw));
}

// 排除明显不适合做搞笑素材的标题（灾难/时政/严肃民生/纯体育成绩）
const EXCLUDE_PATTERN = [
  "逝世", "遇难", "死亡", "大火", "爆炸", "被杀", "枪击", "地震", "台风", "预警",
  "遇害", "命案", "身亡", "失联", "遇险", "伤亡",
  "会谈", "强调", "外交部", "国防部", "主席", "总书记", "总理", "总统", "协定",
  "签署", "制裁", "演习", "军演", "驻军", "敌对", "侵犯", "紧急",
  "奥运", "总决赛", "世锦赛", "发布会", "财报", "涨跌", "下跌", "股",
  // 明显蹭热点的影视/网文/短剧词
  "票房", "剧集", "动漫", "手游", "游戏", "发布新作",
  // 网文短剧/追剧刷榜句式（今日头条/抖音热榜常见）
  "太太想跟你离婚", "封总", "夫人", "总裁", "战神", "逆袭", "赘婿", "修罗",
  "武神", "剑来", "修仙", "系统", "偷听心", "我吃奶", "大荒", "帝尊", "飞升",
];

function keep(title) {
  return !EXCLUDE_PATTERN.some((kw) => title.includes(kw));
}

/* ------------------------------------------------------------------ *
 *  轻松吐槽风口播文案生成
 * ------------------------------------------------------------------ */

/**
 * 生成一条"轻松吐槽风"口播文案。
 * 模板：开头用"刷到一个离谱的新闻"这类钩子 -> 讲清事情 -> 吐槽一句 -> 设问收尾。
 */
function makeScript(item, idx) {
  const t = item.title;
  const source = item.source;
  const openers = [
    `家人们谁懂啊，今天热搜上有个事儿真是让人哭笑不得——${t}。`,
    `刷到一个离谱的新闻，我愣是看了两遍：${t}。`,
    `今天全网都在聊的一个梗，必须跟你们唠唠——${t}。`,
    `朋友们，说出来你可能不信，${t}。`,
    `咱就是说，这世界果然每天都有新花样，${t}。`,
  ];
  const opener = openers[idx % openers.length];
  const middle = `反正我看到原帖的时候，评论区已经乐翻了，有人说这叫"新时代的神操作"，还有人说"编剧都不敢这么写"。`;
  const punch = `不过话说回来，咱就当个乐子看看，别当真。`;
  const closer = `你们觉得这事儿离谱吗？评论区聊聊，觉得离谱的扣个1！`;
  return [opener, middle, punch, closer].join("\n");
}

/* ------------------------------------------------------------------ *
 *  输出
 * ------------------------------------------------------------------ */
function buildMarkdown(dateStr, items) {
  const lines = [];
  lines.push(`# 每日搞笑/奇葩新闻素材 · ${dateStr}`);
  lines.push("");
  lines.push(`> 共筛选出 ${items.length} 条适合做搞笑短视频的素材，每条附"轻松吐槽风"口播文案草稿。`);
  lines.push("> 来源：百度热搜 / 今日头条 / 抖音 · 生成时间自动记录");
  lines.push("");
  lines.push("---");
  lines.push("");
  items.forEach((it, i) => {
    lines.push(`## ${i + 1}. ${it.title}`);
    lines.push("");
    lines.push(`**来源：** ${it.source}${it.url ? ` · [链接](${it.url})` : ""}`);
    lines.push("");
    lines.push(`**轻松吐槽风口播文案：**`);
    lines.push("");
    lines.push(makeScript(it, i)
      .split("\n")
      .map((s) => `> ${s}`)
      .join("\n"));
    lines.push("");
    lines.push("---");
    lines.push("");
  });
  lines.push(`*End · 共 ${items.length} 条*`);
  return lines.join("\n");
}

/* ------------------------------------------------------------------ *
 *  主流程
 * ------------------------------------------------------------------ */
async function main() {
  const argv = process.argv.slice(2);
  const getArg = (name, def) => {
    const i = argv.indexOf(name);
    return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
  };
  const dateStr = getArg("--date", new Date().toLocaleDateString("sv-SE").slice(0, 10)); // YYYY-MM-DD
  const topN = Math.max(8, parseInt(getArg("--top", "40"), 10));

  // 1) 并行抓取各源
  log("开始抓取各热榜源...");
  const jobs = [
    { name: "百度热搜", fn: fetchBaiduHot },
    { name: "今日头条", fn: fetchToutiao },
    { name: "抖音", fn: fetchDouyin },
  ];

  const results = await Promise.all(
    jobs.map(async (j) => {
      try {
        const items = await j.fn();
        log(`  ✓ ${j.name}: 抓到 ${items.length} 条`);
        return items;
      } catch (e) {
        log(`  ✗ ${j.name} 失败: ${e.message}`);
        return [];
      }
    })
  );

  const all = results.flat();
  if (all.length === 0) {
    log("错误：所有源都抓取失败，没有可用数据。");
    process.exit(1);
  }

  // 2) 筛选搞笑/奇葩 + 排除负面
  //    百度/头条/抖音均为真实热点新闻，命中搞笑特征词即可，再经强排除过滤噪音。
  let picks = all.filter((it) => {
    if (!keep(it.title)) return false;
    return isFunny(it.title);
  });
  // 去重（按标题）
  picks = dedupeItems(picks);
  // 排序：新闻源权重排序；同源保持原顺序
  const sourceRank = { "百度热搜": 0, "今日头条": 1, "抖音": 2 };
  picks.sort((a, b) => (sourceRank[a.source] ?? 9) - (sourceRank[b.source] ?? 9));
  // 截断
  picks = picks.slice(0, topN);

  log(`共抓 ${all.length} 条，筛选出搞笑/奇葩 ${picks.length} 条（截断为前 ${topN} 条）`);
  log("---- 精选条目 ----");
  picks.forEach((p, i) => log(`  ${i + 1}. ${p.title}`));

  // 3) 输出文件
  const outDir = path.join(__dirname, "markdown");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const filePath = path.join(outDir, `素材-${dateStr}.md`);
  fs.writeFileSync(filePath, buildMarkdown(dateStr, picks), "utf8");
  log(`✔ 已保存到：${filePath}`);

  // 4) 同时导出 JSON（供可视化页面 / 后端接口使用）
  const json = {
    date: dateStr,
    generatedAt: new Date().toISOString(),
    total: picks.length,
    items: picks.map((it, i) => ({
      index: i + 1,
      title: it.title,
      source: it.source,
      url: it.url || "",
      script: makeScript(it, i),
    })),
  };

  // 数据目录：优先 NEWS_DATA_DIR，默认 hot-news-hub/data
  const newsDataDir =
    process.env.NEWS_DATA_DIR ||
    path.join(path.dirname(__dirname), "data");
  const markdownDir = path.join(__dirname, "markdown");
  for (const dir of [newsDataDir, markdownDir]) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
  const jsonPath = path.join(newsDataDir, `素材-${dateStr}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(json, null, 2), "utf8");
  log(`✔ 已导出 JSON：${jsonPath}`);

  const latestPath = path.join(newsDataDir, "latest.json");
  fs.writeFileSync(latestPath, JSON.stringify(json, null, 2), "utf8");
  const latestHuman = path.join(markdownDir, "latest.json");
  fs.writeFileSync(latestHuman, JSON.stringify(json, null, 2), "utf8");
  log(`✔ 已更新 latest.json（共 ${picks.length} 条）`);
}

function dedupeItems(arr) {
  const seen = new Set();
  return arr.filter((x) => {
    if (seen.has(x.title)) return false;
    seen.add(x.title);
    return true;
  });
}

main().catch((e) => {
  console.error("运行出错：", e);
  process.exit(1);
});
