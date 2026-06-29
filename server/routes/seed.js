/**
 * Seed script - deletes all data and re-populates from source documents.
 * Run from moratab/server/:
 *   node --env-file-if-exists=.env routes/seed.js [--force]
 *
 * Sources:
 *   IMC_I.pdf             - 331 IMC contract dates, fees, payment intervals
 *   rentedgadgets_I.pdf   - gadget rental extras per doctor (per period)
 *   Evercare_MA.jpeg      - Ever Care clinic contracts
 *   villa241,234_MA.jpeg  - Villa 234 and Villa 241 residential contracts
 *
 * Property / Unit hierarchy:
 *   Property: CMC
 *     Unit: 331 IMC       -> 28 contracts (one per doctor)
 *     Unit: ايفر كير CMC  -> 8 contracts (one per clinic)
 *   Property: فيلا 234    -> 3 units, each with 1 contract
 *   Property: فيلا 241    -> 5 units, each with 1 contract
 *   Property: الرحاب      -> 1 unit, 1 contract
 */

import mongoose from 'mongoose';
import Property  from '../models/Property.js';
import Unit      from '../models/Unit.js';
import Client    from '../models/Client.js';
import Contract  from '../models/Contract.js';
import Payment   from '../models/Payment.js';

const MONGO_URI      = process.env.MONGO_URI      ?? 'mongodb://localhost:27017/';
const MONGO_USERNAME = process.env.MONGO_USERNAME ?? 'admin';
const MONGO_PASSWORD = process.env.MONGO_PASSWORD ?? 'admin';

