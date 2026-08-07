/**
 * Telos Energy provisional booking calendar endpoint.
 *
 * Deploy this file as a Google Apps Script web app that executes as you and is
 * accessible to anyone. By default it uses your primary Google Calendar.
 */
const BOOKING_CALENDAR_ID = 'primary';
const EVENT_TITLE_PREFIX = 'PROVISIONAL AC INSTALL';
const MAX_ADVANCE_DAYS = 365;
const MIN_LEAD_DAYS = 5; // Blocks today plus the following four calendar days.

function doGet(e) {
  try {
    if (!e || !e.parameter || e.parameter.action !== 'availability') {
      return jsonResponse({ success: false, message: 'Unsupported action' });
    }

    const range = validatedRange(e.parameter.start, e.parameter.end);
    const calendar = getBookingCalendar();
    const endExclusive = addDays(range.end, 1);
    const events = calendar.getEvents(range.start, endExclusive);
    const unavailableDates = {};

    events.forEach(function(event) {
      let day = startOfDay(event.getStartTime());
      const lastDay = startOfDay(new Date(event.getEndTime().getTime() - 1));
      if (day < range.start) day = new Date(range.start);
      while (day <= lastDay && day <= range.end) {
        unavailableDates[formatDate(day)] = true;
        day = addDays(day, 1);
      }
    });

    return jsonResponse({
      success: true,
      unavailableDates: Object.keys(unavailableDates).sort()
    });
  } catch (error) {
    return jsonResponse({ success: false, message: error.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const payload = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (payload.action !== 'reserve') throw new Error('Unsupported action');

    const date = parseDate(payload.date);
    validateBookableDate(date);
    const calendar = getBookingCalendar();

    // The lock and second availability check prevent two visitors from taking
    // the same date when they submit at nearly the same time.
    if (calendar.getEventsForDay(date).length > 0) {
      return jsonResponse({
        success: false,
        code: 'date_unavailable',
        message: 'That date is no longer available'
      });
    }

    const safeName = clean(payload.name, 120) || 'Website customer';
    const safePostcode = clean(payload.postcode, 20);
    const title = [EVENT_TITLE_PREFIX, safeName, safePostcode].filter(Boolean).join(' - ');
    const description = [
      'Provisional booking request submitted through telosenergy.co.uk',
      '',
      clean(payload.summary, 12000),
      '',
      'Email: ' + clean(payload.email, 320),
      'Mobile: ' + clean(payload.mobile, 80),
      'Address: ' + clean(payload.address, 500),
      'Payment preference: ' + clean(payload.paymentPreference, 200),
      'Quoted total: ' + clean(payload.total, 40)
    ].join('\n');

    const event = calendar.createAllDayEvent(title, date, { description: description });
    return jsonResponse({ success: true, eventId: event.getId() });
  } catch (error) {
    return jsonResponse({ success: false, message: error.message });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function getBookingCalendar() {
  const calendar = BOOKING_CALENDAR_ID === 'primary'
    ? CalendarApp.getDefaultCalendar()
    : CalendarApp.getCalendarById(BOOKING_CALENDAR_ID);
  if (!calendar) throw new Error('Booking calendar could not be found');
  return calendar;
}

function validatedRange(startValue, endValue) {
  const start = parseDate(startValue);
  const end = parseDate(endValue);
  const today = startOfDay(new Date());
  const earliest = addDays(today, MIN_LEAD_DAYS);
  const furthest = addDays(today, MAX_ADVANCE_DAYS - 1);
  if (start < earliest || end < start || end > furthest) {
    throw new Error('Availability range is outside the booking window');
  }
  return { start: start, end: end };
}

function validateBookableDate(date) {
  const today = startOfDay(new Date());
  const earliest = addDays(today, MIN_LEAD_DAYS);
  const furthest = addDays(today, MAX_ADVANCE_DAYS - 1);
  if (date < earliest || date > furthest) {
    throw new Error('Date is outside the 365-day booking window');
  }
}

function parseDate(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error('Invalid date');
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (formatDate(date) !== value) throw new Error('Invalid date');
  return date;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, count) {
  const result = new Date(date);
  result.setDate(result.getDate() + count);
  return result;
}

function formatDate(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function clean(value, maxLength) {
  return String(value || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, maxLength);
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
