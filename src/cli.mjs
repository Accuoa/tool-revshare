#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { validateManifest } from './schema/manifest.mjs';
import { validateReport } from './schema/report.mjs';
import { signReport, verifyReport } from './signature.mjs';
import { computePayout } from './payout.mjs';

const VERSION = '0.1.0';

function printHelp() {
  console.log(`tool-revshare ${VERSION}

Vendor-neutral revenue-share protocol for AI tool/skill creators.

Usage:
  tool-revshare validate-manifest --file <manifest.json>
  tool-revshare verify-report --report <report.json> --manifest <manifest.json> --secret <secret>
  tool-revshare compute-payout --report <report.json> --manifest <manifest.json> --secret <secret>
  tool-revshare sign-report --report <unsigned-report.json> --secret <secret> --out <signed-report.json>
  tool-revshare --version
  tool-revshare --help

The --secret argument can be a literal string or a path to a file containing
the secret (auto-detected: if the value resolves to a readable file, its contents
are used; otherwise the value itself is the secret).
`);
}

function resolveSecret(value) {
  if (!value) return '';
  try {
    return readFileSync(resolve(value), 'utf-8').trim();
  } catch {
    return value;
  }
}

function commandValidateManifest(args) {
  const { values } = parseArgs({
    args,
    options: { file: { type: 'string', short: 'f' } },
    strict: true,
  });
  if (!values.file) {
    console.error('error: --file <path> is required');
    return 2;
  }
  let raw;
  try {
    raw = readFileSync(resolve(values.file), 'utf-8');
  } catch (err) {
    console.error(`error: cannot read ${values.file}: ${err.message}`);
    return 1;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    console.error(`error: input is not valid JSON: ${err.message}`);
    return 1;
  }
  const result = validateManifest(parsed);
  if (result.ok) {
    console.log('OK — manifest conforms to tool-revshare v0.1');
    return 0;
  }
  console.error('FAIL — manifest schema errors:');
  for (const e of result.errors) console.error(`  - ${e}`);
  return 1;
}

function commandVerifyReport(args) {
  const { values } = parseArgs({
    args,
    options: {
      report: { type: 'string', short: 'r' },
      manifest: { type: 'string', short: 'm' },
      secret: { type: 'string', short: 's' },
    },
    strict: true,
  });
  if (!values.report || !values.manifest || !values.secret) {
    console.error('error: --report, --manifest, and --secret are all required');
    return 2;
  }

  let report;
  try {
    report = JSON.parse(readFileSync(resolve(values.report), 'utf-8'));
  } catch (err) {
    console.error(`error: cannot read/parse report ${values.report}: ${err.message}`);
    return 1;
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(resolve(values.manifest), 'utf-8'));
  } catch (err) {
    console.error(`error: cannot read/parse manifest ${values.manifest}: ${err.message}`);
    return 1;
  }

  const manifestCheck = validateManifest(manifest);
  if (!manifestCheck.ok) {
    console.error('error: manifest schema invalid:');
    for (const e of manifestCheck.errors) console.error(`  - ${e}`);
    return 1;
  }
  const reportCheck = validateReport(report);
  if (!reportCheck.ok) {
    console.error('error: report schema invalid:');
    for (const e of reportCheck.errors) console.error(`  - ${e}`);
    return 1;
  }
  if (report.tool_id !== manifest.tool.id) {
    console.error(
      `error: report.tool_id ("${report.tool_id}") does not match manifest.tool.id ("${manifest.tool.id}")`,
    );
    return 1;
  }

  const secret = resolveSecret(values.secret);
  const valid = verifyReport(report, secret);
  if (valid) {
    console.log(`OK — report signature verified for tool "${report.tool_id}"`);
    return 0;
  }
  console.error(
    'FAIL — report signature invalid (wrong secret, tampered data, or wrong signature)',
  );
  return 1;
}

function commandComputePayout(args) {
  const { values } = parseArgs({
    args,
    options: {
      report: { type: 'string', short: 'r' },
      manifest: { type: 'string', short: 'm' },
      secret: { type: 'string', short: 's' },
    },
    strict: true,
  });
  if (!values.report || !values.manifest || !values.secret) {
    console.error('error: --report, --manifest, and --secret are all required');
    return 2;
  }

  const verifyRc = commandVerifyReport(args);
  if (verifyRc !== 0) return verifyRc;

  let report, manifest;
  try {
    report = JSON.parse(readFileSync(resolve(values.report), 'utf-8'));
    manifest = JSON.parse(readFileSync(resolve(values.manifest), 'utf-8'));
  } catch (err) {
    console.error(`error: re-read failed: ${err.message}`);
    return 1;
  }

  const payout = computePayout(manifest, report);
  console.log(JSON.stringify(payout, null, 2));
  return 0;
}

function commandSignReport(args) {
  const { values } = parseArgs({
    args,
    options: {
      report: { type: 'string', short: 'r' },
      secret: { type: 'string', short: 's' },
      out: { type: 'string', short: 'o' },
    },
    strict: true,
  });
  if (!values.report || !values.secret || !values.out) {
    console.error('error: --report, --secret, and --out are all required');
    return 2;
  }

  let report;
  try {
    report = JSON.parse(readFileSync(resolve(values.report), 'utf-8'));
  } catch (err) {
    console.error(`error: cannot read/parse report ${values.report}: ${err.message}`);
    return 1;
  }

  const secret = resolveSecret(values.secret);
  const sig = signReport(report, secret);
  const signed = { ...report, signature: sig };
  try {
    writeFileSync(resolve(values.out), JSON.stringify(signed, null, 2), 'utf-8');
  } catch (err) {
    console.error(`error: cannot write ${values.out}: ${err.message}`);
    return 1;
  }
  console.log(`signed report → ${resolve(values.out)}`);
  return 0;
}

function main(argv) {
  const [, , command, ...rest] = argv;

  if (!command || command === '--help' || command === '-h') {
    printHelp();
    return 0;
  }
  if (command === '--version' || command === '-v') {
    console.log(VERSION);
    return 0;
  }

  switch (command) {
    case 'validate-manifest':
      return commandValidateManifest(rest);
    case 'verify-report':
      return commandVerifyReport(rest);
    case 'compute-payout':
      return commandComputePayout(rest);
    case 'sign-report':
      return commandSignReport(rest);
    default:
      console.error(`error: unknown command: ${command}`);
      printHelp();
      return 2;
  }
}

const invokedAsScript = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (invokedAsScript) {
  process.exit(main(process.argv));
}

export { main };
