import { Federated, ScriptManager } from '@callstack/repack/client';
import type { CardScreenProps } from '@hacka-cred/cartao';
import NetInfo from '@react-native-community/netinfo';
import * as FS from 'expo-file-system/legacy';
import type { ComponentType } from 'react';
import { compatible, decideDownload, installRelease, orderReleases } from './update-policy.cjs';

type Artifact = { name: string; bytes: number; md5: string };
type Release = { version: number; contract: number; files: Artifact[] };
export type LoadedCard = { version: number; Screen: ComponentType<CardScreenProps> };
export type Update = { kind: 'unchanged' } | { kind: 'ready' } | { kind: 'consent'; bytes: number };
const base = (process.env.EXPO_PUBLIC_CARD_ORIGIN || 'http://127.0.0.1:4318').replace(/\/$/, '');
const root = FS.documentDirectory + 'card-modules/';
const stage = root + 'incoming/';
const directory = (version: number) => root + 'v' + version + '/';
let initializing: Promise<void> | undefined;
let updating: Promise<Update> | undefined;

function initialize() {
  if (!initializing) {
    initializing = (async () => {
      await FS.makeDirectoryAsync(root, { intermediates: true });
      await FS.deleteAsync(stage, { idempotent: true });
      ScriptManager.shared.addResolver(async (scriptId, caller) => {
        const container = /^CartaoV([1-9]\d*)$/.exec(scriptId);
        const owner = container ?? /^CartaoV([1-9]\d*)$/.exec(caller || '');
        if (!owner) return undefined;
        const folder = directory(Number(owner[1]));
        // Remote chunks use the container's own Rspack filename resolver.
        return {
          url: container ? folder + 'Cartao.container.js.bundle' : context => folder + context.u(scriptId),
          absolute: true,
          cache: false,
        };
      }, { key: 'hackacred-card-local', priority: 100 });
    })().catch(error => { initializing = undefined; throw error; });
  }
  return initializing;
}

export async function invalidate(version: number) {
  await FS.deleteAsync(directory(version), { idempotent: true });
}

export async function loadInstalled(minimumVersion: number): Promise<LoadedCard | null> {
  await initialize();
  const versions: number[] = orderReleases(await FS.readDirectoryAsync(root));
  for (const version of versions.filter(v => v > minimumVersion)) {
    try {
      const manifest: Release = JSON.parse(await FS.readAsStringAsync(directory(version) + 'release.json'));
      if (!compatible(manifest) || manifest.version !== version) throw Error('Distribuição local incompatível');
      const remote = await Federated.importModule<{ CardEntry: LoadedCard['Screen'] }>('CartaoV' + version, './CardScreen');
      if (typeof remote.CardEntry !== 'function') throw Error('Entrada incompatível');
      return { version, Screen: remote.CardEntry };
    } catch {
      await invalidate(version);
    }
  }
  return null;
}

export async function confirmOpened(version: number) {
  // This callback runs after the replacement screen has successfully mounted.
  const entries: number[] = orderReleases(await FS.readDirectoryAsync(root));
  const fallback = entries.find(v => v < version);
  for (const old of entries.filter(v => v < version && v !== fallback)) await invalidate(old);
}

async function networkCost() {
  const state = await NetInfo.fetch();
  if (!state.isConnected || state.isInternetReachable === false) return undefined;
  return state.details && 'isConnectionExpensive' in state.details ? state.details.isConnectionExpensive : undefined;
}

async function fetchUpdate(current: number, consent: boolean): Promise<Update> {
  await initialize();
  const hasLocal = current > 0;
  const action = decideDownload({ hasLocal, expensive: await networkCost(), consent });
  if (action === 'defer') return { kind: 'unchanged' };
  const origin = new URL(base);
  if (!(origin.protocol === 'https:' || (origin.protocol === 'http:' && origin.hostname === '127.0.0.1'))) {
    throw Error('A origem de Cartão precisa usar HTTPS ou loopback.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  let release: Release;
  try {
    const response = await fetch(base + '/release.json', { signal: controller.signal });
    if (!response.ok) throw Error('Distribuição indisponível');
    release = await response.json();
  } finally { clearTimeout(timeout); }
  if (!compatible(release)) throw Error('Distribuição incompatível');
  if (release.version <= current) return { kind: 'unchanged' };
  const bytes = release.files.reduce((sum, file) => sum + file.bytes, 0);
  if (action === 'ask') return { kind: 'consent', bytes };
  if ((await FS.getInfoAsync(directory(release.version))).exists) return { kind: 'ready' };
  const discardStage = () => FS.deleteAsync(stage, { idempotent: true });
  await installRelease({
    discardStage,
    stage: async () => {
      await discardStage();
      if (await FS.getFreeDiskStorageAsync() < bytes) throw Error('Espaço insuficiente');
      await FS.makeDirectoryAsync(stage, { intermediates: true });
      for (const file of release.files) {
        if (decideDownload({ hasLocal, expensive: await networkCost(), consent }) !== 'download') throw Error('Download adiado');
        const url = base + '/v' + release.version + '/' + file.name;
        const local = stage + file.name;
        const task = FS.createDownloadResumable(url, local);
        const unsubscribe = NetInfo.addEventListener(state => {
          const details = state.details;
          const expensive = details && 'isConnectionExpensive' in details ? details.isConnectionExpensive : undefined;
          if (decideDownload({ hasLocal, expensive, consent }) !== 'download') void task.pauseAsync().catch(() => {});
        });
        try {
          const result = await task.downloadAsync();
          if (result?.status !== 200) throw Error('Download interrompido');
        } finally { unsubscribe(); }
        const info = await FS.getInfoAsync(local, { md5: true });
        if (!info.exists || info.size !== file.bytes || info.md5 !== file.md5) throw Error('Artefato incompleto');
      }
      await FS.writeAsStringAsync(stage + 'release.json', JSON.stringify(release));
    },
    promote: () => FS.moveAsync({ from: stage, to: directory(release.version) }),
  }, release);
  return { kind: 'ready' };
}

export function updateCard(current: number, consent = false) {
  if (!updating) updating = fetchUpdate(current, consent).finally(() => { updating = undefined; });
  return updating;
}
