"use strict";
/* ───────────── Registro de errores: si algo falla en el móvil de una jugadora, queda apuntado en Supabase ───────────── */
(function () {
  var sent = 0, seen = {};
  function report(msg, stack) {
    try {
      var cfg = window.XNRGY_CONFIG || {};
      msg = String(msg || "").slice(0, 1000);
      if (!cfg.supabaseUrl || !msg || sent >= 5 || seen[msg]) return;
      if (/ResizeObserver loop|Script error\.?$|NetworkError|Failed to fetch|Load failed|AbortError/i.test(msg)) return;
      seen[msg] = 1; sent++;
      fetch(cfg.supabaseUrl + "/rest/v1/client_errors", {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: cfg.supabaseKey, Authorization: "Bearer " + cfg.supabaseKey, Prefer: "return=minimal" },
        body: JSON.stringify({ msg: msg, stack: String(stack || "").slice(0, 4000), url: location.href.split("#")[0].slice(0, 300) + location.hash.slice(0, 40),
          ua: navigator.userAgent.slice(0, 300), version: (typeof APP_VERSION !== "undefined" ? APP_VERSION : "?"),
          user_id: (window.state && window.state.uid) || null })
      }).catch(function () {});
    } catch (e) {}
  }
  window.addEventListener("error", function (e) { report(e.message, e.error && e.error.stack); });
  window.addEventListener("unhandledrejection", function (e) { var r = e.reason || {}; report("Promise: " + (r.message || r), r.stack); });
  window.reportError2 = report;
})();
/* ───────────── Política de privacidad (4 idiomas) ───────────── */
function renderPrivacy() {
  var d = PRIVACY[lang] || PRIVACY.es;
  document.getElementById("priv-title").textContent = d.title;
  document.getElementById("privacy-root").innerHTML = '<p class="upd">' + esc(d.updated) + '</p><p>' + esc(d.intro) + '</p>' +
    d.s.map(function (sec) {
      return '<div><h3>' + esc(sec[0]) + '</h3>' + (sec[1].length > 1 ? '<ul>' + sec[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul>' : '<p>' + esc(sec[1][0]) + '</p>') + '</div>';
    }).join("");
}

var LANGS = ["es", "en", "tr", "nl"];
var lang = (function () {
  try { var s = localStorage.getItem("xnrgy-lang"); if (LANGS.indexOf(s) >= 0) return s; } catch (e) {}
  var n = (navigator.language || "en").slice(0, 2).toLowerCase();
  return LANGS.indexOf(n) >= 0 ? n : "en";
})();
function t(k, vars) {
  var s = (I18N[lang] && Object.prototype.hasOwnProperty.call(I18N[lang], k)) ? I18N[lang][k] : (I18N.es[k] != null ? I18N.es[k] : k);
  if (vars) for (var v in vars) s = s.replace("{" + v + "}", vars[v]);
  return s;
}

/* ───────────── Datos de la liga (MijnKNLTB) ───────────── */
var US = "XNRGY AMSTERDAM 1";
var HOME_VENUE = { name: "XNRGY Amsterdam", street: "De Flinesstraat 10", city: "1099 CB Amsterdam" };
var ROUNDS = [
  { r: 1, date: "2026-11-14", time: "12:30", home: US, away: "STROKEL 1", venue: HOME_VENUE },
  { r: 2, date: "2026-11-28", time: null, home: "HEALTHCITY HOENDERDAAL 2", away: US, venue: { name: "Health Centre Hoenderdaal", street: "Hoendersteeg 7", city: "3972 NA Driebergen-Rijsenburg" } },
  { r: 3, date: "2026-12-12", time: "09:30", home: US, away: "GAASPERPARK 1", venue: HOME_VENUE },
  { r: 4, date: "2027-01-16", time: "10:30", home: "PLAZA PADEL AMERSFOORT 1", away: US, venue: { name: "Plaza Padel Amersfoort", street: "Bunschoterstraat 23", city: "3828 NR Hoogland" } },
  { r: 5, date: "2027-01-23", time: "09:30", home: US, away: "LEISURE WORLD PADEL 1", venue: HOME_VENUE },
  { r: 6, date: "2027-01-30", time: "09:30", home: "VLTV 3", away: US, venue: { name: "VLTV Tennis & Padel", street: "Mijdrechtse Dwarsweg 2", city: "3645 GA Vinkeveen" } },
  { r: 7, date: "2027-02-13", time: "14:00", home: "NIJKERK 1", away: US, venue: { name: "De Conijnenbergh", street: "Bloemendaalseweg 5-D", city: "3862 RN Nijkerk" } }
];
/* El calendario se guarda en Supabase (tabla fixtures) y la capitana lo edita en Alineaciones.
   La lista de arriba solo sirve para pintar la web al instante antes de cargar los datos. */
function fixtureFromRow(x) {
  var isHome = x.home === US;
  var v = { name: x.venue_name || "", street: x.venue_street || "", city: x.venue_city || "" };
  if (isHome && !v.name && !v.street) v = HOME_VENUE;
  return { r: x.r, date: x.date, time: x.time || null, home: x.home, away: x.away, venue: v,
    moved: !!x.moved, knltbDate: x.knltb_date || null, knltbTime: x.knltb_time || null };
}
// Etiqueta "Nueva fecha" cuando el equipo ha cambiado la fecha que publica KNLTB
function movedTag(m, cls) { return m.moved ? '<span class="' + (cls || "chip moved") + '">' + esc(t("fx.moved")) + '</span>' : ''; }
function applyFixtures(rows, cache) {
  if (!rows || !rows.length) return;
  var list = rows.map(fixtureFromRow).sort(function (a, b) { return (a.date < b.date ? -1 : a.date > b.date ? 1 : a.r - b.r); });
  ROUNDS.splice.apply(ROUNDS, [0, ROUNDS.length].concat(list));
  if (cache) try { localStorage.setItem("xnrgy-fixtures", JSON.stringify(rows)); } catch (e) {}
}
try { applyFixtures(JSON.parse(localStorage.getItem("xnrgy-fixtures") || "null")); } catch (e) {}
var STANDINGS = ["GAASPERPARK 1", "HEALTHCITY HOENDERDAAL 2", "LEISURE WORLD PADEL 1", "NIJKERK 1", "PLAZA PADEL AMERSFOORT 1", "VLTV 3", US];  // Strokel 1 se retiró de la competición
var KNLTB_PLAYERS = [
  { name: "Lucia Carrera Guillén", surname: "Carrera", level: "9 · 9,2966" },
  { name: "Zehra Savas", surname: "Savas", level: "9 · 9,1832" },
  { name: "Irviani Gerard", surname: "Gerard", level: "9 · 9,5368" },
  { name: "Roseline Isabel Moro Huesca Schmit", surname: "Moro", level: "9 · 9,0562", captain: true },
  { name: "Helen Bai", surname: "Bai", level: "9 · 9,3000" },
  { name: "Celia Urra", surname: "Urra", level: "9 · 9,1500" }
];
var SLOTS = ["DD1", "DD2", "DD3", "DD4"];

/* ───────────── Estado ───────────── */
var state = {
  sb: null, uid: null, email: "", isOwner: false, canWrite: true, needPassword: false,
  phase: "loading",          // loading | slow | noaccess (sin sesión) | nocfg | ready
  players: {},               // uid -> perfil
  rounds: {},                // "r1" -> { pairs: [[a,b]x4], us, them }
  managers: [],              // uids con permiso de alineaciones
  editing: false,
  regions: null, flags: null, rivals: {}, avail: {}, standings: [], calToken: null, roles: {}, requests: [], myRequest: null, meta: {},
  acks: {}, pushOn: false, installEvt: null
};

/* ───────────── Utilidades ───────────── */
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function parse(d) { var p = d.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
var LOCALE = { es: "es-ES", en: "en-GB", tr: "tr-TR", nl: "nl-NL" };
function fmtDate(d, long) {
  try { return new Intl.DateTimeFormat(LOCALE[lang], long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "short" }).format(parse(d)); }
  catch (e) { return d; }
}
function timeStr(m) { return m.time ? (m.time + (t("hour") ? " " + t("hour") : "")) : t("tbc"); }
/* Mensaje de WhatsApp con la alineación */
function waText(m) {
  var isHome = m.home === US, rival = isHome ? m.away : m.home;
  var L = ["*XNRGY Amsterdam 1 · " + t("round") + " " + m.r + "*", t("next.vs") + " " + rival,
    fmtDate(m.date, true) + " · " + timeStr(m) + " · " + (isHome ? t("home") : t("away")),
    m.venue.name + ", " + m.venue.street + ", " + m.venue.city, routeUrl(m.venue)];
  var ml = meetLine(m); if (ml) L.push("", t("meet.title") + ": " + ml);
  L.push("", "*" + t("cal.lineup") + "*");
  pairsOf(m.r).forEach(function (pr, i) {
    if (!pr[0] && !pr[1]) return;
    var rs = resultsOf(m.r)[i] || {}, rv = rivalNames(rs);
    L.push(SLOTS[i] + ": " + [slotName(pr[0], rs, 0), slotName(pr[1], rs, 1)].join(" / ") + (rv ? " " + t("next.vs") + " " + rv : ""));
  });
  if (!isHome) { var cars = carsText(m.r); if (cars.length) { L.push(""); cars.forEach(function (x) { L.push(x); }); } }
  L.push("", location.origin + location.pathname + "#mis-partidos");
  return L.join("\n");
}
function waUrl(m) { return "https://wa.me/?text=" + encodeURIComponent(waText(m)); }
function routeUrl(v) { return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(v.street + ", " + v.city + ", Nederland"); }
function countryName(cc) {
  try { return new Intl.DisplayNames([LOCALE[lang]], { type: "region" }).of(cc) || cc; } catch (e) { return cc; }
}
function initials(a, b) { return ((a || "?")[0] + ((b || "")[0] || "")).toUpperCase(); }
function fullName(p) { return p ? (p.firstName + " " + p.lastName).trim() : ""; }
// La ficha se crea al aprobarla, pero el perfil no está completo hasta que ella pone país y región
function hasProfile(p) { return !!(p && p.firstName && p.lastName); }
function today0() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function roundDoc(r) { return state.rounds["r" + r] || null; }
function meetLine(m) {
  var d = roundDoc(m.r) || {};
  return (d.meetTime || d.meetPlace) ? [d.meetTime, d.meetPlace].filter(Boolean).join(" · ") : "";
}
function carsOf(r) {
  var drivers = [], needs = [];
  Object.keys(state.avail).forEach(function (k) {
    var a = state.avail[k]; if (a.r !== r || a.status === "no" || !state.players[a.user_id]) return;
    if (a.transport === "driver") drivers.push(a); else if (a.transport === "needs") needs.push(a);
  });
  return { drivers: drivers, needs: needs };
}
function carsText(r) {
  var c = carsOf(r), out = [];
  if (c.drivers.length) out.push(t("car.drivers") + ": " + c.drivers.map(function (a) { return fullName(state.players[a.user_id]) + " (" + a.seats + " " + t("car.seatsShort") + (a.from_place ? ", " + a.from_place : "") + ")"; }).join(" · "));
  if (c.needs.length) out.push(t("car.needsList") + ": " + c.needs.map(function (a) { return fullName(state.players[a.user_id]) + (a.from_place ? " (" + a.from_place + ")" : ""); }).join(" · "));
  return out;
}
function meetHtml(m) {
  var ml = meetLine(m), isHome = m.home === US, cars = isHome ? [] : carsText(m.r);
  if (!ml && !cars.length) return "";
  return '<div class="meet">' + (ml ? '<div><span class="label">' + esc(t("meet.title")) + '</span> ' + esc(ml) + '</div>' : '') +
    cars.map(function (x) { return '<div class="mm-meta">' + esc(x) + '</div>'; }).join("") + '</div>';
}
function rivalNames(rs) { return (rs && Array.isArray(rs.rivals)) ? rs.rivals.filter(Boolean).join(" / ") : ""; }
// Fecha y hora de la última lectura de KNLTB, en el idioma de la web
function fmtStamp(ts) {
  try { return new Intl.DateTimeFormat(LOCALE[lang], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(ts)); } catch (e) { return ts; }
}
// Jugadoras de la plantilla de KNLTB que aún no tienen cuenta: se alinean con el id "ext:<nombre KNLTB>"
var EXT = "ext:";
function isExt(id) { return typeof id === "string" && id.indexOf(EXT) === 0; }
function extName(id) { return isExt(id) ? id.slice(EXT.length) : ""; }
// Ficha de la web que corresponde a una jugadora de la plantilla KNLTB (sin acentos, por nombre y primer apellido)
function findRegistered(k) {
  var first = norm(k.name.split(" ")[0]), sur = norm(k.surname);
  if (!first || !sur) return null;
  var hit = Object.keys(state.players || {}).filter(function (id) { var n = norm(fullName(state.players[id])); return n.indexOf(first) >= 0 && n.indexOf(sur) >= 0; });
  return hit[0] || null;
}
function rosterWithoutAccount() { return KNLTB_PLAYERS.filter(function (k) { return !findRegistered(k); }); }
function rosterOf(name) { return KNLTB_PLAYERS.filter(function (x) { return x.name === name; })[0] || null; }
// Un nombre de KNLTB -> la ficha de la web si la tiene; si no, "ext:<nombre>"
function extToId(name) {
  var w = name.split(" "), k = rosterOf(name) || { name: name, surname: w.length > 1 ? w[w.length - 1] : "" };
  return findRegistered(k) || (EXT + name);
}
// Quién jugó en el hueco k de una partida: la alineación guardada o, si no está enlazada, el nombre que publica KNLTB
function slotId(pr, rs, k) {
  var id = pr && pr[k];
  if (id && !isExt(id) && state.players[id]) return id;
  var nm = isExt(id) ? extName(id) : (rs && Array.isArray(rs.names) && rs.names[k]) || "";
  return nm ? extToId(nm) : null;
}
function idName(id) { var p = state.players[id]; return p ? fullName(p) : extName(id); }
function idPerson(id) {
  var p = state.players[id]; if (p) return p;
  var n = extName(id), k = rosterOf(n), w = n.split(" ");
  return { firstName: w[0], lastName: k ? k.surname : (w[1] || "") };
}
function idShort(id) { return shortName(idPerson(id)); }
// Cuando una jugadora alineada sin cuenta se registra, sus alineaciones pasan a su ficha
function linkExtPairs() {
  Object.keys(state.rounds || {}).forEach(function (key) {
    var d = state.rounds[key];
    if (!Array.isArray(d.pairs)) return;
    d.pairs = d.pairs.map(function (pr) {
      return (pr || []).map(function (id) { return isExt(id) ? extToId(extName(id)) : id; });
    });
  });
}
// Nombre de cada jugadora de una partida: la de la web si está enlazada, la de la plantilla KNLTB o el que publica KNLTB
function slotName(id, rs, k) {
  var p = id && state.players[id];
  if (p) return fullName(p);
  if (isExt(id)) return extName(id);
  return (rs && Array.isArray(rs.names) && rs.names[k]) || "—";
}
// En la liga una jugadora puede jugar dos partidas por jornada, pero no dos veces en la misma pareja
function lineupError(pairs) {
  var count = {}, bad = false;
  pairs.forEach(function (pr) {
    if (pr[0] && pr[0] === pr[1]) bad = true;
    pr.forEach(function (id) { if (id) { count[id] = (count[id] || 0) + 1; if (count[id] > 2) bad = true; } });
  });
  return bad;
}
function resultsOf(r) { var d = roundDoc(r); return (d && Array.isArray(d.results)) ? d.results : [{}, {}, {}, {}]; }
function pairsOf(r) { var d = roundDoc(r); return (d && Array.isArray(d.pairs)) ? d.pairs : [[null, null], [null, null], [null, null], [null, null]]; }
var STAFF = ["owner", "captain", "manager"];
function myRole() { return state.uid ? state.roles[state.uid] : null; }
function canManage() { return STAFF.indexOf(myRole()) >= 0; }
function nextRound() {
  var t0 = today0();
  for (var i = 0; i < ROUNDS.length; i++) {
    var d = roundDoc(ROUNDS[i].r);
    var played = d && typeof d.us === "number" && typeof d.them === "number";
    if (!played && parse(ROUNDS[i].date) >= t0) return ROUNDS[i];
  }
  return null;
}
// Cada bandera es un archivo pequeño en flags/: el navegador solo descarga las que se ven
function flagUrl(code) { var k = code.toLowerCase(); return state.flags && state.flags[k] ? "flags/" + k + ".webp" : null; }
function flagImg(code, label) {
  var u = flagUrl(code);
  if (!u) return '<span class="noflag" role="img" aria-label="' + esc(label) + '"></span>';
  return '<img src="' + u + '" alt="' + esc(label) + '" loading="lazy" decoding="async">';
}
function regionInfo(cc, rc) {
  var reg = state.regions && state.regions[cc];
  if (!reg) return { name: rc || "", hasFlag: false };
  var name = rc; for (var i = 0; i < reg.r.length; i++) if (reg.r[i][0] === rc) { name = reg.r[i][1]; break; }
  return { name: name, hasFlag: reg.f.indexOf(rc) >= 0 };
}
function flagsHtml(p) {
  if (!p || !p.country) return "";
  var cn = countryName(p.country);
  var ri = regionInfo(p.country, p.region);
  var regionName = p.regionName || ri.name || "";
  return '<div class="flags">' +
    '<div class="flag">' + flagImg(p.country, cn) + '<span>' + esc(cn) + '</span></div>' +
    (p.region ? '<div class="flag">' + (ri.hasFlag ? flagImg(p.country + "-" + p.region, regionName) : '<span class="noflag" aria-hidden="true"></span>') + '<span>' + esc(regionName) + '</span></div>' : "") +
    '</div>';
}
function flagData(code) { return flagUrl(code); }
// Franja bajo la foto: bandera del país (izquierda) y de la región (derecha) ocupando todo el recuadro
// Con dos nacionalidades salen dos filas: país y región de cada una
function kitHtml(p, withCaption) {
  if (!p) return "";
  function nat(cc, rc, rn0) {
    if (!cc) return null;
    var cn = countryName(cc), ri = regionInfo(cc, rc), rn = rc ? (rn0 || ri.name || "") : "";
    var c = flagData(cc), r = (rc && ri.hasFlag) ? flagData(cc + "-" + rc) : null;
    return { label: [cn, rn].filter(Boolean).join(" · "),
      imgs: (c ? '<img src="' + c + '" alt="" title="' + esc(cn) + '">' : '') + (r ? '<img src="' + r + '" alt="" title="' + esc(rn) + '">' : '') };
  }
  var ns = [nat(p.country, p.region, p.regionName), nat(p.country2, p.region2, p.region2Name)].filter(Boolean);
  var label = ns.map(function (x) { return x.label; }).join(" / ");
  var inner = ns.length > 1 ? ns.map(function (x) { return '<div class="kit-row">' + x.imgs + '</div>'; }).join("") : (ns[0] ? ns[0].imgs : "");
  return '<div class="kit' + (ns.length > 1 ? ' two' : '') + (inner ? '' : ' empty') + '"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true"') + '>' + inner + '</div>' +
    (withCaption && label ? '<div class="kit-cap">' + esc(label) + '</div>' : "");
}
/* ───────────── Fotos (Supabase Storage, bucket privado) ───────────── */
function storageBase() { return ((window.XNRGY_CONFIG || {}).supabaseUrl || "") + "/storage/v1/"; }
// Los enlaces firmados duran 7 días; se guardan en el navegador para que la foto salga de la caché y no se descargue cada vez
var PHOTO_TTL = 7 * 24 * 3600;
function photoCache() { try { return JSON.parse(localStorage.getItem("xnrgy-photos") || "{}"); } catch (e) { return {}; } }
function signPhotos(players) {
  var cache = photoCache(), now = Date.now(), need = [];
  Object.keys(players).forEach(function (id) {
    var p = players[id]; if (!p.photoPath) return;
    var c = cache[p.photoPath];
    if (c && c.exp - now > 24 * 3600 * 1000) p.photo = c.url; else need.push(p.photoPath);
  });
  if (!need.length) return Promise.resolve(false);
  return state.sb.storage.from("photos").createSignedUrls(need, PHOTO_TTL).then(function (res) {
    if (res.error || !res.data) return;
    var fresh = photoCache();
    // Solo se guardan las fotos actuales: las antiguas se olvidan
    var keep = {}; Object.keys(players).forEach(function (id) { var pp = players[id].photoPath; if (pp && fresh[pp]) keep[pp] = fresh[pp]; });
    res.data.forEach(function (x) { if (x.signedUrl && x.path) keep[x.path] = { url: x.signedUrl, exp: now + PHOTO_TTL * 1000 }; });
    Object.keys(players).forEach(function (id) { var pp = players[id].photoPath; if (pp && keep[pp]) players[id].photo = keep[pp].url; });
    try { localStorage.setItem("xnrgy-photos", JSON.stringify(keep)); } catch (e) {}
    return true;
  }).catch(function () { return false; });
}
function dataUrlToBlob(d) {
  var parts = d.split(","), mime = parts[0].match(/:(.*?);/)[1], bin = atob(parts[1]), arr = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}
function randomId() { var a = new Uint8Array(8); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
// Sube una foto nueva (data URL) y devuelve su ruta en Storage
function uploadPhoto(dataUrl) {
  var path = state.uid + "/" + randomId() + ".jpg";
  return state.sb.storage.from("photos").upload(path, dataUrlToBlob(dataUrl), { contentType: "image/jpeg", cacheControl: "604800", upsert: false })
    .then(function (res) { if (res.error) throw res.error; return path; });
}
function removePhotos(paths) {
  paths = paths.filter(Boolean); if (!paths.length) return Promise.resolve();
  return state.sb.storage.from("photos").remove(paths).catch(function () {});
}
// Las fotos antiguas estaban guardadas dentro de la tabla: al entrar, la propia jugadora la pasa a Storage
function migrateMyPhoto() {
  var me = state.players[state.uid];
  if (!me || me.photoPath || state.photoMigrating) return;
  state.photoMigrating = true;
  state.sb.from("players").select("photo").eq("id", state.uid).maybeSingle().then(function (res) {
    var d = res && res.data && res.data.photo;
    if (!d || !/^data:image\//.test(d)) return;
    return uploadPhoto(d).then(function (path) {
      return state.sb.from("players").update({ photo_path: path, photo: null }).eq("id", state.uid).then(function (r) {
        if (r.error) throw r.error;
        me.photoPath = path; return signPhotos(state.players).then(function () { renderAll(); });
      });
    });
  }).catch(function () {});
}
function photoHtml(p, cls) {
  if (p && p.photo && (/^data:image\/(jpeg|png|webp);base64,/.test(p.photo) || p.photo.indexOf(storageBase()) === 0)) return '<img src="' + esc(p.photo) + '" alt="" loading="lazy" decoding="async">';
  return '<span class="' + (cls || "ini") + '">' + esc(p ? initials(p.firstName, p.lastName) : "?") + '</span>';
}
function miniHtml(p) { return '<span class="mini">' + photoHtml(p, "") + '</span>'; }
function sortedPlayers() {
  return Object.keys(state.players).map(function (id) { return { id: id, p: state.players[id] }; })
    .sort(function (a, b) { return fullName(a.p).localeCompare(fullName(b.p)); });
}

/* ───────────── Pintado de textos fijos ───────────── */
function paintStatic() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
  document.querySelectorAll(".langs button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
  document.getElementById("club-route").href = routeUrl(HOME_VENUE);
  document.getElementById("nav-profile").setAttribute("aria-label", t("nav.me"));

}

/* ───────────── Próximo partido ───────────── */
/* Cuenta atrás hasta la hora del partido (hora de Ámsterdam) */
var cdTimer = null, cdMatch = null;
function startCountdown(m) {
  cdMatch = m;
  if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
  tickCountdown();
  if (m) cdTimer = setInterval(tickCountdown, 1000);
}
function tickCountdown() {
  var box = document.getElementById("countdown");
  var m = cdMatch;
  if (!m) { box.innerHTML = ""; return; }
  // Sin hora confirmada: cuenta hasta el inicio del día del partido
  var start = m.time ? amsToUtc(m.date, m.time) : amsToUtc(m.date, "00:00");
  var diff = start.getTime() - Date.now();
  if (diff <= 0) {
    var playing = m.time && Date.now() - start.getTime() < MATCH_HOURS * 3600000;
    box.innerHTML = '<div class="cd-msg">' + esc(t(playing ? "cd.live" : "cd.today")) + '</div>';
    if (!playing && Date.now() - start.getTime() > 24 * 3600000) { clearInterval(cdTimer); cdTimer = null; renderNext(); }
    return;
  }
  var sec = Math.floor(diff / 1000);
  var parts = [[Math.floor(sec / 86400), "cd.days"], [Math.floor(sec % 86400 / 3600), "cd.hours"], [Math.floor(sec % 3600 / 60), "cd.min"], [sec % 60, "cd.sec"]];
  box.setAttribute("aria-label", t("next.title") + ": " + parts.map(function (p) { return p[0] + " " + t(p[1]); }).join(", "));
  box.innerHTML = parts.map(function (p, i) {
    return '<div class="cd-u"><b>' + (i ? pad2(p[0]) : p[0]) + '</b><span>' + esc(t(p[1])) + '</span></div>';
  }).join("") + (m.time ? "" : '<div class="cd-note">' + esc(t("cd.tbc")) + '</div>');
}
/* ───────────── Portada personalizada (con sesión) ───────────── */
function renderMeHome() {
  var box = document.getElementById("me-home"), me = state.players[state.uid];
  document.body.classList.toggle("authed", !!(state.uid && state.phase === "ready"));
  if (!state.uid || state.phase !== "ready" || !hasProfile(me)) { box.innerHTML = ""; return; }
  var gm = myGames(), g = gm.up[0], next = upcomingRounds()[0], cards = [];
  // 0) Primeros pasos para las nuevas
  var onb = onboardingHtml(me);
  if (onb) cards.push(onb);
  // 1) Mi próximo partido
  if (g) {
    var m = g.m, rival = m.home === US ? m.away : m.home, partner = g.partnerId ? state.players[g.partnerId] : null, ml = meetLine(m);
    cards.push('<div class="mh-card mh-main"><span class="label">' + esc(t("mh.next")) + '</span>' +
      '<div class="mh-title">' + SLOTS[g.i] + ' · ' + esc(t("me.vsTeam")) + ' ' + esc(rival) + '</div>' +
      '<div class="mm-meta"><b>' + esc(fmtDate(m.date, true)) + '</b> · <b>' + esc(timeStr(m)) + '</b> · ' + esc(m.home === US ? t("home") : t("away")) + ' · ' + esc(m.venue.name) + '</div>' +
      (ml ? '<div class="mm-meta">' + esc(t("meet.title")) + ': <b>' + esc(ml) + '</b></div>' : '') +
      '<div class="partner">' + (partner ? miniHtml(partner) + '<span><span class="label">' + esc(t("me.partner")) + '</span><br>' + esc(fullName(partner)) + '</span>' : '<span class="muted">' + esc(t("me.noPartner")) + '</span>') + '</div>' +
      '<div class="form-actions" style="margin:0">' + (ackValid(state.uid, m.r) ? '<span class="ack ok">✓ ' + esc(t("ack.done")) + '</span>' : '<button type="button" class="btn small solid" data-ack-home="' + m.r + '">' + esc(t("ack.btn")) + '</button>') +
        '<a class="btn small" href="' + routeUrl(m.venue) + '" target="_blank" rel="noopener">' + esc(t("route")) + '</a><a class="btn small" href="#mis-partidos">' + esc(t("mh.all")) + '</a></div></div>');
  } else if (next) {
    var rv = next.home === US ? next.away : next.home;
    cards.push('<div class="mh-card mh-main"><span class="label">' + esc(t("mh.nextRound")) + '</span>' +
      '<div class="mh-title">' + esc(t("round")) + ' ' + next.r + ' · ' + esc(rv) + '</div>' +
      '<div class="mm-meta"><b>' + esc(fmtDate(next.date, true)) + '</b> · ' + esc(timeStr(next)) + '</div>' +
      '<p class="muted" style="margin:0">' + esc(t("mh.notIn")) + '</p></div>');
  }
  // 2) Disponibilidad sin marcar: botones directos para la primera jornada pendiente
  var pend = upcomingRounds().filter(function (m) { return !(availOf(state.uid, m.r) || {}).status; });
  if (pend.length) {
    var pm = pend[0], prv = pm.home === US ? pm.away : pm.home;
    cards.push('<div class="mh-card mh-ask"><span class="label">' + esc(t("mh.availT")) + '</span>' +
      '<div class="mh-title">' + esc(t("round")) + ' ' + pm.r + ' · ' + esc(prv) + '</div>' +
      '<div class="mm-meta">' + esc(fmtDate(pm.date, true)) + ' · ' + esc(timeStr(pm)) + '</div>' +
      '<div class="av-btns" role="group" aria-label="' + esc(t("av.title")) + ' · ' + esc(t("round")) + ' ' + pm.r + '">' +
        ["yes", "maybe", "no"].map(function (v) { return '<button type="button" class="av-btn av-' + v + '" data-av-home="' + pm.r + '" data-v="' + v + '" aria-pressed="false">' + esc(t("av." + v)) + '</button>'; }).join("") + '</div>' +
      (pend.length > 1 ? '<a class="mh-link" href="#mi-disponibilidad">' + esc(t("mh.availMore", { n: pend.length - 1 })) + ' →</a>' : '') + '</div>');
  }
  // 3) Capitanas: solicitudes pendientes, con Aprobar / Rechazar directamente (van las primeras)
  if (canManage() && state.requests.length) {
    cards.unshift('<div class="mh-card mh-req"><span class="label">' + esc(t("req.title")) + ' · ' + state.requests.length + '</span>' +
      '<p class="hint" style="margin:0">' + esc(t("req.hint")) + '</p>' + requestRowsHtml() + '</div>');
  }
  box.innerHTML = '<section class="me-home"><div class="wrap"><p class="kicker">' + esc(t("mh.hello", { name: me.firstName })) + '</p><div class="mh-grid">' + cards.join("") + '</div></div></section>';
  box.querySelectorAll("[data-av-home]").forEach(function (b) {
    b.addEventListener("click", function () { saveAvail(+b.getAttribute("data-av-home"), { status: b.getAttribute("data-v") }); renderMeHome(); renderMe(); });
  });
  box.querySelectorAll("[data-ack-home]").forEach(function (b) { b.addEventListener("click", function () { ackLineup(+b.getAttribute("data-ack-home"), b); }); });
  box.querySelectorAll("[data-goto]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      if (a.hasAttribute("data-onb-edit")) { state.editing = true; formMounted = false; }
      if (a.getAttribute("data-goto") === "avisos" && !isStandalone()) { openInstallGuide(); return; }
      goTo(a.getAttribute("href"), a.getAttribute("data-goto"));
    });
  });
  wireRequestButtons(box);
  var oh = document.getElementById("onb-hide");
  if (oh) oh.addEventListener("click", function () { try { localStorage.setItem("xnrgy-onb-" + state.uid, "1"); } catch (e) {} renderMeHome(); });
}

