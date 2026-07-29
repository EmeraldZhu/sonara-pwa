/**
 * Reminder push payload. HARD RULE: this must never contain any health,
 * cycle, or symptom term — the whole privacy stance depends on the message
 * being content-free. The wording is generic on purpose; the app decides
 * locally what the reminder is about. Enforced by templates.test.js.
 */

export function pushPayloadFor(appName) {
  return {
    title: appName,
    body: `You have a reminder waiting in ${appName}. Open the app to see it.`,
  }
}

/** Words that must never appear in any reminder — the test asserts this. */
export const FORBIDDEN_TERMS = [
  'period',
  'cycle',
  'ovulation',
  'ovulating',
  'fertile',
  'fertility',
  'pregnan',
  'menstrual',
  'menstruation',
  'symptom',
  'flow',
  'bleeding',
  'pill',
  'birth control',
  'bbt',
  'temperature',
  'perimenopause',
  'menopause',
  'discharge',
  'cramps',
  'due date',
]
