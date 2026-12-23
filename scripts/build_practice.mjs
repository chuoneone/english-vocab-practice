#!/usr/bin/env node
// 單字表＋插圖 → 一個可以直接打開的 HTML（總覽、看中選英、聽力、拼字、字卡、PDF 測驗卷）
// 用法：node build_practice.mjs <words.json> <輸出資料夾>
// words.json：{ "title": "U3 野餐", "file": "檔名(可省略)", "minutes": 7, "imgDir": "img",
//   "groups": [ { "title": "單字 1 ~ 8"(可省略), "words": [ { "en": "apple", "zh": "蘋果", "img": "可省略", "emoji": "🍎" } ] } ] }
//   英文備課包（english-prep-pack）的 vocab.json 可以直接用：text＝en、組的 name 會接在組名後面
//   也可以不寫 groups，改寫 "words": [...] 和 "groupSize": 8，會自動分組
// 圖片依序找：img 指定的檔 → imgDir/<單字>.png/.webp/.jpg/.svg → emoji → 沒有圖
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [cfgPath, outDir] = process.argv.slice(2);
if (!cfgPath || !outDir) { console.error('用法：node build_practice.mjs <words.json> <輸出資料夾>'); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8').replace(/^\uFEFF/, ''));
const base = path.dirname(path.resolve(cfgPath));
const imgDir = path.resolve(base, cfg.imgDir || 'img');
let warn = 0;
const w = (m) => { warn++; console.log('⚠ ' + m); };
const die = (m) => { console.error('✗ ' + m); process.exit(1); };

if (!cfg.title) die('words.json 要有 title（例如 "U3 野餐"）');
let groups = cfg.groups;
if (!groups) {
  const all = cfg.words || [], n = Math.max(1, Math.ceil(all.length / (cfg.groupSize || 10)));
  // 平均分，避免最後一組只剩一兩個字
  const size = Math.floor(all.length / n), extra = all.length % n;
  let at = 0;
  groups = Array.from({ length: n }, (_, i) => { const k = size + (i < extra ? 1 : 0); at += k; return { words: all.slice(at - k, at) }; });
}

async function picture(word) {
  const name = word.en.replace(/\./g, '').trim().replace(/\s+/g, '_');
  const tries = word.img ? [path.resolve(base, word.img)] : ['png', 'webp', 'jpg', 'jpeg', 'svg'].map((e) => path.join(imgDir, `${name}.${e}`));
  const file = tries.find((f) => fs.existsSync(f));
  if (word.img && !file) w(`${word.en}：找不到圖 ${word.img}`);
  if (file) {
    const buf = fs.readFileSync(file);
    if (/\.svg$/i.test(file)) return 'data:image/svg+xml;base64,' + buf.toString('base64');
    const im = await loadImage(buf), S = 480, k = Math.min(S / im.width, S / im.height);
    const c = createCanvas(S, S), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); // 不是正方形就補白邊，免得網頁裁掉主體
    x.drawImage(im, (S - im.width * k) / 2, (S - im.height * k) / 2, im.width * k, im.height * k);
    return 'data:image/webp;base64,' + c.toBuffer('image/webp', 82).toString('base64');
  }
  if (word.emoji) {
    const n = [...new Intl.Segmenter().segment(word.emoji)].length;
    return 'data:image/svg+xml;base64,' + Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#fff"/><text x="200" y="205" font-size="${Math.round(240 / Math.max(1, n * 0.8))}" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji">${word.emoji}</text></svg>`).toString('base64');
  }
  w(`${word.en}：沒有圖（聽力會顯示空白圖示）`);
  return '';
}

const quizzes = {};
let start = 1;
for (const [i, g] of groups.entries()) {
  const words = (g.words || []).map((v) => ({ ...v, en: v.en || v.text }));
  if (!words.length) die(`第 ${i + 1} 組沒有單字`);
  const label = g.title || `單字 ${start} ~ ${start + words.length - 1}${g.name ? ' ' + g.name : ''}`;
  if (words.length < 4) w(`${label}：只有 ${words.length} 個字，選項會不到 4 個`);
  if (words.length > 12) w(`${label}：${words.length} 個字，一次練太多，建議拆組`);
  const en = new Set(), zh = new Map(), vocabulary = [];
  for (const v of words) {
    if (!v.en || !v.zh) die(`${label}：每個字都要有 en 和 zh（${JSON.stringify(v)}）`);
    if (/[<>"&`]/.test(v.en + v.zh)) die(`${v.en}：不能用 < > " & 符號`);
    if (!/[a-z]/i.test(v.en) || /[^a-zA-Z .,'’!?\-]/.test(v.en)) w(`${v.en}：有英文字母以外的字，拼字時會直接顯示`);
    if (en.has(v.en.toLowerCase())) die(`${label}：${v.en} 重複`);
    if (zh.has(v.zh)) w(`${label}：${zh.get(v.zh)} 和 ${v.en} 的中文都是「${v.zh}」，看中選英會有兩個對的，請把中文寫清楚`);
    en.add(v.en.toLowerCase()); zh.set(v.zh, v.en);
    vocabulary.push({ chinese: v.zh, english: v.en, image: await picture(v) });
  }
  quizzes[`g${i + 1}`] = { title: label, unitName: cfg.title, vocabulary };
  start += words.length;
}
const id = crypto.createHash('md5').update(cfg.title + Object.values(quizzes).flatMap((q) => q.vocabulary.map((v) => v.english)).join('|')).digest('hex').slice(0, 10);
const data = JSON.stringify({ id, title: cfg.title, seconds: Math.round((cfg.minutes || 7) * 60), quizzes }).replace(/</g, '\\u003c');
const html = fs.readFileSync(path.join(HERE, '../assets/template.html'), 'utf8').replace('/*__VOCAB_SET__*/null', () => data);
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${(cfg.file || cfg.title + '_單字練習').replace(/[\\/:*?"<>|]/g, '_')}.html`);
fs.writeFileSync(out, html);
console.log(`✓ ${out}（${groups.length} 組、${start - 1} 字、${Math.round(html.length / 1024)} KB）${warn ? `，有 ${warn} 個 ⚠ 要處理` : ''}`);