/* Primeros pasos: se tachan solos y desaparecen al completarlos (o al ocultarlos) */
function onboardingSteps(me) {
  var steps = [];
  steps.push({ k: "photo", ok: !!(me.photoPath || me.photo), href: "#avisos", anchor: "pf-photo-field", edit: true });
  var up = upcomingRounds();
  steps.push({ k: "avail", ok: up.length > 0 && up.every(function (m) { return (availOf(state.uid, m.r) || {}).status; }), href: "#mi-disponibilidad", anchor: "mi-disponibilidad" });
  if (pushSupported() || isIOS()) steps.push({ k: "push", ok: !!state.pushOn, href: "#avisos", anchor: "push-on" });
  var mobile = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  if (mobile) steps.push({ k: "app", ok: isStandalone(), href: "#avisos", anchor: "avisos" });
  return steps;
}
function onboardingHtml(me) {
  try { if (localStorage.getItem("xnrgy-onb-" + state.uid)) return ""; } catch (e) {}
  var steps = onboardingSteps(me), done = steps.filter(function (x) { return x.ok; }).length;
  if (done === steps.length) return "";
  return '<div class="mh-card mh-onb"><span class="label">' + esc(t("onb.title")) + ' · ' + done + '/' + steps.length + '</span>' +
    '<div class="onb-bar" aria-hidden="true"><i style="width:' + Math.round(100 * done / steps.length) + '%"></i></div>' +
    '<ul class="onb-list">' + steps.map(function (x) {
      return '<li class="' + (x.ok ? "ok" : "") + '">' + (x.ok ? '<span class="onb-ic">✓</span><span>' + esc(t("onb." + x.k)) + '</span>'
        : '<span class="onb-ic">○</span><a href="' + x.href + '" data-goto="' + x.anchor + '"' + (x.edit ? ' data-onb-edit' : '') + '>' + esc(t("onb." + x.k)) + ' →</a>') + '</li>';
    }).join("") + '</ul><button type="button" class="linkbtn" id="onb-hide">' + esc(t("onb.hide")) + '</button></div>';
}

/* Solicitudes de acceso: aprobar o rechazar (portada y Alineaciones) */
function requestRowsHtml() {
  return (state.requests || []).map(function (q) {
    return '<div class="req-row"><span><b>' + esc(q.first_name + " " + q.last_name) + '</b><br><span class="muted">' + esc(q.email) + '</span></span>' +
      '<span class="form-actions" style="margin:0"><button type="button" class="btn small solid" data-approve="' + esc(q.user_id) + '">' + esc(t("req.approve")) + '</button>' +
      '<button type="button" class="btn small" data-reject="' + esc(q.user_id) + '">' + esc(t("req.reject")) + '</button></span></div>';
  }).join("");
}
function wireRequestButtons(root) {
  root.querySelectorAll("[data-approve]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-approve"), row = b.closest(".req-row");
      row.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
      state.sb.from("team_roles").insert({ user_id: id, role: "player" }).then(function (res) {
        if (res.error) throw res.error;
        return state.sb.from("join_requests").delete().eq("user_id", id);
      }).then(function () { return loadData(); }).catch(function () { row.querySelectorAll("button").forEach(function (x) { x.disabled = false; }); });
    });
  });
  root.querySelectorAll("[data-reject]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-reject"), row = b.closest(".req-row");
      row.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
      state.sb.from("join_requests").delete().eq("user_id", id).then(function () { return loadData(); })
        .catch(function () { row.querySelectorAll("button").forEach(function (x) { x.disabled = false; }); });
    });
  });
}

