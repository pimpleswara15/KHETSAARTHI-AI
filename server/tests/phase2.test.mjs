import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server.js';
import User from '../models/User.js';

process.env.JWT_SECRET = 'test-jwt-secret-key-for-phase2-tests';
process.env.NODE_ENV = 'test';

async function runTests() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  async function req(path, { method = 'GET', token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  }

  try {
    console.log('1. Testing unauthenticated protection...');
    const unauth = await req('/auth/me');
    assert.equal(unauth.status, 401);

    console.log('2. Testing public admin registration rejection...');
    const adminRegAttempt = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Rogue Admin',
        email: 'rogue@example.com',
        mobile: '9999988888',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'admin',
      },
    });
    assert.equal(adminRegAttempt.status, 403);

    console.log('3. Testing Farmer 1 registration + bcrypt hashing...');
    const farmer1Reg = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Ramesh Deshmukh',
        email: 'farmer1@test.com',
        mobile: '9823041290',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'farmer',
        farmLocation: 'Nashik, Maharashtra',
        farmName: 'Sahyadri Plot',
        preferredLanguage: 'mr',
      },
    });
    assert.equal(farmer1Reg.status, 201);
    assert.equal(farmer1Reg.json.success, true);
    assert.ok(farmer1Reg.json.data.token);
    assert.equal(farmer1Reg.json.data.user.passwordHash, undefined);
    const farmer1Token = farmer1Reg.json.data.token;

    // Verify password actually hashed in DB
    const dbFarmer1 = await User.findOne({ email: 'farmer1@test.com' }).select('+passwordHash');
    assert.notEqual(dbFarmer1.passwordHash, 'Password123');
    assert.equal(await bcrypt.compare('Password123', dbFarmer1.passwordHash), true);

    console.log('4. Testing duplicate email rejection...');
    const dupReg = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Duplicate Farmer',
        email: 'farmer1@test.com',
        mobile: '9823041291',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'farmer',
        farmLocation: 'Pune',
      },
    });
    assert.equal(dupReg.status, 409);

    console.log('5. Testing Farmer 2 & Buyer registration...');
    const farmer2Reg = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Savita Patil',
        email: 'farmer2@test.com',
        mobile: '9823041292',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'farmer',
        farmLocation: 'Satara, Maharashtra',
      },
    });
    assert.equal(farmer2Reg.status, 201);
    const farmer2Token = farmer2Reg.json.data.token;

    const buyerReg = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Suresh Kulkarni',
        email: 'buyer1@test.com',
        mobile: '9765088210',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'buyer',
        businessName: 'Annapurna Fresh Mart',
        businessType: 'Grocery Shop',
        businessLocation: 'Pune, Maharashtra',
      },
    });
    assert.equal(buyerReg.status, 201);
    const buyerToken = buyerReg.json.data.token;

    console.log('6. Testing correct & incorrect login...');
    const badLogin = await req('/auth/login', {
      method: 'POST',
      body: { email: 'farmer1@test.com', password: 'WrongPassword' },
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await req('/auth/login', {
      method: 'POST',
      body: { email: 'farmer1@test.com', password: 'Password123', role: 'farmer' },
    });
    assert.equal(goodLogin.status, 200);
    assert.equal(goodLogin.json.data.user.role, 'farmer');

    const meRes = await req('/auth/me', { token: goodLogin.json.data.token });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json.data.user.email, 'farmer1@test.com');

    console.log('7. Testing Farmer Crop CRUD & quantity validation (without Kisan Card)...');
    const invalidCrop = await req('/crops', {
      method: 'POST',
      token: farmer1Token,
      body: {
        cropName: 'Tomato',
        harvestDate: '2026-12-10',
        harvestedQuantity: 500,
        committedQuantity: 300,
        availableQuantity: 400, // 300 + 400 > 500 -> must fail
        expectedSellingPrice: 24,
      },
    });
    assert.equal(invalidCrop.status, 400);

    const createdCrop = await req('/crops', {
      method: 'POST',
      token: farmer1Token,
      body: {
        cropName: 'Tomato',
        category: 'Vegetables',
        harvestDate: '2026-12-10',
        harvestedQuantity: 1000,
        committedQuantity: 200,
        availableQuantity: 800,
        unit: 'kg',
        expectedSellingPrice: 25,
      },
    });
    assert.equal(createdCrop.status, 201);
    const cropId = createdCrop.json.data._id;

    const myCrops = await req('/crops/my-crops', { token: farmer1Token });
    assert.equal(myCrops.status, 200);
    assert.equal(myCrops.json.data.length, 1);

    const updatedCrop = await req(`/crops/${cropId}`, {
      method: 'PUT',
      token: farmer1Token,
      body: { availableQuantity: 750, expectedSellingPrice: 26 },
    });
    assert.equal(updatedCrop.status, 200);
    assert.equal(updatedCrop.json.data.availableQuantity, 750);

    console.log('8. Testing ownership & role authorization...');
    const otherFarmerEdit = await req(`/crops/${cropId}`, {
      method: 'PUT',
      token: farmer2Token,
      body: { availableQuantity: 100 },
    });
    assert.equal(otherFarmerEdit.status, 403);

    const buyerCropCreate = await req('/crops', {
      method: 'POST',
      token: buyerToken,
      body: {
        cropName: 'Onion',
        harvestDate: '2026-12-10',
        harvestedQuantity: 500,
        availableQuantity: 500,
        expectedSellingPrice: 30,
      },
    });
    assert.equal(buyerCropCreate.status, 403);

    console.log('9. Testing optional Kisan Card verification & buyer privacy...');
    const submitVer = await req('/verification/submit', {
      method: 'POST',
      token: farmer1Token,
      body: { documentType: 'Optional Kisan Card' },
    });
    assert.equal(submitVer.status, 200);
    assert.equal(submitVer.json.data.verificationStatus, 'Pending');

    const buyerOpps = await req('/buyer/opportunities', { token: buyerToken });
    assert.equal(buyerOpps.status, 200);
    assert.equal(buyerOpps.json.data.length, 1);
    assert.equal(buyerOpps.json.data[0].farmerVerificationStatus, 'Pending');
    assert.equal(buyerOpps.json.data[0].privateDocumentPath, undefined);
    assert.equal(buyerOpps.json.data[0].adminNotes, undefined);

    console.log('10. Testing admin-only verification review...');
    const farmerAdminAttempt = await req('/verification/admin/list', { token: farmer1Token });
    assert.equal(farmerAdminAttempt.status, 403);

    const adminHash = await bcrypt.hash('AdminPass123', 10);
    await User.create({
      name: 'Admin Reviewer',
      email: 'admin@test.com',
      mobile: '9000000000',
      passwordHash: adminHash,
      role: 'admin',
    });

    const adminLogin = await req('/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.com', password: 'AdminPass123', role: 'admin' },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.json.data.token;

    const adminList = await req('/verification/admin/list', { token: adminToken });
    assert.equal(adminList.status, 200);
    const verReq = adminList.json.data.find((v) => v.farmerName === 'Ramesh Deshmukh');
    assert.ok(verReq);

    const approveRes = await req(`/verification/admin/${verReq.id}/review`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Verified', adminNotes: 'Checked voluntary submission' },
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.data.verificationStatus, 'Verified');

    const buyerOppsAfter = await req('/buyer/opportunities', { token: buyerToken });
    assert.equal(buyerOppsAfter.json.data[0].farmerVerificationStatus, 'Verified');
    assert.equal(buyerOppsAfter.json.data[0].adminNotes, undefined);

    console.log('11. Testing crop delete...');
    const delCrop = await req(`/crops/${cropId}`, { method: 'DELETE', token: farmer1Token });
    assert.equal(delCrop.status, 200);

    console.log('ALL PHASE 2 API INTEGRATION TESTS PASSED (11/11 groups)');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongod.stop();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});

