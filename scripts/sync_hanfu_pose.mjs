#!/usr/bin/env node
/**
 * Converts upstream ban-ge/hanfu-pose data/*.json into
 * Handraw Standard Gallery Manifest v1 (format: 1) JSON files.
 *
 * Upstream: https://github.com/ban-ge/hanfu-pose (MIT License)
 * Usage:    node scripts/sync_hanfu_pose.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'galleries', 'hanfu-pose');

const UPSTREAM_REPO = 'https://github.com/ban-ge/hanfu-pose';
const HANFU_ATTRIBUTION = 'hanfu-pose by ban-ge (https://github.com/ban-ge/hanfu-pose) — code MIT, original images CC BY 4.0. Images are loaded on demand directly from upstream as visual references only.';
const PINNED_REF = 'ad30a9c8c683511ddc931e592a66d1bb4ccbed05';
const RAW_BASE = `https://raw.githubusercontent.com/ban-ge/hanfu-pose/${PINNED_REF}/`;

const GITEE_MIRRORS = {
  poses: 'https://gitee.com/yang02010/hanfu-pose-poses/raw/main/',
  costumes: 'https://gitee.com/yang02010/hanfu-pose-costumes/raw/main/',
  heads: 'https://gitee.com/yang02010/hanfu-pose-heads/raw/main/',
};

function firstNonEmpty(...vals) {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

function cleanRel(p) {
  return String(p || '').replace(/^\/+/, '').trim();
}

function uniqTags(list) {
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const s = String(raw || '').trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

async function fetchUpstreamJSON(relPath) {
  const url = RAW_BASE + cleanRel(relPath);
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'handraw-gallery-sync/1.0' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} from ${url}`);
  }
  return await resp.json();
}

function buildPoses(doc) {
  const variantSpecs = [
    ['front', 'front', '正面', 'Front'],
    ['diag', 'diagonal', '斜侧', 'Three-quarter'],
    ['side', 'side', '侧面', 'Side'],
    ['high', 'high', '俯拍', 'High angle'],
    ['low', 'low', '仰拍', 'Low angle'],
  ];

  const items = [];
  for (const p of doc.items || []) {
    const id = firstNonEmpty(p.id);
    const files = p.files || {};
    if (!id) continue;

    const variants = [];
    for (const [srcKey, key, label, labelEn] of variantSpecs) {
      const rel = cleanRel(files[srcKey]);
      if (!rel) continue;
      variants.push({
        key,
        label,
        labelEn,
        remoteThumb: rel,
        remoteImage: rel,
      });
    }
    const exampleFull = cleanRel(files['example-full'] || files.example);
    const exampleThumb = cleanRel(files.example || files['example-full']);
    if (exampleFull) {
      variants.push({
        key: 'example',
        label: '拟拍示例',
        labelEn: 'Styled Example',
        remoteThumb: exampleThumb,
        remoteImage: exampleFull,
      });
    }
    if (variants.length === 0) continue;

    const name = firstNonEmpty(p.name, p.display_code, id);
    const cat = firstNonEmpty(p.pose_category, '其他');
    const era = firstNonEmpty(p.era);
    const summary = firstNonEmpty(p.summary);
    const displayCode = firstNonEmpty(p.display_code);
    const angleCount = variants.filter((v) => v.key !== 'example').length;
    const primaryThumb = cleanRel(files.front || variants[0].remoteThumb);
    const primaryImg = cleanRel(files.front || variants[0].remoteImage);

    const tags = uniqTags([
      displayCode,
      id,
      cat,
      era && era !== '通用' ? era : '',
      p.gender && p.gender !== '通用' ? p.gender : '',
      p.age && p.age !== '成年' ? p.age : '',
    ]);

    const traitParts = [
      cat,
      era && era !== '通用' ? `${era}风` : '',
      angleCount > 0 ? `${angleCount}视角` : '',
      exampleFull ? '含拟拍示例' : '',
    ].filter(Boolean);

    items.push({
      id,
      name,
      category: cat,
      categoryName: cat,
      tags,
      traits: traitParts.join(' · '),
      promptZh: `参考古风人物姿态：${name}${summary ? `（${summary}）` : ''}`,
      remoteThumb: primaryThumb,
      remoteImage: primaryImg,
      variants,
      source: 'third-party',
      author: 'ban-ge / hanfu-pose (CC-BY-4.0)',
      meta: {
        displayCode,
        era,
        gender: firstNonEmpty(p.gender),
        age: firstNonEmpty(p.age),
        localOnly: true,
      },
    });
  }

  return {
    format: 1,
    id: 'hanfu-poses',
    version: '1.0.1',
    name: '汉服姿态图鉴',
    nameEn: 'Hanfu Poses',
    description: `形与衣 · ${items.length} 组古风人物姿态 × 5 视角（正面/斜侧/侧面/俯拍/仰拍）与拟拍示例参考（CC-BY-4.0）。`,
    icon: '🏮',
    author: 'ban-ge',
    license: 'CC-BY-4.0',
    upstreamUrl: UPSTREAM_REPO,
    attribution: HANFU_ATTRIBUTION,
    promptRole: 'pose',
    supportsRefImage: true,
    localOnly: true,
    multiVariant: true,
    imageBaseUrl: GITEE_MIRRORS.poses,
    imageMirrors: {
      gitee: GITEE_MIRRORS.poses,
      github: RAW_BASE,
    },
    items,
  };
}

function buildCostumes(doc) {
  const items = [];
  for (const c of doc.items || []) {
    const id = firstNonEmpty(c.id);
    const front = cleanRel(c.views?.front);
    if (!id || !front) continue;

    const name = firstNonEmpty(c.name, c.display_code, id);
    const era = firstNonEmpty(c.era, '通用');
    const kindLabel = c.kind === 'inner' ? '内搭' : '服装';
    const family = firstNonEmpty(c.costume_family);
    const gender = firstNonEmpty(c.gender);
    const summary = firstNonEmpty(c.summary);
    const displayCode = firstNonEmpty(c.display_code);
    const seasons = Array.isArray(c.seasons) ? c.seasons : [];

    const tags = uniqTags([
      displayCode,
      id,
      era,
      kindLabel,
      family,
      gender && gender !== '通用' ? gender : '',
      c.age && c.age !== '成年' ? c.age : '',
      ...seasons,
    ]);

    const traits = [era, family || kindLabel, gender && gender !== '通用' ? gender : ''].filter(Boolean).join(' · ');

    items.push({
      id,
      name,
      category: era,
      categoryName: era,
      tags,
      traits,
      promptZh: `参考汉服${kindLabel}：${name}${summary ? `，${summary}` : ''}`,
      remoteThumb: front,
      remoteImage: front,
      source: 'third-party',
      author: 'ban-ge / hanfu-pose (CC-BY-4.0)',
      meta: {
        displayCode,
        kind: firstNonEmpty(c.kind),
        era,
        costumeFamily: family,
        gender,
        age: firstNonEmpty(c.age),
        localOnly: true,
      },
    });
  }

  return {
    format: 1,
    id: 'hanfu-costumes',
    version: '1.0.1',
    name: '汉服衣装图鉴',
    nameEn: 'Hanfu Costumes',
    description: `形与衣 · ${items.length} 套历代汉服与内搭参考（覆盖秦汉唐宋元明清等朝代），自带详细形制与配色描述（CC-BY-4.0）。`,
    icon: '👘',
    author: 'ban-ge',
    license: 'CC-BY-4.0',
    upstreamUrl: UPSTREAM_REPO,
    attribution: HANFU_ATTRIBUTION,
    promptRole: 'costume',
    supportsRefImage: true,
    localOnly: true,
    multiVariant: false,
    imageBaseUrl: GITEE_MIRRORS.costumes,
    imageMirrors: {
      gitee: GITEE_MIRRORS.costumes,
      github: RAW_BASE,
    },
    items,
  };
}

function buildHeads(doc) {
  const headTypeLabels = {
    hairstyle: '发型',
    headwear: '头饰',
  };

  const items = [];
  for (const h of doc.items || []) {
    const id = firstNonEmpty(h.id);
    const front = cleanRel(h.views?.front);
    if (!id || !front) continue;

    const name = firstNonEmpty(h.name, h.display_code, id);
    const era = firstNonEmpty(h.era, '通用');
    const headLabel = headTypeLabels[h.head_type] || firstNonEmpty(h.head_type, '发型头饰');
    const gender = firstNonEmpty(h.gender);
    const summary = firstNonEmpty(h.summary);
    const displayCode = firstNonEmpty(h.display_code);
    const applicableEras = Array.isArray(h.applicable_eras) ? h.applicable_eras : [];

    const tags = uniqTags([
      displayCode,
      id,
      era,
      headLabel,
      gender && gender !== '通用' ? gender : '',
      h.age && h.age !== '成年' ? h.age : '',
      ...applicableEras,
    ]);

    const traits = [era, headLabel, gender && gender !== '通用' ? gender : ''].filter(Boolean).join(' · ');

    items.push({
      id,
      name,
      category: era,
      categoryName: era,
      tags,
      traits,
      promptZh: `参考古风${headLabel}：${name}${summary ? `，${summary}` : ''}`,
      remoteThumb: front,
      remoteImage: front,
      source: 'third-party',
      author: 'ban-ge / hanfu-pose (CC-BY-4.0)',
      meta: {
        displayCode,
        headType: firstNonEmpty(h.head_type),
        era,
        gender,
        age: firstNonEmpty(h.age),
        localOnly: true,
      },
    });
  }

  return {
    format: 1,
    id: 'hanfu-heads',
    version: '1.0.1',
    name: '汉服发饰图鉴',
    nameEn: 'Hanfu Hairstyles & Headwear',
    description: `形与衣 · ${items.length} 组历代汉服发型与头饰单品参考，支持按朝代检索与造型入图（CC-BY-4.0）。`,
    icon: '🪮',
    author: 'ban-ge',
    license: 'CC-BY-4.0',
    upstreamUrl: UPSTREAM_REPO,
    attribution: HANFU_ATTRIBUTION,
    promptRole: 'face',
    supportsRefImage: true,
    localOnly: true,
    multiVariant: false,
    imageBaseUrl: GITEE_MIRRORS.heads,
    imageMirrors: {
      gitee: GITEE_MIRRORS.heads,
      github: RAW_BASE,
    },
    items,
  };
}

async function main() {
  const [poseDoc, garmentDoc, headDoc] = await Promise.all([
    fetchUpstreamJSON('data/pose-images.json'),
    fetchUpstreamJSON('data/garment-images.json'),
    fetchUpstreamJSON('data/head-images.json'),
  ]);

  const outputs = [
    ['hanfu-poses.json', buildPoses(poseDoc)],
    ['hanfu-costumes.json', buildCostumes(garmentDoc)],
    ['hanfu-heads.json', buildHeads(headDoc)],
  ];

  await fs.mkdir(OUT_DIR, { recursive: true });
  for (const [fname, data] of outputs) {
    const outPath = path.join(OUT_DIR, fname);
    await fs.writeFile(outPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    console.log(`[ok] wrote ${fname}: ${data.items.length} items`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