/* ───────────── Barra inferior en el móvil (con sesión) ───────────── */
var TAB_ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  matches: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  players: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.6c2.9 0 5 1.6 5.5 4.4"/>',
  lineups: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5"/>'
};
function renderTabbar() {
  var bar = document.getElementById("tabbar");
  var on = !!(state.uid && state.phase === "ready");
  bar.hidden = !on; document.body.classList.toggle("has-tabs", on);
  if (!on) return;
  bar.setAttribute("aria-label", t("tabs.label"));
  var items = [["home", "#inicio", t("tabs.home")], ["matches", "#mis-partidos", t("tabs.matches")], ["stats", "#estadisticas", t("tabs.stats")],
    canManage() ? ["lineups", "#alineaciones", t("tabs.lineups")] : ["players", "#jugadoras", t("tabs.players")], ["profile", "#perfil", t("tabs.profile")]];
  var h = location.hash || "#inicio", view = applyViewName();
  function active(href) {
    if (href === "#perfil") return view === "profile" && h !== "#mis-partidos";
    if (href === "#mis-partidos") return h === "#mis-partidos";
    if (href === "#alineaciones") return view === "lineups";
    if (href === "#inicio") return view === "home" && (h === "#inicio" || h === "" || ["#estadisticas", "#jugadoras"].indexOf(h) < 0);
    return h === href;
  }
  bar.innerHTML = items.map(function (x) {
    var a = active(x[1]);
    return '<a href="' + x[1] + '"' + (a ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + TAB_ICONS[x[0]] + '</svg><span>' + esc(x[2]) + '</span></a>';
  }).join("");
}

function renderNext() {
  var vs = document.getElementById("next-vs"), meta = document.getElementById("next-meta"), count = document.getElementById("next-count");
  var m = nextRound();
  if (!m) { document.getElementById("next-label").textContent = t("next.none"); vs.innerHTML = ""; meta.innerHTML = ""; count.textContent = ""; startCountdown(null); return; }
  document.getElementById("next-label").textContent = t("next.title");
  var isHome = m.home === US;
  vs.innerHTML = '<span class="team' + (isHome ? "" : " them") + '">' + esc(m.home) + '</span><span class="sep">' + esc(t("next.vs")) + '</span><span class="team' + (isHome ? " them" : "") + '">' + esc(m.away) + '</span>';
  count.textContent = "";
  startCountdown(m);
  meta.innerHTML = '<span>' + esc(t("round")) + ' <b>' + m.r + '</b></span><span><b>' + esc(fmtDate(m.date)) + '</b>' + (m.moved ? ' ' + movedTag(m, "moved-tag") : '') + '</span><span><b>' + esc(timeStr(m)) + '</b></span>' +
    '<span><b>' + esc(isHome ? t("home") : t("away")) + '</b> · ' + esc(m.venue.name) + '</span>' +
    '<a class="route" href="' + routeUrl(m.venue) + '">' + esc(t("route")) + ' →</a>';
}

/* ───────────── Calendario ───────────── */
var openRounds = {};
function renderRounds() {
  var nx = nextRound();
  var html = ROUNDS.map(function (m) {
    var isHome = m.home === US, rival = isHome ? m.away : m.home, d = roundDoc(m.r);
    var score;
    if (d && typeof d.us === "number" && typeof d.them === "number") {
      var cls = d.us > d.them ? "w" : d.us < d.them ? "l" : "d";
      score = '<span class="r-score ' + cls + '">' + d.us + '–' + d.them + '</span>';
    } else score = '<span class="r-score pending">' + esc(m.time || t("tbc")) + '</span>';
    var pairs = pairsOf(m.r), mine = false, anySet = false;
    var lineup = pairs.map(function (pr, i) {
      var rs = resultsOf(m.r)[i] || {}, rtxt = "";
      if (pr[0] || pr[1] || (rs.names && rs.names.length)) anySet = true;
      var isMine = state.uid && (pr[0] === state.uid || pr[1] === state.uid);
      if (isMine) mine = true;
      var names = [slotName(pr[0], rs, 0), slotName(pr[1], rs, 1)].join(" / ");
      if (rs.won === true || rs.won === false) rtxt = '<span class="ddres ' + (rs.won ? "w" : "l") + '">' + esc(t(rs.won ? "res.w" : "res.l")) + (rs.score ? " · " + esc(rs.score) : "") + '</span>';
      var rvn = rivalNames(rs);
      return '<div class="dd' + (isMine ? " mine" : "") + '"><span class="tag">' + esc(rs.code || SLOTS[i]) + '</span><span class="names">' + esc(names) + (rvn ? '<span class="rvn"> ' + esc(t("next.vs")) + ' ' + esc(rvn) + '</span>' : '') + rtxt + '</span></div>';
    }).join("");
    var chip = mine ? '<span class="chip me">' + esc(t("cal.you")) + '</span>' : '<span class="chip' + (isHome ? " home" : "") + '">' + esc(isHome ? t("home") : t("away")) + '</span>';
    return '<details class="round' + (m === nx ? " is-next" : "") + '" data-r="' + m.r + '"' + (openRounds[m.r] ? " open" : "") + '>' +
      '<summary><span class="r-num">' + esc(t("round")) + ' ' + m.r + '</span>' +
      '<span class="r-date">' + esc(fmtDate(m.date)) + '<small>' + parse(m.date).getFullYear() + (m.moved ? ' · ' + esc(t("fx.moved")) : '') + '</small></span>' +
      '<span class="r-match"><span class="vsw">' + esc(t("next.vs")) + '</span> ' + esc(rival) + '</span>' + chip + score + '<span class="caret" aria-hidden="true">›</span></summary>' +
      '<div class="r-body">' +
        '<div class="venue"><span class="label">' + esc(t("venue")) + ' · ' + esc(isHome ? t("home") : t("away")) + '</span>' +
          '<p><b>' + esc(m.venue.name) + '</b><br>' + esc(m.venue.street) + '<br>' + esc(m.venue.city) + '<br>' + esc(fmtDate(m.date, true)) + ' · ' + esc(timeStr(m)) + '</p>' +
          '<a class="btn small solid" href="' + routeUrl(m.venue) + '">' + esc(t("route")) + '</a></div>' +
        '<div><span class="label">' + esc(t("cal.lineup")) + '</span>' +
          ((state.uid && state.phase === "ready") ? meetHtml(m) : '') +
          ((!state.uid || state.phase !== "ready") ? '<p class="muted" style="margin:6px 0 0"><a href="#perfil">' + esc(t("cal.locked")) + '</a></p>' : (anySet ? '<div class="lineup">' + lineup + '</div><a class="btn small wa" href="' + esc(waUrl(m)) + '" target="_blank" rel="noopener">' + esc(t("wa.share")) + '</a>' : '<p class="muted" style="margin:6px 0 0">' + esc(t("cal.noLineup")) + '</p>')) + '</div>' +
      '</div></details>';
  }).join("");
  var box = document.getElementById("rounds");
  box.innerHTML = html;
  box.querySelectorAll("details").forEach(function (d) {
    d.addEventListener("toggle", function () { openRounds[d.getAttribute("data-r")] = d.open; });
  });
}

/* ───────────── Clasificación ───────────── */
function sortedStandings() {
  var list = state.standings && state.standings.length ? state.standings.slice() : STANDINGS.map(function (team) { return { team: team, played: 0, won: 0, drawn: 0, lost: 0, points: 0 }; });
  // KNLTB ya publica la posición con sus desempates; si no la hay, por puntos
  return list.sort(function (a, b) { return ((a.pos || 99) - (b.pos || 99)) || b.points - a.points || b.won - a.won || a.team.localeCompare(b.team); });
}
function renderStandings() {
  document.getElementById("standings").innerHTML = sortedStandings().map(function (x, i) {
    return '<tr' + (x.team === US ? ' class="us"' : '') + '><td class="pos">' + (x.pos || i + 1) + '</td><td class="team">' + esc(x.team) + '</td>' +
      '<td class="n">' + x.played + '</td><td class="n">' + x.won + '</td><td class="n">' + (x.drawn || 0) + '</td><td class="n">' + x.lost + '</td><td class="n"><b>' + x.points + '</b></td></tr>';
  }).join("");
  var any = (state.standings || []).some(function (x) { return x.played > 0; });
  var ok = state.sync && state.sync.last_ok;
  document.querySelector('#clasificacion .fineprint').textContent = ok ? t("knltb.synced", { when: fmtStamp(ok) }) + (any ? "" : " · " + t("tab.fine")) : t("tab.fine");
}

/* ───────────── Plantilla ───────────── */
function bdayLabel(d, withYear) {
  if (!d || !/^\d{4}-\d\d-\d\d$/.test(d)) return "";
  try { return new Intl.DateTimeFormat(LOCALE[lang], withYear ? { day: "numeric", month: "long", year: "numeric" } : { day: "numeric", month: "long" }).format(parse(d)); } catch (e) { return d; }
}
function sideLabel(v) { return v ? t("side." + v) : ""; }
function handLabel(v) { return v ? t("hand." + v) : ""; }
function roleBadge(id) {
  var r = state.roles[id];
  if (r === "captain") return '<span class="badge">' + esc(t("role.captain")) + '</span>';
  if (r === "manager") return '<span class="badge">' + esc(t("role.manager")) + '</span>';
  return "";
}
function renderPlayers() {
  if (!state.uid || state.phase !== "ready") {
    document.getElementById("players").innerHTML = '<div class="notice"><p style="margin:0">' + esc(t("pl.locked")) + ' <a href="#perfil">' + esc(t("login.submit")) + ' →</a></p></div>';
    document.getElementById("pl-note").textContent = "";
    return;
  }
  var list = sortedPlayers();
  var registeredNames = list.map(function (x) { return norm(fullName(x.p)); });
  var cards = list.map(function (x) {
    var p = x.p;
    return '<article class="player is-link" data-pid="' + esc(x.id) + '" tabindex="0" role="button" aria-haspopup="dialog" aria-label="' + esc(fullName(p)) + '"><div class="photo">' + photoHtml(p) + '</div>' + kitHtml(p, true) + '<div class="p-body">' +
      '<div><div class="p-name">' + esc(fullName(p)) + '</div>' + roleBadge(x.id) + (hasProfile(p) ? '' : ' <span class="badge ghost">' + esc(t("pl.pending")) + '</span>') + '</div>' +
      ((p.side || p.hand) ? '<div class="p-chips">' + (p.side ? '<span class="chip">' + esc(sideLabel(p.side)) + '</span>' : '') + (p.hand ? '<span class="chip">' + esc(handLabel(p.hand)) + '</span>' : '') + '</div>' : '') +
      (p.birthday ? '<div class="p-contact"><span>' + esc(t("f.birthday")) + ': ' + esc(bdayLabel(p.birthday, false)) + '</span></div>' : '') +
      (p.phone ? '<div class="p-contact"><span>' + esc(p.phone) + '</span><span>' + esc(p.email) + '</span><span>KNLTB ' + esc(p.knltb) + '</span></div>' : '') +
      '</div></article>';
  });
  // Jugadoras de la ficha KNLTB que aún no han rellenado su perfil
  KNLTB_PLAYERS.forEach(function (k) {
    var parts = k.name.split(" ");
    // Se compara sin acentos (Lucia = Lucía) por nombre y primer apellido
    var found = registeredNames.some(function (n) { return n.indexOf(norm(parts[0])) >= 0 && n.indexOf(norm(k.surname)) >= 0; });
    if (found) return;
    cards.push('<article class="player"><div class="photo"><span class="ini">' + esc(initials(parts[0], parts[1])) + '</span></div>' + kitHtml({ firstName: k.name.split(" ")[0], lastName: k.surname }, false) + '<div class="p-body">' +
      '<div><div class="p-name">' + esc(k.name) + '</div>' + (k.captain ? '<span class="badge">' + esc(t("pl.captain")) + '</span> ' : '') + '<span class="badge ghost">' + esc(t("pl.pending")) + '</span></div>' +
      '<div class="p-contact"><span>' + esc(t("pl.level")) + ': ' + esc(k.level) + '</span></div></div></article>');
  });
  var box = document.getElementById("players");
  box.innerHTML = cards.join("");
  if (!box.getAttribute("data-wired")) {
    box.setAttribute("data-wired", "1");
    box.addEventListener("click", function (e) { var a = e.target.closest("[data-pid]"); if (a && !e.target.closest("a")) openPlayer(a.getAttribute("data-pid")); });
    box.addEventListener("keydown", function (e) { var a = e.target.closest("[data-pid]"); if (a && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openPlayer(a.getAttribute("data-pid")); } });
  }
  document.getElementById("pl-note").textContent = t("pl.count", { n: cards.length });
}

/* ───────────── Estadísticas ───────────── */
// Se calculan solas a partir de las alineaciones y los resultados que apunta la capitana
function computeStats() {
  var per = {}, pairs = {}, team = { pj: 0, w: 0, l: 0, sw: 0, sl: 0, gw: 0, gl: 0 };
  function add(o, rs, sets) {
    o.pj++; if (rs.won) o.w++; else o.l++;
    sets.forEach(function (x, k) {
      if (x[0] > x[1]) o.sw++; else if (x[1] > x[0]) o.sl++;
      // Súper tie-break (3.er set a 10): KNLTB lo cuenta como un juego para la ganadora
      if (k === 2 && Math.max(x[0], x[1]) >= 10) { o.gw += x[0] > x[1] ? 1 : 0; o.gl += x[1] > x[0] ? 1 : 0; }
      else { o.gw += +x[0]; o.gl += +x[1]; }
    });
  }
  function blank() { return { pj: 0, w: 0, l: 0, sw: 0, sl: 0, gw: 0, gl: 0 }; }
  ROUNDS.forEach(function (m) {
    var pr = pairsOf(m.r), res = resultsOf(m.r);
    [0, 1, 2, 3].forEach(function (i) {
      var rs = res[i] || {};
      if (rs.won !== true && rs.won !== false) return;
      var sets = setsOf(rs).map(function (x) { return [+x[0], +x[1]]; });
      add(team, rs, sets);
      var ids = [slotId(pr[i], rs, 0), slotId(pr[i], rs, 1)].filter(Boolean);
      ids.forEach(function (id) { add(per[id] = per[id] || blank(), rs, sets); });
      if (ids.length === 2) { var k = ids.slice().sort().join("|"); add(pairs[k] = pairs[k] || blank(), rs, sets); }
    });
  });
  return { per: per, pairs: pairs, team: team };
}
function pct(o) { return o.pj ? Math.round(100 * o.w / o.pj) : 0; }
function byPerf(a, b) { return (b.o.w - a.o.w) || (pct(b.o) - pct(a.o)) || ((b.o.sw - b.o.sl) - (a.o.sw - a.o.sl)) || ((b.o.gw - b.o.gl) - (a.o.gw - a.o.gl)) || (b.o.pj - a.o.pj); }
function shortName(p) { return p ? (p.firstName + " " + ((p.lastName || "")[0] || "").toUpperCase() + ".").trim() : ""; }
function pctCell(o) { var v = pct(o); return '<span class="st-bar" aria-hidden="true"><i style="width:' + v + '%"></i></span>' + v + '%'; }
function renderStats() {
  var box = document.getElementById("stats-box"), note = document.getElementById("st-note");
  if (!box) return;
  if (!state.uid || state.phase !== "ready") {
    box.innerHTML = '<div class="notice"><p style="margin:0">' + esc(t("st.locked")) + ' <a href="#perfil">' + esc(t("login.submit")) + ' →</a></p></div>';
    note.textContent = ""; return;
  }
  var S = computeStats(), T = S.team;
  note.textContent = t("st.note");
  if (!T.pj) { box.innerHTML = '<p class="muted" style="margin:0">' + esc(t("st.empty")) + '</p>'; return; }
  var tiles = [["pj", T.pj, ""], ["w", T.w, "w"], ["l", T.l, "l"], ["pct", pct(T) + "%", ""], ["sets", T.sw + "–" + T.sl, ""], ["games", T.gw + "–" + T.gl, ""]];
  var head = '<thead><tr><th>#</th><th>{who}</th><th class="n">' + esc(t("st.pj")) + '</th><th class="n">' + esc(t("st.w")) + '</th><th class="n">' + esc(t("st.l")) + '</th><th class="n">%</th><th class="n hide-sm">' + esc(t("adm.setsTot")) + '</th><th class="n hide-sm">' + esc(t("adm.games")) + '</th></tr></thead>';
  function row(i, who, o, mine) {
    return '<tr' + (mine ? ' class="me"' : '') + '><td class="pos">' + (i + 1) + '</td><td class="who">' + who + '</td><td class="n">' + o.pj + '</td><td class="n">' + o.w + '</td><td class="n">' + o.l + '</td><td class="n pc">' + pctCell(o) + '</td>' +
      '<td class="n hide-sm">' + o.sw + '–' + o.sl + '</td><td class="n hide-sm">' + o.gw + '–' + o.gl + '</td></tr>';
  }
  var players = Object.keys(S.per).map(function (id) { return { id: id, o: S.per[id] }; }).sort(byPerf);
  var prs = Object.keys(S.pairs).map(function (k) { return { ids: k.split("|"), o: S.pairs[k] }; }).sort(byPerf);
  box.innerHTML =
    '<div class="st-tiles">' + tiles.map(function (x) { return '<div class="st-tile ' + x[2] + '"><b>' + x[1] + '</b><span>' + esc(t("st.t." + x[0])) + '</span></div>'; }).join("") + '</div>' +
    '<div class="st-block"><h3 class="st-h">' + esc(t("st.players")) + '</h3><div class="table-wrap"><table class="st-tbl">' + head.replace("{who}", esc(t("st.player"))) + '<tbody>' +
      players.map(function (x, i) { return row(i, esc(idName(x.id)), x.o, x.id === state.uid); }).join("") + '</tbody></table></div></div>' +
    (prs.length ? '<div class="st-block"><h3 class="st-h">' + esc(t("st.pairs")) + '</h3><div class="table-wrap"><table class="st-tbl">' + head.replace("{who}", esc(t("st.pair"))) + '<tbody>' +
      prs.map(function (x, i) { return row(i, esc(idShort(x.ids[0])) + ' &amp; ' + esc(idShort(x.ids[1])), x.o, x.ids.indexOf(state.uid) >= 0); }).join("") + '</tbody></table></div></div>' : '') +
    '<p class="fineprint">' + esc(t("st.fine")) + '</p>';
}

/* ───────────── Ficha de una jugadora ───────────── */
function playerMatches(id) {
  var out = [];
  ROUNDS.forEach(function (m) {
    var res = resultsOf(m.r);
    pairsOf(m.r).forEach(function (pr, i) {
      var rs = res[i] || {}, a = slotId(pr, rs, 0), b = slotId(pr, rs, 1);
      if (a !== id && b !== id) return;
      out.push({ m: m, i: i, partnerId: a === id ? b : a, rs: rs });
    });
  });
  return out;
}
function openPlayer(id) {
  var p = state.players[id]; if (!p) return;
  var dlg = document.getElementById("pl-dlg");
  var S = computeStats(), o = S.per[id] || { pj: 0, w: 0, l: 0, sw: 0, sl: 0, gw: 0, gl: 0 };
  var partners = Object.keys(S.pairs).filter(function (k) { return k.split("|").indexOf(id) >= 0; }).map(function (k) {
    var other = k.split("|").filter(function (x) { return x !== id; })[0]; return { id: other, p: idPerson(other), o: S.pairs[k] };
  }).sort(function (a, b) { return byPerf({ o: a.o }, { o: b.o }); });
  var games = playerMatches(id);
  dlg.innerHTML = '<div class="dlg-in"><button type="button" class="dlg-x" aria-label="' + esc(t("pl.close")) + '">✕</button>' +
    '<div class="dlg-top"><div class="dlg-photo"><div class="photo">' + photoHtml(p) + '</div>' + kitHtml(p, true) + '</div>' +
    '<div class="dlg-info"><h2 id="pl-dlg-t">' + esc(fullName(p)) + '</h2>' + roleBadge(id) + (hasProfile(p) ? '' : '<span class="badge ghost">' + esc(t("pl.pending")) + '</span>') +
      ((p.side || p.hand) ? '<div class="p-chips">' + (p.side ? '<span class="chip">' + esc(sideLabel(p.side)) + '</span>' : '') + (p.hand ? '<span class="chip">' + esc(handLabel(p.hand)) + '</span>' : '') + '</div>' : '') +
      (p.birthday ? '<p class="mm-meta" style="margin:0">' + esc(t("f.birthday")) + ': ' + esc(bdayLabel(p.birthday, false)) + '</p>' : '') +
      (p.phone || p.email ? '<p class="mm-meta" style="margin:0">' + [p.phone, p.email, p.knltb ? "KNLTB " + p.knltb : ""].filter(Boolean).map(esc).join(" · ") + '</p>' : '') +
    '</div></div>' +
    '<div class="dlg-stats">' + [["st.t.pj", o.pj, ""], ["st.t.w", o.w, "w"], ["st.t.l", o.l, "l"], ["st.t.pct", pct(o) + "%", ""]].map(function (x) {
      return '<div class="st-tile ' + x[2] + '"><b>' + x[1] + '</b><span>' + esc(t(x[0])) + '</span></div>'; }).join("") + '</div>' +
    (partners.length ? '<h3 class="st-h">' + esc(t("pl.partners")) + '</h3><ul class="dlg-list">' + partners.map(function (x) {
      return '<li><span class="partner">' + miniHtml(x.p) + '<b>' + esc(idName(x.id)) + '</b></span><span class="muted">' + x.o.pj + ' ' + esc(t("st.pj")) + ' · ' + x.o.w + ' ' + esc(t("st.w")) + ' · ' + pct(x.o) + '%</span></li>';
    }).join("") + '</ul>' : '') +
    '<h3 class="st-h">' + esc(t("pl.matches")) + '</h3>' + (games.length ? '<ul class="dlg-list">' + games.map(function (g) {
      var rival = g.m.home === US ? g.m.away : g.m.home, partner = g.partnerId ? idName(g.partnerId) : "";
      var res = hasResult(g.rs) ? '<span class="res ' + (g.rs.won ? "w" : "l") + '">' + esc(t(g.rs.won ? "res.w" : "res.l")) + (g.rs.score ? ' ' + esc(g.rs.score) : '') + '</span>' : '<span class="muted">' + esc(fmtDate(g.m.date, false)) + '</span>';
      return '<li><span><b>' + esc(t("round")) + ' ' + g.m.r + ' · ' + SLOTS[g.i] + '</b> · ' + esc(rival) + (partner ? '<br><span class="muted">' + esc(t("me.partner")) + ': ' + esc(partner) + '</span>' : '') + '</span>' + res + '</li>';
    }).join("") + '</ul>' : '<p class="muted" style="margin:0">' + esc(t("pl.noMatches")) + '</p>') +
    '</div>';
  dlg.setAttribute("aria-labelledby", "pl-dlg-t");
  dlg.querySelector(".dlg-x").addEventListener("click", function () { dlg.close(); });
  if (!dlg.getAttribute("data-wired")) {
    dlg.setAttribute("data-wired", "1");
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  }
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
}

/* ───────────── Mi zona ───────────── */
/* Disponibilidad de cada jugadora por jornada */
function availOf(uid, r) { return state.avail[uid + ":" + r] || null; }
function upcomingRounds() { var t0 = today0(); return ROUNDS.filter(function (m) { return parse(m.date) >= t0; }); }
function availHtml() {
  var list = upcomingRounds();
  if (!list.length) return "";
  return '<div class="p-sec" id="mi-disponibilidad" style="scroll-margin-top:80px"><h3>' + esc(t("av.title")) + '</h3><p class="hint" style="margin:0">' + esc(t("av.hint")) + '</p>' +
    list.map(function (m) {
      var a = availOf(state.uid, m.r) || {}, isHome = m.home === US, rival = isHome ? m.away : m.home;
      var btn = function (v) { return '<button type="button" class="av-btn av-' + v + '" data-av="' + m.r + '" data-v="' + v + '" aria-pressed="' + (a.status === v) + '">' + esc(t("av." + v)) + '</button>'; };
      var car = '';
      if (!isHome && a.status && a.status !== "no") {
        car = '<div class="av-car"><label class="label" for="tr-' + m.r + '">' + esc(t("car.how")) + '</label>' +
          '<select id="tr-' + m.r + '" data-tr="' + m.r + '"><option value="">—</option>' +
            ["own", "driver", "needs"].map(function (v) { return '<option value="' + v + '"' + (a.transport === v ? " selected" : "") + '>' + esc(t("car." + v)) + '</option>'; }).join("") + '</select>' +
          (a.transport === "driver" ? '<label class="label" for="seats-' + m.r + '">' + esc(t("car.seats")) + '</label><select id="seats-' + m.r + '" data-seats="' + m.r + '">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<option' + (a.seats === n ? " selected" : "") + '>' + n + '</option>'; }).join("") + '</select>' : '') +
          (a.transport === "driver" || a.transport === "needs" ? '<label class="label" for="from-' + m.r + '">' + esc(t("car.from")) + '</label><input type="text" id="from-' + m.r + '" data-from="' + m.r + '" maxlength="60" placeholder="' + esc(t("car.fromPh")) + '" value="' + esc(a.from_place || "") + '">' : '') +
        '</div>';
      }
      return '<div class="av-row"><div><div class="mm-title">' + esc(t("round")) + ' ' + m.r + ' · ' + esc(rival) + '</div>' +
        '<div class="mm-meta">' + esc(fmtDate(m.date, true)) + ' · ' + esc(timeStr(m)) + ' · ' + esc(isHome ? t("home") : t("away")) + '</div></div>' +
        '<div class="av-btns" role="group" aria-label="' + esc(t("av.title")) + ' · ' + esc(t("round")) + ' ' + m.r + '">' + btn("yes") + btn("maybe") + btn("no") + '</div>' + car + '</div>';
    }).join("") + '<span class="status" id="av-status" role="status" aria-live="polite"></span></div>';
}
// uid: de quién es la disponibilidad (por defecto, de una misma); stEl: dónde enseñar "Guardado"
function saveAvail(r, patch, uid, stEl) {
  uid = uid || state.uid;
  var cur = availOf(uid, r) || {};
  var row = { user_id: uid, r: r, status: cur.status || null, transport: cur.transport || null, seats: cur.seats || null, from_place: cur.from_place || null, updated_at: new Date().toISOString() };
  Object.keys(patch).forEach(function (k) { row[k] = patch[k]; });
  if (row.status === "no") { row.transport = null; row.seats = null; row.from_place = null; }
  if (row.transport !== "driver") row.seats = null;
  if (row.transport === "driver" && !row.seats) row.seats = 3;
  if (row.transport !== "driver" && row.transport !== "needs") row.from_place = null;
  var before = state.avail[uid + ":" + r];
  state.avail[uid + ":" + r] = row;
  var st = stEl || document.getElementById("av-status");
  return state.sb.from("availability").upsert(row).then(function (res) {
    if (res.error) throw res.error;
    if (st) { st.textContent = t("av.saved"); st.className = "status"; }
    return true;
  }).catch(function () {
    if (before) state.avail[uid + ":" + r] = before; else delete state.avail[uid + ":" + r];
    if (st) { st.textContent = t("f.errSave"); st.className = "status bad"; }
    return false;
  });
}
function wireAvail(root) {
  root.querySelectorAll("[data-av]").forEach(function (b) {
    b.addEventListener("click", function () { saveAvail(+b.getAttribute("data-av"), { status: b.getAttribute("data-v") }); renderMe(); });
  });
  root.querySelectorAll("[data-tr]").forEach(function (sel) {
    sel.addEventListener("change", function () { saveAvail(+sel.getAttribute("data-tr"), { transport: sel.value || null }); renderMe(); });
  });
  root.querySelectorAll("[data-seats]").forEach(function (sel) {
    sel.addEventListener("change", function () { saveAvail(+sel.getAttribute("data-seats"), { seats: +sel.value }); });
  });
  root.querySelectorAll("[data-from]").forEach(function (inp) {
    var timer = null;
    inp.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { saveAvail(+inp.getAttribute("data-from"), { from_place: inp.value.trim().slice(0, 60) || null }); }, 700); });
  });
}

