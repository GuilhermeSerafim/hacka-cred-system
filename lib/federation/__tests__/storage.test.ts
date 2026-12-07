import { loadInstalled } from '../storage';

const mockRead = jest.fn();
const mockDelete = jest.fn().mockResolvedValue(undefined);
const mockFiles = jest.fn();
const mockImport = jest.fn();
jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///private/',
  makeDirectoryAsync: jest.fn().mockResolvedValue(undefined),
  deleteAsync: (...args: unknown[]) => mockDelete(...args),
  readDirectoryAsync: (...args: unknown[]) => mockFiles(...args),
  readAsStringAsync: (...args: unknown[]) => mockRead(...args),
}));
jest.mock('@callstack/repack/client', () => ({
  ScriptManager: { shared: { addResolver: jest.fn() } },
  Federated: { importModule: (...args: unknown[]) => mockImport(...args) },
}));
jest.mock('@react-native-community/netinfo', () => ({}));

it('depois de reiniciar, a versão local de contrato incompatível não executa e a versão anterior abre', async () => {
  const release = { version: 1, contract: 1, files: [{ name: 'Cartao.container.js.bundle', bytes: 8, md5: 'b'.repeat(32) }] };
  mockFiles.mockResolvedValue(['v2', 'v1', 'incoming']);
  mockRead.mockImplementation(async (uri: string) => JSON.stringify(uri.includes('/v2/')
    ? { ...release, version: 2, contract: 99 } : release));
  const Screen = () => null;
  mockImport.mockResolvedValue({ CardEntry: Screen });
  await expect(loadInstalled(0)).resolves.toEqual({ version: 1, Screen });
  expect(mockImport).toHaveBeenCalledTimes(1);
  expect(mockImport).toHaveBeenCalledWith('CartaoV1', './CardScreen');
  expect(mockDelete).toHaveBeenCalledWith('file:///private/card-modules/v2/', { idempotent: true });
});
