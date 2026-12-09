/* ============================================================
   Patna GIS Map — live OpenStreetMap data via Overpass API
   Layers: roads, malls, apartments, open lands, amenities, shops
   ============================================================ */
(function () {
  "use strict";
  const cfg = window.PATNA_CONFIG;
  const [CLAT, CLON] = cfg.center;
  const R = cfg.radiusMeters;
  document.getElementById("loading").classList.add("hidden"); // live data loads in background; no blocking spinner

  /* ---------- map ---------- */
  const map = L.map("map", { zoomControl: true }).setView(cfg.center, cfg.defaultZoom);
  window.PATNA_MAP = map; // exposed for the Find-a-Flat tab (js/findflat.js)

  const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  const cartoDark = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    maxZoom: 20,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
  });

  const baseLayers = { "OpenStreetMap": osm, "Dark": cartoDark };

  // Free base maps — no API key or billing needed for any of these
  const cartoLight = L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
    maxZoom: 20,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
  });
  const esriSat = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 19,
    attribution: 'Imagery &copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics'
  });
  const esriStreet = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, OpenStreetMap contributors'
  });
  const esriTopo = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, OpenStreetMap contributors, GIS user community'
  });
  const openTopo = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
    maxZoom: 17,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | style &copy; <a href="https://opentopomap.org/">OpenTopoMap</a> (CC-BY-SA)'
  });
  baseLayers["Light"] = cartoLight;
  baseLayers["Satellite (Esri, free)"] = esriSat;
  baseLayers["Streets (Esri, free)"] = esriStreet;
  baseLayers["Topo (Esri, free)"] = esriTopo;
  baseLayers["Topo (OpenTopoMap)"] = openTopo;
  window.PATNA_BASELAYERS = baseLayers; // exposed for the Find-a-Flat theme toggle

  /* ---------- radius circle ---------- */
  const radiusCircle = L.circle(cfg.center, {
    radius: R, color: "#38bdf8", weight: 2, dashArray: "8 6",
    fillColor: "#38bdf8", fillOpacity: 0.04
  }).addTo(map).bindTooltip("15 km radius", { sticky: true });

  /* ---------- Patna district boundary (bundled free GeoJSON) ---------- */
  const boundaryLayer = L.layerGroup().addTo(map);
  fetch("data/patna_boundary.geojson")
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(gj => {
      L.geoJSON(gj, { style: { color: "#38bdf8", weight: 2.5, dashArray: "6 4", fill: false } })
        .bindTooltip("Patna district boundary")
        .addTo(boundaryLayer);
    })
    .catch(e => console.warn("boundary load failed:", e));

  /* ---------- feature layers ---------- */
  const LAYERS = {
    roads:      { label: "Roads",            color: "#e2e8f0", group: L.layerGroup().addTo(map) },
    malls:      { label: "Malls",            color: "#f472b6", group: L.layerGroup().addTo(map), icon: "🏬" },
    apartments: { label: "Apartments",       color: "#fb923c", group: L.layerGroup().addTo(map) },
    openland:   { label: "Open / vacant land", color: "#4ade80", group: L.layerGroup().addTo(map) },
    amenities:  { label: "Hospitals & schools", color: "#60a5fa", group: L.layerGroup().addTo(map) },
    shops:      { label: "Supermarkets",     color: "#c084fc", group: L.layerGroup().addTo(map), icon: "🛒" },
    userlistings: { label: "My listings (sale / rent / lease)", color: "#facc15", group: L.layerGroup().addTo(map) },
    judicial:   { label: "Bihar Judicial Academy (upcoming)", color: "#a78bfa", group: L.layerGroup().addTo(map) },
    sports:     { label: "Dumri Sports City (upcoming)", color: "#f97316", group: L.layerGroup().addTo(map) },
    nfsu:       { label: "NFSU Campus + CFSL (upcoming)", color: "#14b8a6", group: L.layerGroup().addTo(map) },
    township:   { label: "Pataliputra Township core zone", color: "#a855f7", group: L.layerGroup().addTo(map) },
    agrifarms:  { label: "Govt agriculture farms", color: "#22c55e", group: L.layerGroup().addTo(map) },
    logistics:  { label: "Multi-Modal Logistics Park (planned)", color: "#a16207", group: L.layerGroup().addTo(map) },
    earlier:    { label: "Earlier estimates (superseded)", color: "#9ca3af", group: L.layerGroup().addTo(map) },
    resources:  { label: "Nearby resources \u2014 Judicial Academy", color: "#f59e0b", group: L.layerGroup().addTo(map) },
    altloc:     { label: "Alternative location candidates (unverified)", color: "#8b5cf6", group: L.layerGroup().addTo(map) }
,
    wtc:       { label: "World Trade Centre — NBCC (MoU signed)", color: "#0284c7", group: L.layerGroup().addTo(map) },
    metro:     { label: "Patna Metro (Blue Line open)", color: "#dc2626", group: L.layerGroup().addTo(map) },
    bihta:     { label: "Bihta airport (terminal stalled)", color: "#7c3aed", group: L.layerGroup().addTo(map) },
    danbihta:  { label: "Danapur–Bihta elevated road", color: "#ea580c", group: L.layerGroup().addTo(map) },
    nitishsetu: { label: "Nitish Setu bridge (OPEN)", color: "#059669", group: L.layerGroup().addTo(map) },
    pmch:      { label: "PMCH redevelopment", color: "#db2777", group: L.layerGroup().addTo(map) },
    gangapath: { label: "JP Ganga Path (Marine Drive)", color: "#0891b2", group: L.layerGroup().addTo(map) },
    airport:   { label: "JPN Airport — new terminal (open)", color: "#65a30d", group: L.layerGroup().addTo(map) },
    sonepur:   { label: "Sonepur airport (approved)", color: "#9333ea", group: L.layerGroup().addTo(map) },
    iitpark:   { label: "IIT Patna Research Park (approved)", color: "#4f46e5", group: L.layerGroup().addTo(map) },
    ringroad:  { label: "Patna Ring Road bridge", color: "#64748b", group: L.layerGroup().addTo(map) },
    expressway: { label: "Expressways & major roads", color: "#c026d3", group: L.layerGroup().addTo(map) },
    smartcity: { label: "Smart City (completed)", color: "#16a34a", group: L.layerGroup().addTo(map) },
    isbt:      { label: "New ISBT (metro-connected)", color: "#e11d48", group: L.layerGroup().addTo(map) },
  };
  const counts = { roads: 0, malls: 0, apartments: 0, openland: 0, amenities: 0, shops: 0, userlistings: 0, judicial: 0, sports: 0, nfsu: 0, township: 0, agrifarms: 0, logistics: 0, earlier: 0, resources: 0, altloc: 0, wtc: 0, metro: 0, bihta: 0, danbihta: 0, nitishsetu: 0, pmch: 0, gangapath: 0, airport: 0, sonepur: 0, iitpark: 0, ringroad: 0, expressway: 0, smartcity: 0, isbt: 0 };
  let roadKm = 0;

  /* ---------- Bihar Judicial Academy (upcoming) — predicted campus area ---------- */
  // Core: 38.77 acres = 156,896.7 sq m -> 396.1 m square, centred on the
  // Pothahi Subdivisional Agricultural Farm pin (25.444500, 85.084580).
  // REVISED 26 Sep 2026 — railway reality check: OSM shows the Patna–Gaya
  // railway line running NNE right through the old square (line lon ~85.0841
  // at lat 25.4445). The square was SHIFTED WEST so it no longer crosses the
  // line: new centre (25.444500, 85.080741), same 396.1 m square (lat
  // +/-0.001779 deg, lon +/-0.001971 deg). East edge now clears the line by
  // ~70–210 m. Square corners remain PREDICTED (placeholder); exact legal
  // boundary needs Bihar Bhumi khasra records.
  // VERDICT 26 Sep 2026 (HIGH confidence): the academy's 38.77 acres IS the
  // Subdivisional Agril. Farm, Pothahi (40 acres, ATMA Patna SREP). Acreage gap
  // 1.23 ac = khasra-survey precision (cabinet, 2 decimals) vs rounded farm
  // records; dual-mauja (Dharahara & Pothahi) fits a farm straddling the mauja
  // boundary ("Pothahi (Dharahara area)" - Jagran). Legal certainty needs
  // khasra numbers from Bihar Bhumi.
  // REFINED 26 Sep 2026 from press reports: bhoomi pujan (3 Jan 2026, CJI Justice
  // Surya Kant) was held at Pothahi village, Punpun block — reported as
  // "Pothahi (Dharahara area)". Eyewitness videos (social media) show the site
  // next to a highway ~15-16 km south of Patna, but no source gives plot corners.
  // PROBABLE ZONE 26 Sep 2026: per Nitesh ("if not confident, expand the area") —
  // a 2x-area confidence buffer (313,824 sq m -> 560.2 m square, lat +/-0.002516
  // deg, lon +/-0.002787 deg) around the core.
  // SITE IDENTIFIED (HIGH confidence) as the Pothahi agri farm from acquisition
  // records; plot CORNERS remain predicted (square placeholder). Exact legal
  // boundary needs khasra records from Bihar Bhumi.
  const JUDICIAL_CORNERS = [
    [25.442721, 85.078770],
    [25.442721, 85.082712],
    [25.446279, 85.082712],
    [25.446279, 85.078770]
  ];
  const JUDICIAL_ZONE_CORNERS = [
    [25.441984, 85.077954],
    [25.441984, 85.083528],
    [25.447016, 85.083528],
    [25.447016, 85.077954]
  ];
  const JUDICIAL_COLORS = [
    { name: "Blue",   hex: "#2563eb" },
    { name: "Violet", hex: "#a78bfa" },
    { name: "Green",  hex: "#22c55e" },
    { name: "Orange", hex: "#f97316" }
  ];
  let judicialColor = "#2563eb"; // default BLUE (Nitesh's choice)
  try {
    const saved = localStorage.getItem("judicialColor");
    if (saved && JUDICIAL_COLORS.some(c => c.hex === saved)) judicialColor = saved;
  } catch (e) { /* storage unavailable */ }
  LAYERS.judicial.color = judicialColor;
  const JUDICIAL_POPUP =
    "<b>⚖️ Bihar Judicial Academy (upcoming)</b><br>" +
    "📐 <b>38.77 acres</b> · 📍 Pothahi agri farm, Punpun block<br>" +
    "✅ <b>Site identified (HIGH confidence):</b> the Subdivisional Agricultural Farm, Pothahi (40 acres) — 38.77 vs 40 is khasra-survey precision vs rounded farm records; the Dharahara &amp; Pothahi dual-mauja naming fits a farm straddling the mauja boundary.<br>" +
    "🗓️ Sep 2025 cabinet transfer → 3 Jan 2026 bhoomi pujan (CJI Surya Kant) → May 2026 design tender.<br>" +
    "🏗️ Planned: academic blocks, training centre, smart classrooms, digital library, residential complex.<br>" +
    "🚂 <b>Boundary note:</b> the <b>Patna–Gaya railway line</b> runs NNE just east of this zone (OSM), so this predicted square was shifted west of the line to respect it — no boundary may cross the railway.<br>" +
    "⚠️ <i>Square corners remain predicted — exact boundary needs Bihar Bhumi khasra records.</i><br>" +