// =======================================================================
// DATA - 331 IMC (28 active doctors)
// Source: IMC_I.pdf (fees, dates, intervals) + rentedgadgets_I.pdf (extras)
// extras = gadget/device rental amounts charged PER installment period
// =======================================================================
const IMC_DOCTORS = [
  { n:1,  name:'عادل جمال',                        specialty:'قلب واوعية دموية',            taxable:true,  fee:2577,   interval:3, installment:7732,   start:'2025-10-01', end:'2026-09-30', extras:[{name:'ضرائب',amount:77}] },
  { n:2,  name:'محمود ناصر',                       specialty:'جراحة عامة',                   taxable:false, fee:2578,   interval:2, installment:5155,   start:'2025-09-17', end:'2026-09-16', extras:[{name:'شاشة',amount:200}] },
  { n:3,  name:'نرمين ثروت',                       specialty:'طب نفسى',                      taxable:false, fee:5418,   interval:2, installment:10835,  start:'2025-09-15', end:'2026-09-14', extras:[] },
  { n:4,  name:'ياسر الرنتيسي',                    specialty:'امراض نساء وتوليد',            taxable:false, fee:4400,   interval:3, installment:13200,  start:'2026-01-01', end:'2026-12-31', extras:[{name:'شاشة',amount:300}] },
  { n:5,  name:'منن عبد المقصود',                  specialty:'طب نفسى',                      taxable:false, fee:2130,   interval:3, installment:6930,   start:'2026-01-09', end:'2027-01-08', extras:[] },
  { n:6,  name:'أحمد عادل',                        specialty:'طب وصحة مسنين',                taxable:true,  fee:2200,   interval:3, installment:6600,   start:'2026-01-03', end:'2027-01-02', extras:[{name:'شاشة',amount:60}] },
  { n:7,  name:'تامر الشافعي',                     specialty:'جهاز هضمى وكبد',               taxable:true,  fee:2343,   interval:3, installment:7029,   start:'2025-11-03', end:'2026-11-02', extras:[{name:'شاشة',amount:70}] },
  { n:8,  name:'خالد حمدي',                        specialty:'جهاز هضمى وكبد',               taxable:true,  fee:1903,   interval:3, installment:5709,   start:'2025-11-04', end:'2026-11-03', extras:[{name:'شاشة',amount:57}] },
  { n:9,  name:'سلوى فهمي',                        specialty:'جهاز هضمى وكبد',               taxable:true,  fee:1948,   interval:1, installment:1948,   start:'2026-01-07', end:'2027-01-06', extras:[{name:'شاشة',amount:100},{name:'سونار',amount:700},{name:'ضرائب',amount:18}] },
  { n:10, name:'شريف عزمي (عقد 1)',                specialty:'تغذية',                        taxable:false, fee:2178,   interval:3, installment:7187.4, start:'2026-05-14', end:'2027-05-13', extras:[] },
  { n:11, name:'شريف عزمي (عقد 2)',                specialty:'تغذية',                        taxable:false, fee:2200,   interval:3, installment:7260,   start:'2026-04-29', end:'2027-04-28', extras:[] },
  { n:12, name:'محمود عمارة',                      specialty:'باطنة',                        taxable:false, fee:2662,   interval:3, installment:7986,   start:'2025-11-20', end:'2026-11-19', extras:[] },
  { n:13, name:'شيماء عبد الكريم',                specialty:'غدد صماء',                     taxable:false, fee:2420,   interval:1, installment:2662,   start:'2026-05-01', end:'2027-04-30', extras:[] },
  { n:14, name:'شيرين عيسى',                      specialty:'طبيب',                         taxable:false, fee:1650,   interval:3, installment:5445,   start:'2026-05-11', end:'2027-05-10', extras:[] },
  { n:15, name:'عبد المنعم زرقا',                 specialty:'طبيب',                         taxable:false, fee:8030,   interval:3, installment:26499,  start:'2026-03-30', end:'2027-03-29', extras:[] },
  { n:16, name:'نرمين الجندي',                     specialty:'ممارس عام',                    taxable:false, fee:1980,   interval:3, installment:6534,   start:'2026-03-14', end:'2027-03-13', extras:[] },
  { n:17, name:'محمد زكريا',                       specialty:'جراحة تجميل',                  taxable:false, fee:2310,   interval:3, installment:7623,   start:'2026-06-24', end:'2027-06-23', extras:[] },
  { n:18, name:'حامد محمد قدري',                   specialty:'جراحة تجميل',                  taxable:false, fee:2200,   interval:3, installment:6600,   start:'2026-01-01', end:'2026-12-31', extras:[] },
  { n:19, name:'سمر أحمد',                         specialty:'امراض نساء وتوليد',            taxable:false, fee:5280,   interval:2, installment:10560,  start:'2026-01-01', end:'2026-12-31', extras:[{name:'شاشة',amount:1200}] },
  { n:20, name:'سليمان محسوب كشك',                specialty:'صدرية',                        taxable:false, fee:3960,   interval:1, installment:3960,   start:'2025-10-01', end:'2026-09-30', extras:[] },
  { n:21, name:'حسن أحمد',                         specialty:'جراحة مخ واعصاب',              taxable:false, fee:4180,   interval:3, installment:12540,  start:'2026-01-20', end:'2027-01-19', extras:[] },
  { n:22, name:'محمد عبد المنعم عبد العزيز صالح', specialty:'امراض نساء وتوليد',            taxable:false, fee:2400,   interval:2, installment:4800,   start:'2025-09-14', end:'2026-09-13', extras:[] },
  { n:23, name:'سحر جودة محمد زغلول',             specialty:'طبيب بشرى',                   taxable:false, fee:2400,   interval:3, installment:7200,   start:'2025-09-01', end:'2026-08-31', extras:[] },
  { n:24, name:'احمد سمير حامد فرج',              specialty:'جراحة عامة',                   taxable:false, fee:2400,   interval:2, installment:5280,   start:'2026-06-02', end:'2027-06-01', extras:[] },
  { n:25, name:'أسماء على محمد محمود ضاحى',       specialty:'جراحة تجميل وحروق',           taxable:false, fee:2200,   interval:1, installment:2200,   start:'2025-08-24', end:'2026-08-23', extras:[] },
  { n:26, name:'د. احمد أبوالعز عبدالفتاح',       specialty:'جراحة مسالك بولية و تناسلية', taxable:false, fee:4800,   interval:1, installment:4800,   start:'2025-12-01', end:'2026-11-30', extras:[] },
  { n:27, name:'د. احمد زكي السيد',               specialty:'جراحة أوعية دموية',            taxable:false, fee:2500,   interval:3, installment:7500,   start:'2025-12-25', end:'2026-12-24', extras:[] },
  { n:28, name:'أحمد علي مرسي',                   specialty:'جراحة مخ واعصاب',              taxable:true,  fee:1903,   interval:3, installment:5709,   start:'2026-01-01', end:'2026-12-31', extras:[{name:'ضرائب',amount:57}] },
];

