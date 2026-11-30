import { readFileSync } from 'fs';
import { readFile, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { join } from 'path';
import dayjs from 'dayjs';
import { createLogger } from '@workerrr/core';
import { showNotification } from './notification.mjs';

const PACKAGE_NAME = '@workerrr/cli';
const STATE_PATH = join(homedir(), '.workerrr-update.json');
const logger = createLogger('update');

export const currentVersion: string = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf-8')).version;

const isNewer = (latest: string, current: string): boolean => {
  const a = latest.split('.').map(Number);
  const b = current.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
};

const fetchLatestVersion = async (): Promise<string | null> => {
  const response = await fetch(`https://registry.npmjs.org/${PACKAGE_NAME}/latest`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) return null;
  const { version } = await response.json() as { version?: string };
  return typeof version === 'string' ? version : null;
};

const readState = async (): Promise<{ version?: string, date?: string }> => {
  try {
    return JSON.parse(await readFile(STATE_PATH, 'utf-8'));
  } catch {
    return {};
  }
};

export const notifyIfUpdateAvailable = async (): Promise<void> => {
  try {
    const latest = await fetchLatestVersion();
    logger.debug('檢查更新', { current: currentVersion, latest });
    if (latest === null || !isNewer(latest, currentVersion)) return;

    // 排程每小時都會執行，同一版本一天只提醒一次
    const today = dayjs().format('YYYY-MM-DD');
    const state = await readState();
    if (state.version === latest && state.date === today) return;

    showNotification({
      title: 'Workerrr - 有新版本',
      message: `${PACKAGE_NAME} ${latest} 已發佈（目前 ${currentVersion}），請執行 npm i -g ${PACKAGE_NAME} 更新`
    });
    await writeFile(STATE_PATH, JSON.stringify({ version: latest, date: today }), 'utf-8');
  } catch (e) {
    logger.debug('檢查更新失敗', { error: e instanceof Error ? e.message : String(e) });
  }
};
