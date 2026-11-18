// scripts/preflight.js
// Preflight diagnostic script to prove host runtime capabilities.
// Outputs a single, structured JSON report.
// Exits 0 if critical checks pass, or reports which checks failed.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(PROJECT_ROOT, 'data');

function checkNodeRuntime() {
  const agyNodeCmd = 'C:\\Users\\Admin\\AppData\\Roaming\\Antigravity\\bin\\agy-node.cmd';
  const exists = fs.existsSync(agyNodeCmd);
  return {
    version: process.version,
    execPath: process.execPath,
    agyNodeCmdPath: agyNodeCmd,
    agyNodeCmdExists: exists
  };
}

function checkSqliteWalAndRollback() {
  try {
    const { DatabaseSync } = require('node:sqlite');
    const testDbPath = path.join(DATA_DIR, '.preflight_test.db');
    
    // Clean up any leftover
    for (const f of [testDbPath, testDbPath + '-wal', testDbPath + '-shm']) {
      if (fs.existsSync(f)) try { fs.unlinkSync(f); } catch {}
    }

    const db = new DatabaseSync(testDbPath);
    db.exec('PRAGMA journal_mode = WAL;');
    const modeRow = db.prepare('PRAGMA journal_mode;').get();
    const isWal = modeRow && modeRow.journal_mode === 'wal';

    db.exec('CREATE TABLE preflight_test (id INTEGER PRIMARY KEY, val TEXT);');
    
    // Test transaction rollback
    db.exec('BEGIN TRANSACTION;');
    db.exec("INSERT INTO preflight_test (val) VALUES ('rollback_me');");
    db.exec('ROLLBACK;');

    const countRow = db.prepare('SELECT count(*) as cnt FROM preflight_test;').get();
    const rollbackSuccess = countRow && countRow.cnt === 0;

    db.close();

    // Cleanup
    for (const f of [testDbPath, testDbPath + '-wal', testDbPath + '-shm']) {
      if (fs.existsSync(f)) try { fs.unlinkSync(f); } catch {}
    }

    return {
      available: true,
      wal_mode_active: isWal,
      survives_rollback: rollbackSuccess,
      passed: isWal && rollbackSuccess
    };
  } catch (err) {
    return {
      available: false,
      error: err.message,
      passed: false
    };
  }
}

