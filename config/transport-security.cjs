'use strict';

const assert = require('node:assert/strict');

const API_ORIGIN = 'https://server-titanium.onrender.com';
const PACKAGE = 'com.titaniumsportgym.app';
const PROJECT_ID = 'e2d585a9-0d83-4bcb-ac53-d1a240ed6e74';
const NETWORK_PLUGIN = './plugins/with-network-security.cjs';
const PROFILES = ['development', 'preview', 'production', 'arco-debug', 'arco-release'];
const RELEASE_PROFILES = ['preview', 'production', 'arco-release'];

function configureApp(config, env = process.env, eas = require('../eas.json')) {
  assert.ok(!env.EAS_BUILD_PROFILE || PROFILES.includes(env.EAS_BUILD_PROFILE), 'Perfil EAS desconocido.');
  if (env.EAS_BUILD === 'true') assert.ok(env.EAS_BUILD_PROFILE, 'Un build EAS debe identificar su perfil.');
  assert.equal(config.name, 'Titanium Sport Gym');
  assert.equal(config.scheme, 'pryapptsg');
  assert.equal(config.version, '1.0.0');
  assert.equal(config.android?.package, PACKAGE);
  assert.equal(config.extra?.eas?.projectId, PROJECT_ID);
  assert.ok(config.plugins.includes(NETWORK_PLUGIN), 'Conservar la politica de transporte Android.');
  for (const profile of RELEASE_PROFILES) {
    assert.equal(eas.build[profile].env.EXPO_PUBLIC_API_URL, API_ORIGIN);
  }
  if (RELEASE_PROFILES.includes(env.EAS_BUILD_PROFILE) || (env.EXPO_PUBLIC_API_URL && !['development', 'arco-debug'].includes(env.EAS_BUILD_PROFILE))) {
    assert.equal(env.EXPO_PUBLIC_API_URL, API_ORIGIN, 'La URL efectiva Release debe ser el origen HTTPS exacto configurado.');
  }
  return config;
}

module.exports = { API_ORIGIN, PROFILES, configureApp };
