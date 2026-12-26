import {
  BS_START, BS_END, BS_MONTHS, BS_MONTHS_NE, WEEKDAYS, WEEKDAYS_NE,
  monthDays, adToBs, bsToEpoch, epochToAd, adToEpoch, weekdayOfEpoch,
  fmtBs, fmtAd, fmtBsNe, toNe, fixedDatesForBsYear,
} from "./calendar.js";
import {
  NOTES_KEY, parseNotes, addNote, removeNote, notesForEpoch,
  upcomingNotes, exportNotes,
} from "./notes.js";

const $ = (id) => document.getElementById(id);
const AD_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
let now = new Date();
let todayEpoch = adToEpoch(now.getFullYear(), now.getMonth() + 1, now.getDate());
let todayBs = null;
let selectedEpoch = todayEpoch;
let notes = loadNotes();

try { todayBs = epochBsSafe(todayEpoch); } catch {}
function epochBsSafe(epoch) {
  const ad = epochToAd(epoch);
  return adToBs(ad.y, ad.m, ad.d);
}
function loadNotes() {
  try { return parseNotes(localStorage.getItem(NOTES_KEY) || "[]"); }
  catch { return []; }
}
function saveNotes() {
  try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); }
  catch { toast("Could not save on this device"); }
}
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2300);
}
async function copyText(text) {
  if (!text) { toast("Nothing to copy yet"); return; }
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast("Copied ✓");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
function fullLine(epoch) {
  const ad = epochToAd(epoch);
  const bs = epochBsSafe(epoch);
  const weekday = weekdayOfEpoch(epoch);
  return `${fmtBs(bs)} (${fmtBsNe(bs)}) = ${fmtAd(ad)}, ${WEEKDAYS[weekday]} (${WEEKDAYS_NE[weekday]})`;
}
function fullHtml(epoch) {
  const ad = epochToAd(epoch);
  const bs = epochBsSafe(epoch);
  const weekday = weekdayOfEpoch(epoch);
  return `<b>${fmtBs(bs)}</b> <span class="ne">${fmtBsNe(bs)}</span><br>= ${fmtAd(ad)} · ${WEEKDAYS[weekday]} <span class="ne">${WEEKDAYS_NE[weekday]}</span>`;
}

// Today is always computed from the device date, never hardcoded.
let todayText = "";
function renderToday() {
  if (!todayBs) {
    $("todayBs").textContent = "Date out of supported range";
    todayText = "";
    return;
  }
  const weekday = weekdayOfEpoch(todayEpoch);
  $("logoDay").textContent = toNe(todayBs.d);
  $("logoMonthYear").textContent = `${BS_MONTHS_NE[todayBs.m - 1]} ${toNe(todayBs.y)}`;
  document.querySelector(".logo").setAttribute("aria-label", `Nepali Patro logo: today ${fullLine(todayEpoch)}`);
  $("picMonthNe").textContent = BS_MONTHS_NE[todayBs.m - 1];
  $("picYearNe").textContent = `${toNe(todayBs.y)} BS`;
  $("picDayNe").textContent = toNe(todayBs.d);
  $("picWeekday").textContent = `${WEEKDAYS_NE[weekday]} · ${WEEKDAYS[weekday]}`;
  document.querySelector(".calPicture").setAttribute("aria-label", `Today: ${fullLine(todayEpoch)}`);
  $("todayBs").textContent = fmtBs(todayBs);
  $("todayBsNe").textContent = fmtBsNe(todayBs);
  $("todayAd").textContent = `${fmtAd(epochToAd(todayEpoch))} · ${WEEKDAYS[weekday]} (${WEEKDAYS_NE[weekday]})`;
  todayText = `Today: ${fullLine(todayEpoch)}`;
}
renderToday();
$("copyToday").onclick = () => copyText(todayText);
$("shareToday").onclick = async () => {
  const shareData = { title: "Nepali Patro", text: todayText, url: location.href };
  if (navigator.share) {
    try { await navigator.share(shareData); } catch {}
  } else {
    copyText(`${todayText}\n${location.href}`);
  }
};
if (location.protocol === "file:") $("apkBtn").hidden = true;

// Select helpers
function fillYears(select, value) {
  select.innerHTML = "";
  for (let year = BS_END; year >= BS_START; year--) {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = `${year} (${toNe(year)})`;
    select.appendChild(option);
  }
  select.value = value;
}
function fillMonths(select, value) {
  select.innerHTML = "";
  BS_MONTHS.forEach((month, index) => {
    const option = document.createElement("option");
    option.value = index + 1;
    option.textContent = `${month} · ${BS_MONTHS_NE[index]}`;
    select.appendChild(option);
  });
  select.value = value;
}
function fillDays(select, year, month, value) {
  const max = monthDays(year, month);
  select.innerHTML = "";
  for (let day = 1; day <= max; day++) {
    const option = document.createElement("option");
    option.value = day;
    option.textContent = `${day} (${toNe(day)})`;
    select.appendChild(option);
  }
  select.value = Math.min(value || 1, max);
}

// AD -> BS converter
let adText = "";
function renderAd() {
  const value = $("adInput").value;
  const box = $("adResult");
  if (!value) { box.textContent = "Pick an AD date."; adText = ""; return; }
  const [year, month, day] = value.split("-").map(Number);
  try {
    const epoch = adToEpoch(year, month, day);
    box.innerHTML = fullHtml(epoch);
    adText = fullLine(epoch);
  } catch (error) {
    box.innerHTML = `<span class="err">${escapeHtml(error.message)}</span>`;
    adText = "";
  }
}
$("adInput").addEventListener("change", renderAd);
$("adInput").value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
renderAd();
$("copyAd").onclick = () => copyText(adText);

// BS -> AD converter
let bsText = "";
function renderBs() {
  const year = Number($("bsYear").value);
  const month = Number($("bsMonth").value);
  fillDays($("bsDay"), year, month, Number($("bsDay").value) || 1);
  const day = Number($("bsDay").value);
  try {
    const epoch = bsToEpoch(year, month, day);
    $("bsResult").innerHTML = fullHtml(epoch);
    bsText = fullLine(epoch);
  } catch (error) {
    $("bsResult").innerHTML = `<span class="err">${escapeHtml(error.message)}</span>`;
    bsText = "";
  }
}
fillYears($("bsYear"), todayBs?.y || 2083);
fillMonths($("bsMonth"), todayBs?.m || 1);
fillDays($("bsDay"), Number($("bsYear").value), Number($("bsMonth").value), todayBs?.d || 1);
["bsYear", "bsMonth", "bsDay"].forEach((id) => $(id).addEventListener("change", renderBs));
renderBs();
$("copyBs").onclick = () => copyText(bsText);

// Full Nepali calendar
let calYear = todayBs?.y || 2083;
let calMonth = todayBs?.m || 1;
fillYears($("jumpYear"), calYear);
fillMonths($("jumpMonth"), calMonth);

function fixedHolidayMap(year) {
  const map = new Map();
  for (const item of fixedDatesForBsYear(year)) {
    const existing = map.get(item.epoch) || [];
    existing.push(item);
    map.set(item.epoch, existing);
  }
  return map;
}
function renderSelected() {
  const dayNotes = notesForEpoch(notes, selectedEpoch);
  const holiday = todayBs ? fixedHolidayMap(epochBsSafe(selectedEpoch).y).get(selectedEpoch) : null;
  $("calPicked").innerHTML = fullHtml(selectedEpoch)
    + (holiday ? `<br><span class="holidayLine">🎉 ${holiday.map((h) => escapeHtml(h.en)).join(" · ")}</span>` : "")
    + (dayNotes.length ? `<br><span class="noteLine">📝 ${dayNotes.map((n) => escapeHtml(n.title)).join(" · ")}</span>` : "");
  $("noteDateLabel").innerHTML = `<b>Note date:</b> ${fullHtml(selectedEpoch)}`;
}
function renderCalendar() {
  $("jumpYear").value = calYear;
  $("jumpMonth").value = calMonth;
  $("calTitle").innerHTML = `${BS_MONTHS[calMonth - 1]} ${calYear} <span>${BS_MONTHS_NE[calMonth - 1]} ${toNe(calYear)}</span>`;
  const first = bsToEpoch(calYear, calMonth, 1);
  const startDow = weekdayOfEpoch(first);
  const days = monthDays(calYear, calMonth);
  const holidays = fixedHolidayMap(calYear);
  let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) =>
    `<div class="dow${index === 6 ? " sat" : ""}">${day}<br>${["आइत", "सोम", "मङ्गल", "बुध", "बिही", "शुक्र", "शनि"][index]}</div>`,
  ).join("");
  for (let i = 0; i < startDow; i++) html += '<div class="cell empty"></div>';
  for (let day = 1; day <= days; day++) {
    const epoch = first + day - 1;
    const weekday = weekdayOfEpoch(epoch);
    const ad = epochToAd(epoch);
    const classes = ["cell"];
    if (weekday === 6) classes.push("sat");
    if (epoch === todayEpoch) classes.push("todayCell");
    if (epoch === selectedEpoch) classes.push("selectedCell");
    if (holidays.has(epoch)) classes.push("holidayCell");
    const hasNote = notesForEpoch(notes, epoch).length > 0;
    html += `<button type="button" class="${classes.join(" ")}" data-epoch="${epoch}" aria-label="${escapeHtml(fullLine(epoch))}">
      <span class="bs">${toNe(day)}</span>
      <span class="ad">${ad.d} ${AD_SHORT[ad.m - 1]}</span>
      ${hasNote ? '<span class="noteDot" aria-hidden="true"></span>' : ""}
    </button>`;
  }
  $("calGrid").innerHTML = html;
  document.querySelectorAll(".cell[data-epoch]").forEach((cell) => {
    cell.addEventListener("click", () => {
      selectedEpoch = Number(cell.dataset.epoch);
      renderCalendar();
      renderSelected();
    });
  });
  $("prevMonth").disabled = calYear === BS_START && calMonth === 1;
  $("nextMonth").disabled = calYear === BS_END && calMonth === 12;
}
$("prevMonth").onclick = () => {
  if (calMonth === 1) { calMonth = 12; calYear--; } else calMonth--;
  renderCalendar();
};
$("nextMonth").onclick = () => {
  if (calMonth === 12) { calMonth = 1; calYear++; } else calMonth++;
  renderCalendar();
};
$("jumpYear").onchange = () => { calYear = Number($("jumpYear").value); renderCalendar(); };
$("jumpMonth").onchange = () => { calMonth = Number($("jumpMonth").value); renderCalendar(); };
$("calToday").onclick = () => {
  if (!todayBs) return;
  calYear = todayBs.y;
  calMonth = todayBs.m;
  selectedEpoch = todayEpoch;
  renderCalendar();
  renderSelected();
};
$("copyPicked").onclick = () => copyText(fullLine(selectedEpoch));
$("noteForPicked").onclick = () => {
  renderSelected();
  document.getElementById("notes").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => $("noteTitle").focus(), 350);
};
renderCalendar();
renderSelected();

