// The page doesn't know where the API is: it comes from the address, ?api=http://...
const API_URL = new URLSearchParams(location.search).get("api");
const SERBIA_CENTER = [44.0165, 21.0059];

const status = document.querySelector("#status");

// The map of Serbia, with OpenStreetMap tiles. The markers go into one group, so they are easy to clear.
const map = L.map("map").setView(SERBIA_CENTER, 7);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);
const markers = L.layerGroup().addTo(map);

const orNA = (value) =>
  value === undefined || value === null || value === ""
    ? "N/A"
    : value;

const popupFor = (charger) => {
  const verified =
    charger.isRecentlyVerified === true ? "Da" :
    charger.isRecentlyVerified === false ? "Ne" : "N/A";
//verified umesto true/false prikazuje da/ne

  const rows = [
    ["Naziv", orNA(charger.title)],
    ["Adresa", orNA(charger.addressLine1)],
    ["Grad", orNA(charger.townRaw || charger.town)],
    ["Poštanski broj", orNA(charger.postcode)],
    ["Broj priključaka", orNA(charger.numberOfPoints)],
    ["Verifikovan", verified],
    ["ID", orNA(charger.chargerId)]
  ];

  const popup = document.createElement("div");

  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.textContent = `${label}: ${value}`;
    popup.append(row);
  }

  return popup;
};
//boji markere
const markerColor = (charger) => {
  if (charger.isRecentlyVerified === true) {
    return "#16a34a";
  }

  if (charger.isRecentlyVerified === false) {
    return "#ea580c";
  }

  return "#64748b";
};
// Displays charger markers and adjusts the map
// to fit the search results.

const showChargers = (data) => {
  markers.clearLayers();

  for (const charger of data.chargers) {
    L.marker([charger.latitude, charger.longitude], {
      icon: L.divIcon({
      className: "charger-marker",
      html: `<span class="charger-pin"
      style="background-color: ${markerColor(charger)}">
      </span>`,
      iconSize: [30, 34],
      iconAnchor: [15, 32],
      popupAnchor: [0, -28]
  })
})
  .bindPopup(popupFor(charger))
  .addTo(markers);
  }

  if (data.chargers.length > 0) {
    map.fitBounds(
      data.chargers.map((charger) => [
        charger.latitude,
        charger.longitude
      ]),
      { padding: [40, 40], maxZoom: 15 }
    );
  } else {
    map.setView(SERBIA_CENTER, 7);
  }

  status.textContent =
    `Prikazano ${data.chargers.length} punjača`;
};

// Šalje zahtev API Gateway-u za preuzimanje punjača prema zadatim kriterijumima pretrage.
// Obrađuje dobijeni JSON odgovor i prosleđuje podatke funkciji showChargers za prikaz na mapi.
const loadChargers = async (town) => {
  if (!API_URL) {
    throw new Error("Nedostaje adresa API-ja");
  }

  if (!town.trim()) {
    status.textContent = "Unesite naziv grada.";
    return;
  }
  status.textContent = "Učitavanje punjača...";

  const verifiedOnly =
  document.querySelector("#verified-only").checked;

  const response = await fetch(
    `${API_URL}/chargers?town=${encodeURIComponent(town)}&verified=${verifiedOnly}`
  );

  if (!response.ok) {
    throw new Error(`HTTP greška: ${response.status}`);
  }
  const data = await response.json();
  showChargers(data);
};

document.querySelector("#search").addEventListener("submit", (event) => {
  event.preventDefault();
  loadChargers(document.querySelector("#town").value).catch((error) => {
    status.textContent = `Greška: ${error.message}. Detalji su u konzoli browsera.`;
  });
});

if (!API_URL) {
  status.textContent = "Dodaj ?api=<URL iz npm run url> na kraj adrese stranice.";
}