/* Suscripción automática al calendario */
var FN_CALENDAR = "/functions/v1/calendar";
function calFeedUrl() {
  var cfg = window.XNRGY_CONFIG || {};
  return state.calToken ? cfg.supabaseUrl + FN_CALENDAR + "?token=" + state.calToken + "&lang=" + lang : null;
}
/* ───────────── App instalable y avisos push ───────────── */
function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
function isStandalone() { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true; }
function pushSupported() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
function b64uToBytes(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function swReady() { return navigator.serviceWorker.getRegistration().then(function (r) { return r || navigator.serviceWorker.register("sw.js"); }).then(function () { return navigator.serviceWorker.ready; }); }
function refreshPushState() {
  if (!pushSupported() || !state.uid) { state.pushOn = false; return Promise.resolve(); }
  return swReady().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
    var on = !!sub && Notification.permission === "granted";
    if (on !== state.pushOn) { state.pushOn = on; renderMe(); }
    if (sub && on) saveSubscription(sub); // la mantiene al día (idioma, jugadora)
  }).catch(function () {});
}
function saveSubscription(sub) {
  var j = sub.toJSON();
  return state.sb.from("push_subscriptions").upsert({ endpoint: j.endpoint, user_id: state.uid, p256dh: j.keys.p256dh, auth: j.keys.auth, lang: lang })
    .then(function (res) { if (res.error) throw res.error; });
}
function enablePush(st) {
  var key = (window.XNRGY_CONFIG || {}).vapidPublicKey;
  st.textContent = t("push.working"); st.className = "status";
  Notification.requestPermission().then(function (perm) {
    if (perm !== "granted") throw new Error("denied");
    return swReady();
  }).then(function (reg) {
    return reg.pushManager.getSubscription().then(function (old) { return old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(key) }); });
  }).then(function (sub) { return saveSubscription(sub); }).then(function () {
    state.pushOn = true; renderMe();
  }).catch(function (e) {
    st.textContent = (e && e.message === "denied") ? t("push.denied") : t("push.err"); st.className = "status bad";
  });
}
function disablePush() {
  if (!pushSupported()) return Promise.resolve();
  return swReady().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
    if (!sub) return;
    var ep = sub.endpoint;
    return state.sb.from("push_subscriptions").delete().eq("endpoint", ep).then(function () { return sub.unsubscribe(); });
  }).catch(function () {}).then(function () { state.pushOn = false; });
}
// Cerrar sesión: este dispositivo deja de recibir los avisos de esa cuenta
function signOutAll() {
  var p = state.pushOn ? disablePush() : Promise.resolve();
  return p.then(function () { return state.sb.auth.signOut(); });
}
function appHtml() {
  var parts = [];
  if (!isStandalone()) {
    if (state.installEvt) parts.push('<div class="app-row"><p class="hint" style="margin:0">' + esc(t("app.installP")) + '</p><button type="button" class="btn small solid" id="app-install">' + esc(t("app.install")) + '</button></div>');
    else parts.push('<div class="app-row" id="app-guide-row"><p class="hint" style="margin:0">' + esc(t("app.installP")) + '</p><button type="button" class="btn small solid" id="app-guide">' + esc(t("ig.open")) + '</button></div>');
  }
  var push;
  if (!pushSupported()) push = '<p class="hint" style="margin:0">' + esc(isIOS() && !isStandalone() ? t("push.iosFirst") : t("push.unsupported")) + '</p>';
  else if (Notification.permission === "denied") push = '<p class="hint" style="margin:0">' + esc(t("push.blocked")) + '</p>';
  else if (state.pushOn) push = '<div class="app-row"><p style="margin:0"><b>✓ ' + esc(t("push.on")) + '</b></p><div class="form-actions" style="margin:0"><button type="button" class="btn small" id="push-test">' + esc(t("push.test")) + '</button><button type="button" class="btn small" id="push-off">' + esc(t("push.off")) + '</button></div></div>' + prefsHtml();
  else push = '<div class="app-row"><p class="hint" style="margin:0">' + esc(t("push.why")) + '</p><button type="button" class="btn small solid" id="push-on">' + esc(t("push.enable")) + '</button></div>';
  parts.push(push + '<span class="status" id="push-status" role="status" aria-live="polite"></span>');
  return '<div class="p-sec" id="avisos" style="scroll-margin-top:80px"><h3>' + esc(t("app.title")) + '</h3>' + parts.join("") + '</div>';
}
/* Qué avisos quiere recibir cada jugadora (vale para todos sus dispositivos) */
function prefKinds() { return ["lineup", "reminder"].concat(canManage() ? ["requests", "avail"] : []); }
function prefsHtml() {
  var pr = state.prefs || {};
  return '<fieldset class="prefs"><legend class="label">' + esc(t("push.prefsT")) + '</legend>' + prefKinds().map(function (k) {
    var on = pr[k] !== false;
    return '<label class="pref"><input type="checkbox" class="sw" data-pref="' + k + '"' + (on ? " checked" : "") + '>' +
      '<span><b>' + esc(t("push.k." + k)) + '</b><br><span class="hint">' + esc(t("push.d." + k)) + '</span></span></label>';
  }).join("") + '<span class="status" id="pref-status" role="status" aria-live="polite"></span></fieldset>';
}
function bindPrefs() {
  document.querySelectorAll("[data-pref]").forEach(function (cb) {
    cb.addEventListener("change", function () {
      var st = document.getElementById("pref-status"), k = cb.getAttribute("data-pref");
      state.prefs = Object.assign({ lineup: true, reminder: true, requests: true, avail: true }, state.prefs || {});
      state.prefs[k] = cb.checked;
      var row = { user_id: state.uid, lineup: state.prefs.lineup, reminder: state.prefs.reminder, requests: state.prefs.requests, avail: state.prefs.avail, updated_at: new Date().toISOString() };
      state.sb.from("notification_prefs").upsert(row).then(function (res) {
        if (res.error) throw res.error;
        st.textContent = t("av.saved"); st.className = "status";
      }).catch(function () { cb.checked = !cb.checked; state.prefs[k] = cb.checked; st.textContent = t("f.errSave"); st.className = "status bad"; });
    });
  });
}
function bindAppSection() {
  bindPrefs();
  var st = document.getElementById("push-status");
  var gb = document.getElementById("app-guide");
  if (gb) gb.addEventListener("click", function () { openInstallGuide(); });
  var ib = document.getElementById("app-install");
  if (ib) ib.addEventListener("click", function () { var e = state.installEvt; if (!e) return; e.prompt(); e.userChoice.then(function () { state.installEvt = null; renderMe(); }); });
  var on = document.getElementById("push-on");
  if (on) on.addEventListener("click", function () { on.disabled = true; enablePush(st); setTimeout(function () { on.disabled = false; }, 4000); });
  var off = document.getElementById("push-off");
  if (off) off.addEventListener("click", function () { disablePush().then(renderMe); });
  var te = document.getElementById("push-test");
  if (te) te.addEventListener("click", function () {
    te.disabled = true; st.textContent = t("push.working"); st.className = "status";
    state.sb.functions.invoke("notify", { body: { action: "test" } }).then(function (res) {
      te.disabled = false;
      var n = res && res.data ? res.data.sent : 0;
      st.textContent = n ? t("push.testSent") : t("push.err"); st.className = "status" + (n ? "" : " bad");
    });
  });
}

/* ───────────── Guía paso a paso para instalar la app (burbujas) ─────────────
   Cada navegador lo hace distinto: se detecta cuál es y se enseñan sus pasos uno a uno,
   con la burbuja apuntando hacia donde está el botón del navegador. */
var IG_ICONS = {
  dots: '<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>',
  vdots: '<circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>',
  burger: '<path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 10H5v11h14V10h-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  plus: '<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  check: '<path d="M5 12l5 5L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  app: '<rect x="5" y="2" width="14" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="8.5" y="6" width="7" height="7" rx="1.5" fill="currentColor"/>'
};
function installPlatform() {
  var ua = navigator.userAgent;
  if (isIOS()) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "iosOther" : "iosSafari";
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Android/i.test(ua)) return "android";
  return "other";
}
function installSteps() {
  var last = { k: "ig.last", pos: "center", icon: "app" };
  return {
    iosSafari: [{ k: "ig.ios1", pos: "bottom", icon: "dots" }, { k: "ig.ios2", pos: "bottom", icon: "share" }, { k: "ig.ios3", pos: "center", icon: "plus" }, { k: "ig.ios4", pos: "top-right", icon: "check" }, last],
    iosOther: [{ k: "ig.ioc1", pos: "bottom-right", icon: "dots" }, { k: "ig.ios2", pos: "center", icon: "share" }, { k: "ig.ios3", pos: "center", icon: "plus" }, { k: "ig.ioc4", pos: "top-right", icon: "check" }, last],
    android: [{ k: "ig.and1", pos: "top-right", icon: "vdots" }, { k: "ig.and2", pos: "top-right", icon: "plus" }, { k: "ig.and3", pos: "center", icon: "check" }, last],
    samsung: [{ k: "ig.sam1", pos: "bottom-right", icon: "burger" }, { k: "ig.sam2", pos: "center", icon: "plus" }, { k: "ig.sam3", pos: "center", icon: "check" }, last],
    other: [{ k: "ig.oth1", pos: "top-right", icon: "vdots" }, { k: "ig.and3", pos: "center", icon: "check" }, last]
  }[installPlatform()];
}
function openInstallGuide() {
  // En Android con Chrome hay instalación directa: no hace falta guía
  if (state.installEvt) { var e = state.installEvt; e.prompt(); e.userChoice.then(function () { state.installEvt = null; renderMe(); }); return; }
  var steps = installSteps(), i = 0;
  var old = document.getElementById("ig"); if (old) old.remove();
  var wrap = document.createElement("div");
  wrap.id = "ig"; wrap.className = "ig-wrap"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-labelledby", "ig-title");
  document.body.appendChild(wrap);
  function close() { wrap.remove(); document.removeEventListener("keydown", onKey); }
  function onKey(e) { if (e.key === "Escape") close(); }
  document.addEventListener("keydown", onKey);
  function paint() {
    var st = steps[i], lastStep = i === steps.length - 1;
    wrap.innerHTML = '<div class="ig-back"></div><div class="ig ig-' + st.pos + '">' +
      '<button type="button" class="ig-x" aria-label="' + esc(t("pl.close")) + '">✕</button>' +
      '<div class="ig-head"><span class="ig-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + IG_ICONS[st.icon] + '</svg></span>' +
        '<span><span class="label" id="ig-title">' + esc(t("ig.title")) + '</span><br><span class="ig-step">' + esc(t("ig.step", { n: i + 1, t: steps.length })) + '</span></span></div>' +
      '<p class="ig-text">' + esc(t(st.k)) + '</p>' +
      '<div class="ig-dots" aria-hidden="true">' + steps.map(function (_, k) { return '<i class="' + (k === i ? "on" : k < i ? "done" : "") + '"></i>'; }).join("") + '</div>' +
      '<div class="ig-btns">' + (i > 0 ? '<button type="button" class="btn small" data-ig="back">' + esc(t("ig.back")) + '</button>' : '<span></span>') +
        '<button type="button" class="btn small solid" data-ig="next">' + esc(t(lastStep ? "ig.done" : "ig.next")) + '</button></div></div>';
    wrap.querySelector(".ig-x").addEventListener("click", close);
    wrap.querySelector(".ig-back").addEventListener("click", close);
    var back = wrap.querySelector('[data-ig="back"]'); if (back) back.addEventListener("click", function () { i--; paint(); });
    var nx = wrap.querySelector('[data-ig="next"]');
    nx.addEventListener("click", function () { if (lastStep) close(); else { i++; paint(); } });
    nx.focus();
  }
  paint();
}

/* "He visto la alineación": la capitana ve quién la ha visto desde el último cambio */
function ackOf(uid, r) { return state.acks[uid + ":" + r] || null; }
function ackValid(uid, r) {
  var a = ackOf(uid, r), d = roundDoc(r);
  return !!a && (!d || !d.updatedAt || new Date(a) >= new Date(d.updatedAt));
}
function ackLineup(r, btn) {
  btn.disabled = true;
  state.sb.from("lineup_ack").upsert({ r: r, user_id: state.uid, seen_at: new Date().toISOString() }).select("seen_at").then(function (res) {
    if (res.error) throw res.error;
    state.acks[state.uid + ":" + r] = res.data[0].seen_at; renderMe(); renderMeHome();
  }).catch(function () { btn.disabled = false; });
}

function subscribeHtml() {
  return '<div class="sub-box"><div><b>' + esc(t("sub.title")) + '</b><p class="hint" style="margin:4px 0 0">' + esc(t("sub.p")) + '</p></div>' +
    '<div class="form-actions"><button type="button" class="btn small solid" data-sub="google">' + esc(t("sub.google")) + '</button>' +
    '<button type="button" class="btn small" data-sub="apple">' + esc(t("sub.apple")) + '</button>' +
    '<button type="button" class="btn small" data-sub="copy">' + esc(t("sub.copy")) + '</button></div><span class="status" id="sub-status" role="status" aria-live="polite"></span></div>';
}
function ensureCalToken() {
  if (state.calToken) return Promise.resolve(state.calToken);
  return state.sb.from("calendar_tokens").insert({}).select("token").then(function (res) {
    if (res.error) throw res.error;
    state.calToken = res.data && res.data[0] && res.data[0].token;
    return state.calToken;
  });
}
function wireSubscribe(root) {
  root.querySelectorAll("[data-sub]").forEach(function (b) {
    b.addEventListener("click", function () {
      var kind = b.getAttribute("data-sub"), st = document.getElementById("sub-status");
      // Abrir la ventana ya en el clic para que el navegador no la bloquee
      var win = kind === "google" ? window.open("about:blank", "_blank") : null;
      ensureCalToken().then(function () {
        var https = calFeedUrl(), webcal = https.replace(/^https:/, "webcal:");
        if (kind === "google") {
          var g = "https://calendar.google.com/calendar/r?cid=" + encodeURIComponent(webcal);
          if (win) win.location.href = g; else location.href = g;
        } else if (kind === "apple") {
          location.href = webcal;
        } else {
          (navigator.clipboard ? navigator.clipboard.writeText(https) : Promise.reject()).then(function () {
            st.textContent = t("sub.copied"); st.className = "status";
          }).catch(function () { window.prompt(t("sub.copy"), https); });
        }
      }).catch(function () { if (win) win.close(); st.textContent = t("f.errSave"); st.className = "status bad"; });
    });
  });
}

function myGames() {
  var up = [], done = [], t0 = today0();
  ROUNDS.forEach(function (m) {
    pairsOf(m.r).forEach(function (pr, i) {
      if (!state.uid || (pr[0] !== state.uid && pr[1] !== state.uid)) return;
      var rs = resultsOf(m.r)[i] || {}, d = roundDoc(m.r) || {};
      var k = pr[0] === state.uid ? 1 : 0;
      var g = { m: m, i: i, partnerId: pr[k], partnerName: isExt(pr[k]) ? extName(pr[k]) : rs.names && rs.names[k], rs: rs, d: d };
      var hasRes = rs.won === true || rs.won === false;
      if (hasRes || parse(m.date) < t0) done.push(g); else up.push(g);
    });
  });
  return { up: up, done: done };
}
function gameHtml(g, past) {
  var m = g.m, partner = g.partnerId ? state.players[g.partnerId] : null;
  var isHome = m.home === US, rival = isHome ? m.away : m.home;
  var right;
  if (past) {
    var cls = g.rs.won === true ? "w" : g.rs.won === false ? "l" : "p";
    right = '<div style="display:grid;gap:6px;justify-items:end"><span class="res ' + cls + '">' + esc(t("res." + cls)) + '</span>' + (g.rs.score ? '<span class="mm-score">' + esc(g.rs.score) + '</span>' : '') + '</div>';
  } else right = '<a class="btn small" href="' + routeUrl(m.venue) + '">' + esc(t("route")) + '</a>';
  var team = (past && typeof g.d.us === "number" && typeof g.d.them === "number") ? ' · ' + esc(t("prof.team")) + ' <b>' + g.d.us + '–' + g.d.them + '</b>' : '';
  return '<div class="mm">' +
    '<div><div class="mm-title">' + esc(g.rs.code || SLOTS[g.i]) + ' · ' + esc(t("me.vsTeam")) + ' ' + esc(rival) + '</div>' +
    (rivalNames(g.rs) ? '<div class="mm-meta">' + esc(t("adm.rivalPair")) + ': <b>' + esc(rivalNames(g.rs)) + '</b></div>' : '') +
    (!past ? meetHtml(m) : '') +
    '<div class="mm-meta">' + esc(t("round")) + ' ' + m.r + ' · <b>' + esc(fmtDate(m.date, true)) + '</b>' + (past ? '' : ' · <b>' + esc(timeStr(m)) + '</b>') + ' · ' + esc(isHome ? t("home") : t("away")) + ' · ' + esc(m.venue.name) + team + '</div></div>' +
    right +
    '<div class="partner" style="grid-column:1/-1">' + (partner ? miniHtml(partner) + '<span><span class="label">' + esc(t("me.partner")) + '</span><br>' + esc(fullName(partner)) + (partner.side ? ' · ' + esc(sideLabel(partner.side)) : '') + '</span>' : g.partnerName ? '<span><span class="label">' + esc(t("me.partner")) + '</span><br>' + esc(g.partnerName) + '</span>' : '<span class="muted">' + esc(t("me.partnerTbc")) + '</span>') + '</div>' +
    (past ? '' : '<div class="ack-row">' + (ackValid(state.uid, m.r) ? '<span class="ack ok">✓ ' + esc(t("ack.done")) + '</span>' : '<button type="button" class="btn small solid" data-ack="' + m.r + '">' + esc(t("ack.btn")) + '</button><span class="hint">' + esc(t("ack.hint")) + '</span>') + '</div>') +
    (past ? '' : '<div class="cal-btns"><a class="btn small" href="' + esc(googleCalUrl(g)) + '" target="_blank" rel="noopener">' + esc(t("cal.google")) + '</a>' +
      '<button type="button" class="btn small" data-ics="' + m.r + '-' + g.i + '">' + esc(t("cal.apple")) + '</button></div>') +
    '</div>';
}

function hasResult(rs) { return rs && (rs.won === true || rs.won === false); }

/* ───────────── Partidos en el calendario (Google / Apple / Outlook) ───────────── */
var MATCH_HOURS = 2; // duración aproximada de cada partido en el calendario
function pad2(n) { return (n < 10 ? "0" : "") + n; }
// Hora de Ámsterdam -> instante UTC (sirve también con el cambio de hora)
function amsToUtc(dateStr, timeStr) {
  var d = dateStr.split("-").map(Number), tm = timeStr.split(":").map(Number);
  var guess = Date.UTC(d[0], d[1] - 1, d[2], tm[0], tm[1]);
  var parts = {};
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(new Date(guess)).forEach(function (x) { parts[x.type] = x.value; });
  var asAms = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
  return new Date(guess - (asAms - guess));
}
function utcStamp(dt) { return dt.getUTCFullYear() + pad2(dt.getUTCMonth() + 1) + pad2(dt.getUTCDate()) + "T" + pad2(dt.getUTCHours()) + pad2(dt.getUTCMinutes()) + "00Z"; }
function dayStamp(dateStr, plusDays) { var x = parse(dateStr); x.setDate(x.getDate() + (plusDays || 0)); return x.getFullYear() + pad2(x.getMonth() + 1) + pad2(x.getDate()); }
function gameEvent(g) {
  var m = g.m, partner = g.partnerId ? state.players[g.partnerId] : null, rival = m.home === US ? m.away : m.home;
  var ev = {
    uid: "xnrgy-r" + m.r + "-" + SLOTS[g.i].toLowerCase() + "-" + state.uid + "@luccargui.github.io",
    title: t("ev.title", { slot: SLOTS[g.i], rival: rival }),
    location: m.venue.name + ", " + m.venue.street + ", " + m.venue.city,
    details: t("round") + " " + m.r + " · " + SLOTS[g.i] + " · " + (m.home === US ? t("home") : t("away")) + "\n" +
      t("me.partner") + ": " + (partner ? fullName(partner) : t("me.partnerTbc")) + "\n" +
      (rivalNames(g.rs) ? t("adm.rivalPair") + ": " + rivalNames(g.rs) + "\n" : "") +
      (m.time ? "" : t("ev.tbc") + "\n") + location.origin + location.pathname + "#perfil"
  };
  if (m.time) { var st = amsToUtc(m.date, m.time); ev.start = utcStamp(st); ev.end = utcStamp(new Date(st.getTime() + MATCH_HOURS * 3600000)); ev.allDay = false; }
  else { ev.start = dayStamp(m.date); ev.end = dayStamp(m.date, 1); ev.allDay = true; }
  return ev;
}
function googleCalUrl(g) {
  var ev = gameEvent(g);
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(ev.title) +
    "&dates=" + ev.start + "/" + ev.end + "&location=" + encodeURIComponent(ev.location) +
    "&details=" + encodeURIComponent(ev.details.replace(/\\n/g, "\n")) + "&ctz=Europe/Amsterdam";
}
function icsEscape(x) { return String(x).replace(/\\n/g, "\n").replace(/[\\;,]/g, function (c) { return "\\" + c; }).replace(/\n/g, "\\n"); }
function icsFold(line) { var out = [], i = 0; while (line.length - i > 73) { out.push((i ? " " : "") + line.slice(i, i + 73)); i += 73; } out.push((i ? " " : "") + line.slice(i)); return out.join("\r\n"); }
function buildIcs(games) {
  var now = utcStamp(new Date()), L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//XNRGY Amsterdam 1//Padel//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:XNRGY Amsterdam 1"];
  games.forEach(function (g) {
    var ev = gameEvent(g);
    L.push("BEGIN:VEVENT", "UID:" + ev.uid, "DTSTAMP:" + now,
      ev.allDay ? "DTSTART;VALUE=DATE:" + ev.start : "DTSTART:" + ev.start,
      ev.allDay ? "DTEND;VALUE=DATE:" + ev.end : "DTEND:" + ev.end,
      "SUMMARY:" + icsEscape(ev.title), "LOCATION:" + icsEscape(ev.location), "DESCRIPTION:" + icsEscape(ev.details),
      "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:" + icsEscape(ev.title), "END:VALARM", "END:VEVENT");
  });
  L.push("END:VCALENDAR");
  return L.map(icsFold).join("\r\n") + "\r\n";
}
function downloadIcs(games, name) {
  var blob = new Blob([buildIcs(games)], { type: "text/calendar;charset=utf-8" });
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function renderMe() {
  var root = document.getElementById("me-root");
  var note = document.getElementById("me-note");
  note.textContent = "";
  if (state.phase === "loading" || state.phase === "slow") {
    root.innerHTML = '<p class="muted">' + esc(t(state.phase === "slow" ? "me.slow" : "me.loading")) + '</p>';
    return;
  }
  if (state.phase === "nocfg") {
    root.innerHTML = '<div class="notice"><h3>' + esc(t("cfg.missing")) + '</h3></div>';
    return;
  }
  if (state.phase === "noaccess") { formMounted = false; mountLogin(root); return; }
  if (state.phase === "pending") { formMounted = false; mountPending(root); return; }
  if (state.needPassword) { formMounted = false; mountSetPassword(root); return; }
  var me = state.players[state.uid];
  if (state.editing || !hasProfile(me)) {
    if (!formMounted) mountForm(me);
    return;
  }
  formMounted = false;
  note.textContent = fullName(me);
  var gm = myGames();
  var won = gm.done.filter(function (g) { return g.rs.won === true; }).length, lost = gm.done.filter(function (g) { return g.rs.won === false; }).length;
  var tab = state.profTab || "datos";
  var tabs = [["datos", t("ptab.me"), TAB_ICONS.profile], ["disp", t("ptab.avail"), '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>'], ["partidos", t("ptab.matches"), '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6c3.3 3.3 3.3 9.5 0 12.8M18.4 5.6c-3.3 3.3-3.3 9.5 0 12.8"/>']];
  var pend = upcomingRounds().filter(function (m) { return !(availOf(state.uid, m.r) || {}).status; }).length;
  var head = '<div class="ptabs" role="tablist" aria-label="' + esc(t("me.title")) + '">' + tabs.map(function (x) {
    return '<button type="button" role="tab" data-ptab="' + x[0] + '" aria-selected="' + (tab === x[0]) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + x[2] + '</svg><span>' + esc(x[1]) + '</span>' +
      (x[0] === "disp" && pend ? ' <span class="pbadge">' + pend + '</span>' : '') + '</button>';
  }).join("") + '</div>';
  var body;
  if (tab === "disp") {
    body = availHtml() || '<p class="muted">' + esc(t("prof.noUpcoming")) + '</p>';
  } else if (tab === "datos") {
    body = '<div class="panel"><div class="me-grid">' +
      '<div class="me-side"><div class="card-photo"><div class="photo" style="border:0">' + photoHtml(me) + '</div>' + kitHtml(me, true) + '</div></div>' +
      '<div><h3>' + esc(fullName(me)) + '</h3>' +
        '<dl class="facts">' +
          '<div><dt>' + esc(t("f.birthday")) + '</dt><dd>' + esc(bdayLabel(me.birthday, true) || "—") + '</dd></div>' +
          '<div><dt>' + esc(t("f.phone")) + '</dt><dd>' + esc(me.phone || "—") + '</dd></div>' +
          '<div><dt>' + esc(t("f.email")) + '</dt><dd>' + esc(me.email || "—") + '</dd></div>' +
          '<div><dt>' + esc(t("f.knltb")) + '</dt><dd>' + esc(me.knltb || "—") + '</dd></div>' +
          '<div><dt>' + esc(t("f.side")) + '</dt><dd>' + esc(sideLabel(me.side) || "—") + '</dd></div>' +
          '<div><dt>' + esc(t("f.hand")) + '</dt><dd>' + esc(handLabel(me.hand) || "—") + '</dd></div>' +
        '</dl>' +
        '<div class="form-actions" style="margin-top:20px"><button type="button" class="btn small" id="edit-btn">' + esc(t("me.edit")) + '</button>' +
          '<button type="button" class="btn small" id="pw-btn">' + esc(t("pw.change")) + '</button>' +
          '<button type="button" class="btn small" id="logout-btn">' + esc(t("logout")) + '</button></div>' +
        '<div id="del-box" style="margin-top:16px">' + (state.isOwner ? '<p class="hint" style="margin:0">' + esc(t("del.owner")) + '</p>' : '<button type="button" class="btn small danger" id="del-btn">' + esc(t("del.btn")) + '</button>') + '</div>' +
      '</div></div></div>' + appHtml();
  } else {
    body = '<div class="stats"><div class="stat"><b>' + (won + lost) + '</b><span>' + esc(t("prof.played")) + '</span></div><div class="stat w"><b>' + won + '</b><span>' + esc(t("prof.won")) + '</span></div><div class="stat l"><b>' + lost + '</b><span>' + esc(t("prof.lost")) + '</span></div></div>' +
      '<div class="p-sec" id="mis-partidos" style="scroll-margin-top:80px"><div class="admin-head"><h3>' + esc(t("prof.upcoming")) + '</h3>' + (gm.up.length > 1 ? '<button type="button" class="btn small solid" id="ics-all">' + esc(t("cal.all")) + '</button>' : '') + '</div>' +
        subscribeHtml() +
        (gm.up.length ? '<p class="hint" style="margin:0">' + esc(t("cal.hint")) + '</p>' + gm.up.map(function (g) { return gameHtml(g, false); }).join("") : '<p class="muted" style="margin:0">' + esc(t("prof.noUpcoming")) + '</p>') + '</div>' +
      '<div class="p-sec"><h3>' + esc(t("prof.results")) + '</h3>' + (gm.done.length ? gm.done.slice().reverse().map(function (g) { return gameHtml(g, true); }).join("") : '<p class="muted" style="margin:0">' + esc(t("prof.noResults")) + '</p>') + '</div>';
  }
  root.innerHTML = head + '<div class="ptab-body" role="tabpanel">' + body + '</div>';
  root.querySelectorAll("[data-ptab]").forEach(function (b) {
    b.addEventListener("click", function () { state.profTab = b.getAttribute("data-ptab"); renderMe(); });
  });
  var eb = document.getElementById("edit-btn");
  if (eb) {
  document.getElementById("edit-btn").addEventListener("click", function () { state.editing = true; formMounted = false; renderMe(); });
  document.getElementById("pw-btn").addEventListener("click", function () { state.needPassword = true; renderMe(); });
  document.getElementById("logout-btn").addEventListener("click", function () { signOutAll(); });
  }
  wireAvail(root); wireSubscribe(root);
  var allBtn = document.getElementById("ics-all");
  if (allBtn) allBtn.addEventListener("click", function () { downloadIcs(gm.up, "xnrgy-mis-partidos.ics"); });
  document.querySelectorAll("[data-ack]").forEach(function (b) { b.addEventListener("click", function () { ackLineup(+b.getAttribute("data-ack"), b); }); });
  bindAppSection();
  document.querySelectorAll("[data-ics]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-ics").split("-").map(Number);
      var g = gm.up.filter(function (x) { return x.m.r === k[0] && x.i === k[1]; })[0];
      if (g) downloadIcs([g], "xnrgy-jornada-" + g.m.r + ".ics");
    });
  });
  var delBtn = document.getElementById("del-btn");
  if (delBtn) delBtn.addEventListener("click", function () {
    var box = document.getElementById("del-box");
    box.innerHTML = '<div class="notice" style="border-color:var(--loss)"><h3>' + esc(t("del.t")) + '</h3><p>' + esc(t("del.p")) + '</p>' +
      '<div class="form-actions" style="margin-top:12px"><button type="button" class="btn small danger solid" id="del-yes">' + esc(t("del.yes")) + '</button>' +
      '<button type="button" class="btn small" id="del-no">' + esc(t("f.cancel")) + '</button><span class="status" id="del-status" role="status" aria-live="polite"></span></div></div>';
    document.getElementById("del-no").addEventListener("click", function () { renderMe(); });
    document.getElementById("del-yes").addEventListener("click", function () {
      var yes = document.getElementById("del-yes"); yes.disabled = true;
      state.sb.storage.from("photos").list(state.uid).then(function (l) {
        return removePhotos(((l && l.data) || []).map(function (x) { return state.uid + "/" + x.name; }));
      }).catch(function () {}).then(function () { return state.sb.rpc("delete_my_account"); }).then(function (res) {
        if (res.error) throw res.error;
        return state.sb.auth.signOut();
      }).then(function () {
        document.getElementById("me-note").textContent = t("del.done");
      }).catch(function (e) {
        yes.disabled = false;
        var st = document.getElementById("del-status"); st.textContent = t("f.errSave") + (e && e.message ? " (" + e.message + ")" : ""); st.className = "status bad";
      });
    });
  });
}