// Personal notes
function renderNotes() {
  const upcoming = upcomingNotes(notes, todayEpoch);
  if (!upcoming.length) {
    $("notesList").innerHTML = '<p class="hint">No upcoming notes yet. Select a calendar date and save your first note.</p>';
    return;
  }
  $("notesList").innerHTML = upcoming.map((note) => `
    <article class="noteItem">
      <div class="grow">
        <strong>${escapeHtml(note.title)}</strong>
        <div class="noteWhen">${escapeHtml(fullLine(note.epoch))}</div>
        ${note.body ? `<p>${escapeHtml(note.body)}</p>` : ""}
      </div>
      <button type="button" class="danger" data-delete-note="${escapeHtml(note.id)}">Delete</button>
    </article>`).join("");
  document.querySelectorAll("[data-delete-note]").forEach((button) => {
    button.onclick = () => {
      notes = removeNote(notes, button.dataset.deleteNote);
      saveNotes();
      renderNotes();
      renderCalendar();
      renderSelected();
      toast("Note deleted");
    };
  });
}
$("saveNote").onclick = () => {
  try {
    notes = addNote(notes, {
      id: `${selectedEpoch}-${Date.now()}`,
      epoch: selectedEpoch,
      title: $("noteTitle").value,
      body: $("noteBody").value,
      createdAt: Date.now(),
    });
    saveNotes();
    $("noteTitle").value = "";
    $("noteBody").value = "";
    renderNotes();
    renderCalendar();
    renderSelected();
    toast("Note saved ✓");
  } catch (error) {
    toast(error.message);
    $("noteTitle").focus();
  }
};
$("exportNotes").onclick = () => {
  const blob = new Blob([exportNotes(notes)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "nepali-patro-notes.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$("importNotes").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const imported = parseNotes(await file.text());
    if (!imported.length) throw new Error("No valid notes found in that file.");
    for (const note of imported) notes = addNote(notes, note);
    saveNotes();
    renderNotes();
    renderCalendar();
    renderSelected();
    toast(`Imported ${imported.length} note${imported.length === 1 ? "" : "s"} ✓`);
  } catch (error) {
    toast(error.message || "Import failed");
  } finally {
    event.target.value = "";
  }
});
renderNotes();

