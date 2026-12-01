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
  console.log(`  patched ${relativePath}`);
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
  console.log(`  patched ${relativePath}`);
}