/* ───────────── CAPTCHA invisible (Cloudflare Turnstile) ─────────────
   Solo se activa si config.js tiene turnstileSiteKey. Normalmente no se ve nada:
   Cloudflare solo pide pulsar una casilla si sospecha que es un bot. */
function captchaKey() { return (window.XNRGY_CONFIG || {}).turnstileSiteKey || ""; }
var turnstileLoading = null;
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  if (turnstileLoading) return turnstileLoading;
  turnstileLoading = new Promise(function (ok, ko) {
    var sc = document.createElement("script");
    sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.async = true;
    sc.onload = function () { ok(); }; sc.onerror = function () { turnstileLoading = null; ko(); };
    document.head.appendChild(sc);
  });
  return turnstileLoading;
}
function mountCaptcha() {
  var el = document.getElementById("l-captcha");
  if (!captchaKey() || !el) return;
  state.capToken = null;
  loadTurnstile().then(function () {
    if (!document.body.contains(el)) return;
    state.capWidget = window.turnstile.render(el, {
      sitekey: captchaKey(), appearance: "interaction-only", size: "flexible", language: lang,
      theme: document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark",
      callback: function (tok) { state.capToken = tok; },
      "expired-callback": function () { state.capToken = null; },
      "error-callback": function () { state.capToken = null; }
    });
  }).catch(function () {});
}
// Espera (máx. 10 s) a que Turnstile dé su visto bueno y devuelve el token; cada token sirve una sola vez
function getCaptcha() {
  if (!captchaKey()) return Promise.resolve(undefined);
  return new Promise(function (ok, ko) {
    var n = 0;
    (function wait() {
      if (state.capToken) { var tk = state.capToken; state.capToken = null; ok(tk); return; }
      if (++n > 50) { ko(new Error("captcha")); return; }
      setTimeout(wait, 200);
    })();
  });
}
function resetCaptcha() { try { if (window.turnstile && state.capWidget != null) window.turnstile.reset(state.capWidget); } catch (e) {} }

/* ───────────── Inicio de sesión ───────────── */
var authTab = "login";
function mountLogin(root) {
  if (root.querySelector("#lf") && root.getAttribute("data-tab") === authTab && root.getAttribute("data-lang") === lang) {
    // No se repinta mientras escribe; si los países llegan después, se rellenan sin borrar nada
    ["#f-country", "#f-country2"].forEach(function (sel) {
      var cs = root.querySelector(sel);
      if (cs && cs.options.length < 2 && state.regions) cs.innerHTML = countryOptions(cs.value);
    });
    return;
  }
  root.setAttribute("data-tab", authTab); root.setAttribute("data-lang", lang);
  var signup = authTab === "signup", req = ' <span class="req" aria-hidden="true">*</span>';
  // Para crear la cuenta hay que rellenar también la ficha de jugadora (sin foto: esa se sube al entrar)
  var fields = signup ?
    '<h3 class="su-h">' + esc(t("su.secAccount")) + '</h3>' +
    '<div class="form-grid">' +
      field("first", "su.first", "text", "", { required: true, attrs: ' autocomplete="given-name" maxlength="60"' }) +
      field("last", "su.last", "text", "", { required: true, attrs: ' autocomplete="family-name" maxlength="80"' }) +
      '<div class="field full"><label for="l-email">' + esc(t("login.email")) + req + '</label><input type="email" id="l-email" autocomplete="email" maxlength="120" required></div>' +
      '<div class="field"><label for="l-pass">' + esc(t("pw.new")) + req + '</label><input type="password" id="l-pass" autocomplete="new-password" required></div>' +
      '<div class="field"><label for="l-pass2">' + esc(t("pw.repeat")) + req + '</label><input type="password" id="l-pass2" autocomplete="new-password" required></div>' +
    '</div>' +
    '<div><h3 class="su-h">' + esc(t("su.secProfile")) + '</h3><p class="hint" style="margin:6px 0 0">' + esc(t("su.profileHint")) + '</p></div>' +
    '<div class="form-grid">' + profileFieldsHtml({}, { names: false, email: false }) + '</div>' +
    '<label class="consent" for="l-consent"><input type="checkbox" id="l-consent" required><span>' + esc(t("su.consent1")) + ' <a href="#privacidad" target="_blank" rel="noopener">' + esc(t("su.consentLink")) + '</a> ' + esc(t("su.consent2")) + '</span></label>'
  :
    '<div class="field"><label for="l-email">' + esc(t("login.email")) + '</label><input type="email" id="l-email" autocomplete="username" maxlength="120" required></div>' +
    '<div class="field"><label for="l-pass">' + esc(t("login.password")) + '</label><input type="password" id="l-pass" autocomplete="current-password" required></div>';
  root.innerHTML = '<div class="notice" style="margin-bottom:24px"><h3>' + esc(t("me.noaccess.t")) + '</h3><p>' + esc(t(signup ? "su.intro" : "me.noaccess.p")) + '</p></div>' +
    '<div style="max-width:' + (signup ? 720 : 460) + 'px"><div class="tabs" role="tablist">' +
      '<button type="button" role="tab" id="tab-login" aria-selected="' + !signup + '">' + esc(t("su.tabLogin")) + '</button>' +
      '<button type="button" role="tab" id="tab-signup" aria-selected="' + signup + '">' + esc(t("su.tabSignup")) + '</button></div>' +
    '<form class="panel" id="lf" novalidate>' + fields +
      (captchaKey() ? '<div id="l-captcha" class="captcha"></div>' : '') +
      '<div class="form-actions"><button type="submit" class="btn solid" id="l-go">' + esc(t(signup ? "su.submit" : "login.submit")) + '</button></div>' +
      (signup ? '' : '<button type="button" class="linkbtn" id="l-forgot">' + esc(t("login.forgotBtn")) + '</button>') +
      '<span class="status" id="l-status" role="status" aria-live="polite"></span>' +
    '</form></div>';
  if (signup) wireProfileFields(document.getElementById("lf"));
  mountCaptcha();
  document.getElementById("tab-login").addEventListener("click", function () { authTab = "login"; mountLogin(root); });
  document.getElementById("tab-signup").addEventListener("click", function () { authTab = "signup"; mountLogin(root); });
  var f = document.getElementById("lf"), st = document.getElementById("l-status");
  function bad(msg) { st.textContent = msg; st.className = "status bad"; }
  var fg = document.getElementById("l-forgot");
  if (fg) fg.addEventListener("click", function () {
    var email = f.querySelector("#l-email").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { bad(t("login.needEmail")); f.querySelector("#l-email").focus(); return; }
    fg.disabled = true;
    getCaptcha().then(function (cap) {
      return state.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname, captchaToken: cap });
    }).then(function (res) {
      fg.disabled = false; resetCaptcha();
      if (res && res.error && /rate|limit/i.test(res.error.message || "")) { bad(t("login.rate")); return; }
      st.textContent = t("login.resetSent"); st.className = "status";
    }).catch(function (e) { fg.disabled = false; resetCaptcha(); bad(e && e.message === "captcha" ? t("cap.wait") : t("login.errNet")); });
  });
  f.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var email = f.querySelector("#l-email").value.trim(), pass = f.querySelector("#l-pass").value;
    var btn = document.getElementById("l-go");
    if (!signup) {
      if (!email || !pass) { bad(t("login.err")); return; }
      btn.disabled = true; st.textContent = t("login.sending"); st.className = "status";
      getCaptcha().then(function (cap) {
        return state.sb.auth.signInWithPassword({ email: email, password: pass, options: { captchaToken: cap } });
      }).then(function (res) {
        btn.disabled = false; resetCaptcha();
        if (res.error) bad(/fetch|network/i.test(res.error.message || "") ? t("login.errNet") : t("login.err"));
      }).catch(function (e) { btn.disabled = false; resetCaptcha(); bad(e && e.message === "captcha" ? t("cap.wait") : t("login.errNet")); });
      return;
    }
    var v = readProfile(f), pass2 = f.querySelector("#l-pass2").value;
    var firstBad = checkProfile(f, v);
    if (firstBad === f.first || firstBad === f.last) { bad(t("su.errName")); firstBad.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { bad(t("su.errEmail")); f.querySelector("#l-email").focus(); return; }
    if (pass.length < 8) { bad(t("pw.errLen")); f.querySelector("#l-pass").focus(); return; }
    if (pass !== pass2) { bad(t("pw.errMatch")); f.querySelector("#l-pass2").focus(); return; }
    if (firstBad) { bad(t("f.errForm")); firstBad.focus(); return; }
    if (!f.querySelector("#l-consent").checked) { bad(t("su.errConsent")); f.querySelector("#l-consent").focus(); return; }
    // La ficha viaja con la cuenta y se crea sola cuando el equipo la aprueba
    var profile = { country: v.country || null, region: v.region || null, region_name: v.region ? regionInfo(v.country, v.region).name || null : null,
      country2: v.country2 || null, region2: v.region2 || null, region2_name: v.region2 ? regionInfo(v.country2, v.region2).name || null : null, side: v.side || null, hand: v.hand || null,
      birthday: v.birthday || null, phone: v.phone || null, knltb: v.knltb || null };
    btn.disabled = true; st.textContent = t("su.sending"); st.className = "status";
    getCaptcha().then(function (cap) { return state.sb.auth.signUp({ email: email, password: pass, options: { captchaToken: cap, emailRedirectTo: location.origin + location.pathname, data: { first_name: v.firstName, last_name: v.lastName, privacy_version: PRIVACY_VERSION, lang: lang, privacy_accepted_at: new Date().toISOString(), profile: profile } } }); }).then(function (res) {
      btn.disabled = false; resetCaptcha();
      if (res.error) {
        var m = res.error.message || "";
        if (/registered|exists/i.test(m)) bad(t("su.exists"));
        else if (/password/i.test(m)) bad(t("pw.errLen"));
        else if (/fetch|network/i.test(m)) bad(t("login.errNet"));
        else bad(m);
        return;
      }
      // Sin sesión: Supabase pide confirmar el email antes de entrar
      if (!res.data || !res.data.session) { st.textContent = t("su.confirm"); st.className = "status"; }
    }).catch(function (e) { btn.disabled = false; resetCaptcha(); bad(e && e.message === "captcha" ? t("cap.wait") : t("login.errNet")); });
  });
}

/* Cuenta creada pero aún sin aprobar */
function mountPending(root) {
  var req = state.myRequest;
  root.innerHTML = '<div class="notice"><h3>' + esc(t("pend.t")) + '</h3><p>' + esc(t("pend.p")) + '</p></div>' +
    '<div class="form-actions" style="margin-top:20px">' +
      (req ? '<span class="chip me">' + esc(t("pend.sent")) + '</span>' : '<button type="button" class="btn solid" id="pend-send">' + esc(t("pend.send")) + '</button>') +
      '<button type="button" class="btn small" id="pend-check">' + esc(t("pend.check")) + '</button>' +
      '<button type="button" class="btn small" id="logout-btn">' + esc(t("logout")) + '</button>' +
      '<span class="status" id="pend-status" role="status" aria-live="polite"></span></div>';
  var send = document.getElementById("pend-send");
  if (send) send.addEventListener("click", function () { send.disabled = true; sendJoinRequest().then(loadData).catch(function () { send.disabled = false; document.getElementById("pend-status").textContent = t("f.errSave"); }); });
  document.getElementById("pend-check").addEventListener("click", function () { loadData(); });
  document.getElementById("logout-btn").addEventListener("click", function () { signOutAll(); });
}
function sendJoinRequest() {
  var md = state.meta || {};
  var first = (md.first_name || "").trim() || (state.email.split("@")[0] || "?"), last = (md.last_name || "").trim() || "-";
  return state.sb.from("join_requests").upsert({ user_id: state.uid, first_name: first.slice(0, 60), last_name: last.slice(0, 80), email: state.email.slice(0, 120) })
    .then(function (res) { if (res.error) throw res.error; });
}

function mountSetPassword(root) {
  if (root.querySelector("#pwf")) return;
  root.innerHTML = '<form class="panel" id="pwf" novalidate style="max-width:460px">' +
      '<div><h3>' + esc(t("pw.title")) + '</h3><p class="muted" style="margin:6px 0 0">' + esc(t("pw.p")) + '</p></div>' +
      '<input type="email" autocomplete="username" value="' + esc(state.email) + '" hidden>' +
      '<div class="field"><label for="p-new">' + esc(t("pw.new")) + '</label><input type="password" id="p-new" autocomplete="new-password" minlength="8" required></div>' +
      '<div class="field"><label for="p-rep">' + esc(t("pw.repeat")) + '</label><input type="password" id="p-rep" autocomplete="new-password" minlength="8" required></div>' +
      '<div class="form-actions"><button type="submit" class="btn solid" id="p-go">' + esc(t("pw.save")) + '</button>' +
        (hasProfile(state.players[state.uid]) ? '<button type="button" class="btn" id="p-cancel">' + esc(t("f.cancel")) + '</button>' : '') + '</div>' +
      '<span class="status" id="p-status" role="status" aria-live="polite"></span>' +
    '</form>';
  var f = document.getElementById("pwf"), st = document.getElementById("p-status");
  var cancel = document.getElementById("p-cancel");
  if (cancel) cancel.addEventListener("click", function () { state.needPassword = false; renderMe(); });
  f.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var a = f.querySelector("#p-new").value, b = f.querySelector("#p-rep").value;
    if (a.length < 8) { st.textContent = t("pw.errLen"); st.className = "status bad"; return; }
    if (a !== b) { st.textContent = t("pw.errMatch"); st.className = "status bad"; return; }
    var btn = document.getElementById("p-go"); btn.disabled = true;
    state.sb.auth.updateUser({ password: a }).then(function (res) {
      btn.disabled = false;
      if (res.error) { st.textContent = res.error.message || t("f.errSave"); st.className = "status bad"; return; }
      state.needPassword = false; renderMe();
      document.getElementById("me-note").textContent = t("pw.saved");
    }).catch(function () { btn.disabled = false; st.textContent = t("login.errNet"); st.className = "status bad"; });
  });
}