"📜 <b>Check the land records yourself:</b> exact plot corners live on <b>biharbhumi.bihar.gov.in</b> — open it in your own browser → Jamabandi/Khasra → Patna → Punpun block → mauja <b>Pothahi</b> (also check <b>Dharahara</b>), and look for the ~38.77-acre Agriculture Department plot transferred to the Law Department (Sep 2025 cabinet). The portal asks for a security code, so only you can run this lookup.<br>" +
    'Sources: <a target="_blank" rel="noopener" href="https://timesofindia.indiatimes.com/city/patna/cabinet-nod-to-rs-574-crore-for-land-acquisition-in-punpun-to-build-sports-stadium/articleshow/123658314.cms">TOI</a> · ' +
    '<a target="_blank" rel="noopener" href="https://www.jagran.com/bihar/patna-city-cji-suryakant-to-lay-foundation-for-rs-302-cr-projects-in-patna-high-court-40094047.html">Jagran</a> · ' +
    '<a target="_blank" rel="noopener" href="https://www.livehindustan.com/bihar/patna/story-cji-suryakant-visits-patna-inauguration-of-judicial-projects-and-e-acr-platform-201767273074432.html">Hindustan</a>';

  // Static project layers — re-rendered after every Reload so they never vanish.
  let judicialCorePoly = null, judicialZonePoly = null;
  const projectRefs = { farms: [] };
  function renderProjectLayers() {
    // Self-contained: clear our 7 project groups first so re-runs never duplicate.
    ["judicial", "sports", "nfsu", "township", "agrifarms", "logistics", "earlier", "resources", "altloc", "wtc", "metro", "bihta", "danbihta", "nitishsetu", "pmch", "gangapath", "airport", "sonepur", "iitpark", "ringroad", "expressway", "smartcity", "isbt"]
      .forEach(k => { LAYERS[k].group.clearLayers(); counts[k] = 0; });
    projectRefs.farms = [];
    projectRefs.earlier = [];
    projectRefs.resources = [];
    judicialZonePoly = L.polygon(JUDICIAL_ZONE_CORNERS, { color: judicialColor, weight: 1.5, dashArray: "4 6", fillColor: judicialColor, fillOpacity: 0.10 })
      .bindPopup("<b>🔵 Probable area — Bihar Judicial Academy site (expanded, low placement confidence)</b><br>" +
        "📐 <b>2× confidence buffer</b> around the predicted core — where the site could be if the farm analysis is off.<br>" +
        "🚂 The <b>Patna–Gaya railway line</b> passes through the eastern edge of this buffer (OSM) and a secondary road clips its SE corner — the final boundary must stay west of the line.<br>" +
        "⚠️ <i>Corners predicted — exact boundary needs Bihar Bhumi khasra records.</i>")
      .bindTooltip("🔵 Probable area — Bihar Judicial Academy site (expanded, low placement confidence)", { sticky: true })
      .addTo(LAYERS.judicial.group);
    judicialCorePoly = L.polygon(JUDICIAL_CORNERS, { color: judicialColor, weight: 2.5, dashArray: "7 5", fillColor: judicialColor, fillOpacity: 0.28 })
      .bindPopup(JUDICIAL_POPUP)
      .bindTooltip("⚖️ Bihar Judicial Academy (upcoming, Pothahi agri farm — 38.77 acres)", { sticky: true })
      .addTo(LAYERS.judicial.group);
    window.setJudicialColor = function (hex) {
      judicialColor = hex;
      try { localStorage.setItem("judicialColor", hex); } catch (e) { /* storage unavailable */ }
      LAYERS.judicial.color = hex;
      judicialCorePoly.setStyle({ color: hex, fillColor: hex });
      judicialZonePoly.setStyle({ color: hex, fillColor: hex });
      const dot = document.querySelector('.toggle-row[data-layer="judicial"] .dot');
      if (dot) dot.style.background = hex;
      document.querySelectorAll(".jcolor-swatch").forEach(s => {
        s.style.outline = (s.dataset.hex === hex) ? "2px solid #fff" : "none";
      });
    };
    counts.judicial = 1;
    projectRefs.judicial = judicialCorePoly;

    /* ---------- Govt projects, Punpun belt — additional pinned records (26 Sep 2026) ---------- */
    // Every record below is pinned from news/government documents. All boundaries and
    // positions are PREDICTED/APPROX (village-level anchors) unless noted. Nothing above
    // (Judicial Academy layer) was changed — all records stay on the map side by side.

    // --- Dumri Sports City: 100 acres = 404,685.6 sq m -> 636.1 m square, centred on
    // Dumri village geocode (25.48458, 85.09212; district-level match, approx).
    // Corner offsets: lat +/-0.002857 deg, lon +/-0.003166 deg.
    const SPORTS_CORNERS = [
      [25.481723, 85.088954],
      [25.481723, 85.095286],
      [25.487437, 85.095286],
      [25.487437, 85.088954]
    ];
    const SPORTS_POPUP =
      "<b>\uD83C\uDFDF\uFE0F Dumri Sports City (upcoming)</b><br>" +
      "\uD83D\uDCD0 <b>~100 acres</b> | \uD83D\uDCB0 \u20B9574 crore sanctioned<br>" +
      "\uD83D\uDCCD Near Dumri village, Punpun block, Patna<br>" +
      "\u2022 Sep 2025 \u2014 Bihar cabinet sanctions ~\u20B9574 cr for acquisition of 100 acres near Dumri for a world-class stadium &amp; sports infrastructure.<br>" +
      "\u2022 Jun 2026 \u2014 Sports minister orders fast-track; proposal forwarded to DM &amp; District Land Acquisition Officer, Patna.<br>" +
      "\u2022 <b>Dec 2026 check:</b> no standalone project verified — Sports City is a <b>planned component of Pataliputra Township</b>; master-plan stage only, nothing built.<br>" +
      "\u26A0\uFE0F <i>Location <b>approx</b> (village-level anchor) \u2014 exact plot corners not public.</i><br>" +
      'Sources: <a target="_blank" rel="noopener" href="https://timesofindia.indiatimes.com/city/patna/cabinet-nod-to-rs-574-crore-for-land-acquisition-in-punpun-to-build-sports-stadium/articleshow/123658314.cms">TOI</a> \u00B7 ' +
      '<a target="_blank" rel="noopener" href="https://theprint.in/sport/bihar-govt-asks-officials-to-fast-track-rs-574-crore-dumri-sports-city-project-in-patna/2957003/">ThePrint (PTI)</a>';
    projectRefs.sports = L.polygon(SPORTS_CORNERS, { color: "#f97316", weight: 2.5, dashArray: "7 5", fillColor: "#f97316", fillOpacity: 0.22 })
      .bindPopup(SPORTS_POPUP)
      .bindTooltip("\uD83C\uDFDF\uFE0F Dumri Sports City (upcoming, ~100 acres \u2014 location approx)", { sticky: true })
      .addTo(LAYERS.sports.group);
    counts.sports = 1;

    // --- NFSU off-campus + CFSL: 50 acres = 202,342.8 sq m -> 449.8 m square.
    // REVISED 26 Sep 2026 — infrastructure reality check (OSM): the Patna–Gaya
    // railway line AND NH22 (Patna–Gaya highway) run NNE parallel ~110 m apart
    // through the old square's west (railway lon ~85.09797–85.09904, NH22 lon
    // ~85.09959–85.10025 across its lat range). The square was SHIFTED EAST of
    // BOTH: new centre (25.484580, 85.102982), same 449.8 m square (lat
    // +/-0.002020 deg, lon +/-0.002239 deg). West edge now clears NH22 by
    // ~50–160 m and the railway by ~130–250 m. Placement was always indicative
    // (relative to Sports City) — keep the infra note in the popup.
    // Corner offsets: lat +/-0.002020 deg, lon +/-0.002239 deg.
    const NFSU_CORNERS = [
      [25.482560, 85.100743],
      [25.482560, 85.105221],
      [25.486600, 85.105221],
      [25.486600, 85.100743]
    ];
    const NFSU_POPUP =
      "<b>\uD83D\uDD2C NFSU off-campus + CFSL (upcoming)</b><br>" +
      "\uD83D\uDCD0 <b>~50 acres</b> | \uD83D\uDCB0 \u20B9287.16 crore sanctioned<br>" +
      "\uD83D\uDCCD Dumri, Punpun block, Patna<br>" +
      "\u2022 National Forensic Sciences University off-campus centre + Central Forensic Sciences Laboratory.<br>" +
      "\u2022 Labs: DNA testing, fingerprint analysis, cyber forensics, narcotics &amp; explosives.<br>" +
      "\u2022 Training hub for police personnel, judicial officers &amp; security agencies.<br>" +
      "\u2022 <b>Dec 2026 update:</b> <b>land acquisition stage</b> — Cabinet sanctioned ₹287.16 cr to acquire 50 acres (Apr 2026); acquisition cleared 27 Apr 2026. Not built.<br>" +
      "\uD83D\uDE82 <b>Boundary note:</b> the <b>Patna\u2013Gaya railway line</b> and <b>NH22</b> run NNE parallel just west of this zone (OSM) \u2014 this predicted square was shifted east of both so no boundary crosses them.<br>" +
      "\u26A0\uFE0F <i>Location <b>approx</b>; position relative to Sports City is indicative.</i><br>" +
      'Source: <a target="_blank" rel="noopener" href="https://patnapress.com/bihar-nfsu-cfsl-patna-forensic-lab-project/">Patna Press</a>';
    projectRefs.nfsu = L.polygon(NFSU_CORNERS, { color: "#14b8a6", weight: 2.5, dashArray: "7 5", fillColor: "#14b8a6", fillOpacity: 0.22 })
      .bindPopup(NFSU_POPUP)
      .bindTooltip("\uD83D\uDD2C NFSU Campus + CFSL (upcoming, ~50 acres \u2014 location approx)", { sticky: true })
      .addTo(LAYERS.nfsu.group);
    counts.nfsu = 1;

    // --- Pataliputra Township core zone: 1,010 acres = 4,087,326.8 sq m -> 2,021.7 m
    // square, centred on the core-village cluster centroid (25.4747, 85.0769) derived
    // from Pipra / Sikandarpur / Dumri geocodes. Corner offsets: lat +/-0.009081 deg,
    // lon +/-0.010061 deg.
    const TOWNSHIP_CORNERS = [
      [25.465619, 85.066839],
      [25.465619, 85.086961],
      [25.483781, 85.086961],
      [25.483781, 85.066839]
    ];
    const TOWNSHIP_POPUP =
      "<b>\uD83C\uDFD9\uFE0F Pataliputra Township \u2014 core zone</b><br>" +
      "\uD83D\uDCD0 <b>1,010-acre</b> core across 7 revenue villages: Abdalpur Pipra, Bajidpur, Pipra, Panwar, Nuruddinpur, Dumri, Sikandarpur<br>" +
      "\uD83D\uDCCD Punpun block (~13 km from Patna city)<br>" +
      "\u2022 81,730-acre \u2018special zone\u2019 across 9 blocks (Punpun, Fatuha, Sampatchak, Dhanarua, Masaurhi, Phulwari + 3 more).<br>" +
      "\u2022 <b>Dec 2026 update:</b> land transaction restrictions <b>lifted by Cabinet 28 Oct 2026</b>; master plans — Phase 1 (7 townships) due <b>31 Mar 2027</b>, Phase 2 (4) due <b>30 Jun 2027</b>; World Bank $500M loan approved 6 May 2026. Status: <b>planning / master-plan stage — nothing built</b> as of Nov 2026.<br>" +
      "\u2022 Planned inside: Sports City, Fintech City, logistics hub, <b>judicial academy</b>.<br>" +
      "\u2022 Later draft: core expanded to 3,008 acres / 19 villages in Punpun block.<br>" +
      "\uD83D\uDEE3\uFE0F <b>Boundary note:</b> SH78 (Bihta\u2013Daniyawam\u2013Sarmera Road) and another primary road run E\u2013W through this zone (OSM) \u2014 the drawn square is indicative only, not an official boundary.<br>" +
      "\u26A0\uFE0F <i>Zone boundary <b>indicative</b> \u2014 official village list is exact, the drawn square is not.</i><br>" +
      'Sources: <a target="_blank" rel="noopener" href="https://patnapress.com/bihar-townships-blueprint-11-cities-patna-sports-city-bhagalpur-boost/">Patna Press</a> \u00B7 ' +
      '<a target="_blank" rel="noopener" href="https://patnapress.com/explained-pataliputra-greenfield-satellite-township-development-plan-2047/">Patna Press (plan)</a> \u00B7 ' +
      '<a target="_blank" rel="noopener" href="https://patnapress.com/pataliputra-township-villages-social-impact-assessment-land-acquisition/">Patna Press (SIA)</a>';
    projectRefs.township = L.polygon(TOWNSHIP_CORNERS, { color: "#a855f7", weight: 2, dashArray: "10 6", fillColor: "#a855f7", fillOpacity: 0.08 })
      .bindPopup(TOWNSHIP_POPUP)
      .bindTooltip("\uD83C\uDFD9\uFE0F Pataliputra Township core zone (1,010 ac \u2014 boundary indicative)", { sticky: true })
      .addTo(LAYERS.township.group);
    counts.township = 1;

    // --- Govt agriculture farms (ATMA Patna SREP). Circle markers at approx village/
    // town positions; farm plot corners are not public.
    // Infra audit 26 Sep 2026 (OSM via api.openstreetmap.org; Overpass API was
    // unreachable from this network): Sabajtuna pin sits on SH1; Masaurahi pin is
    // ~80 m west of the Patna-Gaya railway; Fatuha pin clean (railway ~640 m SW);
    // logistics pin is ~20 m from the Neora-Daniwan railway line (line passes SE of the marker). Constraints are
    // noted in each popup.
    const AGRI_FARMS = [
      { name: "Subdivisional Agril. Farm, Pothahi", lat: 25.444500, lon: 85.084580, acres: "40 acres",
        note: "\uD83D\uDD17 Likely the Judicial Academy site: the 38.77-acre academy transfer (agri-dept land, Pothahi/Dharahara maujas) almost certainly IS this 40-acre farm \u2014 kept as a separate pin for the record.<br>\uD83D\uDE82 The Patna\u2013Gaya railway line runs through this pin area (OSM) \u2014 pin is village-level approx; the real farm boundary respects the line." },
      { name: "Sub-Divisional Agril. Farm, Sabajtuna", lat: 25.359700, lon: 85.129700, acres: "40 acres",
        note: "\uD83D\uDCCD Dhanarua block (town approx).<br>\uD83D\uDE82 SH1 runs through this area (OSM) \u2014 the real 40-acre farm boundary must respect it." },
      { name: "Seed Multiplication Farm, Masaurahi", lat: 25.359270, lon: 85.039800, acres: "25 acres",
        note: "\uD83D\uDCCD Masaurhi (town approx).<br>\uD83D\uDE82 The Patna\u2013Gaya railway line passes ~80 m east of this marker (OSM) \u2014 the real 25-acre farm boundary must respect it; NH22 runs ~500 m east." },
      { name: "Seed Multiplication &amp; Production Farm, Fatuha", lat: 25.508150, lon: 85.306900, acres: "25 acres",
        note: "\uD83D\uDCCD Fatuha (town approx).<br>\u2705 Infra check (OSM, 26 Sep 2026): no railway/highway conflicts at this marker \u2014 Howrah\u2013Delhi line ~640 m SW, Punpun river ~700 m away." }
    ];
    AGRI_FARMS.forEach(function (f) {
      const mk = L.circleMarker([f.lat, f.lon], { radius: 8, color: "#22c55e", weight: 2, fillColor: "#22c55e", fillOpacity: 0.5 })
        .bindPopup("<b>\uD83C\uDF3E " + f.name + "</b><br>\uD83D\uDCD0 <b>" + f.acres + "</b> (ATMA Patna SREP)<br>" + f.note +
          '<br>Source: <a target="_blank" rel="noopener" href="https://atmapatna.com/wp-content/uploads/2018/12/srep.pdf">ATMA Patna SREP (PDF)</a>')
        .bindTooltip("\uD83C\uDF3E " + f.name + " (" + f.acres + ", approx)", { sticky: true })
        .addTo(LAYERS.agrifarms.group);
      projectRefs.farms.push(mk);
    });
    counts.agrifarms = AGRI_FARMS.length;

    // --- Alternative farm-location candidate (community-suggested, UNVERIFIED).
    // Locals suggested (25.435214, 85.082130) - Google Maps plus code C3PJ+3VJ
    // Dharahra. The Dharahra label matches the cabinet's Dharahara+Pothahi
    // dual-mauja naming. It sits ~1.1 km SSW of the existing Pothahi farm pin,
    // on farmland beside NH22. NEITHER candidate is confirmed; the Bihar Bhumi
    // khasra lookup decides between the two. Existing pins/squares untouched.
    const altMk = L.circleMarker([25.435214, 85.082130], { radius: 9, color: "#8b5cf6", weight: 2.5, fillColor: "#8b5cf6", fillOpacity: 0.5 })
      .bindPopup("<b>\uD83D\uDFE3 Alternative farm location (community-suggested, unverified)</b><br>" +
        "\uD83D\uDCCD Suggested by locals \u2014 plus code <b>C3PJ+3VJ Dharahra</b> area.<br>" +
        "\uD83D\uDCCF ~1.1 km SSW of the current Pothahi farm pin, on farmland beside NH22.<br>" +
        "\u26A0\uFE0F <b>NOT verified</b> \u2014 neither this pin nor the existing Pothahi farm pin is confirmed. " +
        "The khasra lookup (biharbhumi.bihar.gov.in \u2192 Jamabandi/Khasra \u2192 Patna \u2192 Punpun \u2192 mauja Pothahi/Dharahara) will decide between the two candidates.")
      .bindTooltip("\uD83D\uDFE3 Alternative farm location (unverified)", { sticky: true })
      .addTo(LAYERS.altloc.group);
    counts.altloc = 1;

    // --- Multi-Modal Logistics Park (planned): ~103-105 acres at Jaitiya mauza, Fatuha.
    projectRefs.logistics = L.circleMarker([25.429800, 85.192450], { radius: 9, color: "#a16207", weight: 2, fillColor: "#a16207", fillOpacity: 0.5 })
      .bindPopup("<b>\uD83D\uDE9A Multi-Modal Logistics Park (planned)</b><br>" +
        "\uD83D\uDCD0 <b>~103\u2013105 acres</b><br>\uD83D\uDCCD Jaitiya mauza, Fatuha<br>" +
        "\u2022 Warehouses + cold storage, inside the Pataliputra Township plan.<br>" +
        "\u2022 <b>Dec 2026 update:</b> land acquisition / compensation underway as of Jan 2026; construction <b>not begun</b>. Cost conflict: ₹169 cr (official) vs ₹361.12 cr (tracker). Adjacent <b>Fintech City</b> (242 ac, ~₹408 cr, on GIFT City lines) also at land-acquisition stage.<br>" +
        "\uD83D\uDE82 The Neora\u2013Daniwan railway line passes ~20 m SE of this marker (OSM) \u2014 pin is village-level approx; the real site boundary must respect the line.<br>" +
        "\u26A0\uFE0F <i>Location <b>approx</b> (village-level).</i><br>" +
        'Source: <a target="_blank" rel="noopener" href="https://patnapress.com/explained-pataliputra-greenfield-satellite-township-development-plan-2047/">Patna Press</a>')
      .bindTooltip("\uD83D\uDE9A Logistics Park (planned, ~104 ac \u2014 approx)", { sticky: true })
      .addTo(LAYERS.logistics.group);
    counts.logistics = 1;

    // --- Nearby resources for the Bihar Judicial Academy site (public OSM data, 26 Sep 2026) ---
    // Rural belt: the immediate ~4 km around the site has NO mapped amenities in OSM.
    // These are the nearest mapped resources (9-14 km, towards Masaurhi / Punpun town).
    // Privacy: name + category + distance only. No phone numbers or contact tags, ever.
    const RESOURCE_POIS = [
      { emoji: "\uD83C\uDFE7", name: "Induslnd Bank ATM", cat: "ATM", lat: 25.532118, lon: 85.176721, dist: 13701, dir: "NE" },
      { emoji: "\uD83C\uDFE6", name: "Andhra Bank", cat: "Bank", lat: 25.531231, lon: 85.176450, dist: 13612, dir: "NE" },
      { emoji: "\uD83C\uDFE6", name: "Axis Bank", cat: "Bank", lat: 25.535235, lon: 85.175151, dist: 13842, dir: "NE" },
      { emoji: "\uD83C\uDFE6", name: "State Bank of India", cat: "Bank", lat: 25.538483, lon: 85.176757, dist: 14216, dir: "NE" },
      { emoji: "\uD83C\uDFE6", name: "Canara Bank", cat: "Bank", lat: 25.538983, lon: 85.176684, dist: 14252, dir: "NE" },
      { emoji: "\u26FD", name: "HP petrolpump", cat: "Fuel station", lat: 25.553389, lon: 85.120373, dist: 12745, dir: "N" },
      { emoji: "\uD83C\uDFE5", name: "SDH Masaurhi", cat: "Hospital", lat: 25.367677, lon: 85.042780, dist: 9355, dir: "SW" },
      { emoji: "\uD83C\uDFE5", name: "Sri Krishna Nursing Home", cat: "Clinic", lat: 25.352856, lon: 85.028227, dist: 11475, dir: "SW" },
      { emoji: "\uD83C\uDFE5", name: "Tridev Health Care and Research Educational Welfare and Charitable Trust", cat: "Hospital", lat: 25.548130, lon: 85.119070, dist: 12148, dir: "N" },
      { emoji: "\uD83C\uDFE5", name: "Narayana Hospital", cat: "Hospital", lat: 25.533091, lon: 85.176218, dist: 13743, dir: "NE" },
      { emoji: "\uD83C\uDFE5", name: "Sharda Hospital Mother & Child Care Pvt. Ltd.", cat: "Hospital", lat: 25.532505, lon: 85.177788, dist: 13807, dir: "NE" },
      { emoji: "\uD83D\uDED2", name: "Smart Bazar", cat: "Supermarket", lat: 25.531267, lon: 85.176339, dist: 13607, dir: "NE" },
      { emoji: "\uD83D\uDED2", name: "V Mart", cat: "Supermarket", lat: 25.536404, lon: 85.175997, dist: 13995, dir: "NE" },
      { emoji: "\uD83D\uDCF1", name: "Mobile Point", cat: "Mobile/phone shop", lat: 25.533531, lon: 85.176004, dist: 13763, dir: "NE" },
      { emoji: "\uD83C\uDFEB", name: "Smt. Girija Kunwar High School", cat: "School", lat: 25.355726, lon: 85.033253, dist: 10963, dir: "SW" },
      { emoji: "\uD83C\uDFEB", name: "St. Mary\u0027s School", cat: "School", lat: 25.356644, lon: 85.026337, dist: 11194, dir: "SW" },
      { emoji: "\uD83C\uDFEB", name: "St. John\u0027s Residential Public School", cat: "School", lat: 25.531841, lon: 85.178696, dist: 13820, dir: "NE" }
    ];
    RESOURCE_POIS.forEach(function (r) {
      const dstr = r.dist >= 1000 ? (r.dist / 1000).toFixed(1) + " km" : r.dist + " m";
      const mk = L.marker([r.lat, r.lon], { icon: poiIcon(r.emoji) })
        .bindPopup("<b>" + r.emoji + " " + r.name + "</b><br>" + r.cat + " \u00B7 " + dstr + " " + r.dir + " of the academy site<br>" +
          "<i>Public map data (OpenStreetMap) \u2014 no contact details.</i>")
        .bindTooltip(r.emoji + " " + r.name + " (" + r.cat + ")", { sticky: true })
        .addTo(LAYERS.resources.group);
      projectRefs.resources.push(mk);
    });
    counts.resources = RESOURCE_POIS.length;

    // --- Earlier (superseded) academy site estimates — kept per the
    // "pinpoint all records, don't remove earlier ones" rule. Grey dashed
    // markers + popups tagged "earlier estimate" so they are never confused
    // with the current best estimate.
    const EARLIER_RECORDS = [
      { key: "dharahra", chip: "Academy @ Dharahra", lat: 25.457400, lon: 85.090020,
        popup: "<b>🕓 Earlier estimate — Bihar Judicial Academy (superseded)</b><br>" +
          "📍 Rough prediction near <b>Dharahra</b> village, Punpun block (Sep 2026).<br>" +
          "🚂 The <b>Patna–Gaya railway line</b> passes ~60 m west of this point (OSM).<br>" +
          "➡️ Superseded: bhoomi-pujan reports placed the site at Pothahi → moved to Pothahi village → now the Pothahi agri farm (HIGH confidence)." },
      { key: "pothahiv", chip: "Academy @ Pothahi vill.", lat: 25.446890, lon: 85.084580,
        popup: "<b>🕓 Earlier estimate — Bihar Judicial Academy (superseded)</b><br>" +
          "📍 Prediction at <b>Pothahi village</b>, Punpun block, after the 3 Jan 2026 bhoomi-pujan reports.<br>" +
          "🚂 The <b>Patna–Gaya railway line</b> runs ~50 m east of this point (OSM).<br>" +
          "➡️ Superseded: acquisition-record analysis pinned the site on the Pothahi Subdivisional Agricultural Farm (HIGH confidence)." }
    ];
    EARLIER_RECORDS.forEach(function (rec) {
      const mk = L.circleMarker([rec.lat, rec.lon], { radius: 8, color: "#9ca3af", weight: 2, dashArray: "4 3", fillColor: "#9ca3af", fillOpacity: 0.35 })
        .bindPopup(rec.popup + "<br><i>Kept for the record — not the current estimate.</i>")
        .bindTooltip("🕓 Earlier estimate — superseded", { sticky: true })
        .addTo(LAYERS.earlier.group);
      projectRefs.earlier.push({ key: rec.key, marker: mk, chip: rec.chip, lat: rec.lat, lon: rec.lon });
    });
    counts.earlier = EARLIER_RECORDS.length;

    /* ---------- Dec 2026 update — every announced / in-progress project (9 Dec 2026) ---------- */
    // All facts below are pinned from news / government reports checked 9 Dec 2026.
    // Positions are verified Nominatim geocodes unless marked approx. Where a
    // location could not be geocoded (Mangles Road, Didarganj, Bairiya Chak depot,
    // cruise-terminal sites, Bahadurpur, Taj City Centre), NO pin is drawn — the
    // item is listed in the About panel instead. Never guess a pin.

    // --- World Trade Centre, Nehru Path (NBCC MoU, 3 Dec 2026) ---
    // Approx 300 m square centred on the Bihar Museum anchor (25.6077763,
    // 85.1203199) — the plot is OPPOSITE the museum on Nehru Path; the exact
    // plot boundary is not public, so the square is indicative only.
    const WTC_CORNERS = [
      [25.6064263, 85.1188199],
      [25.6064263, 85.1218199],
      [25.6091263, 85.1218199],
      [25.6091263, 85.1188199]
    ];
    const WTC_POPUP =
      "<b>🏢 World Trade Centre, Patna (MoU signed 3 Dec 2026)</b><br>" +
      "📍 Nehru Path, opposite the Bihar Museum, Bailey Road<br>" +
      "💰 <b>~₹3,400 crore</b> tentative (both NBCC parcels together, incl. GST)<br>" +
      "• World Trade Centre + commercial complexes, office spaces &amp; residential buildings; international-standard design.<br>" +
      "• MoU: Bihar Building Construction Dept + NBCC (India) Ltd — NBCC fee 6% PMC + 1.25% marketing. Signed in the presence of CM Samrat Choudhary.<br>" +
      "• Second parcel: <b>Mangles Road</b> — comprehensive planned development; exact plot location not public, so no pin is drawn for it.<br>" +
      "• No construction timeline published yet (NBCC: details 'to be shared later').<br>" +
      "⚠️ <i>Plot boundary <b>approx</b> — square is centred on the museum anchor; the real plot is across Nehru Path.</i><br>" +
      'Sources: <a target="_blank" rel="noopener" href="https://www.drishtiias.com/state-pcs-current-affairs/bihar-signs-mou-with-nbcc-for-world-trade-centre-in-patna">Drishti IAS</a> · ' +
      '<a target="_blank" rel="noopener" href="https://www.moneycontrol.com/news/business/nbcc-secures-rs-3-400-crore-land-development-project-in-patna-signs-mou-with-bihar-government-14096187.html">Moneycontrol</a> · ' +
      '<a target="_blank" rel="noopener" href="https://timesofindia.indiatimes.com/city/patna/mou-signed-for-world-trade-centre-opposite-bihar-museum/articleshow/136418968.cms">TOI</a>';
    projectRefs.wtc = L.polygon(WTC_CORNERS, { color: "#0284c7", weight: 2.5, dashArray: "7 5", fillColor: "#0284c7", fillOpacity: 0.22 })
      .bindPopup(WTC_POPUP)
      .bindTooltip("🏢 World Trade Centre (MoU signed 3 Dec 2026 — plot approx)", { sticky: true })
      .addTo(LAYERS.wtc.group);
    counts.wtc = 1;

    // --- Patna Metro Phase 1 (partly operational) ---
    // Operational Blue Line stations geocoded via Nominatim 9 Dec 2026.
    const METRO_OPEN = [
      { name: "New ISBT (Patliputra Bus Terminal)", lat: 25.5758380, lon: 85.1873528, note: "operational since 6 Oct 2025" },
      { name: "Zero Mile", lat: 25.5856705, lon: 85.1867521, note: "operational since 6 Oct 2025" },
      { name: "Bhootnath", lat: 25.5854746, lon: 85.1735758, note: "operational since 6 Oct 2025" },
      { name: "Khemnichak (interchange)", lat: 25.5847457, lon: 85.1635946, note: "expected to open end Dec 2026 — trains pass without stopping", opening: true },
      { name: "Malahi Pakri", lat: 25.5935082, lon: 85.1571167, note: "operational since 2 Jul 2026 (extension)" }
    ];
    const METRO_UCON = [ // under construction, Malahi Pakri -> Patna Junction (approx route)
      { name: "Rajendra Nagar", lat: 25.6005216, lon: 85.1640085 },
      { name: "PMCH", lat: 25.6203287, lon: 85.1601144 },
      { name: "Gandhi Maidan", lat: 25.6172993, lon: 85.1450780 },
      { name: "Patna Junction", lat: 25.5941, lon: 85.1376 }
    ];
    const METRO_POPUP =
      "<b>🚇 Patna Metro — Phase 1</b><br>" +
      "📐 <b>32.5 km · 24 stations · 2 corridors</b> · 💰 ₹13,365.77 cr (also reported ₹13,411.24 cr — conflict) · ~68% complete (Dec 2026)<br>" +
      "• <b>Blue Line OPEN:</b> New ISBT – Malahi Pakri since 6 Oct 2025 (extended 2 Jul 2026). Fare ₹30 end-to-end; 8am–8pm; Smart Card from 2 Jul 2026.<br>" +
      "• <b>Khemnichak interchange</b> (Red + Blue) expected to open end Dec 2026.<br>" +
      "• <b>Underground to Patna Junction:</b> 7.92 km, 6 stations, tunnelling nearly complete (Dec 2026); target 2028.<br>" +
      "• <b>Red Line (Danapur–Khemnichak, ~17.9 km):</b> under construction; 8 km underground Rukanpura–Patna Junction not yet awarded; no opening date.<br>" +
      "• Depot: Bairiya Chak, Sampatchak (exact coords unverified — no pin).<br>" +
      'Sources: <a target="_blank" rel="noopener" href="https://en.wikipedia.org/wiki/Blue_Line_(Patna_Metro)">Wikipedia (Blue Line)</a> · ' +
      '<a target="_blank" rel="noopener" href="https://www.muzcorner.in/2026/03/patna-metro-project-status-2026.html">Muzcorner (Dec 2026)</a>';
    L.polyline(METRO_OPEN.map(function (s) { return [s.lat, s.lon]; }), { color: "#dc2626", weight: 4, opacity: 0.95 })
      .bindPopup(METRO_POPUP)
      .bindTooltip("🚇 Patna Metro Blue Line — OPEN (New ISBT – Malahi Pakri)", { sticky: true })
      .addTo(LAYERS.metro.group);
    L.polyline([[25.5935082, 85.1571167]].concat(METRO_UCON.map(function (s) { return [s.lat, s.lon]; })), { color: "#dc2626", weight: 3, dashArray: "8 6", opacity: 0.8 })
      .bindPopup(METRO_POPUP)
      .bindTooltip("🚇 Patna Metro Blue Line — under construction to Patna Junction (target 2028)", { sticky: true })
      .addTo(LAYERS.metro.group);
    L.polyline([[25.6343901, 85.0298329], [25.5847457, 85.1635946]], { color: "#dc2626", weight: 3, dashArray: "2 6", opacity: 0.7 })
      .bindPopup(METRO_POPUP)
      .bindTooltip("🚇 Patna Metro Red Line — under construction (Danapur Cantt – Khemnichak, approx route)", { sticky: true })
      .addTo(LAYERS.metro.group);
    METRO_OPEN.forEach(function (s) {
      L.circleMarker([s.lat, s.lon], { radius: s.opening ? 7 : 8, color: "#dc2626", weight: 2, dashArray: s.opening ? "3 3" : null, fillColor: "#dc2626", fillOpacity: s.opening ? 0.35 : 0.7 })
        .bindPopup("<b>🚇 " + s.name + "</b><br>Patna Metro Blue Line — " + s.note)
        .bindTooltip("🚇 " + s.name + " (" + s.note + ")", { sticky: true })
        .addTo(LAYERS.metro.group);
    });
    METRO_UCON.forEach(function (s) {
      L.circleMarker([s.lat, s.lon], { radius: 7, color: "#dc2626", weight: 2, dashArray: "3 3", fillColor: "#dc2626", fillOpacity: 0.35 })
        .bindPopup("<b>🚇 " + s.name + "</b><br>Patna Metro Blue Line — under construction, target 2028")
        .bindTooltip("🚇 " + s.name + " (under construction — target 2028)", { sticky: true })
        .addTo(LAYERS.metro.group);
    });
    L.circleMarker([25.6343901, 85.0298329], { radius: 7, color: "#dc2626", weight: 2, dashArray: "3 3", fillColor: "#dc2626", fillOpacity: 0.35 })
      .bindPopup("<b>🚇 Danapur Cantonment</b><br>Patna Metro Red Line — under construction (west end)")
      .bindTooltip("🚇 Danapur Cantonment (Red Line — under construction)", { sticky: true })
      .addTo(LAYERS.metro.group);
    counts.metro = 13;

    // --- Bihta civil enclave / new airport ---
    projectRefs.bihta = L.circleMarker([25.5874014, 84.8792296], { radius: 9, color: "#7c3aed", weight: 2, fillColor: "#7c3aed", fillOpacity: 0.5 })
      .bindPopup("<b>✈️ Bihta civil enclave — new airport (under construction, terminal stalled)</b><br>" +
        "📍 Inside Bihta Air Force Station · 💰 ~₹1,413 cr total (terminal package ₹459.99 cr)<br>" +
        "• <b>Terminal only ~1.5–2% complete</b>, stalled nearly a year; AAI issued show-cause (Jul 2026) and is moving to terminate the Russian contractor (Industrial Association Vozrozhdenie); PMO PRAGATI review.<br>" +
        "• Apron / taxiway / runway work over 40% — moving.<br>" +
        "• Planned: 5M pax/yr rising to 10M; peak 3,000/hr; GRIHA 5-star.<br>" +
        "• Foundation stone 29 May 2025; target Apr 2027 realistically slipping to late 2027 / 2028.<br>" +
        "⚠️ <i>Pin is the Air Force Station anchor; the terminal plot sits inside the campus.</i><br>" +
        "Sources: AAI / PMO PRAGATI review, reported Jul–Dec 2026 (Lok Sabha annexure; newpatna.in tracker)")
      .bindTooltip("✈️ Bihta airport (terminal stalled ~2% — target slipping)", { sticky: true })
      .addTo(LAYERS.bihta.group);
    counts.bihta = 1;

    // --- Danapur–Bihta elevated road ---
    projectRefs.danbihta = L.polyline([[25.6358901, 85.0474045], [25.5750487, 84.9869580], [25.5610370, 84.8723411]], { color: "#ea580c", weight: 4, opacity: 0.9 })
      .bindPopup("<b>🛣️ Danapur–Bihta elevated road (under construction)</b><br>" +
        "📍 Danapur → Neora → Bihta<br>" +
        "• <b>Figures conflict:</b> 21.0 km / ₹4,537 cr / 45% complete (newpatna.in) vs 25.081 km / ₹1,969 cr / ~60% (Lok Sabha annexure, 6 Aug 2026).<br>" +
        "• 500th pre-stressed girder placed 5 May 2026.<br>" +
        "• Target Aug–Sep 2027 (Lok Sabha annexure).<br>" +
        "⚠️ <i>Route drawn straight through verified anchors — exact alignment may vary.</i><br>" +
        "Sources: newpatna.in tracker; Lok Sabha annexure 6 Aug 2026")
      .bindTooltip("🛣️ Danapur–Bihta elevated road (under construction)", { sticky: true })
      .addTo(LAYERS.danbihta.group);
    counts.danbihta = 1;

    // --- Nitish Setu (Kacchi Dargah–Bidupur 6-lane Ganga bridge) ---
    projectRefs.nitishsetu = L.polyline([[25.5590616, 85.2595439], [25.6381604, 85.3516990]], { color: "#059669", weight: 5, opacity: 0.95 })
      .bindPopup("<b>🌉 Nitish Setu — Kacchi Dargah–Bidupur 6-lane Ganga bridge (OPEN since 21 Nov 2026)</b><br>" +
        "📍 Kachhi Dargah (NH-30, Patna) → Bidupur (NH-103, Vaishali)<br>" +
        "📐 19.76 km (9.76 km bridge + ~10 km approaches) · 💰 ~₹5,000 cr<br>" +
        "• Inaugurated by PM Modi <b>21 Nov 2026</b>; named 'Nitish Setu' by CM Samrat Choudhary.<br>" +
        "• Phase 1 (Kachhi Dargah–Raghopur Diara, 4.57 km) opened Jun 2025.<br>" +
        "Sources: PIB / PMO release 21 Nov 2026; TOI")
      .bindTooltip("🌉 Nitish Setu — OPEN since 21 Nov 2026", { sticky: true })
      .addTo(LAYERS.nitishsetu.group);
    counts.nitishsetu = 1;

    // --- PMCH redevelopment ---
    projectRefs.pmch = L.circleMarker([25.6203287, 85.1601144], { radius: 9, color: "#db2777", weight: 2, fillColor: "#db2777", fillOpacity: 0.5 })
      .bindPopup("<b>🏥 PMCH redevelopment (under construction — Phase 1 partly open)</b><br>" +
        "📍 Ashok Rajpath · 💰 ₹5,540.07 cr · 19.58 ha · final 5,462 beds<br>" +
        "• <b>Tower-3 inaugurated 12 Oct 2026</b> → capacity now 2,500 beds (PICU 5th floor, Modular OT-22 6th floor).<br>" +
        "• Separate 200-bed PMSSY block (₹200 cr, foundation 2019) still incomplete after ~8 years; contractor blacklisted/removed by CPWD; ₹6.42 cr of equipment unused.<br>" +
        "Sources: newpatna.in; Patna Press; TOI (Oct–Dec 2026)")
      .bindTooltip("🏥 PMCH (Tower-3 open 12 Oct 2026 — 2,500 beds now)", { sticky: true })
      .addTo(LAYERS.pmch.group);
    counts.pmch = 1;

    // --- JP Ganga Path (Patna Marine Drive) ---
    // Operational line Digha -> PMCH. Eastern end at Didarganj: Nominatim
    // returns no result, so the line ends at PMCH with a note — no guessed point.
    const GANGA_POPUP =
      "<b>🌊 JP Ganga Path — Patna Marine Drive (fully operational Digha–Didarganj)</b><br>" +
      "📍 Digha → Didarganj along the Ganga · 20.5–26 km<br>" +
      "• Phase 1 Digha–PMCH 6.5 km (24 Jun 2022); Phase 2 PMCH–Gai Ghat 5 km (14 Aug 2023); Phase 3 Gai Ghat–Didarganj 9 km (Apr 2025); eastern link to Didarganj Toll Plaza opened 15 Aug 2026.<br>" +
      "• <b>Cost conflict:</b> ₹3,831 cr vs ₹2,234.46 cr vs ~₹6,000 cr (CM statement).<br>" +
      "• <b>Extension under construction:</b> Digha–Koilwar 35.65 km, ₹5,500–6,498 cr, target 2030, 18 km elevated over the Ganga.<br>" +
      "• <b>Announced 23 Aug 2026, not started:</b> 126-km Ganga corridor, ₹70,000 cr (₹20,000 cr state + ₹50,000 cr private).<br>" +
      "⚠️ <i>Line drawn to PMCH — the Didarganj eastern endpoint could not be geocoded.</i><br>" +
      "Sources: Wikipedia (JP Ganga Path); newpatna.in; BRPNNL";
    L.polyline([[25.6524878, 85.0900234], [25.6203287, 85.1601144]], { color: "#0891b2", weight: 4, opacity: 0.95 })
      .bindPopup(GANGA_POPUP)
      .bindTooltip("🌊 JP Ganga Path — fully operational (Digha–Didarganj)", { sticky: true })
      .addTo(LAYERS.gangapath.group);
    L.polyline([[25.6524878, 85.0900234], [25.5801196, 84.7572565]], { color: "#0891b2", weight: 3, dashArray: "8 6", opacity: 0.8 })
      .bindPopup(GANGA_POPUP)
      .bindTooltip("🌊 JP Ganga Path extension — Digha–Koilwar under construction (target 2030)", { sticky: true })
      .addTo(LAYERS.gangapath.group);
    counts.gangapath = 2;

    // --- Jay Prakash Narayan International Airport — new terminal ---
    projectRefs.airport = L.circleMarker([25.5970572, 85.0911625], { radius: 9, color: "#65a30d", weight: 2, fillColor: "#65a30d", fillOpacity: 0.5 })
      .bindPopup("<b>✈️ JPN Airport — new terminal (OPERATIONAL since 3 Jun 2025)</b><br>" +
        "📍 Jay Prakash Narayan International Airport, Patna · 💰 ₹1,200–1,217 cr · Builder: NCC Ltd<br>" +
        "• Inaugurated 29 May 2025 by PM Modi; operational 3 Jun 2025.<br>" +
        "• 65,150 m², 2 levels, 5 aerobridges, 13 boarding gates, 64 check-in counters; 1 crore pax/yr (up from 25–30 lakh); peak 3,000/hr; MLCP 1,100 cars.<br>" +
        "• New domestic cargo terminal opened 25 Feb 2025 (7,500 → 22,000 t/yr).<br>" +
        "• FY 2025–26 traffic: 4,386,376 passengers (+14.8%).<br>" +
        "Sources: PIB; AAI")
      .bindTooltip("✈️ JPN Airport new terminal (open since 3 Jun 2025)", { sticky: true })
      .addTo(LAYERS.airport.group);
    counts.airport = 1;

    // --- Sonepur greenfield airport ---
    projectRefs.sonepur = L.circleMarker([25.7094769, 85.1355218], { radius: 9, color: "#9333ea", weight: 2, fillColor: "#9333ea", fillOpacity: 0.5 })
      .bindPopup("<b>✈️ Sonepur greenfield airport (approved — land acquisition stage)</b><br>" +
        "📍 4,228 acres at Dariyapur Chaur, between Hajipur and Dumaria, Saran district<br>" +
        "• Cabinet approved 20 Feb 2026; ₹1,302 cr sanctioned for land acquisition; total ~₹10,000 cr incl. land.<br>" +
        "• Planned: 4,200 m runway (A380-capable), two runways, CAT III ILS, ATC tower.<br>" +
        "• DPR by RITES Ltd; land acquisition incl. Social Impact Assessment begun Sep 2026; target completion before 2030.<br>" +
        "⚠️ <i>Pin is Sonepur town — the Dariyapur Chaur site could not be geocoded.</i><br>" +
        'Sources: <a target="_blank" rel="noopener" href="https://biharsay.com/article/bihar-cabinet-approves-%E2%82%B91302-crore-sonepur-international-airport">Bihar Say (21 Feb 2026)</a>')
      .bindTooltip("✈️ Sonepur airport (approved — land acquisition; site approx)", { sticky: true })
      .addTo(LAYERS.sonepur.group);
    counts.sonepur = 1;

    // --- IIT Patna Research Park ---
    projectRefs.iitpark = L.circleMarker([25.5424381, 84.8516072], { radius: 9, color: "#4f46e5", weight: 2, fillColor: "#4f46e5", fillOpacity: 0.5 })
      .bindPopup("<b>🔬 IIT Patna Research Park (approved — Dec 2026 cabinet)</b><br>" +
        "📍 IIT Patna, Bihta · 💰 ₹305 cr state share (total ₹480.71 cr)<br>" +
        "• Centre for Urbanization, Buildings and Environment (CUBE), IIT Madras selected as consultant/PMC (fee 5% = ₹15.25 cr); MoU signing approved.<br>" +
        "• Plus ₹25 cr matching grant for an ESDM incubation centre (Apr 2026).<br>" +
        "Sources: Dec 2026 cabinet reports (TOI; theneels.in)")
      .bindTooltip("🔬 IIT Patna Research Park (approved Dec 2026)", { sticky: true })
      .addTo(LAYERS.iitpark.group);
    counts.iitpark = 1;

    // --- Patna Ring Road: Sherpur–Dighwara 6-lane Ganga bridge (NH-131G) ---
    projectRefs.ringroad = L.polyline([[25.6548957, 84.9804866], [25.7496132, 84.9944160]], { color: "#64748b", weight: 4, dashArray: "8 6", opacity: 0.9 })
      .bindPopup("<b>🛣️ Patna Ring Road — Sherpur–Dighwara Ganga bridge (under construction)</b><br>" +
        "📍 Sherpur → Dighwara · 14.52 km (NH-131G) · 💰 ₹3,012.27 cr · <b>~20.6% physical</b> (Lok Sabha annexure, 6 Aug 2026)<br>" +
        "• Target dates conflict in the annexure itself: 05.09.2027 vs 31.03.2029.<br>" +
        "• Ring Road (~150 km) sections: Kanhauli–Ramnagar completed; Kanhauli–Sherpur contract finalised, construction after monsoon; Dighwara–Sarai alignment approved, land acquisition to begin; Kacchi Dargah–Ramnagar ~5%.<br>" +
        "⚠️ <i>Sherpur anchor is approx (APHC Sherpur); route drawn straight.</i><br>" +
        "Sources: Lok Sabha annexure 6 Aug 2026; newpatna.in")
      .bindTooltip("🛣️ Ring Road bridge Sherpur–Dighwara (~20.6% — under construction)", { sticky: true })
      .addTo(LAYERS.ringroad.group);
    counts.ringroad = 1;

    // --- Expressways & major roads ---
    const EXPRESSWAY_PINS = [
      { name: "Amas–Darbhanga Expressway (NH-119D)", lat: 25.5590616, lon: 85.2595439,
        popup: "<b>🛣️ Amas–Darbhanga Expressway (under construction)</b><br>" +
          "📐 189 km, 4-lane access-controlled greenfield (Bharatmala, HAM) · 💰 ~₹5,000–6,000 cr<br>" +
          "• ~30% complete (Jul 2026, package-level); target Dec 2026, expected to slip to 2027.<br>" +
          "• Amas (Gaya) → Bela Nawada (Darbhanga) via Jehanabad, Patna, Vaishali, Samastipur.<br>" +
          "⚠️ <i>Pin is the Nitish Setu crossing — the corridor runs both ways from here.</i><br>" +
          "Sources: TOI (Jul 2026); Magicbricks" },
      { name: "Patna–Purnea Expressway (NE-09)", lat: 25.6381604, lon: 85.3516990,
        popup: "<b>🛣️ Patna–Purnea Expressway (early stage — DPR)</b><br>" +
          "📍 Via Bidupur–Dalsingsarai<br>" +
          "• DPR awarded, alignment approved (Lok Sabha, Aug 2026); no construction start reported.<br>" +
          "Source: Lok Sabha annexure 6 Aug 2026" },
      { name: "Mithapur–Mahuli down-ramp", lat: 25.5274748, lon: 85.1604219,
        popup: "<b>🛣️ Mithapur–Mahuli down-ramp (sanctioned Dec 2026)</b><br>" +
          "📍 Two-lane down ramp connecting the Mithapur–Mahuli elevated road and Parsa–Sampatchak road<br>" +
          "• ₹82.25 cr sanctioned (Dec 2026 cabinet).<br>" +
          "⚠️ <i>Pin is the Sampatchak anchor (approx).</i><br>" +
          "Source: TOI cabinet report (Dec 2026)" }
    ];
    EXPRESSWAY_PINS.forEach(function (p) {
      L.circleMarker([p.lat, p.lon], { radius: 8, color: "#c026d3", weight: 2, fillColor: "#c026d3", fillOpacity: 0.5 })
        .bindPopup(p.popup)
        .bindTooltip("🛣️ " + p.name, { sticky: true })
        .addTo(LAYERS.expressway.group);
    });
    counts.expressway = EXPRESSWAY_PINS.length;

    // --- Patna Smart City mission ---
    projectRefs.smartcity = L.circleMarker([25.5953536, 85.1164632], { radius: 9, color: "#16a34a", weight: 2, fillColor: "#16a34a", fillOpacity: 0.5 })
      .bindPopup("<b>🏙️ Patna Smart City mission (COMPLETED — official)</b><br>" +
        "📍 Integrated Command &amp; Control Centre, Gardanibagh (approx pin)<br>" +
        "• <b>All 34 projects, ₹1,430 cr, completed</b> as of 1 Mar 2026 (Rajya Sabha answer USQ 2611, 16 Mar 2026); mission financially closed 31 Mar 2025.<br>" +
        "• Key works: ICCC ₹272 cr; International Convention Centre ₹490 cr; Mandiri Nala development ₹96 cr; station-area subway ₹73 cr; multimodal hub, Bakri Bazar ₹67 cr.<br>" +
        "• Mandiri Nala underground drainage + 4-lane surface road completed 20 Jul 2026 (₹92 cr, Bailey Road to Ganga Path).<br>" +
        "• Note: one blog claims only 17/33 projects done — conflicts with the official Rajya Sabha figure; the official figure governs.<br>" +
        "Sources: Rajya Sabha USQ 2611 (16 Mar 2026); newpatna.in; TOI")
      .bindTooltip("🏙️ Smart City mission (completed — 34/34 projects)", { sticky: true })
      .addTo(LAYERS.smartcity.group);
    counts.smartcity = 1;

    // --- New ISBT Patliputra ---
    projectRefs.isbt = L.circleMarker([25.5758380, 85.1873528], { radius: 9, color: "#e11d48", weight: 2, fillColor: "#e11d48", fillOpacity: 0.5 })
      .bindPopup("<b>🚌 New ISBT Patliputra (operational — now metro-connected)</b><br>" +
        "📍 Patliputra Bus Terminal, State Highway 1<br>" +
        "• Long-operational inter-state bus terminal.<br>" +
        "• <b>Blue Line metro terminus since 6 Oct 2025</b> — ride the metro from here to Malahi Pakri (₹30).<br>" +
        "Sources: Wikipedia (Blue Line); Muzcorner (Dec 2026)")
      .bindTooltip("🚌 New ISBT (metro-connected since 6 Oct 2025)", { sticky: true })
      .addTo(LAYERS.isbt.group);
    counts.isbt = 1;
  }
  renderProjectLayers(); // initial render



  const ROAD_STYLE = {
    motorway:    { color: "#ef4444", weight: 5 },
    trunk:       { color: "#ef4444", weight: 4 },
    primary:     { color: "#f59e0b", weight: 4 },
    secondary:   { color: "#facc15", weight: 3 },
    tertiary:    { color: "#e2e8f0", weight: 2.5 },
    residential: { color: "#94a3b8", weight: 1.6 },
    unclassified:{ color: "#94a3b8", weight: 1.6 },
    service:     { color: "#64748b", weight: 1.2 }
  };

  /* ---------- optional Google Maps base layers ---------- */
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.async = true; s.defer = true;
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  async function initGoogleLayers() {
    if (!cfg.googleMapsApiKey) return;
    try {
      await loadScript("https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(cfg.googleMapsApiKey));
      await loadScript("https://unpkg.com/leaflet.gridlayer.googlemutant@0.14.0/Leaflet.GoogleMutant.js");
      if (typeof L.gridLayer.googleMutant !== "function") throw new Error("plugin missing");
      layerControl.addBaseLayer(L.gridLayer.googleMutant({ type: "roadmap" }), "Google Maps");
      layerControl.addBaseLayer(L.gridLayer.googleMutant({ type: "satellite" }), "Google Satellite");
      layerControl.addBaseLayer(L.gridLayer.googleMutant({ type: "hybrid" }), "Google Hybrid");
      toast("Google Maps layers enabled.", false);
    } catch (e) {
      console.warn("Google layers unavailable:", e);
    }
  }

  const overlayMaps = {};
  Object.keys(LAYERS).forEach(k => { overlayMaps[LAYERS[k].label] = LAYERS[k].group; });
  const layerControl = L.control.layers(baseLayers, overlayMaps, { collapsed: false }).addTo(map);
  layerControl.remove(); // we use our own sidebar toggles; keep control for base layers only
  L.control.layers(baseLayers, null, { position: "topright" }).addTo(map);
  initGoogleLayers();

  /* ---------- helpers ---------- */
  function el(name) { return document.getElementById(name); }
  function toast(msg, isError) {
    const t = el("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    t.style.background = isError ? "#7f1d1d" : "#14532d";
    t.style.borderColor = isError ? "#ef4444" : "#22c55e";
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.add("hidden"), 5000);
  }
  function geomToLatLngs(g) { return g.map(p => [p.lat, p.lon]); }
  function isClosed(latlngs) {
    if (latlngs.length < 4) return false;
    const a = latlngs[0], b = latlngs[latlngs.length - 1];
    return a[0] === b[0] && a[1] === b[1];
  }
  function segKm(latlngs) {
    // equirectangular approximation, good enough for a 5 km area
    let km = 0;
    const kx = 111.32 * Math.cos(CLAT * Math.PI / 180), ky = 110.57;
    for (let i = 1; i < latlngs.length; i++) {
      const dx = (latlngs[i][1] - latlngs[i - 1][1]) * kx;
      const dy = (latlngs[i][0] - latlngs[i - 1][0]) * ky;
      km += Math.sqrt(dx * dx + dy * dy);
    }
    return km;
  }
  function popupHtml(kind, tags, osmType, osmId) {
    const name = tags.name || tags["name:en"] || "(unnamed)";
    let extra = "";
    if (kind === "road" && tags.highway) extra = "<br>Type: " + tags.highway;
    if (tags["addr:full"]) extra += "<br>" + tags["addr:full"];
    return "<b>" + name + "</b>" + extra +
      '<br><a target="_blank" rel="noopener" href="https://www.openstreetmap.org/' +
      osmType + "/" + osmId + '">View on OpenStreetMap ↗</a>';
  }
  function poiIcon(emoji) {
    return L.divIcon({ className: "", html: '<div class="poi-label">' + emoji + '</div>', iconSize: null });
  }

  /* ---------- render one Overpass element ---------- */
  function renderElement(e) {
    const t = e.tags || {};
    try {
      if (t.highway && e.type === "way" && e.geometry) {
        const ll = geomToLatLngs(e.geometry);
        const st = ROAD_STYLE[t.highway] || { color: "#94a3b8", weight: 1.4 };
        L.polyline(ll, { color: st.color, weight: st.weight, opacity: 0.9 })
          .bindPopup(popupHtml("road", t, e.type, e.id))
          .addTo(LAYERS.roads.group);
        counts.roads++; roadKm += segKm(ll);
        return;
      }
      if (t.shop === "mall") return addPoi(e, "malls", "🏬", "Mall");
      if (t.building === "apartments" && e.type === "way" && e.geometry)
        return addPoly(e, "apartments", "Apartment complex");
      if (t.landuse || t.leisure === "park" || t.leisure === "garden")
        return e.type === "way" && e.geometry ? addPoly(e, "openland", "Open land") : null;
      if (t.amenity && /^(hospital|school|college|university)$/.test(t.amenity))
        return addPoi(e, "amenities", t.amenity === "hospital" ? "🏥" : "🏫", t.amenity);
      if (t.shop && /^(supermarket|department_store)$/.test(t.shop))
        return addPoi(e, "shops", "🛒", "Supermarket");
    } catch (err) { console.warn("render failed", err); }
  }

  function centroid(e) {
    if (e.type === "node") return [e.lat, e.lon];
    const g = geomToLatLngs(e.geometry);
    let la = 0, lo = 0;
    g.forEach(p => { la += p[0]; lo += p[1]; });
    return [la / g.length, lo / g.length];
  }
  function addPoi(e, layerKey, emoji, kind) {
    const c = centroid(e);
    L.marker(c, { icon: poiIcon(emoji) })
      .bindPopup(popupHtml(kind, e.tags || {}, e.type, e.id))
      .addTo(LAYERS[layerKey].group);
    counts[layerKey]++;
  }
  function addPoly(e, layerKey, kind) {
    const ll = geomToLatLngs(e.geometry);
    const col = LAYERS[layerKey].color;
    const shape = isClosed(ll)
      ? L.polygon(ll, { color: col, weight: 1.5, fillColor: col, fillOpacity: 0.35 })
      : L.polyline(ll, { color: col, weight: 3 });
    shape.bindPopup(popupHtml(kind, e.tags || {}, e.type, e.id)).addTo(LAYERS[layerKey].group);
    counts[layerKey]++;
  }

  /* ---------- Overpass loading (with 24 h cache) ---------- */
  function buildQuery() {
    const a = "(around:" + R + "," + CLAT + "," + CLON + ")";
    return "[out:json][timeout:180];(" +
      'way["highway"]' + a + ";" +
      'nwr["shop"="mall"]' + a + ";" +
      'nwr["building"="apartments"]' + a + ";" +
      'nwr["landuse"~"^(grass|meadow|greenfield|brownfield|farmland)$"]' + a + ";" +
      'nwr["leisure"~"^(park|garden)$"]' + a + ";" +
      'nwr["amenity"~"^(hospital|school|college|university)$"]' + a + ";" +
      'nwr["shop"~"^(supermarket|department_store)$"]' + a + ";" +
      ");out geom;";
  }

  /* ---------- Overpass loading (compacted 24 h cache) ----------
     Only the fields renderElement actually reads are cached, and
     coordinates are rounded to ~1 m. This keeps a ~28k-feature
     payload well under the ~5 MB localStorage limit. */
  const CACHE_TAGS = ["highway", "shop", "building", "landuse", "leisure", "amenity", "name", "name:en", "addr:full"];

  function compactElement(e) {
    const t = {}, src = e.tags || {};
    for (const k of CACHE_TAGS) if (src[k] !== undefined) t[k] = src[k];
    const out = { t: e.type, i: e.id, g: t };
    if (e.type === "node") { out.a = Math.round(e.lat * 1e5); out.o = Math.round(e.lon * 1e5); }
    else if (e.geometry) {
      // Delta-encoded integer coords (1e-5 deg ≈ 1 m). A raw lat/lon pair is
      // ~20 chars; a delta is typically 2–6 chars — this is what makes a
      // ~28k-feature payload fit under the ~5 MB localStorage limit.
      let pla = 0, plo = 0, first = true;
      out.gm = e.geometry.map(p => {
        const la = Math.round(p.lat * 1e5), lo = Math.round(p.lon * 1e5);
        const v = first ? [la, lo] : [la - pla, lo - plo];
        first = false; pla = la; plo = lo;
        return v;
      });
    }
    return out;
  }
  function expandElement(c) {
    const e = { type: c.t, id: c.i, tags: c.g };
    if (c.t === "node") { e.lat = c.a / 1e5; e.lon = c.o / 1e5; }
    else if (c.gm) {
      let la = 0, lo = 0, first = true;
      e.geometry = c.gm.map(d => {
        if (first) { la = d[0]; lo = d[1]; first = false; }
        else { la += d[0]; lo += d[1]; }
        return { lat: la / 1e5, lon: lo / 1e5 };
      });
    }
    return e;
  }

  function readCache() {
    try {
      const raw = localStorage.getItem(cfg.cacheKey);
      if (!raw) return null;
      const c = JSON.parse(raw);
      if (Date.now() - c.ts > cfg.cacheTtlMs) return null;
      if (!Array.isArray(c.el) || !c.el.length) return null; // rejects stale old-format caches
      return { elements: c.el.map(expandElement) };
    } catch (e) { return null; }
  }
  /* Returns true ONLY when a usable cache actually persisted. */
  function writeCache(data) {
    try {
      const payload = JSON.stringify({ ts: Date.now(), el: (data.elements || []).map(compactElement) });
      localStorage.setItem(cfg.cacheKey, payload);
      return localStorage.getItem(cfg.cacheKey) === payload; // quota/private-mode can fail silently
    } catch (e) {
      try { localStorage.removeItem(cfg.cacheKey); } catch (_) {}
      return false;
    }
  }

  async function fetchOverpass(url, query) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45000); // never hang the UI
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(query),
        signal: ctrl.signal
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    } finally { clearTimeout(timer); }
  }

  function setLiveBadge(state, detail) {
    let badge = document.getElementById("liveBadge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "liveBadge";
      badge.className = "livebadge";
      document.querySelector(".mapwrap").appendChild(badge);
    }
    const msgs = {
      loading: "● Loading live map data…",
      ok: "✓ Live data loaded" + (detail ? " (" + detail + " features)" : ""),
      cached: "✓ Showing saved map data",
      error: "⚠️ Offline — project sites still shown"
    };
    badge.textContent = msgs[state] || state;
  }

  /* Live OSM layer keys (the ones fetched from Overpass). Project layers
     and user listings are restored independently and never depend on this. */
  const LIVE_KEYS = ["roads", "malls", "apartments", "openland", "amenities", "shops"];

  async function loadData(force, showOverlay) {
    if (showOverlay) el("loading").classList.remove("hidden");
    setLiveBadge("loading");
    // NOTE: live layers are cleared only AFTER a successful fetch.
    // A failed reload must leave the map exactly as it was, never blank.
    try {
      let data = null, fromCache = false, saved = false;
      const cached = readCache();

      if (!force && cached) { data = cached; fromCache = true; }
      else {
        const q = buildQuery();
        try { data = await fetchOverpass(cfg.overpassUrl, q); }
        catch (e1) {
          console.warn("primary Overpass failed, trying fallback", e1);
          data = await fetchOverpass(cfg.overpassFallbackUrl, q);
        }
        saved = writeCache(data);
        LIVE_KEYS.forEach(k => { LAYERS[k].group.clearLayers(); counts[k] = 0; });
        roadKm = 0;
      }

      const n = (data.elements || []).length;
      (data.elements || []).forEach(renderElement);
      const detail = n + " features" + (saved ? " · ✓ saved" : "");
      setLiveBadge(fromCache ? "cached" : "ok", detail);
      if (force) toast("Loaded live data: " + n + " features.", false);
    } catch (e) {
      console.error(e);
      const liveDrawn = LIVE_KEYS.some(k => counts[k] > 0);
      if (liveDrawn) {
        // Priority: keep what's already on the map. Don't wipe, don't fake a cache.
        setLiveBadge("error");
        toast("Live refresh failed — keeping the map data already shown.", true);
      } else {
        const cached = readCache();
        if (cached && (cached.elements || []).length) {
          (cached.elements || []).forEach(renderElement);
          setLiveBadge("cached");
          toast("Offline — showing saved map data.", true);
        } else {
          setLiveBadge("error");
          el("stats").innerHTML = '<p class="hint">⚠️ Could not reach the Overpass API. Check your connection and press Reload.</p>';
          toast("Failed to load map data. Please retry.", true);
        }
      }
    } finally {
      renderProjectLayers(); // ALWAYS restore the 7 static project layers
      renderUserListings();  // ALWAYS restore the user's own listings
      updateStats();
      if (showOverlay) el("loading").classList.add("hidden");
    }
  }

  function updateStats() {
    el("stats").innerHTML =
      "🛣️ Road segments: <b>" + counts.roads + "</b> (~" + roadKm.toFixed(1) + " km)<br>" +
      "🏬 Malls: <b>" + counts.malls + "</b><br>" +
      "🏢 Apartment complexes: <b>" + counts.apartments + "</b><br>" +
      "🌳 Open / vacant land patches: <b>" + counts.openland + "</b><br>" +
      "🏥🏫 Hospitals & schools: <b>" + counts.amenities + "</b><br>" +
      "🛒 Supermarkets: <b>" + counts.shops + "</b>";
    document.querySelectorAll("#layerToggles .count").forEach(s => {
      s.textContent = counts[s.dataset.key] || 0;
    });
  }

  /* ---------- one-tap restore of all saved project-record layers ---------- */
  // Static record layers (project polygons, pins, historical estimates,
  // alternative candidates). Live OSM layers, the Resources layer and user
  // listings stay user-controlled and are never touched by this button.
  const RESTORE_KEYS = ["judicial", "sports", "nfsu", "township", "agrifarms", "logistics", "earlier", "altloc", "wtc", "metro", "bihta", "danbihta", "nitishsetu", "pmch", "gangapath", "airport", "sonepur", "iitpark", "ringroad", "expressway", "smartcity", "isbt"];
  function restoreAllOutlines() {
    let changed = 0;
    RESTORE_KEYS.forEach(k => {
      const L_ = LAYERS[k];
      if (!L_) return;
      if (!map.hasLayer(L_.group)) { map.addLayer(L_.group); changed++; }
      const cb = document.querySelector('.toggle-row[data-layer="' + k + '"] input');
      if (cb && !cb.checked) { cb.checked = true; changed++; }
    });
    toast(changed ? "All saved project records restored." : "All saved project records are already visible.", false);
  }

  /* ---------- sidebar layer toggles ---------- */
  function buildToggles() {
    const wrap = el("layerToggles");
    const rbtn = document.createElement("button");
    rbtn.type = "button";
    rbtn.id = "restoreOutlinesBtn";
    rbtn.className = "btn";
    rbtn.textContent = "↺ Restore all outlines";
    rbtn.title = "Turn on every saved project-record layer (records, history, alternatives)";
    rbtn.addEventListener("click", restoreAllOutlines);
    wrap.prepend(rbtn);
    Object.keys(LAYERS).forEach(k => {
      const L_ = LAYERS[k];
      const row = document.createElement("label");
      row.className = "toggle-row";
      row.dataset.layer = k;
      row.innerHTML = '<input type="checkbox" checked />' +
        '<span class="dot" style="background:' + L_.color + '"></span>' +
        "<span>" + L_.label + "</span>" +
        '<span class="count" data-key="' + k + '">0</span>';
      row.querySelector("input").addEventListener("change", ev => {
        if (ev.target.checked) map.addLayer(L_.group); else map.removeLayer(L_.group);
      });
      wrap.appendChild(row);
      if (k === "judicial") {
        const cdiv = document.createElement("div");
        cdiv.style.cssText = "display:flex;gap:6px;align-items:center;padding:2px 0 8px 30px;";
        cdiv.innerHTML = '<span style="font-size:11px;opacity:.75">Colour:</span>' + JUDICIAL_COLORS.map(c =>
          '<button type="button" class="jcolor-swatch" data-hex="' + c.hex + '" title="' + c.name + '"' +
          ' style="width:18px;height:18px;border-radius:50%;border:none;cursor:pointer;background:' + c.hex + ';' +
          (c.hex === judicialColor ? 'outline:2px solid #fff;' : '') + '"></button>'
        ).join("");
        cdiv.querySelectorAll(".jcolor-swatch").forEach(b =>
          b.addEventListener("click", ev => { ev.preventDefault(); window.setJudicialColor(b.dataset.hex); }));
        wrap.appendChild(cdiv);
      }
    });
    el("radiusToggle").addEventListener("change", ev => {
      if (ev.target.checked) map.addLayer(radiusCircle); else map.removeLayer(radiusCircle);
    });
    const brow = document.createElement("label");
    brow.className = "toggle-row";
    brow.innerHTML = '<input type="checkbox" checked />' +
      '<span class="dot" style="background:#38bdf8"></span>' +
      "<span>Patna district boundary</span>";
    brow.querySelector("input").addEventListener("change", ev => {
      if (ev.target.checked) map.addLayer(boundaryLayer); else map.removeLayer(boundaryLayer);
    });
    wrap.appendChild(brow);
    const rhead = document.createElement("div");
    rhead.innerHTML = '<h2 style="margin:14px 0 4px">Research overlays</h2><p class="hint">Open Patna research data. Accessibility &amp; facilities load on demand.</p>';
    wrap.appendChild(rhead);
    Object.keys(EXTRA).forEach(k => {
      const E = EXTRA[k];
      const on = (k === "junct" || k === "listings");
      const row = document.createElement("label");
      row.className = "toggle-row";
      row.innerHTML = '<input type="checkbox"' + (on ? " checked" : "") + " />" + "<span>" + E.label + "</span>";
      row.querySelector("input").addEventListener("change", ev => loadExtra(k, ev.target.checked));
      wrap.appendChild(row);
    });
  }

  /* ---------- legend ---------- */
  el("legend").innerHTML = "<b>Legend</b><br>" +
    '<span class="sw" style="background:#ef4444"></span>Major roads<br>' +
    '<span class="sw" style="background:#facc15"></span>Secondary roads<br>' +
    '<span class="sw" style="background:#94a3b8"></span>Streets<br>' +
    '<span class="swp" style="background:#f472b6"></span>Malls<br>' +
    '<span class="swp" style="background:#fb923c"></span>Apartments<br>' +
    '<span class="swp" style="background:#4ade80"></span>Open land<br>' +
    '<span class="sw" style="background:#38bdf8"></span>15 km radius<br>' +
    '<span class="sw" style="background:#38bdf8;opacity:.6"></span>District boundary';

  /* ---------- research overlays (open GitHub data on Patna) ---------- */
  const EXTRA = {
    access:   { label: "Highway accessibility zones", file: "data/analysis/patna_accessibility_grid.geojson", group: L.layerGroup(), loaded: false },
    hfac:     { label: "Roadside facilities (280)", file: "data/analysis/patna_facilities.geojson", group: L.layerGroup(), loaded: false },
    junct:    { label: "Highway intersections (12)", file: "data/analysis/patna_intersections.geojson", group: L.layerGroup(), loaded: false },
    listings: { label: "Sample property listings (demo)", file: "data/sample_listings.geojson", group: L.layerGroup(), loaded: false }
  };

  function renderAnalysis(key, gj) {
    const E = EXTRA[key];
    if (key === "access") {
      L.geoJSON(gj, {
        style: f => { const c = f.properties.color || "#999999"; return { color: c, weight: 0.6, fillColor: c, fillOpacity: 0.38 }; },
        onEachFeature: (f, l) => {
          const p = f.properties;
          l.bindPopup("<b>" + p.accessibility_class + "</b> (" + p.zone_id + ")<br>Score: " + p.score +
            "<br>To highway: " + Math.round(p.dist_to_highway_m) + " m<br>To facility: " + Math.round(p.dist_to_vital_facility_m) +
            " m<br><i>" + p.engineering_implication + "</i>");
        }
      }).addTo(E.group);
    } else if (key === "hfac") {
      const cols = { "Hospital / Healthcare": "#ef4444", "Fuel / Petrol Pump": "#f59e0b", "Police Station / Emergency": "#3b82f6", "College / University": "#8b5cf6" };
      L.geoJSON(gj, {
        pointToLayer: (f, ll) => L.circleMarker(ll, { radius: 5, color: cols[f.properties.facility_type] || "#999999", weight: 1.5, fillOpacity: 0.85 }),
        onEachFeature: (f, l) => {
          const p = f.properties;
          l.bindPopup("<b>" + p.facility_name + "</b><br>" + p.facility_type + "<br>Near: " + p.nearest_major_road + " (" + p.buffer_zone + ")");
        }
      }).addTo(E.group);
    } else if (key === "junct") {
      L.geoJSON(gj, {
        pointToLayer: (f, ll) => L.marker(ll, { icon: poiIcon("🔀") }),
        onEachFeature: (f, l) => {
          const p = f.properties;
          l.bindPopup("<b>" + p.junction_name + "</b><br>" + p.junction_type + "<br>" + p.intersecting_roads + "<br><i>" + p.significance + "</i>");
        }
      }).addTo(E.group);
    } else if (key === "listings") {
      const zc = { Residential: "#4ade80", Commercial: "#f472b6", Agricultural: "#facc15", Industrial: "#94a3b8" };
      L.geoJSON(gj, {
        style: f => { const c = zc[f.properties.zone] || "#999999"; return { color: c, weight: 1.5, fillColor: c, fillOpacity: 0.35 }; },
        onEachFeature: (f, l) => {
          const p = f.properties;
          l.bindPopup("<b>" + p.title + "</b><br>📍 " + p.locality + " · " + p.zone + "<br>💰 ₹" + p.price_lakh + " Lakh · " + p.size +
            "<br>⚠️ <i>Sample demo data — not a real listing.</i>");
        }
      }).addTo(E.group);
    }
  }

  function loadExtra(key, show) {
    const E = EXTRA[key];
    if (show && !E.loaded) {
      E.loaded = true; // prevent double fetch
      el("loading").classList.remove("hidden");
      fetch(E.file)
        .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(gj => { renderAnalysis(key, gj); map.addLayer(E.group); })
        .catch(e => { E.loaded = false; console.warn(key, "load failed:", e); toast("Could not load " + E.label + ".", true); })
        .finally(() => el("loading").classList.add("hidden"));
    } else if (show) { map.addLayer(E.group); }
    else { map.removeLayer(E.group); }
  }

  /* ---------- place search: Patna locality gazetteer + Nominatim autocomplete ---------- */
  let localities = [];
  let searchMarker = null;
  let suggestTimer = null;
  let currentSuggestions = [];

  fetch("data/patna_localities.json")
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(j => { localities = j; })
    .catch(e => console.warn("localities load failed:", e));

  function flyToPlace(lat, lon, label) {
    if (searchMarker) map.removeLayer(searchMarker);
    map.flyTo([lat, lon], 15, { duration: 1.2 });
    searchMarker = L.marker([lat, lon]).addTo(map).bindPopup("<b>" + label + "</b>").openPopup();
  }
  function shortName(display) { return display.split(",").slice(0, 3).join(",").trim(); }

  function renderSuggestions() {
    const box = el("searchResults");
    box.innerHTML = "";
    if (!currentSuggestions.length) { box.classList.add("hidden"); return; }
    currentSuggestions.forEach(s => {
      const d = document.createElement("div");
      d.className = "sr-item";
      d.innerHTML = (s.kind === "locality" ? "🏘️" : "🔍") + " <span>" + s.label + "</span>" +
        '<span class="tag">' + (s.kind === "locality" ? "Patna locality" : "map search") + "</span>";
      d.addEventListener("mousedown", ev => {
        ev.preventDefault();
        box.classList.add("hidden");
        el("searchInput").value = s.label;
        flyToPlace(s.lat, s.lon, s.label);
      });
      box.appendChild(d);
    });
    box.classList.remove("hidden");
  }

  async function suggest() {
    const q = el("searchInput").value.trim();
    if (q.length < 2) { el("searchResults").classList.add("hidden"); currentSuggestions = []; return; }
    const ql = q.toLowerCase();
    const out = localities
      .filter(p => p.name.toLowerCase().includes(ql))
      .slice(0, 6)
      .map(p => ({ kind: "locality", label: p.name + (p.approx ? " (approx.)" : ""), lat: p.lat, lon: p.lon }));
    try {
      const d = 0.16;
      const params = new URLSearchParams({
        format: "json", q: q, limit: "4",
        viewbox: (CLON - d) + "," + (CLAT + d) + "," + (CLON + d) + "," + (CLAT - d),
        bounded: "1"
      });
      const res = await fetch(cfg.nominatimUrl + "?" + params.toString(), { headers: { "Accept": "application/json" } });
      const arr = await res.json();
      const seen = out.map(s => s.label.toLowerCase().replace(" (approx.)", ""));
      arr.forEach(r => {
        const label = shortName(r.display_name);
        if (!seen.some(n => label.toLowerCase().includes(n))) {
          out.push({ kind: "remote", label: label, lat: parseFloat(r.lat), lon: parseFloat(r.lon) });
        }
      });
    } catch (e) { /* offline — local results still show */ }
    currentSuggestions = out;
    renderSuggestions();
  }

  async function searchPlace() {
    const box = el("searchResults");
    if (currentSuggestions.length && !box.classList.contains("hidden")) {
      const s = currentSuggestions[0];
      box.classList.add("hidden");
      el("searchInput").value = s.label;
      flyToPlace(s.lat, s.lon, s.label);
      return;
    }
    const q = el("searchInput").value.trim();
    if (!q) return;
    const d = 0.16; // ~16 km box
    const params = new URLSearchParams({
      format: "json", q: q, limit: "5",
      viewbox: (CLON - d) + "," + (CLAT + d) + "," + (CLON + d) + "," + (CLAT - d),
      bounded: "1"
    });
    try {
      const res = await fetch(cfg.nominatimUrl + "?" + params.toString(), {
        headers: { "Accept": "application/json" }
      });
      const arr = await res.json();
      if (!arr.length) { toast("No results in Patna for '" + q + "'.", true); return; }
      const p = arr[0];
      flyToPlace(parseFloat(p.lat), parseFloat(p.lon), shortName(p.display_name));
    } catch (e) { toast("Search failed. Try again.", true); }
  }
  el("searchBtn").addEventListener("click", searchPlace);
  el("searchInput").addEventListener("input", () => {
    clearTimeout(suggestTimer);
    suggestTimer = setTimeout(suggest, 350);
  });
  el("searchInput").addEventListener("keydown", e => {
    if (e.key === "Enter") { clearTimeout(suggestTimer); searchPlace(); }
    if (e.key === "Escape") { el("searchResults").classList.add("hidden"); }
  });
  el("searchInput").addEventListener("blur", () => {
    setTimeout(() => el("searchResults").classList.add("hidden"), 200);
  });

  /* ---------- Plot Lookup: guided land-record search assistant ---------- */
  const PATNA_ANCHALS = ["Patna Sadar","Danapur","Bihta","Naubatpur","Bikram","Paliganj","Dulhin Bazar",
    "Masaurhi","Dhanarua","Punpun","Fatuha","Daniyawan","Khusrupur","Bakhtiyarpur","Barh",
    "Athmalgola","Mokama","Ghoswari","Pandarak","Belchhi"];
  const anchalSel = el("lkAnchal");
  if (anchalSel) PATNA_ANCHALS.forEach(a => {
    const o = document.createElement("option"); o.value = a; o.textContent = a; anchalSel.appendChild(o);
  });

  let lkService = "jamabandi";
  document.querySelectorAll('input[name="lkService"]').forEach(r => {
    r.addEventListener("change", () => { lkService = r.value; renderLkSteps(); });
  });

  function lkVal(id) { return (el(id).value || "").trim(); }

  function renderLkSteps() {
    const box = el("lkSteps");
    if (!box) return;
    const anchal = lkVal("lkAnchal") || "— select —";
    const mauza = lkVal("lkMauza") || "—";
    const khata = lkVal("lkKhata") || "—";
    const khesra = lkVal("lkKhesra") || "—";
    let steps;
    if (lkService === "jamabandi") {
      steps = [
        "Open the Bihar Bhumi portal (button below) → <b>अपना खाता देखें</b> (View Your Account).",
        "Select <b>District: Patna</b> → <b>Anchal: " + anchal + "</b> → <b>Mauza: " + mauza + "</b>.",
        "Search by <b>Khata " + khata + "</b> or <b>Khesra " + khesra + "</b> (or by raiyat name).",
        "Enter the on-screen security code and click Search, then the View icon.",
        "The Jamabandi Register-II opens — download or print it for your records."
      ];
    } else {
      steps = [
        "Open the Bhu Naksha portal (button below) → <b>View Map</b>.",
        "Select <b>District: Patna</b> → <b>Circle: " + anchal + "</b> → <b>Mauza: " + mauza + "</b>.",
        "Type plot no. <b>" + khesra + "</b> in the portal's top search bar and hit Search.",
        "Click the highlighted plot to see owner, area and classification; use the <b>LPM</b> tab for the PDF report."
      ];
    }
    box.innerHTML = "<b>Your lookup checklist:</b><ol>" + steps.map(s => "<li>" + s + "</li>").join("") + "</ol>" +
      "<p class='note'>Records open on the official portal (it uses a security code), so keep this checklist handy while you search there.</p>";
  }
  ["lkAnchal","lkMauza","lkKhata","lkKhesra"].forEach(id => {
    const n = el(id); if (n) n.addEventListener("input", renderLkSteps);
  });

  const lkOpen = el("lkOpen");
  if (lkOpen) lkOpen.addEventListener("click", () => {
    const url = lkService === "jamabandi" ? cfg.portals.biharbhumi : cfg.portals.bhunaksha;
    window.open(url, "_blank", "noopener");
  });

  const lkMap = el("lkFindMauza");
  if (lkMap) lkMap.addEventListener("click", async () => {
    const mauza = lkVal("lkMauza");
    if (!mauza) { toast("Enter a mauza / village name first.", true); return; }
    toast("Locating '" + mauza + "'…");
    try {
      const d = 0.35;
      const params = new URLSearchParams({
        format: "json", q: mauza + ", Patna, Bihar", limit: "3",
        viewbox: (CLON - d) + "," + (CLAT + d) + "," + (CLON + d) + "," + (CLAT - d),
        bounded: "1"
      });
      const res = await fetch(cfg.nominatimUrl + "?" + params.toString(), { headers: { "Accept": "application/json" } });
      const arr = await res.json();
      if (!arr.length) { toast("Mauza not found on the map — check the spelling.", true); return; }
      flyToPlace(parseFloat(arr[0].lat), parseFloat(arr[0].lon), mauza + " (mauza)");
    } catch (e) { toast("Map lookup failed. Try again.", true); }
  });
  renderLkSteps();

  /* ---------- User property listings (sale / rent / lease) ---------- */
  const LS_KEY = "patna-gis-user-listings-v1";
  const TYPE_ICON = { sale: "🏠", rent: "🔑", lease: "📄" };
  const TYPE_LABEL = { sale: "For Sale", rent: "For Rent", lease: "For Lease" };
  let userListings = [];
  try { userListings = JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch (e) { userListings = []; }
  let pickMode = false, pickMarker = null, pickLatLng = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function saveUserListings() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(userListings)); }
    catch (e) { toast("Could not save (browser storage full/blocked).", true); }
  }
  function listingPopup(l) {
    const reraLine = l.rera
      ? '✅ <b>RERA-registered:</b> ' + esc(l.rera) + '<br><span class="muted">Verify at rera.bihar.gov.in</span>'
      : '⚠️ <b>Unverified</b> — confirm ownership &amp; documents independently.';
    return "<b>" + esc(l.title) + "</b><br>" +
      TYPE_ICON[l.type] + " " + TYPE_LABEL[l.type] +
      (l.price ? " · <b>" + esc(l.price) + "</b>" : "") + "<br>" +
      (l.locality ? esc(l.locality) + "<br>" : "") +
      reraLine +
      (l.link ? '<br><a target="_blank" rel="noopener" href="' + esc(l.link) + '">View source ↗</a>' : "") +
      (l.contact ? "<br>☎️ " + esc(l.contact) : "");
  }
  function renderUserListings() {
    const g = LAYERS.userlistings.group;
    g.clearLayers();
    userListings.forEach(l => {
      const m = L.marker([l.lat, l.lon], {
        icon: L.divIcon({
          className: "",
          html: '<div class="uicon">' + TYPE_ICON[l.type] + (l.rera ? '<span class="utick">✅</span>' : "") + "</div>",
          iconSize: [30, 30], iconAnchor: [15, 15]
        })
      }).bindPopup(listingPopup(l));
      g.addLayer(m);
    });
    counts.userlistings = userListings.length;
    const c = document.querySelector('#layerToggles .count[data-key="userlistings"]');
    if (c) c.textContent = userListings.length;
    el("ulCount").textContent = userListings.length;
    const list = el("ulList");
    if (!userListings.length) {
      list.innerHTML = '<p class="hint">None yet — add your first listing above.</p>';
      return;
    }
    list.innerHTML = "";
    userListings.forEach((l, i) => {
      const d = document.createElement("div");
      d.className = "ul-card";
      d.innerHTML = "<div><b>" + TYPE_ICON[l.type] + " " + esc(l.title) + "</b> " +
        (l.rera ? "✅" : "⚠️") +
        "<br><span class='muted'>" + TYPE_LABEL[l.type] + (l.price ? " · " + esc(l.price) : "") +
        (l.locality ? " · " + esc(l.locality) : "") + "</span></div>" +
        '<button class="ul-del" data-i="' + i + '" title="Delete">✕</button>';
      list.appendChild(d);
    });
    list.querySelectorAll(".ul-del").forEach(b => {
      b.addEventListener("click", () => {
        userListings.splice(parseInt(b.dataset.i, 10), 1);
        saveUserListings(); renderUserListings();
        toast("Listing deleted.");
      });
    });
  }

  map.on("click", e => {
    if (!pickMode) return;
    pickMode = false;
    pickLatLng = e.latlng;
    document.getElementById("map").classList.remove("picking");
    if (pickMarker) map.removeLayer(pickMarker);
    pickMarker = L.marker(e.latlng).addTo(map).bindPopup("New listing location").openPopup();
    el("ulCoords").value = e.latlng.lat.toFixed(5) + ", " + e.latlng.lng.toFixed(5);
  });
  el("ulPick").addEventListener("click", () => {
    pickMode = true;
    document.getElementById("map").classList.add("picking");
    toast("Click anywhere on the map to place the listing.");
  });

  async function geocodeLocality(q) {
    const d = 0.16;
    const params = new URLSearchParams({
      format: "json", q: q + ", Patna, Bihar", limit: "1",
      viewbox: (CLON - d) + "," + (CLAT + d) + "," + (CLON + d) + "," + (CLAT - d),
      bounded: "1"
    });
    const res = await fetch(cfg.nominatimUrl + "?" + params.toString(), { headers: { "Accept": "application/json" } });
    const arr = await res.json();
    return arr.length ? { lat: parseFloat(arr[0].lat), lon: parseFloat(arr[0].lon) } : null;
  }

  el("ulAdd").addEventListener("click", async () => {
    const title = el("ulTitle").value.trim();
    if (!title) { toast("Give the listing a title.", true); return; }
    let latLng = pickLatLng;
    const locText = el("ulLocality").value.trim();
    if (!latLng && locText) {
      toast("Locating '" + locText + "'…");
      try { const g = await geocodeLocality(locText); if (g) latLng = { lat: g.lat, lng: g.lon }; } catch (e) {}
    }
    if (!latLng) { toast("Pick a location on the map or enter a findable locality.", true); return; }
    let link = el("ulLink").value.trim();
    if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
    userListings.push({
      title: title,
      type: el("ulType").value,
      price: el("ulPrice").value.trim(),
      locality: locText,
      rera: el("ulRera").value.trim(),
      link: link,
      contact: el("ulContact").value.trim(),
      lat: latLng.lat, lon: latLng.lng,
      created: new Date().toISOString().slice(0, 10)
    });
    saveUserListings(); renderUserListings();
    if (pickMarker) { map.removeLayer(pickMarker); pickMarker = null; }
    pickLatLng = null;
    ["ulTitle","ulPrice","ulLocality","ulRera","ulLink","ulContact","ulCoords"].forEach(id => el(id).value = "");
    map.flyTo([latLng.lat, latLng.lng], 15, { duration: 1 });
    toast("Listing added to the map.");
  });
  renderUserListings();

  /* ---------- Tax Dues tracker (holding tax + bhulagan, user-recorded only) ---------- */
  const TX_HT_KEY = "patna-gis-tax-holdings-v1";
  const TX_BG_KEY = "patna-gis-tax-bhulagan-v1";
  let txHoldings = [], txBhulagan = [];
  try { txHoldings = JSON.parse(localStorage.getItem(TX_HT_KEY) || "[]"); } catch (e) { txHoldings = []; }
  try { txBhulagan = JSON.parse(localStorage.getItem(TX_BG_KEY) || "[]"); } catch (e) { txBhulagan = []; }

  function txSave() {
    try {
      localStorage.setItem(TX_HT_KEY, JSON.stringify(txHoldings));
      localStorage.setItem(TX_BG_KEY, JSON.stringify(txBhulagan));
    } catch (e) { toast("Could not save (browser storage full/blocked).", true); }
  }
  function txInr(n) {
    const v = Number(n);
    if (!isFinite(v)) return "₹0";
    return "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  }
  function txHtDue(h) { return (Number(h.amount) || 0) + (Number(h.penalty) || 0); }
  function txCard(title, sub, i, kind) {
    const d = document.createElement("div");
    d.className = "ul-card";
    d.innerHTML = "<div><b>" + esc(title) + "</b><br><span class='muted'>" + esc(sub) + "</span></div>" +
      '<button class="ul-del" data-kind="' + kind + '" data-i="' + i + '" title="Delete">✕</button>';
    return d;
  }
  function renderTxHoldings() {
    el("txHtCount").textContent = txHoldings.length;
    const list = el("txHtList");
    if (!txHoldings.length) {
      list.innerHTML = '<p class="hint">None yet — check the portal above, then save what you find.</p>';
      return;
    }
    list.innerHTML = "";
    txHoldings.forEach((h, i) => {
      const sub = [
        h.ward ? "Ward " + h.ward : null,
        h.owner || null,
        h.years ? h.years + " unpaid" : null,
        txInr(txHtDue(h)) + " due · " + (h.status || "Unpaid"),
        h.notes || null
      ].filter(Boolean).join(" · ");
      list.appendChild(txCard("🏠 Holding " + (h.no || "—"), sub, i, "ht"));
    });
  }
  function renderTxBhulagan() {
    el("txBgCount").textContent = txBhulagan.length;
    const list = el("txBgList");
    if (!txBhulagan.length) {
      list.innerHTML = '<p class="hint">None yet — check the portal above, then save what you find.</p>';
      return;
    }
    list.innerHTML = "";
    txBhulagan.forEach((b, i) => {
      const sub = [
        b.mauza ? "Mauza " + b.mauza : null,
        b.anchal || null,
        (b.khata ? "Khata " + b.khata : null),
        (b.plot ? "Plot " + b.plot : null),
        b.raiyat || null,
        txInr(Number(b.lagan) || 0) + " pending",
        b.lastPaid ? "last paid " + b.lastPaid : null,
        b.notes || null
      ].filter(Boolean).join(" · ");
      list.appendChild(txCard("🌾 Bhulagan · " + (b.mauza || "—"), sub, i, "bg"));
    });
  }
  function renderTxSummary() {
    const box = el("txSummary");
    if (!txHoldings.length && !txBhulagan.length) {
      box.innerHTML = '<p class="hint">Nothing tracked yet — add a holding or bhulagan record above and the summary appears here.</p>';
      return;
    }
    const unpaidHt = txHoldings.filter(h => (h.status || "Unpaid") !== "Paid");
    const totalHt = unpaidHt.reduce((s, h) => s + txHtDue(h), 0);
    const totalBg = txBhulagan.reduce((s, b) => s + (Number(b.lagan) || 0), 0);

    const wardMap = {};
    txHoldings.forEach(h => {
      const w = String(h.ward || "—").trim() || "—";
      wardMap[w] = wardMap[w] || { n: 0, due: 0 };
      wardMap[w].n += 1; wardMap[w].due += txHtDue(h);
    });
    const mauzaMap = {};
    txBhulagan.forEach(b => {
      const m = String(b.mauza || "—").trim() || "—";
      mauzaMap[m] = mauzaMap[m] || { n: 0, due: 0 };
      mauzaMap[m].n += 1; mauzaMap[m].due += (Number(b.lagan) || 0);
    });

    const all = [];
    txHoldings.forEach(h => all.push({
      label: "🏠 Holding " + (h.no || "—") + (h.ward ? " · Ward " + h.ward : "") + " (" + (h.status || "Unpaid") + ")",
      amt: txHtDue(h)
    }));
    txBhulagan.forEach(b => all.push({
      label: "🌾 " + (b.mauza || "—") + " · Khata " + (b.khata || "—") + " / Plot " + (b.plot || "—"),
      amt: Number(b.lagan) || 0
    }));
    all.sort((a, b) => b.amt - a.amt);

    let html = '<div class="stat-grid">' +
      '<div class="stat-card"><b>' + txHoldings.length + '</b>holdings tracked</div>' +
      '<div class="stat-card"><b>' + txInr(totalHt) + '</b>unpaid holding tax (incl. penalty)</div>' +
      '<div class="stat-card"><b>' + txBhulagan.length + '</b>bhulagan entries tracked</div>' +
      '<div class="stat-card"><b>' + txInr(totalBg) + '</b>pending lagan</div></div>';

    if (all.length) {
      html += '<p class="tx-sub">Largest dues first</p><div class="tx-top">' +
        all.slice(0, 10).map(a => esc(a.label) + ' — <span class="amt">' + txInr(a.amt) + '</span>').join("<br>") +
        '</div>';
    }
    const wards = Object.keys(wardMap).sort();
    if (wards.length) {
      html += '<p class="tx-sub">By ward</p><div class="tx-rows">' +
        wards.map(w => "Ward " + esc(w) + " — " + wardMap[w].n + " holding(s) · " + txInr(wardMap[w].due) + " due").join("<br>") +
        '</div>';
    }
    const mauzas = Object.keys(mauzaMap).sort();
    if (mauzas.length) {
      html += '<p class="tx-sub">By mauza</p><div class="tx-rows">' +
        mauzas.map(m => esc(m) + " — " + mauzaMap[m].n + " entr(ies) · " + txInr(mauzaMap[m].due) + " pending").join("<br>") +
        '</div>';
    }
    box.innerHTML = html;
  }
  function txRenderAll() { renderTxHoldings(); renderTxBhulagan(); renderTxSummary(); }

  el("txHtAdd").addEventListener("click", () => {
    const no = el("txHtNo").value.trim();
    if (!no) { toast("Enter the Holding No.", true); return; }
    txHoldings.push({
      no: no,
      ward: el("txHtWard").value.trim(),
      owner: el("txHtOwner").value.trim(),
      years: el("txHtYears").value.trim(),
      amount: parseFloat(el("txHtAmt").value) || 0,
      penalty: parseFloat(el("txHtPen").value) || 0,
      status: el("txHtStatus").value,
      notes: el("txHtNotes").value.trim(),
      added: new Date().toISOString().slice(0, 10)
    });
    txSave(); txRenderAll();
    ["txHtNo", "txHtWard", "txHtOwner", "txHtYears", "txHtAmt", "txHtPen", "txHtNotes"].forEach(id => el(id).value = "");
    el("txHtStatus").value = "Unpaid";
    toast("Holding record saved.");
  });

  el("txBgAdd").addEventListener("click", () => {
    const mauza = el("txBgMauza").value.trim();
    if (!mauza && !el("txBgKhata").value.trim() && !el("txBgPlot").value.trim()) {
      toast("Enter at least the mauza, khata or plot.", true); return;
    }
    txBhulagan.push({
      district: el("txBgDist").value.trim() || "Patna",
      anchal: el("txBgAnchal").value.trim(),
      mauza: mauza,
      khata: el("txBgKhata").value.trim(),
      plot: el("txBgPlot").value.trim(),
      raiyat: el("txBgRaiyat").value.trim(),
      lagan: parseFloat(el("txBgLagan").value) || 0,
      lastPaid: el("txBgLastPaid").value.trim(),
      notes: el("txBgNotes").value.trim(),
      added: new Date().toISOString().slice(0, 10)
    });
    txSave(); txRenderAll();
    ["txBgAnchal", "txBgMauza", "txBgKhata", "txBgPlot", "txBgRaiyat", "txBgLagan", "txBgLastPaid", "txBgNotes"].forEach(id => el(id).value = "");
    el("txBgDist").value = "Patna";
    toast("Bhulagan record saved.");
  });

  ["txHtList", "txBgList"].forEach(listId => {
    el(listId).addEventListener("click", e => {
      const b = e.target.closest(".ul-del");
      if (!b) return;
      const i = parseInt(b.dataset.i, 10);
      if (b.dataset.kind === "ht") txHoldings.splice(i, 1); else txBhulagan.splice(i, 1);
      txSave(); txRenderAll();
      toast("Record deleted.");
    });
  });

  el("txExport").addEventListener("click", () => {
    if (!txHoldings.length && !txBhulagan.length) { toast("Nothing to export yet.", true); return; }
    const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const rows = [["Type", "Holding No", "Ward", "Owner", "Years unpaid", "Amount due (Rs)", "Penalty (Rs)", "Status",
      "District", "Anchal", "Mauza", "Khata", "Plot", "Raiyat", "Pending lagan (Rs)", "Last paid year", "Notes", "Added"]];
    txHoldings.forEach(h => rows.push(["Holding tax", h.no, h.ward, h.owner, h.years, h.amount, h.penalty, h.status,
      "", "", "", "", "", "", "", "", h.notes, h.added]));
    txBhulagan.forEach(b => rows.push(["Bhulagan", "", "", "", "", "", "", "",
      b.district, b.anchal, b.mauza, b.khata, b.plot, b.raiyat, b.lagan, b.lastPaid, b.notes, b.added]));
    const csv = rows.map(r => r.map(q).join(",")).join("\r\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "patna-tax-dues-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast("CSV exported.");
  });

  el("txClear").addEventListener("click", () => {
    if (!txHoldings.length && !txBhulagan.length) { toast("Nothing to clear.", true); return; }
    if (!window.confirm("Delete ALL tax-due records from this browser? This cannot be undone.")) return;
    txHoldings = []; txBhulagan = [];
    txSave(); txRenderAll();
    toast("All tax-due records cleared.");
  });

  txRenderAll();

  /* ---------- tabs & mobile sidebar ---------- */
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      el("panel-" + btn.dataset.tab).classList.add("active");
    });
  });
  el("sidebarToggle").addEventListener("click", () => el("sidebar").classList.toggle("open"));

  el("reloadBtn").addEventListener("click", () => loadData(true, true));

  /* ---------- one-tap project jumps + fit-to-projects overview ---------- */
  const JUMPS = [
    // --- current project records ---
    { emoji: "⚖️", label: "Academy", lat: 25.4445, lon: 85.080741, zoom: 16, popup: "judicial" },
    { emoji: "🔵", label: "Academy area", zone: true },
    { emoji: "🏟️", label: "Sports City", lat: 25.48458, lon: 85.09212, zoom: 14, popup: "sports" },
    { emoji: "🔬", label: "NFSU", lat: 25.48458, lon: 85.10298, zoom: 14, popup: "nfsu" },
    { emoji: "🏙️", label: "Township", lat: 25.4747, lon: 85.0769, zoom: 13, popup: "township" },
    { emoji: "🌾", label: "Farms", farms: true },
    { emoji: "🚚", label: "Logistics", lat: 25.4298, lon: 85.19245, zoom: 14, popup: "logistics" },
    { emoji: "📍", label: "Resources", resources: true },
    // --- earlier (superseded) records, kept for the record ---
    { group: "Earlier records", emoji: "🕓", label: "Academy @ Dharahra", earlier: "dharahra", cls: "earlier" },
    { group: "Earlier records", emoji: "🕓", label: "Academy @ Pothahi vill.", earlier: "pothahiv", cls: "earlier" }
  ];
  function jumpTo(j) {
    if (j.farms && projectRefs.farms.length) {
      map.flyToBounds(L.latLngBounds(projectRefs.farms.map(m => m.getLatLng())).pad(0.4), { duration: 1 });
      return;
    }
    if (j.zone && judicialZonePoly) {
      map.flyToBounds(judicialZonePoly.getBounds().pad(0.2), { duration: 1 });
      setTimeout(() => { if (judicialZonePoly.getPopup()) judicialZonePoly.openPopup(); }, 1200);
      return;
    }
    if (j.resources && projectRefs.resources && projectRefs.resources.length) {
      if (!map.hasLayer(LAYERS.resources.group)) map.addLayer(LAYERS.resources.group);
      map.flyToBounds(L.latLngBounds(projectRefs.resources.map(m => m.getLatLng())).pad(0.25), { duration: 1 });
      return;
    }
    if (j.earlier) {
      const rec = (projectRefs.earlier || []).find(r => r.key === j.earlier);
      if (rec) {
        map.flyTo([rec.lat, rec.lon], 15, { duration: 1 });
        setTimeout(() => rec.marker.openPopup(), 1200);
      }
      return;
    }
    map.flyTo([j.lat, j.lon], j.zoom, { duration: 1 });
    const r = projectRefs[j.popup];
    setTimeout(() => { if (r && r.getPopup && r.getPopup()) r.openPopup(); }, 1200);
  }
  function buildJumpbar() {
    const bar = document.createElement("div");
    bar.id = "jumpbar";
    bar.className = "jumpbar";
    let lastGroup = null;
    JUMPS.forEach(j => {
      if (j.group && j.group !== lastGroup) {
        const sep = document.createElement("span");
        sep.className = "jumpbar-sep";
        sep.textContent = j.group;
        bar.appendChild(sep);
        lastGroup = j.group;
      }
      const b = document.createElement("button");
      b.type = "button";
      b.className = "jumpchip" + (j.cls ? " " + j.cls : "");
      b.textContent = j.emoji + " " + j.label;
      b.setAttribute("aria-label", "Jump to " + j.label);
      b.addEventListener("click", () => jumpTo(j));
      bar.appendChild(b);
    });
    document.querySelector(".mapwrap").appendChild(bar);
  }
  function fitAllProjects() {
    const b = L.latLngBounds([]);
    ["judicial", "sports", "nfsu", "township"].forEach(k => {
      const r = projectRefs[k];
      if (r && r.getBounds) b.extend(r.getBounds());
    });
    if (projectRefs.logistics) b.extend(projectRefs.logistics.getLatLng());
    projectRefs.farms.forEach(m => b.extend(m.getLatLng()));
    if (b.isValid()) map.fitBounds(b.pad(0.15));
  }

  /* ---------- go ---------- */
  buildToggles();
  buildJumpbar();
  fitAllProjects();
  loadExtra("junct", true);
  loadExtra("listings", true);
  loadData(false, false);
})();