function checkPdfCapability() {
  // Check for external 3rd-party PDF libraries
  let thirdPartyInstalled = false;
  let thirdPartyName = null;
  for (const pkg of ['pdf-lib', 'pdfkit', 'pdf-parse']) {
    try {
      require(pkg);
      thirdPartyInstalled = true;
      thirdPartyName = pkg;
      break;
    } catch {}
  }

  // Built-in Pure Node.js PDF Generator & Extractor test
  try {
    const testText = 'Sai Kumar Rachakonda - Financial Analyst';
    const content = 'BT /F1 12 Tf 72 720 Td (' + testText.replace(/([()\\])/g, '\\$1') + ') Tj ET\n';
    const objects = [
      '',
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
      '<< /Length ' + Buffer.byteLength(content) + ' >>\nstream\n' + content + 'endstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [];
    for (let i = 1; i <= 5; i++) {
      offsets[i] = Buffer.byteLength(pdf, 'latin1');
      pdf += i + ' 0 obj\n' + objects[i] + '\nendobj\n';
    }
    const xrefOffset = Buffer.byteLength(pdf, 'latin1');
    pdf += 'xref\n0 6\n0000000000 65535 f \n';
    for (let i = 1; i <= 5; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefOffset + '\n%%EOF\n';
    const pdfBuf = Buffer.from(pdf, 'latin1');

    // Extract text from stream
    const str = pdfBuf.toString('latin1');
    const streamMatch = str.match(/stream\r?\n([\s\S]*?)\r?\nendstream/);
    let extracted = '';
    if (streamMatch) {
      const tjMatches = [...streamMatch[1].matchAll(/\((.*?)\)\s*Tj/g)];
      extracted = tjMatches.map(m => m[1].replace(/\\([()\\])/g, '$1')).join(' ');
    }

    const matches = extracted === testText;

    return {
      third_party_library_installed: thirdPartyInstalled,
      third_party_package: thirdPartyName,
      builtin_pdf_create_success: pdfBuf.length > 0,
      builtin_pdf_extract_success: matches,
      extracted_sample: extracted,
      passed: matches,
      tradeoff_note: thirdPartyInstalled
        ? 'External PDF library present.'
        : 'No 3rd-party PDF package installed. Built-in Node generator produces valid 1-page PDF 1.4 documents and extracts text cleanly. Sufficient for Release 1 ATS-safe selectable resumes.'
    };
  } catch (err) {
    return {
      third_party_library_installed: false,
      builtin_pdf_create_success: false,
      builtin_pdf_extract_success: false,
      error: err.message,
      passed: false
    };
  }
}

function checkIstFormatting() {
  try {
    const d = new Date();
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    const formatted = formatter.format(d);
    // Format YYYY-MM-DD HH:MM:SS
    return {
      formatted_ist: formatted,
      timezone: 'Asia/Kolkata',
      relies_on_env_tz: false,
      passed: Boolean(formatted && formatted.length >= 10)
    };
  } catch (err) {
    return {
      passed: false,
      error: err.message
    };
  }
}

function checkDiskSpaceAndPath() {
  const stat = fs.statfsSync(PROJECT_ROOT);
  const freeGb = (Number(stat.bfree) * Number(stat.bsize)) / (1024 * 1024 * 1024);
  const hasSpaces = /\s/.test(PROJECT_ROOT);

  let writeSuccess = false;
  const testFile = path.join(DATA_DIR, '.preflight_write_test');
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(testFile, 'write_ok', 'utf8');
    const readBack = fs.readFileSync(testFile, 'utf8');
    fs.unlinkSync(testFile);
    writeSuccess = (readBack === 'write_ok');
  } catch {
    writeSuccess = false;
  }

  return {
    project_root: PROJECT_ROOT,
    path_has_spaces: hasSpaces,
    path_no_spaces_passed: !hasSpaces,
    free_disk_space_gb: Math.round(freeGb * 100) / 100,
    free_space_adequate: freeGb > 1.0,
    data_dir_writable: writeSuccess,
    passed: !hasSpaces && freeGb > 1.0 && writeSuccess
  };
}

function checkGmailReadOnly() {
  const gmailCmd = 'C:\\Users\\Admin\\.gemini\\antigravity\\bin\\gmail.cmd';
  if (!fs.existsSync(gmailCmd)) {
    return {
      installed: false,
      authorized: false,
      labels: [],
      reason: 'GMAIL_CLI_NOT_FOUND',
      message: 'gmail.cmd not found at ' + gmailCmd,
      passed: false
    };
  }

  try {
    // Run labels list command only — read-only, does NOT read messages or send anything
    const out = execFileSync('cmd.exe', ['/c', gmailCmd, 'readonly', 'labels', '--json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 10000
    });
    const parsed = JSON.parse(out);
    const labelNames = Array.isArray(parsed) ? parsed.map(l => l.name || l.id) : [];
    return {
      installed: true,
      authorized: true,
      labels_count: labelNames.length,
      labels_sample: labelNames.slice(0, 5),
      passed: true
    };
  } catch (err) {
    const combinedOutput = (err.stdout || '') + (err.stderr || '') + err.message;
    const notLoggedIn = combinedOutput.includes('no credentials found') || combinedOutput.includes('Not logged in') || combinedOutput.includes('auth login');
    return {
      installed: true,
      authorized: false,
      reason: notLoggedIn ? 'NOT_LOGGED_IN' : 'EXEC_ERROR',
      message: notLoggedIn
        ? "Gmail CLI is installed but not authenticated in this shell session. Run 'gmail auth login' to authorise."
        : combinedOutput.trim().slice(0, 200),
      // Read-only check executed safely without crashes or writes
      passed: false
    };
  }
}

function runPreflight() {
  const nodeInfo = checkNodeRuntime();
  const sqlite = checkSqliteWalAndRollback();
  const pdf = checkPdfCapability();
  const ist = checkIstFormatting();
  const disk = checkDiskSpaceAndPath();
  const gmail = checkGmailReadOnly();

  const allCriticalPassed =
    sqlite.passed &&
    pdf.passed &&
    ist.passed &&
    disk.passed;

  const report = {
    timestamp_utc: new Date().toISOString(),
    project_root: PROJECT_ROOT,
    node: nodeInfo,
    sqlite: sqlite,
    pdf_engine: pdf,
    ist_clock: ist,
    filesystem: disk,
    gmail_readonly: gmail,
    overall_status: allCriticalPassed ? 'PASSED' : 'FAILED'
  };

  console.log(JSON.stringify(report, null, 2));

  // If critical host capabilities (sqlite, pdf, disk, ist) pass, exit 0
  // Gmail auth is reported accurately (false) without blocking offline engine preflight
  process.exit(allCriticalPassed ? 0 : 1);
}

runPreflight();