/* ───────────── Formulario de perfil ───────────── */
var formMounted = false, formPhoto = null;
function radios(name, opts, prefix, val) {
  return '<div class="choices">' + opts.map(function (o) {
    return '<label class="choice"><input type="radio" name="' + name + '" id="f-' + name + '-' + o + '" value="' + o + '"' + (val === o ? " checked" : "") + '><span>' + esc(t(prefix + o)) + '</span></label>';
  }).join("") + '</div>';
}
function norm(x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").toLowerCase(); }
function countryOptions(sel, q) {
  var codes = state.regions ? Object.keys(state.regions) : [];
  var items = codes.map(function (c) { return { c: c, n: countryName(c) }; });
  if (q) {
    var nq = norm(q);
    items = items.filter(function (i) {
      if (i.c === sel || i.c.toLowerCase() === nq) return true;
      // Busca en los 4 idiomas de la web, para que cada una lo encuentre como lo escriba
      return LANGS.some(function (l) { var n; try { n = new Intl.DisplayNames([LOCALE[l]], { type: "region" }).of(i.c); } catch (e) { n = i.n; } return norm(n).indexOf(nq) >= 0; });
    });
  }
  try { items.sort(function (a, b) { return a.n.localeCompare(b.n, LOCALE[lang]); }); } catch (e) { items.sort(function (a, b) { return a.n < b.n ? -1 : 1; }); }
  return '<option value="">' + esc(t("f.choose")) + '</option>' + items.map(function (i) { return '<option value="' + i.c + '"' + (i.c === sel ? " selected" : "") + '>' + esc(i.n) + '</option>'; }).join("");
}
function regionOptions(cc, sel, q) {
  var reg = state.regions && state.regions[cc];
  if (!reg) return '<option value="">' + esc(t("f.choose")) + '</option>';
  var items = reg.r.slice().sort(function (a, b) { return a[1].localeCompare(b[1]); });
  if (q) { var nq = norm(q); items = items.filter(function (r) { return norm(r[1]).indexOf(nq) >= 0 || r[0] === sel; }); }
  return '<option value="">' + esc(t("f.choose")) + '</option>' + items.map(function (r) { return '<option value="' + esc(r[0]) + '"' + (r[0] === sel ? " selected" : "") + '>' + esc(r[1]) + '</option>'; }).join("");
}
function field(id, key, type, val, extra) {
  var req = !!(extra && extra.required);
  return '<div class="field' + (extra && extra.full ? " full" : "") + '"><label for="f-' + id + '">' + esc(t(key)) + (req ? ' <span class="req" aria-hidden="true">*</span>' : ' <span class="opt">(' + esc(t("f.optional")) + ')</span>') + '</label>' +
    '<input type="' + type + '" id="f-' + id + '" name="' + id + '" value="' + esc(val || "") + '"' + (req ? ' required' : '') + ' aria-describedby="e-' + id + (extra && extra.hint ? ' h-' + id : '') + '"' + (extra && extra.attrs || "") + '>' +
    (extra && extra.hint ? '<span class="hint" id="h-' + id + '">' + esc(t(extra.hint)) + '</span>' : '') +
    '<span class="err" id="e-' + id + '"></span></div>';
}
// País y región de una nacionalidad ("" la primera, "2" la segunda); los dos son opcionales
function natFieldsHtml(n, cc, rc) {
  var opt = ' <span class="opt">(' + esc(t("f.optional")) + ')</span>';
  return '<div class="field"><label for="f-country' + n + '">' + esc(t(n ? "f.country2" : "f.country")) + opt + '</label>' +
      '<input type="search" class="opt-search" id="s-country' + n + '" autocomplete="xnrgy-search" placeholder="' + esc(t("f.searchCountry")) + '" aria-label="' + esc(t("f.searchCountry")) + '" aria-controls="f-country' + n + '">' +
      '<select id="f-country' + n + '" name="xnrgy_bc' + n + '" autocomplete="xnrgy-birth-country' + (n ? "-2" : "") + '" aria-describedby="e-country' + n + '">' + countryOptions(cc) + '</select><span class="err" id="e-country' + n + '"></span></div>' +
    '<div class="field"><label for="f-region' + n + '">' + esc(t(n ? "f.region2" : "f.region")) + opt + '</label>' +
      '<input type="search" class="opt-search" id="s-region' + n + '" autocomplete="xnrgy-search" placeholder="' + esc(t("f.searchRegion")) + '" aria-label="' + esc(t("f.searchRegion")) + '" aria-controls="f-region' + n + '">' +
      '<select id="f-region' + n + '" name="xnrgy_br' + n + '" autocomplete="xnrgy-birth-region' + (n ? "-2" : "") + '" aria-describedby="e-region' + n + '">' + regionOptions(cc, rc) + '</select><span class="err" id="e-region' + n + '"></span></div>';
}
// Campos de la ficha de jugadora: los usan "Mis datos" y el formulario de registro
function profileFieldsHtml(me, o) {
  me = me || {}; o = o || {};
  return (o.names === false ? '' :
      field("first", "f.first", "text", me.firstName, { required: true, attrs: ' autocomplete="given-name" maxlength="60"' }) +
      field("last", "f.last", "text", me.lastName, { required: true, attrs: ' autocomplete="family-name" maxlength="80"' })) +
    natFieldsHtml("", me.country, me.region) +
    '<div class="nat2" id="nat2"' + (me.country2 ? '' : ' hidden') + '>' + natFieldsHtml("2", me.country2, me.region2) +
      '<div class="field full"><button type="button" class="linkbtn" id="nat2-remove">− ' + esc(t("f.nat2Remove")) + '</button></div></div>' +
    '<div class="field full"><button type="button" class="linkbtn" id="nat2-add"' + (me.country2 ? ' hidden' : '') + '>+ ' + esc(t("f.nat2Add")) + '</button>' +
      '<span class="hint" style="display:block;margin-top:6px">' + esc(t("f.regionHint")) + '</span> <span class="hint" id="pf-flagnote"></span></div>' +
    field("birthday", "f.birthday", "date", me.birthday, { attrs: ' autocomplete="bday" min="1930-01-01" max="2025-12-31"' }) +
    field("phone", "f.phone", "tel", me.phone, { attrs: ' autocomplete="tel" maxlength="25" placeholder="+31 6 12345678"' }) +
    (o.email === false ? '' : field("email", "f.email", "email", me.email, { attrs: ' autocomplete="email" maxlength="120"' })) +
    field("knltb", "f.knltb", "text", me.knltb, { hint: "f.knltbHint", attrs: ' inputmode="numeric" maxlength="10"' }) +
    '<fieldset class="field" id="fs-side"><legend>' + esc(t("f.side")) + ' <span class="opt">(' + esc(t("f.optional")) + ')</span></legend>' + radios("side", ["left", "right", "any"], "side.", me.side) + '<span class="err" id="e-side"></span></fieldset>' +
    '<fieldset class="field" id="fs-hand"><legend>' + esc(t("f.hand")) + ' <span class="opt">(' + esc(t("f.optional")) + ')</span></legend>' + radios("hand", ["right", "left", "both"], "hand.", me.hand) + '<span class="err" id="e-hand"></span></fieldset>';
}
// Buscadores de país y región y aviso de banderas; devuelve la función que repinta las banderas
function wireProfileFields(f) {
  var box2 = f.querySelector("#nat2"), add2 = f.querySelector("#nat2-add"), rem2 = f.querySelector("#nat2-remove");
  var N = ["", "2"].map(function (n) { return { n: n, c: f["xnrgy_bc" + n], r: f["xnrgy_br" + n], sC: f.querySelector("#s-country" + n), sR: f.querySelector("#s-region" + n) }; });
  function paintFlags() {
    var p = { firstName: f.first.value, lastName: f.last.value }, noFlag = false;
    N.forEach(function (x) {
      if (x.n && box2.hidden) return;
      var cc = x.c.value, rc = x.r.value, ri = cc ? regionInfo(cc, rc) : { name: "", hasFlag: true };
      if (cc && rc && !ri.hasFlag) noFlag = true;
      p["country" + x.n] = cc; p["region" + x.n] = rc; p["region" + x.n + "Name"] = ri.name;
    });
    p.regionName = p.regionName || ""; if (p.country2 !== undefined) p.region2Name = p.region2Name || "";
    var kit = document.getElementById("pf-kit");
    if (kit) kit.innerHTML = kitHtml(p, false);
    var note = document.getElementById("pf-flagnote");
    if (note) note.textContent = noFlag ? t("f.noRegionFlag") : "";
  }
  function wireSearch(input, select, build, onPick) {
    input.addEventListener("input", function () {
      var cur = select.value;
      select.innerHTML = build(cur, input.value);
      var real = Array.prototype.filter.call(select.options, function (o) { return o.value; });
      if (input.value && real.length === 1 && real[0].value !== cur) { select.value = real[0].value; onPick(); }
      else select.value = cur;
    });
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        var first = Array.prototype.find.call(select.options, function (o) { return o.value; });
        if (first) { select.value = first.value; onPick(); select.focus(); }
      } else if (ev.key === "ArrowDown") { ev.preventDefault(); select.focus(); }
    });
  }
  N.forEach(function (x) {
    function pickCountry() { x.sR.value = ""; x.r.innerHTML = regionOptions(x.c.value, ""); paintFlags(); }
    x.c.addEventListener("change", pickCountry);
    wireSearch(x.sC, x.c, function (sel, q) { return countryOptions(sel, q); }, pickCountry);
    wireSearch(x.sR, x.r, function (sel, q) { return regionOptions(x.c.value, sel, q); }, paintFlags);
    x.r.addEventListener("change", paintFlags);
  });
  add2.addEventListener("click", function () { box2.hidden = false; add2.hidden = true; N[1].sC.focus(); paintFlags(); });
  rem2.addEventListener("click", function () {
    var x = N[1]; x.c.innerHTML = countryOptions(""); x.r.innerHTML = regionOptions("", ""); x.sC.value = ""; x.sR.value = "";
    setErr("country2", "", x.c); box2.hidden = true; add2.hidden = false; add2.focus(); paintFlags();
  });
  paintFlags();
  return paintFlags;
}
function readProfile(f) {
  var v = {
    firstName: f.first.value.trim(), lastName: f.last.value.trim(), phone: f.phone.value.trim(), email: f.email ? f.email.value.trim() : "",
    knltb: f.knltb.value.replace(/\s/g, ""), side: (f.querySelector('input[name=side]:checked') || {}).value || "",
    hand: (f.querySelector('input[name=hand]:checked') || {}).value || "", birthday: f.birthday.value || ""
  };
  var box2 = f.querySelector("#nat2"), use2 = !!(f.xnrgy_bc2 && box2 && !box2.hidden);
  v.country = f.xnrgy_bc.value; v.region = v.country ? f.xnrgy_br.value : "";
  v.country2 = use2 ? f.xnrgy_bc2.value : ""; v.region2 = v.country2 ? f.xnrgy_br2.value : "";
  // Si solo se rellena la segunda, pasa a ser la primera
  if (!v.country && v.country2) { v.country = v.country2; v.region = v.region2; v.country2 = ""; v.region2 = ""; }
  return v;
}
// Marca los errores junto a cada campo y devuelve el primero que falla (o null)
function checkProfile(f, v) {
  var bad = null;
  function check(id, ok, msg, el) { setErr(id, ok ? "" : msg, el); if (!ok && !bad) bad = el || document.getElementById("f-" + id); }
  check("first", !!v.firstName, t("f.errRequired"), f.first);
  check("last", !!v.lastName, t("f.errRequired"), f.last);
  if (f.xnrgy_bc2) check("country2", !v.country2 || v.country2 !== v.country, t("f.errSameCountry"), f.xnrgy_bc2);
  // Opcionales: solo se comprueban si están rellenos
  check("birthday", !v.birthday || /^(19[3-9]\d|20[0-2]\d)-\d\d-\d\d$/.test(v.birthday), t("f.errBirthday"), f.birthday);
  check("phone", !v.phone || (v.phone.replace(/\D/g, "").length >= 9 && v.phone.length <= 25), t("f.errPhone"), f.phone);
  if (f.email) check("email", !v.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email), t("f.errEmail"), f.email);
  check("knltb", !v.knltb || /^\d{6,10}$/.test(v.knltb), t("f.errKnltb"), f.knltb);
  return bad;
}
function mountForm(me) {
  formMounted = true;
  me = me || {};
  formPhoto = me.photo || null;
  var root = document.getElementById("me-root");
  var intro = hasProfile(state.players[state.uid]) ? '' : '<div class="notice" style="margin-bottom:24px"><h3>' + esc(t("me.welcome.t")) + '</h3><p>' + esc(t("me.welcome.p")) + '</p></div>';
  root.innerHTML = intro + '<form class="panel" id="pf" novalidate>' +
    '<div class="field" id="pf-photo-field" style="scroll-margin-top:90px"><span class="label">' + esc(t("f.photo")) + '</span><div class="photo-pick"><div style="width:240px;max-width:100%;border:1px solid var(--line)"><div class="photo" id="pf-photo" style="width:100%;border:0"></div><div id="pf-kit"></div></div>' +
      '<div style="display:grid;gap:8px;justify-items:start"><label class="btn small" for="f-photo" style="color:var(--text)">' + esc(t("f.photoPick")) + '</label>' +
      '<input type="file" id="f-photo" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px">' +
      '<button type="button" class="btn small" id="pf-photo-rm">' + esc(t("f.photoRemove")) + '</button>' +
      '<span class="hint">' + esc(t("f.photoHint")) + '</span><span class="err" id="e-photo"></span></div></div></div>' +
    '<div class="form-grid">' + profileFieldsHtml(me) + '</div>' +
    '<div class="form-actions"><button type="submit" class="btn solid" id="pf-save">' + esc(t("f.save")) + '</button>' +
      (hasProfile(state.players[state.uid]) ? '<button type="button" class="btn" id="pf-cancel">' + esc(t("f.cancel")) + '</button>' : '') +
      '<span class="status" id="pf-status" role="status" aria-live="polite"></span></div>' +
  '</form>';

  var f = document.getElementById("pf");
  function paintPhoto() {
    document.getElementById("pf-photo").innerHTML = photoHtml({ photo: formPhoto, firstName: f.first.value, lastName: f.last.value });
    document.getElementById("pf-photo-rm").hidden = !formPhoto;
  }
  var paintFlags = wireProfileFields(f);
  paintPhoto();
  f.first.addEventListener("input", function () { paintPhoto(); paintFlags(); }); f.last.addEventListener("input", function () { paintPhoto(); paintFlags(); });
  document.getElementById("pf-photo-rm").addEventListener("click", function () { formPhoto = null; paintPhoto(); });
  document.getElementById("f-photo").addEventListener("change", function (ev) {
    var file = ev.target.files && ev.target.files[0]; ev.target.value = "";
    document.getElementById("e-photo").textContent = "";
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) { document.getElementById("e-photo").textContent = t("f.errBig"); return; }
    resizePhoto(file).then(function (url) { formPhoto = url; paintPhoto(); })
      .catch(function () { document.getElementById("e-photo").textContent = t("f.errImg"); });
  });
  var cancel = document.getElementById("pf-cancel");
  if (cancel) cancel.addEventListener("click", function () { state.editing = false; formMounted = false; renderMe(); });
  f.addEventListener("submit", function (ev) { ev.preventDefault(); saveProfile(f); });
}

function resizePhoto(file) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var s = Math.min(img.naturalWidth, img.naturalHeight), size = 400;
      var c = document.createElement("canvas"); c.width = size; c.height = size;
      var ctx = c.getContext("2d");
      ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      var q = 0.82, out = c.toDataURL("image/jpeg", q);
      while (out.length > 120000 && q > 0.4) { q -= 0.1; out = c.toDataURL("image/jpeg", q); }
      resolve(out);
    };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("img")); };
    img.src = url;
  });
}

function setErr(id, msg, el) {
  var e = document.getElementById("e-" + id); if (e) e.textContent = msg || "";
  if (el) el.setAttribute("aria-invalid", msg ? "true" : "false");
}
function saveProfile(f) {
  var v = readProfile(f);
  var bad = checkProfile(f, v);
  var st = document.getElementById("pf-status");
  if (bad) { st.textContent = t("f.errForm"); st.className = "status bad"; bad.focus(); return; }
  v.regionName = v.region ? regionInfo(v.country, v.region).name : "";
  v.region2Name = v.region2 ? regionInfo(v.country2, v.region2).name : "";
  var old = state.players[state.uid] || {}, oldPath = old.photoPath || null;
  v.photo = formPhoto || null;
  v.photoPath = formPhoto ? oldPath : null;
  v.updatedAt = new Date().toISOString();
  var btn = document.getElementById("pf-save"); btn.disabled = true;
  st.textContent = t("f.saving"); st.className = "status";
  var isNew = formPhoto && /^data:image\//.test(formPhoto);
  (isNew ? uploadPhoto(formPhoto).then(function (path) { v.photoPath = path; }) : Promise.resolve()).then(function () {
    return state.sb.from("players").upsert(toRow(v));
  }).then(function (res) {
    if (res.error) throw res.error;
    return state.sb.from("player_contacts").upsert(toContact(v));
  }).then(function (res) {
    if (res.error) throw res.error;
    if (oldPath && oldPath !== v.photoPath) removePhotos([oldPath]);
    state.players[state.uid] = v; state.editing = false; formMounted = false;
    renderAll();
    document.getElementById("me-note").textContent = t("f.saved");
  }).catch(function (e) {
    btn.disabled = false;
    // Mostrar el motivo técnico ayuda a arreglarlo si vuelve a pasar
    st.textContent = t("f.errSave") + (e && (e.message || e.code) ? " (" + (e.code ? e.code + ": " : "") + (e.message || "") + ")" : ""); st.className = "status bad";
  });
}

/* ───────────── Alineaciones (capitanas) ───────────── */
var adminDirty = {};
function renderAdmin() {
  var sec = document.getElementById("alineaciones");
  if (state.phase !== "ready" || !canManage() || location.hash !== "#alineaciones") { sec.hidden = true; return; }
  sec.hidden = false;
  var players = sortedPlayers();
  // Solicitudes de acceso (dueña y capitanas)
  var rb = document.getElementById("requests-box");
  var reqs = state.requests || [];
  rb.hidden = false;
  rb.innerHTML = '<span class="label">' + esc(t("req.title")) + (reqs.length ? ' · ' + reqs.length : '') + '</span>' +
    (reqs.length ? '<p class="hint" style="margin:4px 0 8px">' + esc(t("req.hint")) + '</p>' + reqs.map(function (q) {
      return '<div class="req-row"><span><b>' + esc(q.first_name + " " + q.last_name) + '</b><br><span class="muted">' + esc(q.email) + '</span></span>' +
        '<span class="form-actions"><button type="button" class="btn small solid" data-approve="' + esc(q.user_id) + '">' + esc(t("req.approve")) + '</button>' +
        '<button type="button" class="btn small" data-reject="' + esc(q.user_id) + '">' + esc(t("req.reject")) + '</button></span></div>';
    }).join("") : '<p class="muted" style="margin:6px 0 0">' + esc(t("req.none")) + '</p>');
  wireRequestButtons(rb);
  // Roles del equipo: dueña, capitana y managers nombran managers; solo la dueña nombra capitana
  var mb = document.getElementById("managers-box");
  var others = players.filter(function (x) { return x.id !== state.uid && state.roles[x.id] && state.roles[x.id] !== "owner"; });
  if (others.length) {
    mb.hidden = false;
    mb.innerHTML = '<span class="label">' + esc(t("adm.managers")) + '</span><p class="hint" style="margin:4px 0 12px">' + esc(t("adm.managersHint")) + '</p>' +
      others.map(function (x) {
        var r = state.roles[x.id];
        var opts = ["player", "manager"].concat(state.isOwner || r === "captain" ? ["captain"] : []);
        var locked = r === "captain" && !state.isOwner;
        return '<div class="req-row"><span class="partner">' + miniHtml(x.p) + '<b>' + esc(fullName(x.p)) + '</b></span>' +
          (locked ? '<span class="badge">' + esc(t("role.captain")) + '</span>' :
          '<select data-rid="' + esc(x.id) + '" aria-label="' + esc(t("adm.roleOf")) + ' ' + esc(fullName(x.p)) + '" style="width:auto;min-width:170px">' +
            opts.map(function (o) { return '<option value="' + o + '"' + (o === r ? " selected" : "") + '>' + esc(t("role." + o)) + '</option>'; }).join("") +
          '</select>') + '</div>';
      }).join("") + '<span class="status" id="roles-status" role="status" aria-live="polite"></span>';
    mb.querySelectorAll("select[data-rid]").forEach(function (sel) {
      var before = sel.value;
      sel.addEventListener("change", function () {
        var id = sel.getAttribute("data-rid"); sel.disabled = true;
        state.sb.from("team_roles").update({ role: sel.value }).eq("user_id", id).select().then(function (res) {
          if (res.error || !res.data || !res.data.length) throw res.error || new Error("denied");
          return loadData();
        }).catch(function () {
          sel.value = before; sel.disabled = false;
          var st = document.getElementById("roles-status"); if (st) { st.textContent = t("f.errSave"); st.className = "status bad"; }
        });
      });
    });
  } else mb.hidden = true;

  renderSyncStatus();
  var list = document.getElementById("admin-list");
  if (!players.length) { list.innerHTML = '<p class="muted">' + esc(t("adm.empty")) + '</p>'; return; }
  // No repintar una jornada que alguien está editando
  var keep = {};
  list.querySelectorAll(".admin-round").forEach(function (el) { var r = el.getAttribute("data-r"); if (adminDirty[r]) keep[r] = el; });
  var optsFor = function (r) {
    var groups = { yes: [], maybe: [], none: [], no: [] };
    players.forEach(function (x) { var a = availOf(x.id, r); groups[a && a.status ? a.status : "none"].push(x); });
    var ext = rosterWithoutAccount();
    return function (sel) {
      // Si la jugadora sin cuenta ya estaba alineada y luego salió de la lista, se conserva
      var extOpts = ext.map(function (k) { return EXT + k.name; });
      if (isExt(sel) && extOpts.indexOf(sel) < 0) extOpts.push(sel);
      return '<option value="">' + esc(t("adm.pick")) + '</option>' + ["yes", "maybe", "none", "no"].map(function (g) {
        if (!groups[g].length) return "";
        return '<optgroup label="' + esc(t("avg." + g)) + '">' + groups[g].map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === sel ? " selected" : "") + '>' + esc(fullName(x.p)) + '</option>'; }).join("") + '</optgroup>';
      }).join("") + (extOpts.length ? '<optgroup label="' + esc(t("adm.noAccount")) + '">' + extOpts.map(function (v) {
        return '<option value="' + esc(v) + '"' + (v === sel ? " selected" : "") + '>' + esc(extName(v)) + '</option>';
      }).join("") + '</optgroup>' : '');
    };
  };
  var frag = document.createDocumentFragment();
  ROUNDS.forEach(function (m) {
    if (keep[m.r]) { frag.appendChild(keep[m.r]); return; }
    var d = roundDoc(m.r) || {}, pairs = pairsOf(m.r), rival = m.home === US ? m.away : m.home, opts = optsFor(m.r);
    var el = document.createElement("details");
    el.className = "admin-round"; el.setAttribute("data-r", m.r); el.setAttribute("data-date", m.date); el.setAttribute("data-rival", rival);
    if (adminOpen[m.r]) el.open = true;
    el.addEventListener("toggle", function () { adminOpen[m.r] = el.open; });
    var filled = pairs.filter(function (pr) { return pr[0] && pr[1]; }).length;
    var hasScore = typeof d.us === "number" && typeof d.them === "number";
    el.innerHTML = '<summary class="admin-sum"><span class="admin-sum-t"><span class="sum-title">' + esc(t("round")) + ' ' + m.r + ' · ' + esc(rival) + '</span>' +
        '<span class="muted">' + esc(fmtDate(m.date)) + ' · ' + esc(timeStr(m)) + '</span></span>' +
        '<span class="sum-chips">' + movedTag(m) + '<span class="chip' + (filled === 4 ? " ok" : "") + '">' + esc(t("sum.lineup", { n: filled })) + '</span>' +
        (hasScore ? '<span class="chip ' + (d.us > d.them ? "w" : d.us < d.them ? "l" : "") + '">' + d.us + '–' + d.them + '</span>' : '') +
        '<span class="caret" aria-hidden="true">›</span></span></summary><div class="admin-body">' +
      dateEditHtml(m, d) + availSummaryHtml(m) + availEditHtml(m) +
      '<div class="meet-edit"><div class="field"><label for="a' + m.r + '-mt">' + esc(t("meet.time")) + '</label><input type="time" id="a' + m.r + '-mt" value="' + esc(d.meetTime || "") + '"></div>' +
        '<div class="field"><label for="a' + m.r + '-mp">' + esc(t("meet.place")) + '</label><input type="text" id="a' + m.r + '-mp" maxlength="80" placeholder="' + esc(t("meet.placePh")) + '" value="' + esc(d.meetPlace || "") + '"></div></div>' +
      pairs.map(function (pr, i) {
        var rs = resultsOf(m.r)[i] || {}, id = "a" + m.r + "-" + i;
        var unlinked = [0, 1].filter(function (k) { return !pr[k] && rs.names && rs.names[k]; }).map(function (k) { return rs.names[k]; });
        return '<div class="dd-card"><span class="dd-tag">' + esc(rs.code || SLOTS[i]) + '</span><div class="dd-lines">' +
          '<div class="dd-line"><span class="label">' + esc(t("adm.ourPair")) + '</span>' +
            '<select id="' + id + '-0" aria-label="' + SLOTS[i] + ' · ' + esc(t("adm.ourPair")) + ' 1">' + opts(pr[0]) + '</select>' +
            '<select id="' + id + '-1" aria-label="' + SLOTS[i] + ' · ' + esc(t("adm.ourPair")) + ' 2">' + opts(pr[1]) + '</select>' + ackLineHtml(m.r, pr) + '</div>' +
          (unlinked.length ? '<p class="hint" style="margin:0">' + esc(t("adm.unlinked", { names: unlinked.join(", ") })) + '</p>' : '') +
          knltbRubberHtml(rs) +
        '</div></div>';
      }).join("") +
      knltbTotalsHtml(d) +
      '<div class="form-actions"><button type="button" class="btn small solid" data-save>' + esc(t("adm.save")) + '</button>' +
        '<a class="btn small wa" href="' + esc(waUrl(m)) + '" target="_blank" rel="noopener" data-wa>' + esc(t("wa.share")) + '</a>' +
        '<button type="button" class="btn small" data-notify>' + esc(t("push.lineupBtn")) + '</button><span class="status" role="status" aria-live="polite"></span></div></div>';
    el.addEventListener("input", function () { adminDirty[m.r] = true; });
    el.addEventListener("change", function () {
      adminDirty[m.r] = true;
      var dup = lineupError(readPairs(m.r, el));
      var stx = el.querySelector(".status"); stx.textContent = dup ? t("adm.dup") : ""; stx.className = "status" + (dup ? " bad" : "");
    });
    el.querySelector("[data-save]").addEventListener("click", function () { saveRound(m.r, el); });
    wireAvailEdit(m, el);
    wireDateEdit(m, el);
    el.querySelector("[data-notify]").addEventListener("click", function () { notifyLineup(m.r, el, this); });
    frag.appendChild(el);
  });
  list.innerHTML = ""; list.appendChild(frag);
  renderAdminFilters(); applyAdminFilters();
  var fxBox = document.getElementById("fixtures-edit");
  if (!fxBox.contains(document.activeElement)) renderFixturesEditor();
}
/* Cambiar la fecha de una jornada. Se guarda en fixtures; la sincronización con KNLTB la respeta
   hasta que KNLTB publique una fecha distinta de la que tenía. */
