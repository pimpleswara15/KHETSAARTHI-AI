import assert from 'node:assert/strict';
import { parseVoiceCommand, normalizeTranscript, extractNumber } from '../src/services/voiceIntents.js';

const CROPS = [
  { id: 'crop-1', cropName: 'Tomato' },
  { id: 'crop-2', cropName: 'Onion' },
];

function run() {
  console.log('1. Normalisation and number extraction...');
  assert.equal(normalizeTranscript('  Open   My Crops!  '), 'open my crops');
  assert.equal(normalizeTranscript('भाव ३०'), 'भाव 30');
  assert.equal(extractNumber('update tomato price to 30.5'), 30.5);
  assert.equal(extractNumber('no digits here'), null);

  console.log('2. English navigation intents...');
  const dashboard = parseVoiceCommand('Open my dashboard', { role: 'farmer' });
  assert.deepEqual(
    { type: dashboard.type, path: dashboard.path },
    { type: 'navigate', path: '/farmer/decide' }
  );
  assert.equal(parseVoiceCommand('Show my crops', { role: 'farmer' }).path, '/farmer/harvest');
  assert.equal(parseVoiceCommand('Open my orders', { role: 'farmer' }).path, '/farmer/deals');
  assert.equal(parseVoiceCommand('Show payments', { role: 'farmer' }).path, '/farmer/insights');
  assert.equal(parseVoiceCommand('Open my profile', { role: 'farmer' }).path, '/farmer/settings');
  assert.equal(parseVoiceCommand('Go to the buyer page', { role: 'farmer' }).path, '/farmer/buyers');

  console.log('3. Role-aware routing...');
  assert.equal(parseVoiceCommand('open my dashboard', { role: 'buyer' }).path, '/buyer/dashboard');
  assert.equal(parseVoiceCommand('open my orders', { role: 'buyer' }).path, '/buyer/enquiries');
  assert.equal(parseVoiceCommand('open my dashboard', { role: 'admin' }).path, '/admin/dashboard');
  assert.equal(
    parseVoiceCommand('open verifications', { role: 'admin' }).path,
    '/admin/verifications'
  );
  // A farmer asking for an admin-only page must never be routed there.
  const farmerAdmin = parseVoiceCommand('open verifications', { role: 'farmer' });
  assert.equal(farmerAdmin.type, 'clarify');
  assert.equal(farmerAdmin.path, undefined);

  console.log('4. Hindi and Marathi navigation...');
  assert.equal(parseVoiceCommand('मेरी फसल दिखाओ', { role: 'farmer' }).path, '/farmer/harvest');
  assert.equal(parseVoiceCommand('माझी शेती दाखवा', { role: 'farmer' }).path, '/farmer/harvest');
  assert.equal(parseVoiceCommand('बचत उघडा', { role: 'farmer' }).path, '/farmer/bachat-ai');
  assert.equal(parseVoiceCommand('ऑर्डर दिखाओ', { role: 'farmer' }).path, '/farmer/deals');
  assert.equal(parseVoiceCommand('भुगतान दिखाओ', { role: 'farmer' }).path, '/farmer/insights');

  console.log('5. Public pages and unauthenticated users...');
  assert.equal(parseVoiceCommand('open about page').path, '/about');
  assert.equal(parseVoiceCommand('open features').path, '/features');
  assert.equal(parseVoiceCommand('open login').path, '/login');

  console.log('6. Destructive action needs a target and a farmer role...');
  const del = parseVoiceCommand('delete tomato crop', { role: 'farmer', crops: CROPS });
  assert.equal(del.type, 'action');
  assert.equal(del.action, 'delete-crop');
  assert.equal(del.crop.id, 'crop-1');

  const delHindi = parseVoiceCommand('टमाटर फसल हटाओ', { role: 'farmer', crops: CROPS });
  assert.equal(delHindi.action, 'delete-crop');
  assert.equal(delHindi.crop.id, 'crop-1');

  const delBuyer = parseVoiceCommand('delete tomato crop', { role: 'buyer', crops: CROPS });
  assert.equal(delBuyer.type, 'clarify');

  const delUnknown = parseVoiceCommand('delete brinjal crop', { role: 'farmer', crops: CROPS });
  assert.equal(delUnknown.type, 'clarify');

  console.log('7. Price update requires a crop and a positive number...');
  const price = parseVoiceCommand('update tomato price to 30', { role: 'farmer', crops: CROPS });
  assert.equal(price.action, 'update-crop-price');
  assert.equal(price.crop.id, 'crop-1');
  assert.equal(price.price, 30);

  const priceHindi = parseVoiceCommand('टोमॅटो भाव ३२ करा', { role: 'farmer', crops: CROPS });
  assert.equal(priceHindi.action, 'update-crop-price');
  assert.equal(priceHindi.price, 32);

  const priceNoNumber = parseVoiceCommand('update onion price', { role: 'farmer', crops: CROPS });
  assert.equal(priceNoNumber.type, 'clarify');

  const priceBuyer = parseVoiceCommand('update onion price to 25', { role: 'buyer', crops: CROPS });
  assert.equal(priceBuyer.type, 'clarify');

  console.log('8. Form-driven actions open the real form instead of faking data...');
  assert.equal(parseVoiceCommand('add a crop', { role: 'farmer' }).action, 'add-crop');
  assert.equal(parseVoiceCommand('update profile', { role: 'farmer' }).action, 'update-profile');
  assert.equal(parseVoiceCommand('add a crop', { role: 'buyer' }).action, undefined);

  console.log('9. Confirmation words and unknown commands...');
  assert.equal(parseVoiceCommand('yes').type, 'confirm');
  assert.equal(parseVoiceCommand('हाँ').type, 'confirm');
  assert.equal(parseVoiceCommand('हो').type, 'confirm');
  assert.equal(parseVoiceCommand('no').type, 'cancel');
  assert.equal(parseVoiceCommand('नको').type, 'cancel');
  assert.equal(parseVoiceCommand('play some music', { role: 'farmer' }).type, 'unknown');
  assert.equal(parseVoiceCommand('   ', { role: 'farmer' }).type, 'unknown');

  console.log('ALL VOICE INTENT TESTS PASSED.');
}

run();
