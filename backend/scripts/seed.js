/**
 * Seeds the SkyBook database with:
 *  - an admin account (from env or defaults)
 *  - a demo traveller account
 *  - ~2 weeks of realistic sample flights across Indian routes
 *
 * WARNING: this resets the flights, bookings and payments collections.
 * Run with: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Flight = require('../src/models/Flight');
const User = require('../src/models/User');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');

const AIRLINES = [
  { name: 'Air India', code: 'AI', logoColor: '#b91c1c' },
  { name: 'IndiGo', code: '6E', logoColor: '#1d4ed8' },
  { name: 'Vistara', code: 'UK', logoColor: '#6d28d9' },
  { name: 'SpiceJet', code: 'SG', logoColor: '#c2410c' },
  { name: 'Akasa Air', code: 'QP', logoColor: '#dc2626' },
  { name: 'Air India Express', code: 'IX', logoColor: '#0f766e' }
];

const AIRPORTS = {
  Delhi: { code: 'DEL', airport: 'Indira Gandhi International Airport', terminal: 'T3' },
  Mumbai: { code: 'BOM', airport: 'Chhatrapati Shivaji Maharaj International Airport', terminal: 'T2' },
  Bengaluru: { code: 'BLR', airport: 'Kempegowda International Airport', terminal: 'T2' },
  Goa: { code: 'GOI', airport: 'Manohar International Airport', terminal: 'T1' },
  Jaipur: { code: 'JAI', airport: 'Jaipur International Airport', terminal: 'T2' },
  Hyderabad: { code: 'HYD', airport: 'Rajiv Gandhi International Airport', terminal: 'T1' },
  Chennai: { code: 'MAA', airport: 'Chennai International Airport', terminal: 'T4' },
  Kolkata: { code: 'CCU', airport: 'Netaji Subhas Chandra Bose International Airport', terminal: 'T2' },
  Ahmedabad: { code: 'AMD', airport: 'Sardar Vallabhbhai Patel International Airport', terminal: 'T2' },
  Pune: { code: 'PNQ', airport: 'Pune International Airport', terminal: 'T1' }
};

// [from, to, durationMinutes, economyBase]
const ROUTES = [
  ['Delhi', 'Mumbai', 140, 5200],
  ['Mumbai', 'Delhi', 135, 5200],
  ['Delhi', 'Bengaluru', 170, 6100],
  ['Bengaluru', 'Delhi', 165, 6100],
  ['Mumbai', 'Bengaluru', 105, 4300],
  ['Bengaluru', 'Mumbai', 110, 4300],
  ['Delhi', 'Goa', 155, 6800],
  ['Goa', 'Delhi', 150, 6800],
  ['Delhi', 'Jaipur', 75, 3200],
  ['Mumbai', 'Goa', 85, 3900],
  ['Bengaluru', 'Hyderabad', 80, 3400],
  ['Hyderabad', 'Bengaluru', 85, 3400],
  ['Delhi', 'Chennai', 175, 6400],
  ['Kolkata', 'Delhi', 140, 5600],
  ['Ahmedabad', 'Mumbai', 80, 3600],
  ['Pune', 'Bengaluru', 95, 3900],
  ['Chennai', 'Mumbai', 130, 4900],
  ['Delhi', 'Hyderabad', 150, 5700]
];

const CLASS_MULTIPLIER = { economy: 1, business: 2.9, first: 5.4 };
const DEPARTURE_SLOTS = [
  { time: '06:10', factor: 0.92 },
  { time: '09:40', factor: 1.08 },
  { time: '14:25', factor: 1.0 },
  { time: '19:05', factor: 1.15 }
];

const round = (n) => Math.round(n / 50) * 50;

const buildFlights = () => {
  const flights = [];
  let counter = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  ROUTES.forEach(([fromCity, toCity, duration, base], routeIndex) => {
    const days = 12; // inventory for the next ~2 weeks
    for (let day = 1; day <= days; day += 1) {
      const slotsForDay = 2 + ((routeIndex + day) % 3); // 2-4 flights per day per route
      for (let slot = 0; slot < slotsForDay; slot += 1) {
        counter += 1;
        const airline = AIRLINES[(routeIndex * 3 + day + slot) % AIRLINES.length];
        const dep = new Date(today);
        dep.setDate(dep.getDate() + day);
        const [hh, mm] = DEPARTURE_SLOTS[(slot + routeIndex) % DEPARTURE_SLOTS.length].time.split(':').map(Number);
        dep.setHours(hh, mm, 0, 0);
        const factor = DEPARTURE_SLOTS[(slot + routeIndex) % DEPARTURE_SLOTS.length].factor;
        const weekendBoost = [0, 6].includes(dep.getDay()) ? 1.18 : 1;
        const economy = round(base * factor * weekendBoost * (1 + day * 0.015));
        const arrival = new Date(dep.getTime() + duration * 60000);
        const flightNumber = `${airline.code}${100 + ((routeIndex * 7 + day * 3 + slot * 11) % 880)}`;
        flights.push({
          flightNumber,
          airline,
          from: { city: fromCity, ...AIRPORTS[fromCity] },
          to: { city: toCity, ...AIRPORTS[toCity] },
          departureTime: dep,
          arrivalTime: arrival,
          durationMinutes: duration,
          prices: {
            economy,
            business: round(economy * CLASS_MULTIPLIER.business),
            first: round(economy * CLASS_MULTIPLIER.first)
          },
          amenities: [
            'Meal service',
            'Cabin baggage 15kg',
            'In-flight entertainment',
            ...(slot % 2 === 0 ? ['USB charging at every seat'] : ['Wi-Fi on board'])
          ],
          stops: 0,
          isActive: true,
          isDemo: true
        });
      }
    }
  });
  return flights;
};

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skybook');

  // Reset demo data
  await Promise.all([Flight.deleteMany({}), Booking.deleteMany({}), Payment.deleteMany({})]);

  const flights = await Flight.insertMany(buildFlights());

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@skybook.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || 'SkyBook Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin'
    });
  }

  const demoEmail = 'traveller@skybook.com';
  let demo = await User.findOne({ email: demoEmail });
  if (!demo) {
    demo = await User.create({
      name: 'Aarav Mehta',
      email: demoEmail,
      password: 'Travel@12345',
      phone: '+91 98765 43210'
    });
  }

  // A couple of confirmed sample bookings so the dashboards have history
  const future = flights.filter((f) => f.departureTime > new Date());
  const samples = [
    { flight: future[0], seats: ['E1A', 'E1B'], cls: 'economy' },
    { flight: future[Math.floor(future.length / 2)], seats: ['B1A'], cls: 'business' }
  ];
  // eslint-disable-next-line global-require
  const { calculateFare } = require('../src/utils/fare');
  // eslint-disable-next-line global-require
  const { uniquePnr } = require('../src/utils/pnr');
  for (const s of samples) {
    if (!s.flight) continue;
    const fare = calculateFare(s.flight.priceFor(s.cls), s.seats.length);
    const pnr = await uniquePnr();
    await Booking.create({
      pnr,
      user: demo._id,
      flight: s.flight._id,
      travelClass: s.cls,
      passengers: s.seats.map((seat, i) => ({
        firstName: i === 0 ? 'Aarav' : 'Ananya',
        lastName: 'Mehta',
        age: i === 0 ? 34 : 31,
        type: 'adult',
        seat
      })),
      seats: s.seats,
      contact: { email: demoEmail, phone: '+91 98765 43210' },
      fare,
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentMode: 'demo',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000)
    });
    await Payment.create({
      booking: (await Booking.findOne({ pnr }))._id,
      user: demo._id,
      amount: fare.total,
      provider: 'demo',
      providerOrderId: `demo_order_seed_${pnr.toLowerCase()}`,
      providerPaymentId: `demo_pay_seed_${pnr.toLowerCase()}`,
      status: 'paid',
      isDemo: true,
      method: 'demo'
    });
    await Flight.updateOne({ _id: s.flight._id }, { $addToSet: { bookedSeats: { $each: s.seats } } });
  }

  // eslint-disable-next-line no-console
  console.log(`Seeded ${flights.length} flights, admin (${adminEmail}) and demo traveller (${demoEmail}).`);
  await mongoose.disconnect();
};

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err);
  process.exit(1);
});