function whenStr(date, time) { return fmtDate(date, true) + " · " + timeStr({ time: time }); }
function dateEditHtml(m, d) {
  if (d.knltb && d.knltb.final) return "";
  var id = "a" + m.r + "-dt";
  return '<div class="date-edit"><div class="date-line"><span><b>' + esc(whenStr(m.date, m.time)) + '</b></span>' + movedTag(m) +
      '<button type="button" class="linkbtn" data-dt-open aria-expanded="false" aria-controls="' + id + '">' + esc(t("dt.change")) + '</button></div>' +
    (m.moved && m.knltbDate ? '<p class="hint" style="margin:0">' + esc(t("dt.knltb", { when: whenStr(m.knltbDate, m.knltbTime) })) +
      ' <button type="button" class="linkbtn" data-dt-reset>' + esc(t("dt.reset")) + '</button></p>' : '') +
    '<div class="date-form" id="' + id + '" hidden><div class="date-fields">' +
      '<div class="field"><label for="' + id + '-d">' + esc(t("fx.date")) + '</label><input type="date" id="' + id + '-d" value="' + esc(m.date) + '"></div>' +
      '<div class="field"><label for="' + id + '-t">' + esc(t("fx.time")) + '</label><input type="time" id="' + id + '-t" value="' + esc(m.time || "") + '"></div></div>' +
      '<p class="hint" style="margin:0">' + esc(t("dt.hint")) + '</p>' +
      '<div class="form-actions"><button type="button" class="btn small solid" data-dt-save>' + esc(t("dt.save")) + '</button>' +
        '<button type="button" class="btn small" data-dt-cancel>' + esc(t("dt.cancel")) + '</button></div></div>' +
    '<span class="dt-status" role="status" aria-live="polite"></span></div>';
}
function wireDateEdit(m, el) {
  var box = el.querySelector(".date-edit"); if (!box) return;
  // Los cambios de fecha no cuentan como cambios sin guardar de la alineación
  ["input", "change"].forEach(function (ev) { box.addEventListener(ev, function (e) { e.stopPropagation(); }); });
  var form = box.querySelector(".date-form"), st = box.querySelector(".dt-status"), open = box.querySelector("[data-dt-open]");
  function toggle(show) { form.hidden = !show; open.setAttribute("aria-expanded", show ? "true" : "false"); if (show) form.querySelector("input").focus(); }
  open.addEventListener("click", function () { st.textContent = ""; toggle(form.hidden); });
  box.querySelector("[data-dt-cancel]").addEventListener("click", function () { toggle(false); st.textContent = ""; });
  function save(date, time, btn) {
    if (!/^\d{4}-\d\d-\d\d$/.test(date || "") || (time && !/^\d\d:\d\d$/.test(time))) { st.textContent = t("dt.err"); st.className = "dt-status bad"; return; }
    btn.disabled = true; st.textContent = t("f.saving"); st.className = "dt-status";
    state.sb.from("fixtures").update({ date: date, time: time || null, updated_at: new Date().toISOString() }).eq("r", m.r).select("r").then(function (res) {
      if (res.error || !res.data || !res.data.length) throw res.error || new Error("denied");
      fxDraft = null; fxDirty = false;
      return loadData();
    }).then(function () {
      var s2 = document.querySelector('.admin-round[data-r="' + m.r + '"] .dt-status');
      if (s2) { s2.textContent = t("dt.saved"); s2.className = "dt-status"; }
    }).catch(function () { btn.disabled = false; st.textContent = t("f.errSave"); st.className = "dt-status bad"; });
  }
  box.querySelector("[data-dt-save]").addEventListener("click", function () {
    save(form.querySelector('input[type="date"]').value, form.querySelector('input[type="time"]').value, this);
  });
  var back = box.querySelector("[data-dt-reset]");
  if (back) back.addEventListener("click", function () { save(m.knltbDate, m.knltbTime || "", this); });
}
/* Sets: [[nosotras, rival], ...] a partir de lo guardado (o de un texto antiguo "6-4 6-3") */
function setsOf(rs) {
  if (rs && Array.isArray(rs.sets)) return rs.sets;
  if (rs && rs.score) return rs.score.split(/\s+/).map(function (x) { var m = x.match(/^(\d{1,2})-(\d{1,2})$/); return m ? [m[1], m[2]] : null; }).filter(Boolean);
  return [];
}
// Resultado de una partida tal como lo publica KNLTB (solo lectura)
function knltbRubberHtml(rs) {
  var has = hasResult(rs) || (rs.sets && rs.sets.length);
  var rv = rivalNames(rs);
  if (!has && !rv) return '';
  var cls = rs.won === true ? "w" : rs.won === false ? "l" : "p";
  return '<div class="dd-knltb"><span class="label">' + esc(t("adm.knltbRes")) + '</span>' +
    '<span>' + (rv ? esc(t("next.vs")) + ' <b>' + esc(rv) + '</b>' : '') + (rs.score ? ' · ' + esc(rs.score) : '') + '</span>' +
    (has ? '<span class="res ' + cls + '">' + esc(t("res." + cls)) + '</span>' : '') + (rs.status ? '<span class="muted">' + esc(rs.status) + '</span>' : '') + '</div>';
}
function knltbTotalsHtml(d) {
  var k = d && d.knltb;
  if (!k || !k.partijen) return '<p class="hint" style="margin:0">' + esc(t("adm.resAuto")) + '</p>';
  var tot = function (p, label) { return p ? '<div class="tot"><b>' + p[0] + '–' + p[1] + '</b><span>' + esc(t(label)) + '</span></div>' : ''; };
  return '<div class="admin-total"><span class="label">' + esc(t("adm.score")) + ' · KNLTB</span>' +
    tot(k.partijen, "adm.matches") + tot(k.sets, "adm.setsTot") + tot(k.games, "adm.games") +
    (k.message ? '<span class="status">' + esc(k.message) + '</span>' : '') + '</div>';
}
function readPairs(r, el) {
  return [0, 1, 2, 3].map(function (i) { return [el.querySelector("#a" + r + "-" + i + "-0").value || null, el.querySelector("#a" + r + "-" + i + "-1").value || null]; });
}
var adminOpen = {};
var admFilter = { rival: "", round: "", from: "", to: "" };
/* ───────────── Calendario editable (capitana y managers) ───────────── */
var fxDraft = null, fxDirty = false;
function fxRowsFromRounds() {
  return ROUNDS.map(function (m) {
    return { r: m.r, date: m.date, time: m.time || "", home: m.home === US, rival: m.home === US ? m.away : m.home,
      venue_name: m.venue.name || "", venue_street: m.venue.street || "", venue_city: m.venue.city || "", moved: !!m.moved };
  });
}
function renderFixturesEditor() {
  var box = document.getElementById("fixtures-edit");
  if (!fxDraft || !fxDirty) fxDraft = fxRowsFromRounds();
  var teams = STANDINGS.filter(function (x) { return x !== US; });
  var open = box.open;
  box.innerHTML = '<summary class="admin-sum"><span class="admin-sum-t"><span class="sum-title">' + esc(t("fx.title")) + '</span><span class="muted">' + esc(t("fx.sub", { n: fxDraft.length })) + '</span></span><span class="caret" aria-hidden="true">›</span></summary>' +
    '<div class="fx-body"><p class="hint" style="margin:0">' + esc(t("fx.hint")) + '</p>' +
    fxDraft.map(function (x, k) {
      var id = "fx" + k, rivals = teams.indexOf(x.rival) >= 0 || !x.rival ? teams : teams.concat([x.rival]);
      return '<div class="fx-row" data-k="' + k + '"><div class="fx-head"><b>' + esc(t("round")) + ' ' + x.r + '</b>' + (x.moved ? movedTag(x) : '') +
        '<button type="button" class="linkbtn" data-fx-del="' + k + '">' + esc(t("fx.remove")) + '</button></div>' +
        '<div class="fx-grid">' +
          '<div class="field"><label for="' + id + '-d">' + esc(t("fx.date")) + '</label><input type="date" id="' + id + '-d" data-f="date" value="' + esc(x.date) + '"></div>' +
          '<div class="field"><label for="' + id + '-t">' + esc(t("fx.time")) + '</label><input type="time" id="' + id + '-t" data-f="time" value="' + esc(x.time) + '"></div>' +
          '<div class="field"><label for="' + id + '-h">' + esc(t("fx.where")) + '</label><select id="' + id + '-h" data-f="home"><option value="1"' + (x.home ? " selected" : "") + '>' + esc(t("home")) + '</option><option value="0"' + (!x.home ? " selected" : "") + '>' + esc(t("away")) + '</option></select></div>' +
          '<div class="field"><label for="' + id + '-r">' + esc(t("fx.rival")) + '</label><select id="' + id + '-r" data-f="rival"><option value="">—</option>' + rivals.map(function (n) { return '<option' + (n === x.rival ? " selected" : "") + '>' + esc(n) + '</option>'; }).join("") + '</select></div>' +
          '<div class="field fx-wide"><label for="' + id + '-vn">' + esc(t("fx.venue")) + '</label><input type="text" maxlength="100" id="' + id + '-vn" data-f="venue_name" value="' + esc(x.venue_name) + '"></div>' +
          '<div class="field"><label for="' + id + '-vs">' + esc(t("fx.street")) + '</label><input type="text" maxlength="100" id="' + id + '-vs" data-f="venue_street" value="' + esc(x.venue_street) + '"></div>' +
          '<div class="field"><label for="' + id + '-vc">' + esc(t("fx.city")) + '</label><input type="text" maxlength="100" id="' + id + '-vc" data-f="venue_city" value="' + esc(x.venue_city) + '"></div>' +
        '</div></div>';
    }).join("") +
    '<div class="form-actions"><button type="button" class="btn small solid" id="fx-save">' + esc(t("fx.save")) + '</button>' +
      '<button type="button" class="btn small" id="fx-add">' + esc(t("fx.add")) + '</button>' +
      '<button type="button" class="btn small" id="fx-reset">' + esc(t("fx.reset")) + '</button>' +
      '<span class="status" id="fx-status" role="status" aria-live="polite"></span></div></div>';
  box.open = open;
  box.querySelectorAll(".fx-row").forEach(function (row) {
    var k = +row.getAttribute("data-k");
    row.querySelectorAll("[data-f]").forEach(function (el) {
      el.addEventListener("change", function () {
        fxDirty = true;
        var f = el.getAttribute("data-f"), v = el.value;
        if (f === "home") {
          fxDraft[k].home = v === "1";
          if (fxDraft[k].home) { fxDraft[k].venue_name = HOME_VENUE.name; fxDraft[k].venue_street = HOME_VENUE.street; fxDraft[k].venue_city = HOME_VENUE.city; renderFixturesEditor(); return; }
        } else fxDraft[k][f] = v;
      });
    });
  });
  box.querySelectorAll("[data-fx-del]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = +b.getAttribute("data-fx-del"), x = fxDraft[k], st = document.getElementById("fx-status");
      var used = pairsOf(x.r).some(function (pr) { return pr && (pr[0] || pr[1]); });
      if (used) { st.textContent = t("fx.errUsed", { r: x.r }); st.className = "status bad"; return; }
      fxDirty = true; fxDraft.splice(k, 1); renderFixturesEditor();
    });
  });
  document.getElementById("fx-add").addEventListener("click", function () {
    var next = fxDraft.reduce(function (a, x) { return Math.max(a, x.r); }, 0) + 1;
    fxDirty = true;
    fxDraft.push({ r: next, date: "", time: "", home: true, rival: "", venue_name: HOME_VENUE.name, venue_street: HOME_VENUE.street, venue_city: HOME_VENUE.city });
    renderFixturesEditor();
  });
  document.getElementById("fx-reset").addEventListener("click", function () { fxDraft = null; fxDirty = false; renderFixturesEditor(); });
  document.getElementById("fx-save").addEventListener("click", function () {
    var st = document.getElementById("fx-status"), btn = this;
    var bad = fxDraft.filter(function (x) { return !/^\d{4}-\d\d-\d\d$/.test(x.date) || !x.rival || (x.time && !/^\d\d:\d\d$/.test(x.time)); });
    if (bad.length) { st.textContent = t("fx.errRow", { r: bad[0].r }); st.className = "status bad"; return; }
    var rows = fxDraft.map(function (x) {
      return { r: x.r, date: x.date, time: x.time || null, home: x.home ? US : x.rival, away: x.home ? x.rival : US,
        venue_name: x.venue_name.trim() || null, venue_street: x.venue_street.trim() || null, venue_city: x.venue_city.trim() || null, updated_at: new Date().toISOString() };
    });
    var keep = rows.map(function (x) { return x.r; });
    var gone = (state.fixtureRows || []).map(function (x) { return x.r; }).filter(function (r) { return keep.indexOf(r) < 0; });
    btn.disabled = true; st.textContent = t("f.saving"); st.className = "status";
    state.sb.from("fixtures").upsert(rows).then(function (res) {
      if (res.error) throw res.error;
      return gone.length ? state.sb.from("fixtures").delete().in("r", gone) : { error: null };
    }).then(function (res) {
      if (res.error) throw res.error;
      btn.disabled = false; fxDraft = null; fxDirty = false;
      return loadData();
    }).then(function () { var s2 = document.getElementById("fx-status"); if (s2) { s2.textContent = t("fx.saved"); s2.className = "status"; } })
      .catch(function () { btn.disabled = false; st.textContent = t("f.errSave"); st.className = "status bad"; });
  });
}

