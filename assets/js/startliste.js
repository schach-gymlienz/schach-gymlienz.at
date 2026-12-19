/* Startrangliste Weihnachtsturnier: Daten aus data/startliste-weihnachtsturnier-2026.json
   (erzeugt aus der Swiss-Manager-Datei mit werkzeuge/startliste_homepage.py).
   Zeigt Anzahl je Schule und Kategorie, Suchfeld (Name oder Schule) und die Liste nach Startnummer. */
(function () {
  "use strict";
  var box = document.getElementById("startliste");
  if (!box) return;
  var quelle = box.getAttribute("data-quelle");

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function zaehlen(liste, feld) {
    var z = {};
    liste.forEach(function (s) { z[s[feld]] = (z[s[feld]] || 0) + 1; });
    return z;
  }

  function normal(t) {
    return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
  }

  fetch(quelle, { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      var alle = d.spieler;                                   // mit Abgemeldeten (Startnummern bleiben gleich)
      var liste = alle.filter(function (s) { return !s.ab; });
      document.getElementById("startliste-zahl").textContent = liste.length;
      document.getElementById("startliste-stand").textContent = d.stand;

      // Balkenlisten: Schulen nach Anzahl (kleine Schulen in einer Zeile „weitere“), Kategorien in fester Reihenfolge
      var schulen = zaehlen(liste, "s"), kats = zaehlen(liste, "k");
      function groesste(z) { return Math.max.apply(null, Object.keys(z).map(function (k) { return z[k]; })); }
      function balken(ul, name, n, max) {
        var li = el("li");
        li.appendChild(el("span", "bl-name", name));
        var bahn = el("span", "bl-bahn");
        var b = el("span", "bl-balken");
        b.style.width = Math.max(2, Math.round(n / max * 100)) + "%";
        bahn.appendChild(b);
        li.appendChild(bahn);
        li.appendChild(el("b", "bl-zahl", n));
        ul.appendChild(li);
      }
      var ks = document.getElementById("startliste-schulen");
      var sortiert = Object.keys(schulen).sort(function (a, b) { return schulen[b] - schulen[a] || a.localeCompare(b, "de"); });
      var gross = sortiert.filter(function (s) { return schulen[s] >= 3; });
      var klein = sortiert.filter(function (s) { return schulen[s] < 3; });
      var maxS = groesste(schulen), maxK = groesste(kats);
      gross.forEach(function (s) { balken(ks, s, schulen[s], maxS); });
      if (klein.length) {
        var summe = klein.reduce(function (a, s) { return a + schulen[s]; }, 0);
        balken(ks, klein.length + " weitere Schulen", summe, maxS);
        var p = el("p", "bl-weitere muted small");
        klein.forEach(function (s, i) {
          if (i) p.appendChild(document.createTextNode(" · "));
          p.appendChild(el("span", "ganz", s + " (" + schulen[s] + ")"));
        });
        ks.parentNode.appendChild(p);
      }
      var kk = document.getElementById("startliste-kategorien");
      d.kategorien.forEach(function (k) { if (kats[k]) balken(kk, k, kats[k], maxK); });
      var damen = liste.filter(function (s) { return s.w; }).length;   // eigene Wertung quer über alle Kategorien
      if (damen) {
        var li0 = el("li", "bl-trenn"); kk.appendChild(li0);
        balken(kk, "Beste Dame", damen, maxK);
      }

      // Tabelle
      var tbody = document.getElementById("startliste-zeilen");
      var zeilen = alle.map(function (s) {
        var tr = el("tr", s.ab ? "abgemeldet" : "");
        tr.appendChild(el("td", "num", s.nr));
        var name = el("td", "name");
        name.appendChild(el(s.ab ? "s" : "span", "", s.n));
        if (s.ab) name.appendChild(el("span", "ab-marke", "abgemeldet"));
        tr.appendChild(name);
        tr.appendChild(el("td", "", s.s));
        tr.appendChild(el("td", "", s.k));
        tbody.appendChild(tr);
        return { tr: tr, such: normal(s.n + " " + s.s) };
      });

      var feld = document.getElementById("startliste-suche");
      var info = document.getElementById("startliste-treffer");
      feld.addEventListener("input", function () {
        var q = normal(feld.value.trim());
        var n = 0;
        zeilen.forEach(function (z) {
          var ja = !q || z.such.indexOf(q) !== -1;
          z.tr.hidden = !ja;
          if (ja) n++;
        });
        info.textContent = q ? (n === 1 ? "1 Treffer" : n + " Treffer") : "";
      });
    })
    .catch(function () {
      box.querySelector(".table-box").replaceWith(el("p", "notice", "Die Startrangliste konnte gerade nicht geladen werden."));
    });
})();
