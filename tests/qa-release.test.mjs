import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { stamped } from '../tools/stamp.mjs';

const file = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('the browser policy trusts only the stamped import map as inline code',()=>{
  const page=file('index.html');
  assert.equal(stamped(page),page);
  const build=page.match(/<meta name="learn-ai-build" content="([a-f0-9]{12})"/)[1];
  const stale=page.replace(/<meta name="learn-ai-build" [^>]+>/,`<meta name="learn-ai-build" content="000000000000" data-source="${'a'.repeat(40)}">`);
  assert.ok(stamped(stale).includes(`<meta name="learn-ai-build" content="${build}">`),'A changed build drops a stale source link');
  const map=page.match(/<script type="importmap">(.*?)<\/script>/s)[1];
  const hash=createHash('sha256').update(map).digest('base64');
  const policy=page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/)[1];
  assert(page.indexOf(policy)<page.indexOf('<script'));
  const rules=policy.split('; ');
  assert(rules.includes(`script-src 'self' 'wasm-unsafe-eval' 'sha256-${hash}'`));
  for(const rule of ["default-src 'self'", "worker-src 'self' blob:", "base-uri 'none'", "object-src 'none'", "connect-src 'self'"]) {
    assert(rules.includes(rule),rule);
  }
});

test('the full course is checked independently of deployment and manual live walks',()=>{
  const candidate=file('.github/workflows/check.yml'), live=file('.github/workflows/live.yml');
  assert.match(candidate,/name: all checks\n\s+if: always\(\)\n\s+needs: check/);
  assert.match(candidate,/test "\$RESULT" = success/);
  assert.doesNotMatch(candidate,/workflow_dispatch|--live=/);
  for(const name of ['shared','1/3','2/3','3/3','offline','keyboard','phone','recovery','firefox','webkit','python']) {
    assert(candidate.split('part: [')[1].split(']')[0].replaceAll("'",'').split(', ').includes(name),name);
  }
  assert.match(candidate,/tools\/qa-browser.mjs/);
  assert.match(candidate,/tools\/python.mjs --external/);
  assert.match(live,/deployment_status\.state == 'success'/);
  assert.match(live,/deployment\.environment == 'github-pages'/);
  assert.match(live,/--live=https:\/\/learn-ai\.cloudrumble\.net/);
  assert.doesNotMatch(live,/name: all checks/);
  assert.deepEqual(JSON.parse(file('tools/teaching-debts.json')),{},'A multi-commit push cannot reintroduce old teaching problems');
});

// Run the release script with local functions in place of its two remote clients.
// It must refuse even a successful watch if a later candidate superseded the result.
test('a release requires the latest successful full run on a branch for this exact commit',()=>{
  const sha='a'.repeat(40);
  const clients=String.raw`
    set -euo pipefail
    sleep() { :; }
    git() {
      if [[ "$1" == rev-parse ]]; then echo "$REV"; return; fi
      [[ "$1" == push && "$2" == -q && "$3" == origin ]] || exit 5
      echo "would publish $4"
    }
    gh() {
      [[ "$1" == run ]] || exit 6
      if [[ "$2" == watch ]]; then [[ "$3" == 567 && "$MODE" != failed ]]; return; fi
      [[ "$*" == "run list --workflow check.yml --event push --branch check/$REV --commit $REV --limit 1 "* ]] || exit 7
      if [[ "$MODE" == missing ]]; then return; fi
      if [[ "$*" == *"databaseId,status,conclusion"* ]]; then
        [[ "$*" == *'select(.status == "completed" and .conclusion == "success")'* ]] || exit 8
        if [[ "$MODE" == pending ]]; then return; fi
        if [[ "$MODE" == superseded ]]; then echo 789; return; fi
      fi
      echo 567
    }
    source tools/ship.sh`;
  for(const mode of ['missing','failed','pending','superseded','passed']) {
    const run=spawnSync('bash',['-c',clients],{cwd:new URL('../',import.meta.url),env:{...process.env,REV:sha,MODE:mode},encoding:'utf8'});
    assert(run.stdout.includes(sha+':refs/heads/check/'+sha));
    assert.equal(run.status===0,mode==='passed',mode+' '+run.stderr);
    assert.equal(run.stdout.includes(sha+':refs/heads/main'),mode==='passed',mode);
  }
});