function renderAdminFilters() {
  var box = document.getElementById("adm-filters");
  var sig = lang + "|" + ROUNDS.map(function (m) { return m.r + m.home + m.away; }).join(",");
  if (box.getAttribute("data-lang") === sig && box.childElementCount) return;
  box.setAttribute("data-lang", sig);
  var rivals = ROUNDS.map(function (m) { return m.home === US ? m.away : m.home; });
  box.innerHTML =
    '<div class="field"><label for="flt-rival">' + esc(t("flt.rival")) + '</label><select id="flt-rival"><option value="">' + esc(t("flt.all")) + '</option>' +
      rivals.slice().sort().map(function (x) { return '<option value="' + esc(x) + '"' + (admFilter.rival === x ? " selected" : "") + '>' + esc(x) + '</option>'; }).join("") + '</select></div>' +
    '<div class="field"><label for="flt-round">' + esc(t("round")) + '</label><select id="flt-round"><option value="">' + esc(t("flt.all")) + '</option>' +
      ROUNDS.map(function (m) { return '<option value="' + m.r + '"' + (String(admFilter.round) === String(m.r) ? " selected" : "") + '>' + esc(t("round")) + ' ' + m.r + '</option>'; }).join("") + '</select></div>' +
    '<div class="field"><label for="flt-from">' + esc(t("flt.from")) + '</label><input type="date" id="flt-from" min="2026-11-01" max="2027-03-31" value="' + esc(admFilter.from) + '"></div>' +
    '<div class="field"><label for="flt-to">' + esc(t("flt.to")) + '</label><input type="date" id="flt-to" min="2026-11-01" max="2027-03-31" value="' + esc(admFilter.to) + '"></div>' +
    '<div class="field flt-actions"><button type="button" class="btn small" id="flt-clear">' + esc(t("flt.clear")) + '</button><button type="button" class="btn small" id="flt-open">' + esc(t("flt.openAll")) + '</button></div>' +
    '<p class="hint flt-count" id="flt-count" role="status" aria-live="polite"></p>';
  [["flt-rival", "rival"], ["flt-round", "round"], ["flt-from", "from"], ["flt-to", "to"]].forEach(function (x) {
    var el = document.getElementById(x[0]);
    el.addEventListener("change", function () { admFilter[x[1]] = el.value; applyAdminFilters(); });
  });
  document.getElementById("flt-clear").addEventListener("click", function () {
    admFilter = { rival: "", round: "", from: "", to: "" };
    box.removeAttribute("data-lang"); renderAdminFilters(); applyAdminFilters();
  });
  document.getElementById("flt-open").addEventListener("click", function () {
    var vis = Array.prototype.filter.call(document.querySelectorAll("#admin-list .admin-round"), function (el) { return !el.hidden; });
    var open = vis.some(function (el) { return !el.open; });
    vis.forEach(function (el) { el.open = open; adminOpen[el.getAttribute("data-r")] = open; });
    this.textContent = t(open ? "flt.closeAll" : "flt.openAll");
  });
}
function applyAdminFilters() {
  var shown = 0, all = document.querySelectorAll("#admin-list .admin-round");
  all.forEach(function (el) {
    var ok = (!admFilter.rival || el.getAttribute("data-rival") === admFilter.rival) &&
      (!admFilter.round || el.getAttribute("data-r") === String(admFilter.round)) &&
      (!admFilter.from || el.getAttribute("data-date") >= admFilter.from) &&
      (!admFilter.to || el.getAttribute("data-date") <= admFilter.to);
    el.hidden = !ok; if (ok) shown++;
  });
  var c = document.getElementById("flt-count");
  if (c) c.textContent = shown ? t("flt.count", { n: shown, total: all.length }) : t("flt.none");
}
function renderSyncStatus() {
  var box = document.getElementById("standings-edit");
  var sy = state.sync || {};
  var bad = sy.error && (!sy.last_ok || Date.now() - Date.parse(sy.last_ok) > 36 * 3600e3);
  box.innerHTML = '<div class="admin-head"><h3>' + esc(t("knltb.title")) + '</h3><span class="hint">' + esc(t("knltb.auto")) + '</span></div>' +
    '<p style="margin:0">' + (sy.last_ok ? esc(t("knltb.synced", { when: fmtStamp(sy.last_ok) })) : esc(t("knltb.never"))) + '</p>' +
    (bad ? '<p class="status bad" style="margin:6px 0 0">' + esc(t("knltb.err")) + '</p>' : '') +
    '<div class="form-actions"><a class="btn small" href="https://mijnknltb.toernooi.nl/league/29119B50-5DBF-428B-A636-B16B52242F5C/draw/361" target="_blank" rel="noopener">' + esc(t("std.knltb")) + '</a></div>';
}
var avEditOpen = {};
function availEditHtml(m) {
  return '<details class="av-edit"' + (avEditOpen[m.r] ? " open" : "") + '><summary>' + esc(t("adm.avEdit")) + '</summary>' +
    '<p class="hint" style="margin:8px 0 10px">' + esc(t("adm.avEditHint")) + '</p>' +
    sortedPlayers().map(function (x) {
      var a = availOf(x.id, m.r) || {};
      return '<div class="av-staff"><span class="av-name">' + esc(fullName(x.p)) + '</span><div class="av-btns" role="group" aria-label="' + esc(fullName(x.p)) + '">' +
        ["yes", "maybe", "no"].map(function (v) {
          return '<button type="button" class="av-btn av-' + v + '" data-sav="' + esc(x.id) + '" data-v="' + v + '" aria-pressed="' + (a.status === v) + '">' + esc(t("avs." + v)) + '</button>';
        }).join("") + '</div></div>';
    }).join("") + '<span class="status" role="status" aria-live="polite"></span></details>';
}
function wireAvailEdit(m, el) {
  var box = el.querySelector(".av-edit");
  if (!box) return;
  box.addEventListener("toggle", function () { avEditOpen[m.r] = box.open; });
  box.querySelectorAll("[data-sav]").forEach(function (b) {
    b.addEventListener("click", function () {
      var uid = b.getAttribute("data-sav"), st = box.querySelector(".status");
      var group = box.querySelectorAll('[data-sav="' + uid + '"]');
      group.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      saveAvail(m.r, { status: b.getAttribute("data-v") }, uid, st).then(function (ok) {
        if (!ok) { var a = availOf(uid, m.r) || {}; group.forEach(function (x) { x.setAttribute("aria-pressed", String(a.status === x.getAttribute("data-v"))); }); return; }
        // Solo se refresca el resumen: así no se pierde una alineación a medio editar
        var sum = el.querySelector(".avs"); if (sum) sum.outerHTML = availSummaryHtml(m);
      });
    });
  });
}
function availSummaryHtml(m) {
  var lists = { yes: [], maybe: [], no: [], none: [] };
  sortedPlayers().forEach(function (x) { var a = availOf(x.id, m.r); lists[a && a.status ? a.status : "none"].push(fullName(x.p)); });
  var row = function (k) { return '<div class="avs-row"><span class="avs-k avs-' + k + '">' + esc(t("avg." + k)) + ' · ' + lists[k].length + '</span><span>' + (lists[k].length ? esc(lists[k].join(", ")) : "—") + '</span></div>'; };
  var extra = "";
  if (m.home !== US) {
    var c = carsOf(m.r);
    var dr = c.drivers.map(function (a) { return fullName(state.players[a.user_id]) + " (" + a.seats + " " + t("car.seatsShort") + (a.from_place ? ", " + a.from_place : "") + ")"; });
    var nd = c.needs.map(function (a) { return fullName(state.players[a.user_id]) + (a.from_place ? " (" + a.from_place + ")" : ""); });
    extra = '<div class="avs-row"><span class="avs-k">' + esc(t("car.drivers")) + ' · ' + dr.length + '</span><span>' + (dr.length ? esc(dr.join(", ")) : "—") + '</span></div>' +
      '<div class="avs-row"><span class="avs-k">' + esc(t("car.needsList")) + ' · ' + nd.length + '</span><span>' + (nd.length ? esc(nd.join(", ")) : "—") + '</span></div>';
  }
  var noAcc = rosterWithoutAccount().map(function (k) { return k.name; });
  var noAccRow = noAcc.length ? '<div class="avs-row"><span class="avs-k">' + esc(t("adm.noAccount")) + ' · ' + noAcc.length + '</span><span>' + esc(noAcc.join(", ")) + '</span></div>' : '';
  return '<div class="avs">' + row("yes") + row("maybe") + row("no") + row("none") + noAccRow + extra + '</div>';
}
function saveRound(r, el) {
  var pairs = readPairs(r, el);
  var st = el.querySelector(".status");
  if (lineupError(pairs)) { st.textContent = t("adm.dup"); st.className = "status bad"; return; }
  // Los resultados no se tocan aquí: llegan solos desde KNLTB
  var prev0 = roundDoc(r) || {};
  var body = { pairs: pairs, results: prev0.results || [], us: prev0.us, them: prev0.them, knltb: prev0.knltb || null, updatedAt: new Date().toISOString() };
  var meetTime = el.querySelector("#a" + r + "-mt").value || null, meetPlace = el.querySelector("#a" + r + "-mp").value.trim().slice(0, 80) || null;
  body.meetTime = meetTime || ""; body.meetPlace = meetPlace || "";
  var btn = el.querySelector("[data-save]"); btn.disabled = true; st.textContent = t("f.saving"); st.className = "status";
  // Si otra capitana ha guardado esta jornada desde que la abriste, no se pisa su trabajo: se avisa y se ofrece recargar
  var prev = roundDoc(r), row = { pairs: pairs, meet_time: meetTime, meet_place: meetPlace };
  var req = (prev && prev.updatedAt)
    ? state.sb.from("rounds").update(row).eq("r", r).eq("updated_at", prev.updatedAt).select("updated_at,updated_by")
    : state.sb.from("rounds").insert(Object.assign({ r: r }, row)).select("updated_at,updated_by");
  req.then(function (res) {
    var conflict = (res.error && res.error.code === "23505") || (!res.error && (!res.data || !res.data.length));
    if (conflict) return showConflict(r, el, btn);
    if (res.error) throw res.error;
    body.updatedAt = res.data[0].updated_at; body.updatedBy = res.data[0].updated_by;
    adminDirty[r] = false; state.rounds["r" + r] = body; btn.disabled = false;
    renderAll(); var again = document.querySelector('.admin-round[data-r="' + r + '"] .status'); if (again) again.textContent = t("adm.saved");
  }).catch(function () { btn.disabled = false; st.textContent = t("f.errSave"); st.className = "status bad"; });
}
function ackLineHtml(r, pr) {
  var ids = (pr || []).filter(function (id) { return id && state.players[id]; });
  if (!ids.length) return "";
  return '<span class="ack-line">' + ids.map(function (id) {
    var ok = ackValid(id, r);
    return '<span class="ack' + (ok ? " ok" : "") + '" title="' + esc(ok ? t("ack.seen") : t("ack.notSeen")) + '">' + (ok ? "✓ " : "○ ") + esc(state.players[id].firstName) + '</span>';
  }).join("") + '</span>';
}
function notifyLineup(r, el, btn) {
  var st = el.querySelector(".status");
  if (adminDirty[r]) { st.textContent = t("push.saveFirst"); st.className = "status bad"; return; }
  btn.disabled = true; st.textContent = t("push.working"); st.className = "status";
  state.sb.functions.invoke("notify", { body: { action: "lineup", r: r } }).then(function (res) {
    btn.disabled = false;
    if (res.error) throw res.error;
    var n = res.data.sent || 0;
    st.textContent = n ? t("push.lineupSent", { n: n }) : t("push.lineupNone"); st.className = "status";
  }).catch(function () { btn.disabled = false; st.textContent = t("push.err"); st.className = "status bad"; });
}
function showConflict(r, el, btn) {
  return state.sb.from("rounds").select("updated_at,updated_by").eq("r", r).maybeSingle().then(function (res) {
    var d = (res && res.data) || {}, who = state.players[d.updated_by] ? state.players[d.updated_by].firstName : t("conf.someone");
    var mins = d.updated_at ? Math.max(0, Math.round((Date.now() - new Date(d.updated_at).getTime()) / 60000)) : 0;
    var st = el.querySelector(".status"); btn.disabled = false;
    st.className = "status bad";
    st.innerHTML = esc(t("conf.msg", { who: who, n: mins })) + ' <button type="button" class="btn small" data-reload>' + esc(t("conf.reload")) + '</button>';
    st.querySelector("[data-reload]").addEventListener("click", function () { adminDirty[r] = false; adminOpen[r] = true; loadData(); });
  });
}

/* ───────────── Render general ───────────── */
/* Menú de la cuenta */
function closeAccMenu() {
  var m = document.getElementById("acc-menu"); if (!m || m.hidden) return;
  m.hidden = true; document.getElementById("nav-profile").setAttribute("aria-expanded", "false");
}
(function () {
  var btn = document.getElementById("nav-profile"), menu = document.getElementById("acc-menu");
  btn.addEventListener("click", function (ev) {
    ev.stopPropagation();
    var open = menu.hidden;
    menu.hidden = !open; btn.setAttribute("aria-expanded", String(open));
    if (open) { var first = menu.querySelector("a:not([hidden]), button:not([hidden])"); if (first) first.focus(); }
  });
  document.addEventListener("click", function (ev) { if (!menu.hidden && !menu.contains(ev.target)) closeAccMenu(); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !menu.hidden) { closeAccMenu(); btn.focus(); } });
  menu.addEventListener("click", function (ev) {
    var a = ev.target.closest("a"); if (!a) return;
    closeAccMenu();
    // Si ya estás en esa dirección, vuelve a colocarte en su sitio
    if (a.getAttribute("href") === location.hash) { ev.preventDefault(); window.dispatchEvent(new HashChangeEvent("hashchange")); }
  });
  document.getElementById("theme-btn").addEventListener("click", function () {
    var light = document.documentElement.getAttribute("data-theme") !== "light";
    if (light) document.documentElement.setAttribute("data-theme", "light"); else document.documentElement.removeAttribute("data-theme");
    var mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.content = light ? "#ffffff" : "#0a0a0a";
    try { localStorage.setItem("xnrgy-theme", light ? "light" : "dark"); } catch (e) {}
  });
  document.getElementById("menu-logout").addEventListener("click", function () { closeAccMenu(); if (state.sb) signOutAll(); location.hash = "#perfil"; });
})();
var PROFILE_HASH = { "#perfil": null, "#mis-partidos": "partidos", "#mi-disponibilidad": "disp", "#avisos": "datos" };
function applyViewName() {
  var h = location.hash;
  return PROFILE_HASH.hasOwnProperty(h) ? "profile" : h === "#privacidad" ? "privacy" : (h === "#alineaciones" && canManage()) ? "lineups" : "home";
}
function applyView() {
  var view = applyViewName();
  document.querySelectorAll("[data-view]").forEach(function (el) { el.hidden = el.getAttribute("data-view") !== view; });
  document.getElementById("nav-profile").setAttribute("aria-current", view === "home" ? "false" : "page");
  document.getElementById("menu-lineups").hidden = !canManage();
  document.getElementById("menu-logout").hidden = !state.uid;
  document.getElementById("plan-btn").hidden = !canManage();
  return view;
}
/* Llevar a un sitio concreto de la web (y resaltarlo un momento) */
var PROFILE_ANCHOR = { "#avisos": "avisos", "#mi-disponibilidad": "mi-disponibilidad" };
function scrollToAnchor(id) {
  var el = document.getElementById(id) || (id === "push-on" && document.getElementById("avisos"));
  if (!el) return false;
  // Lo alto (p. ej. toda la disponibilidad) se ve desde arriba; lo pequeño, centrado
  el.scrollIntoView({ behavior: "smooth", block: el.offsetHeight > window.innerHeight * 0.6 ? "start" : "center" });
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  setTimeout(function () { el.classList.remove("flash"); }, 1800);
  return true;
}
function goTo(hash, anchor) {
  if (location.hash === hash) {
    if (PROFILE_HASH[hash]) state.profTab = PROFILE_HASH[hash];
    applyView(); renderMe(); renderTabbar();
    setTimeout(function () { scrollToAnchor(anchor); }, 30);
  } else { state.pendingAnchor = anchor; location.hash = hash; }
}
window.addEventListener("hashchange", function () {
  closeAccMenu();
  if (PROFILE_HASH[location.hash]) { state.profTab = PROFILE_HASH[location.hash]; renderMe(); }
  var view = applyView(); renderAdmin(); renderMeHome(); renderTabbar();
  var anchor = state.pendingAnchor || PROFILE_ANCHOR[location.hash]; state.pendingAnchor = null;
  if (anchor) { window.scrollTo(0, 0); setTimeout(function () { scrollToAnchor(anchor); }, 30); }
  else if (view === "profile") window.scrollTo(0, 0);
  else if (view !== "home") window.scrollTo(0, 0);
  else if (location.hash && location.hash !== "#inicio") { var el = document.querySelector(location.hash); if (el) el.scrollIntoView(); }
  else window.scrollTo(0, 0);
});
function renderAll() {
  paintStatic(); applyView(); renderPrivacy(); renderNext(); renderRounds(); renderStandings(); renderPlayers(); renderStats(); renderMe(); renderAdmin(); renderMeHome(); renderTabbar();
}
document.querySelectorAll(".langs button").forEach(function (b) {
  b.addEventListener("click", function () {
    lang = b.getAttribute("data-lang");
    try { localStorage.setItem("xnrgy-lang", lang); } catch (e) {}
    syncEmailLang();
    if (state.pushOn) refreshPushState();
    formMounted = false; renderAll();
  });
});

/* ───────────── Conexión a los datos compartidos ───────────── */
function loadRegions() {
  var a = fetch("regions.json").then(function (r) { return r.json(); }).then(function (j) { state.regions = j; }).catch(function () { state.regions = null; });
  var b = fetch("flags-index.json").then(function (r) { return r.json(); }).then(function (j) { var o = {}; j.forEach(function (k) { o[k] = 1; }); state.flags = o; }).catch(function () { state.flags = null; });
  return Promise.all([a, b]);
}
/* Columnas de Supabase (snake_case) <-> objetos de la página */
function fromRow(r) {
  return { firstName: r.first_name, lastName: r.last_name, side: r.side, hand: r.hand,
    country: r.country, region: r.region, regionName: r.region_name,
    country2: r.country2 || null, region2: r.region2 || null, region2Name: r.region2_name || null, photo: null, photoPath: r.photo_path || null, birthday: r.birthday || "", updatedAt: r.updated_at };
}
function toRow(v) {
  return { id: state.uid, first_name: v.firstName, last_name: v.lastName, side: v.side || null, hand: v.hand || null,
    country: v.country || null, region: v.region || null, region_name: v.regionName || null,
    country2: v.country2 || null, region2: v.region2 || null, region2_name: v.region2Name || null, photo: null, photo_path: v.photoPath || null, birthday: v.birthday || null, updated_at: v.updatedAt };
}
// Teléfono, email y KNLTB van aparte: solo los leen ella misma, la dueña y las capitanas
function toContact(v) { return { id: state.uid, phone: v.phone || null, email: v.email || null, knltb: v.knltb || null, updated_at: v.updatedAt }; }
var loading = null;
function loadData() {
  if (loading) return loading;
  var sb = state.sb;
  var q = {
    rounds: sb.from("rounds").select("*"),
    fixtures: sb.from("fixtures").select("*").order("r"),
    standings: sb.from("standings").select("*"),
    sync: sb.from("knltb_sync").select("last_run,last_ok,error").eq("id", 1).maybeSingle()
  };
  if (state.uid) {
    q.players = sb.from("players").select("id,first_name,last_name,side,hand,country,region,region_name,country2,region2,region2_name,photo_path,birthday,updated_at");
    q.roles = sb.from("team_roles").select("*");
    q.requests = sb.from("join_requests").select("*").order("created_at");
    q.contacts = sb.from("player_contacts").select("*");
    q.rivals = sb.from("rival_players").select("team,name,rating").order("name");
    q.avail = sb.from("availability").select("*");
    q.caltoken = sb.from("calendar_tokens").select("token");
    q.acks = sb.from("lineup_ack").select("r,user_id,seen_at");
    q.prefs = sb.from("notification_prefs").select("lineup,reminder,requests,avail");
  }
  var keys = Object.keys(q);
  loading = Promise.all(keys.map(function (k) { return q[k]; })).then(function (arr) {
    loading = null;
    var res = {}; keys.forEach(function (k, i) { res[k] = arr[i]; });
    function rows(k) { return (res[k] && !res[k].error && res[k].data) || []; }
    if (res.rounds.error) throw res.rounds.error;
    var rounds = {}; rows("rounds").forEach(function (row) { rounds["r" + row.r] = { pairs: row.pairs, results: row.results, us: row.us, them: row.them, meetTime: row.meet_time || "", meetPlace: row.meet_place || "", knltb: row.knltb || null, updatedAt: row.updated_at || null, updatedBy: row.updated_by || null }; });
    state.rounds = rounds;
    if (res.fixtures && !res.fixtures.error) { state.fixtureRows = res.fixtures.data || []; applyFixtures(state.fixtureRows, true); }
    state.standings = rows("standings");
    state.sync = (res.sync && !res.sync.error && res.sync.data) || null;
    if (state.uid) {
      if (res.players.error || res.roles.error) throw (res.players.error || res.roles.error);
      var roles = rows("roles");
      state.roles = {}; roles.forEach(function (x) { state.roles[x.user_id] = x.role; });
      var players = {}; rows("players").forEach(function (row) { if (state.roles[row.id]) players[row.id] = fromRow(row); });
      state.rivals = {}; rows("rivals").forEach(function (x) { (state.rivals[x.team] = state.rivals[x.team] || []).push(x); });
      rows("contacts").forEach(function (c) { if (players[c.id]) { players[c.id].phone = c.phone; players[c.id].email = c.email; players[c.id].knltb = c.knltb; } });
      state.players = players;
      linkExtPairs();
      state.avail = {}; rows("avail").forEach(function (x) { state.avail[x.user_id + ":" + x.r] = x; });
      state.calToken = (rows("caltoken")[0] || {}).token || null;
      state.acks = {}; rows("acks").forEach(function (x) { state.acks[x.user_id + ":" + x.r] = x.seen_at; });
      state.prefs = rows("prefs")[0] || { lineup: true, reminder: true, requests: true, avail: true };
      var reqRows = rows("requests");
      state.requests = reqRows.filter(function (x) { return x.user_id !== state.uid && !state.roles[x.user_id]; });
      state.myRequest = reqRows.filter(function (x) { return x.user_id === state.uid; })[0] || null;
      state.isOwner = state.roles[state.uid] === "owner";
      state.managers = roles.filter(function (x) { return STAFF.indexOf(x.role) >= 0; }).map(function (x) { return x.user_id; });
      var signing = signPhotos(players);
      signing.then(function (fetched) { if (fetched && state.players === players) renderAll(); if (state.players === players) migrateMyPhoto(); });
      if (!state.roles[state.uid]) {
        state.phase = "pending";
        if (!state.myRequest && !state.autoRequested) { state.autoRequested = true; sendJoinRequest().then(loadData).catch(function () {}); }
      } else state.phase = "ready";
    } else {
      state.players = {}; state.roles = {}; state.requests = []; state.myRequest = null; state.isOwner = false; state.managers = []; state.phase = "noaccess"; state.autoRequested = false; state.avail = {}; state.calToken = null; state.acks = {};
    }
    renderAll();
    if (state.phase === "ready" && state.pushFor !== state.uid) { state.pushFor = state.uid; refreshPushState(); }
    if (state.phase === "ready" && state.bootAnchor) { var ba = state.bootAnchor; state.bootAnchor = null; setTimeout(function () { scrollToAnchor(ba); }, 60); }
  }).catch(function () {
    loading = null;
    if (state.phase === "loading") state.phase = state.uid ? "slow" : "noaccess";
    renderAll();
  });
  return loading;
}
function setSession(session) {
  var uid = session && session.user ? session.user.id : null;
  var changed = uid !== state.uid;
  state.uid = uid; state.email = session && session.user ? (session.user.email || "") : "";
  state.meta = session && session.user ? (session.user.user_metadata || {}) : {};
  if (uid) authTab = "login"; // al cerrar sesión se vuelve a ver "Entrar", no "Crear cuenta"
  if (!uid) { state.editing = false; state.needPassword = false; formMounted = false; }
  if (changed) { formMounted = false; loadData(); }
  syncEmailLang();
}
// Los emails de la cuenta (confirmar, contraseña) salen en el idioma guardado en la cuenta
function syncEmailLang() {
  if (!state.uid || !state.sb || (state.meta && state.meta.lang === lang) || state.langSyncing === lang) return;
  state.langSyncing = lang;
  state.sb.auth.updateUser({ data: { lang: lang } }).then(function (res) {
    if (!res.error && res.data && res.data.user) state.meta = res.data.user.user_metadata || state.meta;
    state.langSyncing = null;
  }).catch(function () { state.langSyncing = null; });
}
var APP_VERSION = "2026-12-12-01";
function checkVersion() {
  fetch("version.txt?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (v) {
    v = (v || "").trim();
    if (!v || v === APP_VERSION) return;
    var key = "xnrgy-reloaded-" + v;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch (e) { return; }
    location.reload();
  }).catch(function () {});
}
function boot() {
  checkVersion();
  if (PROFILE_HASH[location.hash]) state.profTab = PROFILE_HASH[location.hash];
  state.bootAnchor = PROFILE_ANCHOR[location.hash] || null;
  document.getElementById("skip-link").addEventListener("click", function (e) { e.preventDefault(); var m = document.getElementById("main"); m.focus(); m.scrollIntoView(); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); state.installEvt = e; renderMe(); });
  window.addEventListener("appinstalled", function () { state.installEvt = null; renderMe(); });
  // Enlace de invitación o de recuperación: pedir la contraseña nueva al entrar
  var h = location.hash || "", q = location.search || "";
  if (/type=(invite|recovery)/.test(h + q)) { state.needPassword = true; }
  renderAll();
  loadRegions().then(function () { formMounted = false; renderAll(); });
  var cfg = window.XNRGY_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseKey || !window.supabase) { state.phase = "nocfg"; renderAll(); return; }
  state.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" } });
  var slowTimer = setTimeout(function () { if (state.phase === "loading") { state.phase = "slow"; renderMe(); } }, 10000);
  state.sb.auth.onAuthStateChange(function (event, session) {
    clearTimeout(slowTimer);
    if (event === "PASSWORD_RECOVERY") state.needPassword = true;
    if (state.needPassword && session && /access_token|type=/.test(location.hash)) {
      history.replaceState(null, "", location.pathname + "#perfil");
      applyView();
    }
    setSession(session);
    if (event === "SIGNED_OUT") { state.phase = "noaccess"; loadData(); }
  });
  state.sb.auth.getSession().then(function (res) {
    clearTimeout(slowTimer);
    var session = res && res.data ? res.data.session : null;
    if (!session) { state.uid = null; loadData(); } else setSession(session);
  });
  try { if (!sessionStorage.getItem("xnrgy-visit")) { sessionStorage.setItem("xnrgy-visit", "1"); state.sb.rpc("touch_visit").then(function () {}, function () {}); } } catch (e) {}
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && state.sb) loadData(); });
}
boot();
