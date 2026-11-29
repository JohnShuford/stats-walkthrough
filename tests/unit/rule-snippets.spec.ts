import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { demorganSnippets } from '../../components/rules.js';
import { GAMES, eventKeys } from '../../components/casino.js';

const hasR = (() => { try { execFileSync('Rscript', ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } })();
const CASES: [string, string, string][] = [['die', 'even', 'gt3'], ['twoDice', 'sum7', 'first6'], ['card', 'heart', 'face']];

for (const [game, a, b] of CASES) {
  const snip = demorganSnippets(GAMES[game].outcomes, eventKeys(game, a), eventKeys(game, b));
  test(`De Morgan Python snippet runs and prints True (${game})`, () => {
    expect(execFileSync('python3', ['-I', '-c', snip.Python], { encoding: 'utf8' }).trim()).toBe('True');
  });
  test(`De Morgan R snippet runs and prints TRUE (${game})`, () => {
    test.skip(!hasR, 'Rscript not installed');
    expect(execFileSync('Rscript', ['-e', snip.R], { encoding: 'utf8' }).trim()).toBe('[1] TRUE');
  });
}
