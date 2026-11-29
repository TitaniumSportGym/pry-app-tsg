import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import app from '../../app.json';
import eas from '../../eas.json';
import manifest from '../../package.json';

const load = createRequire(__filename);
const { API_ORIGIN, configureApp } = load('../../config/transport-security.cjs');
const { networkPolicies } = load('../../plugins/with-network-security.cjs');
const { parseXMLAsync } = load('expo/config-plugins').XML;
const root = path.resolve(__dirname, '../..');

it('trusts only system CAs and blocks all release cleartext without a certificate pin set', async () => {
  for (const [variant, source] of Object.entries(networkPolicies()) as [string, string][]) {
    const policy = (await parseXMLAsync(source))['network-security-config'];
    const base = policy['base-config'][0];
    expect(base.$.cleartextTrafficPermitted).toBe('false');
    expect(base['trust-anchors'][0].certificates).toEqual([{ $: { src: 'system' } }]);
    expect(source).not.toMatch(/<pin(?:-set|\s)|src="user"|debug-overrides/);
    if (variant === 'main') expect(policy['domain-config']).toBeUndefined();
    else {
      expect(policy['domain-config']).toHaveLength(1);
      const local = policy['domain-config'][0];
      expect(local.$.cleartextTrafficPermitted).toBe('true');
      expect(local.domain).toEqual(['localhost', '127.0.0.1', '10.0.2.2']);
    }
  }
});

it.each(Object.entries(eas.build))('loads EAS profile %s without certificate snapshots or freshness requirements', (profile, build) => {
  expect(configureApp(app.expo, { EAS_BUILD_PROFILE: profile, ...build.env }, eas)).toBe(app.expo);
});

it.each(['http://server-titanium.onrender.com', 'https://server-titanium.onrender.com/',
  'https://server-titanium.onrender.com/api', 'https://outside.example.test',
  'https://user@server-titanium.onrender.com', 'https://server-titanium.onrender.com:8443'])('rejects unsafe or changed release origin %s', origin => {
  expect(() => configureApp(app.expo, { EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_API_URL: origin }, eas)).toThrow();
});

it('retains release origin checks, EAS identity and profile validation', () => {
  expect(configureApp(app.expo, { EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_API_URL: API_ORIGIN }, eas)).toBe(app.expo);
  expect(() => configureApp(app.expo, { EAS_BUILD: 'true' }, eas)).toThrow();
  expect(() => configureApp(app.expo, { EAS_BUILD_PROFILE: 'unknown' }, eas)).toThrow();
  expect(() => configureApp({ ...app.expo, android: { ...app.expo.android, package: 'other.app' } }, {}, eas)).toThrow();
  const changed = structuredClone(eas);
  changed.build.preview.env.EXPO_PUBLIC_API_URL = 'http://server-titanium.onrender.com';
  expect(() => configureApp(app.expo, {}, changed)).toThrow();
});

it('uses the standard fetch transport without native certificate overrides or build pinning hooks', () => {
  const files = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : /\.(?:[jt]sx?|cjs|java|kt)$/.test(entry.name) ? [file] : [];
  });
  const source = ['src', 'plugins', 'config'].flatMap(dir => files(path.join(root, dir)))
    .map(file => readFileSync(file, 'utf8')).join('\n');
  expect(source).not.toMatch(/CertificatePinner|TitaniumCertificatePinning|sha256\/|<pin-set|setOkHttpClientFactory|sslSocketFactory|hostnameVerifier|TrustManager|rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0/);
  expect(manifest.scripts).not.toHaveProperty('eas-build-post-install');
  const workflow = readFileSync(path.join(root, '.github/workflows/eas-production.yml'), 'utf8');
  expect(workflow).not.toMatch(/verify-alpha-pinning|SPKI/);
  expect(workflow).toContain('eas-production.cjs backend');
  const client = readFileSync(path.join(root, 'src/services/apiClient.ts'), 'utf8');
  expect(client).toContain('await fetch(url,');
  expect(client).toContain('Bearer ${token}');
});
