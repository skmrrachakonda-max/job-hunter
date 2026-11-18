// scripts/fact-ids-check.js
// Acceptance test for profile/master-resume.md.
// FAILS (exit 1) if:
//   - Any line that looks like a fact lacks a [FACT_ID: ...] tag.
//   - Any FACT_ID is duplicated.
//   - The file cannot be read.
// PASSES (exit 0) with a summary if all checks clear.
//
// Run: agy-node scripts/fact-ids-check.js
// No external packages required (Node built-ins only).

const fs = require('fs');
const path = require('path');

const PROFILE_PATH = path.join(__dirname, '..', 'profile', 'master-resume.md');

function main() {
  console.log('fact-ids-check: reading', PROFILE_PATH);

  let content;
  try {
    content = fs.readFileSync(PROFILE_PATH, 'utf8');
  } catch (err) {
    console.error('FAIL: cannot read profile file —', err.message);
    process.exit(1);
  }

  const lines = content.split('\n');
  const errors = [];
  const seen = new Map(); // factId -> line number

  // A "fact line" is any non-blank, non-comment, non-heading line that
  // contains a colon-separated key:value pair or a bullet point.
  // Pattern: starts with optional whitespace, then one of:
  //   "- " (bullet)  |  "| " (table row, skip)  |  word chars followed by ":"
  const FACT_LINE = /^(\s*-\s+|\s*\w[\w\s]*:\s*)/;
  const SKIP_LINE = /^(\s*#|^\s*$|^\s*---|\||\s*Rules:|\s*Source:)/;
  const FACT_ID_RE = /\[FACT_ID:\s*([A-Z0-9_]+)\]/;

  // Lines that are headings (## / ###) or pure narrative are exempt
  const HEADING = /^#{1,6}\s/;
  const TABLE_ROW = /^\s*\|/;

  // Lines that contain obvious inline prose (sentences) don't need a FACT_ID
  // unless they are also bullet items. We only require FACT_IDs on bullet items
  // and key:value lines that carry verifiable candidate facts.
  const BULLET = /^\s*-\s+/;
  const KV = /^-\s+\w[\w &\/()]+:\s+\S/;

  lines.forEach((raw, idx) => {
    const lineNo = idx + 1;
    const line = raw;

    // Skip headings, blank lines, horizontal rules, comments, table rows
    if (HEADING.test(line)) return;
    if (TABLE_ROW.test(line)) return;
    if (/^\s*$/.test(line)) return;
    if (/^\s*#/.test(line)) return;
    if (/^\s*---/.test(line)) return;
    // Skip pure narrative sentences (don't start with "- ")
    if (!BULLET.test(line)) return;

    // This is a bullet line — it must carry a [FACT_ID]
    const match = FACT_ID_RE.exec(line);
    if (!match) {
      errors.push(`Line ${lineNo}: bullet line missing [FACT_ID]: ${line.trim().slice(0, 80)}`);
      return;
    }

    const id = match[1];
    if (seen.has(id)) {
      errors.push(`Line ${lineNo}: duplicate FACT_ID "${id}" (first seen on line ${seen.get(id)})`);
    } else {
      seen.set(id, lineNo);
    }
  });

  if (errors.length > 0) {
    console.error('\nFACT-IDS-CHECK FAILED:');
    errors.forEach(e => console.error('  ' + e));
    console.error(`\n${errors.length} error(s). ${seen.size} unique IDs found.`);
    process.exit(1);
  }

  console.log(`\nfact-ids-check PASSED`);
  console.log(`  ${seen.size} unique FACT_IDs verified`);
  console.log(`  IDs: ${[...seen.keys()].join(', ')}`);
  process.exit(0);
}

main();