// =======================================================================
// DATA - ايفر كير CMC (source: Evercare_MA.jpeg)
// Clinics 35 and 39 are renewed contracts at updated rates.
// Clinic 34 note: يخصم من التامين (deducted from insurance)
// =======================================================================
const EVERCARE = [
  { pos:6,  unitName:'عيادة 6',  tenant:'احمد عبد المنعم سعيد', taxable:false, fee:70000, interval:1, installment:70000, start:'2025-07-01', end:'2029-06-30' },
  { pos:7,  unitName:'عيادة 7',  tenant:'محمد مجدي النجار',     taxable:false, fee:88000, interval:1, installment:88000, start:'2024-11-01', end:'2028-10-30' },
  { pos:32, unitName:'عيادة 32', tenant:'ثريا حسني',             taxable:false, fee:22000, interval:1, installment:22000, start:'2024-09-15', end:'2027-09-14' },
  { pos:33, unitName:'عيادة 33', tenant:'احمد ماهر',             taxable:true,  fee:21780, interval:1, installment:21780, start:'2023-08-01', end:'2027-07-30' },
  { pos:34, unitName:'عيادة 34', tenant:'هيثم شعيب محمد',        taxable:false, fee:16940, interval:1, installment:16940, start:'2023-08-01', end:'2026-07-30', note:'يخصم من التامين' },
  { pos:35, unitName:'عيادة 35', tenant:'طه محمد عبد العزيز',    taxable:false, fee:29000, interval:1, installment:29000, start:'2026-06-01', end:'2029-05-31' },
  { pos:38, unitName:'عيادة 38', tenant:'محمد محمد ربيع',        taxable:false, fee:30000, interval:1, installment:30000, start:'2025-08-20', end:'2027-08-19' },
  { pos:39, unitName:'عيادة 39', tenant:'راندا سعد',             taxable:true,  fee:28000, interval:1, installment:28000, start:'2026-06-20', end:'2029-06-19' },
];

// =======================================================================
// DATA - فيلا 234 (source: villa241,234_MA.jpeg)
// 80,000 is the MONTHLY rate for each duplex (image total = 184,000/month).
// Duplex contracts run March-April 2026 only (short-term).
// =======================================================================
const VILLA_234 = [
  { pos:1, unitName:'دوبليكس يمين',     tenant:'محمد هلال (دوبليكس يمين)',  fee:80000, interval:1, installment:80000, start:'2026-03-01', end:'2026-04-30' },
  { pos:2, unitName:'شقه دور اول يمين', tenant:'ريم علي خميس',              fee:24000, interval:1, installment:24000, start:'2026-03-01', end:'2028-02-28' },
  { pos:3, unitName:'دوبليكس شمال',     tenant:'محمد هلال (دوبليكس شمال)', fee:80000, interval:1, installment:80000, start:'2026-03-01', end:'2026-04-30' },
];

// =======================================================================
// DATA - فيلا 241 (source: villa241,234_MA.jpeg)
// Position 3 (شقه الروف يمين) is vacant - skipped.
// =======================================================================
const VILLA_241 = [
  { pos:1, floor:-1, unitName:'شقه البيزمنت يمين',     tenant:'احمد عبد المنعم عزيز',         fee:13500, interval:1, installment:13500, start:'2025-09-01', end:'2026-08-30' },
  { pos:2, floor:2,  unitName:'شقه الدور الثاني يمين',  tenant:'احمد عثمان',                   fee:23000, interval:1, installment:23000, start:'2026-04-01', end:'2027-03-31' },
  { pos:4, floor:2,  unitName:'شقه الدور الثاني شمال',  tenant:'سامية امان الله توفيق الصاوي', fee:23000, interval:1, installment:23000, start:'2026-03-15', end:'2027-04-14' },
  { pos:5, floor:4,  unitName:'دور الروف شمال',          tenant:'محمد عبد الحميد صالح',         fee:16000, interval:1, installment:16000, start:'2025-08-20', end:'2027-08-19' },
  { pos:6, floor:-1, unitName:'شقه البيزمنت شمال',       tenant:'اشرف السمري حسان',              fee:14000, interval:1, installment:14000, start:'2025-08-01', end:'2026-07-31' },
];

// =======================================================================
// DATA - الرحاب (no updated source provided)
// =======================================================================
const REHAB = [
  { pos:1, unitName:'شقه الرحاب', tenant:'ادهم', fee:35000, interval:1, installment:35000, start:'2025-08-06', end:'2026-07-06' },
];