// Fixed-date holidays
function renderHolidays() {
  if (!todayBs) {
    $("festList").textContent = "Out of supported range.";
    return;
  }
  $("festYear").textContent = todayBs.y;
  $("festList").innerHTML = fixedDatesForBsYear(todayBs.y).map((item) => {
    const weekday = weekdayOfEpoch(item.epoch);
    return `<div class="fest${item.epoch < todayEpoch ? " past" : ""}">
      <div><div class="name">${escapeHtml(item.en)}</div><div class="ne">${escapeHtml(item.ne)}</div></div>
      <div class="when">${fmtBs(item.bs)}<small>${fmtAd(item.ad)} · ${WEEKDAYS[weekday]}</small></div>
    </div>`;
  }).join("");
}
renderHolidays();

// Daily auto-update: midnight timer plus visibility/focus checks.
let midnightTimer = null;
function scheduleMidnight() {
  clearTimeout(midnightTimer);
  const current = new Date();
  const next = new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1, 0, 0, 1);
  midnightTimer = setTimeout(() => { refreshDate(true); scheduleMidnight(); }, Math.max(1000, next - current));
}
function refreshDate(force) {
  const current = new Date();
  const epoch = adToEpoch(current.getFullYear(), current.getMonth() + 1, current.getDate());
  if (!force && epoch === todayEpoch) return;
  const changed = epoch !== todayEpoch;
  const selectedWasToday = selectedEpoch === todayEpoch;
  now = current;
  todayEpoch = epoch;
  try { todayBs = epochBsSafe(epoch); } catch { todayBs = null; }
  renderToday();
  if (changed) {
    $("adInput").value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(current.getDate()).padStart(2, "0")}`;
    renderAd();
    if (todayBs) {
      $("bsYear").value = todayBs.y;
      $("bsMonth").value = todayBs.m;
      fillDays($("bsDay"), todayBs.y, todayBs.m, todayBs.d);
      renderBs();
      calYear = todayBs.y;
      calMonth = todayBs.m;
    }
    if (selectedWasToday) selectedEpoch = todayEpoch;
    renderCalendar();
    renderSelected();
    renderNotes();
    renderHolidays();
    toast(`Date updated: ${todayBs ? fmtBs(todayBs) : ""}`);
  }
}
scheduleMidnight();
setInterval(() => refreshDate(false), 30000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) { refreshDate(false); scheduleMidnight(); }
});
window.addEventListener("focus", () => refreshDate(false));
window.addEventListener("pageshow", () => refreshDate(false));

// Install + offline
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstall = event;
  $("installBtn").hidden = false;
});
$("installBtn").onclick = async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $("installBtn").hidden = true;
};
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
