// Personal date-note helpers for Nepali Patro. Notes are stored only on the
// user's device; these pure functions are shared by the UI and tests.
export const NOTES_KEY = "nepali-patro-notes-v1";

export function cleanNote(note) {
  if (!note || !Number.isInteger(note.epoch)) return null;
  const title = String(note.title || "").trim().slice(0, 80);
  if (!title) return null;
  return {
    id: String(note.id || `${note.epoch}-${Date.now()}`),
    epoch: note.epoch,
    title,
    body: String(note.body || "").trim().slice(0, 500),
    createdAt: Number(note.createdAt) || Date.now(),
  };
}

export function parseNotes(raw) {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    const list = Array.isArray(value) ? value : value?.notes;
    if (!Array.isArray(list)) return [];
    return list.map(cleanNote).filter(Boolean).sort((a, b) => a.epoch - b.epoch || a.createdAt - b.createdAt);
  } catch {
    return [];
  }
}

export function addNote(notes, note) {
  const clean = cleanNote(note);
  if (!clean) throw new Error("Write a title for the note.");
  return [...notes.filter((n) => n.id !== clean.id), clean]
    .sort((a, b) => a.epoch - b.epoch || a.createdAt - b.createdAt);
}

export function removeNote(notes, id) {
  return notes.filter((n) => n.id !== id);
}

export function notesForEpoch(notes, epoch) {
  return notes.filter((n) => n.epoch === epoch);
}

export function upcomingNotes(notes, todayEpoch, limit = 30) {
  return notes.filter((n) => n.epoch >= todayEpoch).slice(0, limit);
}

export function exportNotes(notes) {
  return JSON.stringify({ app: "Nepali Patro", version: 1, exportedAt: new Date().toISOString(), notes }, null, 2);
}
