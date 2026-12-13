/**
 * Role routing for the global voice assistant.
 *
 * Regression test for the reported bug: "The Dashboard page is not available
 * for your account role." The assistant must resolve the dashboard from the
 * authenticated user's actual role, send anonymous users to the existing login
 * page, and report a real error when the role itself is unknown.
 */
import assert from 'node:assert/strict';
import { parseVoiceCommand, normalizeRole, resolveRolePath } from '../src/services/voiceIntents.js';

function run() {
  console.log('1. Every role resolves to its own dashboard route...');
  assert.equal(parseVoiceCommand('Open dashboard', { role: 'farmer' }).path, '/farmer/decide');
  assert.equal(parseVoiceCommand('Go to my dashboard', { role: 'buyer' }).path, '/buyer/dashboard');
  assert.equal(parseVoiceCommand('Show my dashboard', { role: 'admin' }).path, '/admin/dashboard');

  console.log('2. Role casing and padding from the API never break routing...');
  assert.equal(normalizeRole(' FARMER '), 'farmer');
  assert.equal(normalizeRole('Buyer'), 'buyer');
  assert.equal(normalizeRole('vendor'), null);
  assert.equal(normalizeRole(undefined), null);
  assert.equal(parseVoiceCommand('open my dashboard', { role: 'Farmer' }).path, '/farmer/decide');
  assert.equal(parseVoiceCommand('open my dashboard', { role: 'ADMIN' }).path, '/admin/dashboard');

  console.log('3. Anonymous users are sent to the existing login page, not refused...');
  const anon = parseVoiceCommand('open my dashboard', { role: null });
  assert.equal(anon.type, 'navigate');
  assert.equal(anon.path, '/login');
  assert.match(anon.message, /sign in/i);
  assert.doesNotMatch(anon.message, /not available for your account role/i);

  console.log('4. An unknown role reports the real problem...');
  const unknownRole = parseVoiceCommand('open my dashboard', { role: 'vendor' });
  assert.equal(unknownRole.type, 'clarify');
  assert.equal(unknownRole.path, undefined);
  assert.match(unknownRole.message, /role/i);
  assert.doesNotMatch(unknownRole.message, /not available for your account role/i);

  console.log('5. Other role-only navigation commands behave the same way...');
  for (const command of ['show my crops', 'open orders', 'show payments', 'open notifications', 'open bachat ai', 'open my profile', 'go to the buyer page']) {
    const result = parseVoiceCommand(command, { role: null });
    assert.equal(result.type, 'navigate', `"${command}" should navigate to login`);
    assert.equal(result.path, '/login', `"${command}" should route anonymous users to login`);
  }

  console.log('6. Public commands still work without a session...');
  assert.equal(parseVoiceCommand('open about page', { role: null }).path, '/about');
  assert.equal(parseVoiceCommand('open features', { role: null }).path, '/features');
  assert.equal(parseVoiceCommand('open login', { role: null }).path, '/login');

  console.log('7. A known role without that page keeps the role-availability message...');
  const buyerNotifications = parseVoiceCommand('open notifications', { role: 'buyer' });
  assert.equal(buyerNotifications.type, 'clarify');
  assert.match(buyerNotifications.message, /not available for your account role/i);

  console.log('8. Profile routes are resolved per role from one place...');
  assert.equal(parseVoiceCommand('open my profile', { role: 'farmer' }).path, '/farmer/settings');
  assert.equal(parseVoiceCommand('open my profile', { role: 'buyer' }).path, '/buyer/profile');
  assert.equal(resolveRolePath('profile', 'admin'), '/admin/dashboard');
  assert.equal(resolveRolePath('dashboard', 'farmer'), '/farmer/decide');
  assert.equal(resolveRolePath('dashboard', null), null);
  assert.equal(resolveRolePath('not-a-real-intent', 'farmer'), null);

  console.log('9. Account, details and marketplace phrasing reach the right page...');
  assert.equal(parseVoiceCommand('show my account', { role: 'farmer' }).path, '/farmer/settings');
  assert.equal(parseVoiceCommand('show my details', { role: 'buyer' }).path, '/buyer/profile');
  assert.equal(parseVoiceCommand('open marketplace', { role: 'buyer' }).path, '/buyer/opportunities');
  assert.equal(parseVoiceCommand('open marketplace', { role: 'farmer' }).path, '/farmer/buyers');
  assert.equal(parseVoiceCommand('open insights', { role: 'farmer' }).path, '/farmer/insights');
  assert.equal(parseVoiceCommand('open bachat ai', { role: 'farmer' }).path, '/farmer/bachat-ai');
  assert.equal(parseVoiceCommand('open buyers', { role: 'farmer' }).path, '/farmer/buyers');
  assert.equal(parseVoiceCommand('open notifications', { role: 'farmer' }).path, '/farmer/notifications');
  assert.equal(parseVoiceCommand('open crops', { role: 'farmer' }).path, '/farmer/harvest');
  assert.equal(parseVoiceCommand('open orders', { role: 'buyer' }).path, '/buyer/enquiries');
  assert.equal(parseVoiceCommand('show payments', { role: 'buyer' }).path, '/buyer/dashboard');

  console.log('ALL VOICE ROLE ROUTING TESTS PASSED.');
}

run();
