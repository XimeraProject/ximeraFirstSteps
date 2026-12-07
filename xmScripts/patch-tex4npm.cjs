'use strict';

// Local-build workarounds copied from the GitHub Actions workflow.
// Keep these checks strict: if a dependency update changes the relevant code,
// fail rather than silently building with a workaround that no longer applies.

const fs = require('node:fs');
const path = require('node:path');

function readFile(relativePath) {
  const file = path.join(process.cwd(), relativePath);
  if (!fs.existsSync(file)) {
    throw new Error(`Expected dependency file was not found: ${relativePath}`);
  }
  return { file, text: fs.readFileSync(file, 'utf8') };
}

// Workaround for @ximera/answer 2.0.0: include span.mathjax-block in the
// selector used to post-process display-math answer boxes.
{
  const relativePath = 'node_modules/@ximera/answer/postprocess.js';
  const { file, text } = readFile(relativePath);
  const oldSelector = "'span.mathjax-inline, div.mathjax-block'";
  const newSelector = "'span.mathjax-inline, div.mathjax-block, span.mathjax-block'";

  let updated = text;
  if (!updated.includes(newSelector)) {
    if (!updated.includes(oldSelector)) {
      throw new Error(
        `Could not find the expected selector in ${relativePath}. ` +
        'The @ximera/answer workaround may need updating.'
      );
    }
    updated = updated.replaceAll(oldSelector, newSelector);
    fs.writeFileSync(file, updated);
  }

  if (!updated.includes('div.mathjax-block, span.mathjax-block')) {
    throw new Error(`The @ximera/answer patch did not apply to ${relativePath}.`);
  }
  console.log(`  patched ${relativePath} (mathjax selectors)`);
}

// Workaround for tex4npm 2.0.0: remove the rewrite that prepends ../ to the
// img src attributes in the copied activity pages.
{
  const relativePath = 'node_modules/tex4npm/src/xourse.js';
  const { file, text } = readFile(relativePath);
  const lines = text.split(/\r?\n/);
  const isRewriteLine = (line) =>
    line.includes("$('img[src]')") &&
    line.includes(".each((_, el) => rewrite(el, 'src'))");

  const matches = lines.filter(isRewriteLine).length;
  if (matches > 1) {
    throw new Error(
      `Found ${matches} image-src rewrite lines in ${relativePath}; expected at most one.`
    );
  }
  if (matches === 1) {
    const updated = lines.filter((line) => !isRewriteLine(line)).join('\n');
    fs.writeFileSync(file, updated);
  }

  // Equivalent to the workflow's post-patch grep check.
  const after = fs.readFileSync(file, 'utf8');
  if (after.split(/\r?\n/).some(isRewriteLine)) {
    throw new Error(`The tex4npm image-link patch did not apply to ${relativePath}.`);
  }
  console.log(`  patched ${relativePath} (no prepend ../' for img)`);
}

// Keep TeX's cross-run state in the source tree, but don't copy it into dist.
// NOTE: this seems not to work. In any case to be solved in tex4npm !!!!
{
  const relativePath = 'node_modules/tex4npm/src/artifacts.js';
  const { file, text } = readFile(relativePath);
  const auxEntry = "  '.aux',";
  const tocEntry = "  '.toc',";
  const originalDeleteTemps = `export async function deleteTemps(temps) {
  await Promise.all(temps.map(p => unlink(p).catch(e => {
    if (e.code !== 'ENOENT') throw e;
  })));
}`;
  const patchedDeleteTemps = `export async function deleteTemps(temps) {
  const retainedExtensions = new Set(['.aux', '.toc']);
  await Promise.all(
    temps
      .filter(p => !retainedExtensions.has(path.extname(p).toLowerCase()))
      .map(p => unlink(p).catch(e => {
        if (e.code !== 'ENOENT') throw e;
      }))
  );
}`;

  let updated = text;
  if (!updated.includes(tocEntry)) {
    if (!updated.includes(auxEntry)) {
      throw new Error(`Could not find the .aux extension in ${relativePath}.`);
    }
    updated = updated.replace(auxEntry, `${auxEntry}\n${tocEntry}`);
  }

  if (!updated.includes(patchedDeleteTemps)) {
    if (!updated.includes(originalDeleteTemps)) {
      throw new Error(
        `Could not find the expected deleteTemps implementation in ${relativePath}.`
      );
    }
    updated = updated.replace(originalDeleteTemps, patchedDeleteTemps);
  }

  if (!updated.includes(tocEntry) || !updated.includes(patchedDeleteTemps)) {
    throw new Error(`The temporary-file retention patch did not apply to ${relativePath}.`);
  }
  if (updated !== text) fs.writeFileSync(file, updated);
  console.log(`  patched ${relativePath} (keep .aux and .toc)`);
}
