// Calendar helpers. They convert a given timestamp; they never read the clock.
const DAY = 86400000;

// Local calendar day number (days since 1970-01-01 in the device's time zone).
export function dayNumber(t) {
  return Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / DAY);
}

// Timestamp of local midnight at the start of the Monday-start week containing t.
export function weekStart(t) {
  const d = new Date(t);
  const back = (d.getDay() + 6) % 7; // Monday = 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime();
}

export const DAY_MS = DAY;
