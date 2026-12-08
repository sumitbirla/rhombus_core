// Turns the old text inputs that jquery.datetimepicker used to decorate into
// the browser's own date and date-time fields:
//
//   input.date-field      -> type="date"            (value YYYY-MM-DD)
//   input.datetime-field  -> type="datetime-local"  (value YYYY-MM-DDTHH:MM)
//
// The as: :datepicker / :datetimepicker inputs already render native fields.
// A value that can't be read is left alone (and the input stays text), so
// nothing is blanked on save.

const DATE = /^(\d{4}-\d{2}-\d{2})$/
// "2026-12-08 14:30", "2026-12-08T14:30:00 -0500", "2026-12-08 02:30 PM"
const DATETIME = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i

function toDateValue(value) {
  if (value === "") return ""
  const match = value.trim().match(DATE) || value.trim().match(/^(\d{4}-\d{2}-\d{2})[ T]/)
  return match ? match[1] : null
}

function toDateTimeValue(value) {
  if (value === "") return ""
  const match = value.trim().match(DATETIME)
  if (!match) return null
  let hour = parseInt(match[2], 10)
  const meridiem = match[4]?.toUpperCase()
  if (meridiem === "PM" && hour < 12) hour += 12
  if (meridiem === "AM" && hour === 12) hour = 0
  return `${match[1]}T${String(hour).padStart(2, "0")}:${match[3]}`
}

function convert(input, type, toValue) {
  if (input.type === type) return
  const value = toValue(input.value)
  if (value === null) return
  input.type = type
  input.value = value
  input.removeAttribute("placeholder")
}

export function enhance(root = document) {
  root.querySelectorAll("input.date-field").forEach((input) => convert(input, "date", toDateValue))
  root.querySelectorAll("input.datetime-field").forEach((input) => convert(input, "datetime-local", toDateTimeValue))
}
