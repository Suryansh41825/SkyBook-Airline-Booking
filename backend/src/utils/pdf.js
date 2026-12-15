const PDFDocument = require('pdfkit');

const NAVY = '#0b2545';
const SKY = '#0ea5e9';
const GREY = '#64748b';

const money = (n) => `\u20B9${Number(n).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
const fmtTime = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

/**
 * Streams an A4 e-ticket PDF for a confirmed booking.
 */
const buildTicketPdf = (booking, res) => {
  const doc = new PDFDocument({ size: 'A4', margin: 0, bufferPages: true });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="SkyBook-${booking.pnr}.pdf"`);
  doc.pipe(res);

  const pageW = 595.28;
  const pageH = 841.89;

  // ── Header band
  doc.rect(0, 0, pageW, 128).fill(NAVY);
  doc.rect(0, 128, pageW, 6).fill(SKY);
  doc
    .fillColor('#ffffff')
    .fontSize(26)
    .font('Helvetica-Bold')
    .text('SkyBook', 48, 40, { characterSpacing: 1 });
  doc
    .fontSize(10)
    .fillColor('#bae6fd')
    .text('E-TICKET / ITINERARY', 48, 74, { characterSpacing: 2 });
  doc
    .fontSize(9)
    .fillColor('#cbd5e1')
    .text(`Booked on ${fmtDate(booking.createdAt)}`, 48, 100);
  // Plane glyph
  doc.save();
  doc.translate(pageW - 90, 64);
  doc.rotate(45);
  doc.fillColor(SKY).roundedRect(-22, -4, 44, 8, 4).fill();
  doc.polygon([-6, -4], [6, -18], [10, -18], [2, -4]).fill();
  doc.polygon([-6, 4], [6, 18], [10, 18], [2, 4]).fill();
  doc.restore();
  doc
    .fillColor('#ffffff')
    .fontSize(11)
    .font('Helvetica-Bold')
    .text('PNR', pageW - 180, 46, { width: 120, align: 'right' });
  doc
    .fontSize(24)
    .text(booking.pnr, pageW - 180, 60, { width: 120, align: 'right' });
  doc
    .fontSize(9)
    .fillColor('#bae6fd')
    .text(booking.status.toUpperCase(), pageW - 180, 96, { width: 120, align: 'right' });

  // ── Route block
  const f = booking.flight;
  let y = 168;
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(24)
    .text(f.from.code, 48, y);
  doc
    .fontSize(9)
    .fillColor(GREY)
    .font('Helvetica')
    .text(f.from.airport, 48, y + 30, { width: 150 });
  doc
    .fontSize(22)
    .fillColor(SKY)
    .font('Helvetica-Bold')
    .text('\u2708', 258, y + 2, { width: 30, align: 'center' });
  doc
    .strokeColor('#cbd5e1')
    .lineWidth(1)
    .moveTo(210, y + 16)
    .lineTo(250, y + 16)
    .stroke();
  doc
    .strokeColor(SKY)
    .lineWidth(2)
    .moveTo(296, y + 16)
    .lineTo(336, y + 16)
    .stroke();
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(24)
    .text(f.to.code, 360, y);
  doc
    .fontSize(9)
    .fillColor(GREY)
    .font('Helvetica')
    .text(f.to.airport, 360, y + 30, { width: 190 });

  y += 62;
  const details = [
    ['Flight', `${f.airline.name} ${f.flightNumber}`],
    ['Departure', `${fmtDate(f.departureTime)} \u00B7 ${fmtTime(f.departureTime)}`],
    ['Arrival', `${fmtDate(f.arrivalTime)} \u00B7 ${fmtTime(f.arrivalTime)}`],
    ['Duration', `${Math.floor(f.durationMinutes / 60)}h ${f.durationMinutes % 60}m`],
    ['Class', booking.travelClass.toUpperCase()],
    ['Seats', booking.seats.join(', ')]
  ];
  details.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 48 + col * 260;
    const yy = y + row * 40;
    doc
      .fillColor(GREY)
      .fontSize(8)
      .font('Helvetica-Bold')
      .text(label.toUpperCase(), x, yy, { characterSpacing: 1 });
    doc
      .fillColor(NAVY)
      .fontSize(11)
      .font('Helvetica-Bold')
      .text(value, x, yy + 14, { width: 245 });
  });

  // ── Passenger table
  y += 132;
  doc.rect(48, y, pageW - 96, 24).fill('#e0f2fe');
  doc
    .fillColor(NAVY)
    .fontSize(9)
    .font('Helvetica-Bold')
    .text('PASSENGER', 58, y + 8, { characterSpacing: 1 })
    .text('AGE', 300, y + 8)
    .text('SEAT', 380, y + 8)
    .text('TYPE', 460, y + 8);
  y += 24;
  booking.passengers.forEach((p, idx) => {
    if (idx % 2 === 0) doc.rect(48, y, pageW - 96, 22).fill('#f8fafc');
    doc
      .fillColor('#0f172a')
      .fontSize(10)
      .font('Helvetica')
      .text(`${p.firstName} ${p.lastName}`, 58, y + 6, { width: 230 })
      .text(String(p.age), 300, y + 6)
      .text(p.seat, 380, y + 6)
      .text(p.type, 460, y + 6);
    y += 22;
  });

  // ── Fare summary
  y += 18;
  const fare = booking.fare;
  doc.rect(48, y, pageW - 96, 24).fill('#e0f2fe');
  doc
    .fillColor(NAVY)
    .fontSize(9)
    .font('Helvetica-Bold')
    .text('FARE SUMMARY', 58, y + 8, { characterSpacing: 1 });
  y += 30;
  const rows = [
    ['Base fare', money(fare.baseFare)],
    ['Taxes & fees', money(fare.taxesAndFees)],
    ['Convenience fee', money(fare.convenienceFee)],
    ['Total paid', money(fare.total)]
  ];
  rows.forEach(([label, value], i) => {
    const last = i === rows.length - 1;
    doc
      .fillColor(last ? NAVY : GREY)
      .font(last ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(last ? 12 : 10)
      .text(label, 58, y)
      .text(value, pageW - 150, y, { width: 92, align: 'right' });
    y += last ? 20 : 16;
  });

  // ── Footer
  doc
    .strokeColor('#e2e8f0')
    .lineWidth(1)
    .moveTo(48, pageH - 90)
    .lineTo(pageW - 48, pageH - 90)
    .stroke();
  doc
    .fillColor(GREY)
    .fontSize(8)
    .font('Helvetica')
    .text(
      `Payment status: ${booking.paymentStatus.toUpperCase()}  \u00B7  Payment mode: ${booking.paymentMode === 'razorpay' ? 'Razorpay' : 'Demo (no real charge)'}`,
      48,
      pageH - 76,
      { width: pageW - 96 }
    )
    .text(
      'This ticket was generated from SkyBook demo inventory. It is not valid for actual air travel.',
      48,
      pageH - 62,
      { width: pageW - 96 }
    );
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .text('SkyBook \u2014 Your Journey Begins Here', 48, pageH - 42);

  doc.end();
};

module.exports = { buildTicketPdf };