// =======================================================================
// HELPERS
// =======================================================================
function addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

function makePayments(contractId, startStr, endStr, interval, installment, purpose, extras = []) {
  const result = [];
  let due = new Date(startStr);
  const end = new Date(endStr);
  while (due <= end) {
    result.push({
      contract: contractId,
      due:   { date: new Date(due), amount: Math.round(installment * 100) / 100 },
      order: { date: new Date(due), postponements: 0 },
      purpose,
      extras,
    });
    due = addMonths(due, interval);
  }
  return result;
}

// =======================================================================
// MAIN
// =======================================================================
async function main() {
  const force = process.argv.includes('--force');

  if (!force) {
    console.log('WARNING: This will delete ALL existing data in 5 seconds.');
    console.log('Press Ctrl+C to cancel, or pass --force to skip this wait.\n');
    await new Promise(r => setTimeout(r, 5000));
  }

  await mongoose.connect(MONGO_URI, {
    dbName: 'moratab',
    auth: { username: MONGO_USERNAME, password: MONGO_PASSWORD },
  });
  console.log('Connected to MongoDB.');

  await Promise.all([
    Payment.deleteMany({}),
    Contract.deleteMany({}),
    Client.deleteMany({}),
    Unit.deleteMany({}),
    Property.deleteMany({}),
  ]);
  console.log('All collections cleared.\n');

  // ====================================================================
  // CMC  (Property with 2 units: 331 IMC and ايفر كير CMC)
  // ====================================================================
  const cmc = await Property.create({
    name: 'CMC', description: 'مجمع CMC الطبي', purpose: 'clinic',
    config: { isPublic: false, isArchived: false },
  });

  // ------------------------------------------------------------------
  // Unit: 331 IMC  →  28 contracts (one per doctor)
  // ------------------------------------------------------------------
  const imcUnit = await Unit.create({
    property: cmc._id,
    name: '331 IMC',
    position: { number: 1 },
    purpose: 'clinic',
    config: { isPublic: false },
  });

  await Client.insertMany(
    IMC_DOCTORS.map(d => ({
      name: d.name,
      doctor: { speciality: d.specialty.toLowerCase(), isDeclared: true },
    }))
  );

  const imcContracts = await Contract.insertMany(
    IMC_DOCTORS.map(d => ({
      unit: imcUnit._id,
      client: d.name,
      start: new Date(d.start),
      end:   new Date(d.end),
      interval: d.interval,
      isMonthly: true,
      fee: d.fee,
      tax: d.taxable ? 1 : 0,
      extras: d.extras,
      purpose: 'clinic',
      note: `عيادة ${d.n} - ${d.specialty}`,
    }))
  );

  const imcPayments = imcContracts.flatMap((c, i) =>
    makePayments(c._id, IMC_DOCTORS[i].start, IMC_DOCTORS[i].end,
                 IMC_DOCTORS[i].interval, IMC_DOCTORS[i].installment,
                 'clinic', IMC_DOCTORS[i].extras)
  );
  if (imcPayments.length) await Payment.insertMany(imcPayments);
  console.log(`331 IMC: 1 unit | ${imcContracts.length} contracts | ${imcPayments.length} payments`);

  // ------------------------------------------------------------------
  // Unit: ايفر كير CMC  →  8 contracts (one per clinic)
  // ------------------------------------------------------------------
  const ecUnit = await Unit.create({
    property: cmc._id,
    name: 'ايفر كير CMC',
    position: { number: 2 },
    purpose: 'clinic',
    config: { isPublic: false },
  });

  await Client.insertMany(EVERCARE.map(d => ({ name: d.tenant })));

  const ecContracts = await Contract.insertMany(
    EVERCARE.map(d => ({
      unit: ecUnit._id,
      client: d.tenant,
      start: new Date(d.start),
      end:   new Date(d.end),
      interval: d.interval,
      isMonthly: true,
      fee: d.fee,
      tax: d.taxable ? 1 : 0,
      purpose: 'clinic',
      note: d.note ?? `${d.unitName}`,
    }))
  );

  const ecPayments = ecContracts.flatMap((c, i) =>
    makePayments(c._id, EVERCARE[i].start, EVERCARE[i].end,
                 EVERCARE[i].interval, EVERCARE[i].installment, 'clinic')
  );
  if (ecPayments.length) await Payment.insertMany(ecPayments);
  console.log(`ايفر كير CMC: 1 unit | ${ecContracts.length} contracts | ${ecPayments.length} payments`);

  // ====================================================================
  // فيلا 234  (3 units, each with 1 contract)
  // ====================================================================
  const villa234 = await Property.create({
    name: 'فيلا 234', description: 'فيلا 234 السكنية', purpose: 'residential',
    config: { isPublic: false, isArchived: false },
  });

  const v234Units = await Unit.insertMany(
    VILLA_234.map(d => ({
      property: villa234._id,
      name: d.unitName,
      position: { number: d.pos },
      purpose: 'residential',
      config: { isPublic: false },
    }))
  );

  await Client.insertMany(VILLA_234.map(d => ({ name: d.tenant })));

  const v234Contracts = await Contract.insertMany(
    VILLA_234.map((d, i) => ({
      unit: v234Units[i]._id,
      client: d.tenant,
      start: new Date(d.start),
      end:   new Date(d.end),
      interval: d.interval,
      isMonthly: true,
      fee: d.fee,
      tax: 0,
      purpose: 'residential',
    }))
  );

  const v234Payments = v234Contracts.flatMap((c, i) =>
    makePayments(c._id, VILLA_234[i].start, VILLA_234[i].end,
                 VILLA_234[i].interval, VILLA_234[i].installment, 'residential')
  );
  if (v234Payments.length) await Payment.insertMany(v234Payments);
  console.log(`فيلا 234: ${v234Units.length} units | ${v234Contracts.length} contracts | ${v234Payments.length} payments`);

  // ====================================================================
  // فيلا 241  (5 units, each with 1 contract; الروف يمين is vacant)
  // ====================================================================
  const villa241 = await Property.create({
    name: 'فيلا 241', description: 'فيلا 241 السكنية', purpose: 'residential',
    config: { isPublic: false, isArchived: false },
  });

  const v241Units = await Unit.insertMany(
    VILLA_241.map(d => ({
      property: villa241._id,
      name: d.unitName,
      position: { number: d.pos, floor: d.floor },
      purpose: 'residential',
      config: { isPublic: false },
    }))
  );

  await Client.insertMany(VILLA_241.map(d => ({ name: d.tenant })));

  const v241Contracts = await Contract.insertMany(
    VILLA_241.map((d, i) => ({
      unit: v241Units[i]._id,
      client: d.tenant,
      start: new Date(d.start),
      end:   new Date(d.end),
      interval: d.interval,
      isMonthly: true,
      fee: d.fee,
      tax: 0,
      purpose: 'residential',
    }))
  );

  const v241Payments = v241Contracts.flatMap((c, i) =>
    makePayments(c._id, VILLA_241[i].start, VILLA_241[i].end,
                 VILLA_241[i].interval, VILLA_241[i].installment, 'residential')
  );
  if (v241Payments.length) await Payment.insertMany(v241Payments);
  console.log(`فيلا 241: ${v241Units.length} units | ${v241Contracts.length} contracts | ${v241Payments.length} payments`);

  // ====================================================================
  // الرحاب  (1 unit, 1 contract)
  // ====================================================================
  const rehab = await Property.create({
    name: 'الرحاب', description: 'شقة الرحاب السكنية', purpose: 'residential',
    config: { isPublic: false, isArchived: false },
  });

  const rehabUnit = await Unit.create({
    property: rehab._id,
    name: REHAB[0].unitName,
    position: { number: REHAB[0].pos },
    purpose: 'residential',
    config: { isPublic: false },
  });

  await Client.create({ name: REHAB[0].tenant });

  const rehabContract = await Contract.create({
    unit: rehabUnit._id,
    client: REHAB[0].tenant,
    start: new Date(REHAB[0].start),
    end:   new Date(REHAB[0].end),
    interval: REHAB[0].interval,
    isMonthly: true,
    fee: REHAB[0].fee,
    tax: 0,
    purpose: 'residential',
  });

  const rehabPayments = makePayments(rehabContract._id, REHAB[0].start, REHAB[0].end,
                                     REHAB[0].interval, REHAB[0].installment, 'residential');
  if (rehabPayments.length) await Payment.insertMany(rehabPayments);
  console.log(`الرحاب: 1 unit | 1 contract | ${rehabPayments.length} payments`);

  console.log('\nSeed complete.');
  await mongoose.disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });
