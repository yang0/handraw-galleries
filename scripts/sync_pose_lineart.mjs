#!/usr/bin/env node
/**
 * Generate Handraw Format 1 Gallery Manifest for pig3three/pose-lineart-gallery.
 * Source: https://github.com/pig3three/pose-lineart-gallery (608 pose lineart grids)
 * Mirror: https://gitee.com/yang02010/pose-lineart-gallery
 * License: 光影有招线稿集宽松许可（附带署名要求）1.0 (pigthree)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'galleries', 'pose-lineart');
const OUT_FILE = path.join(OUT_DIR, 'pose-lineart.json');

const MAPPING_URLS = [
  'https://gitee.com/yang02010/pose-lineart-gallery/raw/main/filename_mapping.json',
  'https://raw.githubusercontent.com/pig3three/pose-lineart-gallery/main/filename_mapping.json',
];

const ENCODED_DIR = encodeURIComponent('姿势线稿');
const GITEE_IMG_BASE = `https://gitee.com/yang02010/pose-lineart-gallery/raw/main/${ENCODED_DIR}/`;
const GITHUB_IMG_BASE = `https://raw.githubusercontent.com/pig3three/pose-lineart-gallery/main/${ENCODED_DIR}/`;

const CATEGORY_RULES = [
  { id: 'hanfu', name: '古风汉服', re: /古风|汉服|旗袍|唐装|团扇|新中式|马面裙|油纸伞/ },
  { id: 'group', name: '双人多人', re: /双人|多人|情侣|闺蜜|合影|合照|三人|两人/ },
  { id: 'sitting', name: '坐姿参考', re: /坐姿|坐着|透明椅|椅子|凳|沙发|席地|跪坐|盘腿|台阶|趴/ },
  { id: 'props', name: '道具互动', re: /抱花|花|伞|扇|包|书|杯|咖啡|相机|吉他|球|帽|眼镜|墨镜|手机|耳机|玩偶|气球|猫|狗|树|栏杆|车/ },
  { id: 'dress', name: '裙装姿态', re: /裙|吊带|抹胸|纱裙|百褶裙|长裙|短裙|连衣裙|格裙/ },
];

function classifyItem(rawText) {
  for (const rule of CATEGORY_RULES) {
    if (rule.re.test(rawText)) return { id: rule.id, name: rule.name };
  }
  return { id: 'casual', name: '日常休闲' };
}

async function fetchMapping() {
  let lastErr;
  for (const url of MAPPING_URLS) {
    try {
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'handraw-galleries-sync/1.0' },
        signal: AbortSignal.timeout(30_000),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('failed to fetch filename_mapping.json');
}

async function main() {
  const mapping = await fetchMapping();
  const entries = Object.entries(mapping).sort(([a], [b]) => a.localeCompare(b));
  const categoryCounts = new Map();

  const items = entries.map(([fileName, origName], idx) => {
    const numMatch = fileName.match(/(\d+)/);
    const seq = numMatch ? numMatch[1].padStart(4, '0') : String(idx + 1).padStart(4, '0');
    const itemId = `PL-${seq}`;

    const stem = String(origName || fileName).replace(/\.[^.]+$/, '');
    const rawParts = stem
      .split('_')
      .map((s) => s.trim())
      .filter((s) => s && !/^\d+$/.test(s) && s.toLowerCase() !== 'pose');

    const dedupTags = [];
    const seen = new Set();
    for (const p of rawParts) {
      const k = p.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        dedupTags.push(p);
      }
    }

    const joined = dedupTags.join(' ');
    const cat = classifyItem(joined);
    categoryCounts.set(cat.name, (categoryCounts.get(cat.name) || 0) + 1);

    const shortTitle = dedupTags.length
      ? dedupTags.slice(0, 4).join(' · ')
      : `拍照姿势线稿 ${seq}`;
    const displayName = `${seq} · ${shortTitle}`;
    const traits = dedupTags.length ? dedupTags.join(' · ') : '九宫格拍照姿势线稿';
    const promptZh = dedupTags.length
      ? `参考九宫格拍照姿势线稿的动作与构图：${dedupTags.join('、')}`
      : '参考九宫格拍照姿势线稿的人物动作与构图';

    return {
      id: itemId,
      name: displayName,
      category: cat.id,
      categoryName: cat.name,
      tags: [itemId, cat.name, ...dedupTags],
      traits,
      promptZh,
      remoteThumb: fileName,
      remoteImage: fileName,
      source: 'third-party',
      author: 'pigthree · https://github.com/pig3three/pose-lineart-gallery',
      meta: {
        displayCode: itemId,
        kind: 'pose',
        originalName: origName,
        localOnly: true,
      },
    };
  });

  const manifest = {
    format: 1,
    id: 'pose-lineart',
    version: '1.0.0',
    name: '光影有招 · 姿势线稿',
    nameEn: 'Pose Lineart Gallery',
    description:
      '608 张九宫格拍照姿势线稿集，覆盖日常休闲、裙装姿态、道具互动、坐姿参考与古风汉服。姿势线稿来源：pigthree · https://github.com/pig3three/pose-lineart-gallery',
    icon: '📷',
    author: 'pigthree',
    license: 'Custom Attribution 1.0 (pigthree)',
    upstreamUrl: 'https://github.com/pig3three/pose-lineart-gallery',
    attribution:
      'pose-lineart-gallery by pigthree (https://github.com/pig3three/pose-lineart-gallery) — Custom Attribution 1.0 (see galleries/pose-lineart/LICENSE). 姿势线稿来源：pigthree · https://github.com/pig3three/pose-lineart-gallery',
    promptRole: 'pose',
    supportsRefImage: true,
    localOnly: true,
    multiVariant: false,
    imageBaseUrl: GITEE_IMG_BASE,
    imageMirrors: {
      gitee: GITEE_IMG_BASE,
      github: GITHUB_IMG_BASE,
    },
    items,
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`Generated ${OUT_FILE} with ${items.length} items.`);
  console.log('Categories:', Object.fromEntries(categoryCounts));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
