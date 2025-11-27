/* ===========================
   CARREGAR INDICADORES (CSV)
   =========================== */
fetch("../Dados/indicadores.csv")
    .then(r => r.text())
    .then(txt => {
        const lines = txt.trim().split("\n").slice(1);
        const data = {};
        for (const ln of lines) {
            const [dist, ano, val] = ln.split(",");
            if (!data[dist]) data[dist] = {};
            data[dist][ano] = parseFloat(val);
        }
        window.indicadores = data;
        render(); // tenta renderizar depois de carregar
    });

/* ===========================
   CONFIGURAÇÃO DO MAPA
   =========================== */
const GEOJSON_URL = "../Dados/distritos.geojson";

let geojsonData = null;
let layer = null;

// Inicia o mapa
var map = L.map('map').setView([-23.55, -46.63], 11);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
}).addTo(map);

/* ===========================
   LEGENDA PROFISSIONAL
   =========================== */
var legenda = L.control({ position: 'bottomright' });

legenda.onAdd = function (map) {
    var div = L.DomUtil.create('div', 'info legend');

    const faixas = [
        { limit: "0.0", cor: "#1565C0" },   // azul forte
        { limit: "0.5", cor: "#64B5F6" },   // azul claro
        { limit: "1.0", cor: "#FFD54F" },   // amarelo
        { limit: "1.5", cor: "#FFB74D" },   // laranja claro
        { limit: "2.0", cor: "#FF7961" },   // laranja
        { limit: "2.5", cor: "#FF5252" },   // vermelho claro
        { limit: "3.0", cor: "#D32F2F" },   // vermelho médio
        { limit: "3.5", cor: "#B00020" },   // vermelho intenso
        { limit: "4.0+", cor: "#800000" }   // vinho escuro
    ];

    div.innerHTML = "<b>Taxa por 100 mil</b><br>";

    faixas.forEach(f => {
        div.innerHTML +=
            `<i style="
                background:${f.cor};
                width:18px;
                height:18px;
                float:left;
                margin-right:8px;
                opacity:0.85;
                border-radius:3px;"></i> ${f.limit}<br>`;
    });

    return div;
};

legenda.addTo(map);

/* ===========================
   ESCALA DE CORES (0.5 em 0.5)
   =========================== */
function color(v) {
    if (v >= 4.0) return "#800000";  // vinho escuro
    if (v >= 3.5) return "#B00020";
    if (v >= 3.0) return "#D32F2F";
    if (v >= 2.5) return "#FF5252";
    if (v >= 2.0) return "#FF7961";
    if (v >= 1.5) return "#FFB74D";
    if (v >= 1.0) return "#FFD54F";
    if (v >= 0.5) return "#64B5F6";
    return "#1565C0"; // azul forte
}

/* ===========================
   FUNÇÃO DE RENDERIZAÇÃO
   =========================== */
function render() {
    if (!window.indicadores || !geojsonData) return;

    const ano = document.getElementById("ano").value;

    if (layer) layer.remove();

    layer = L.geoJSON(geojsonData, {
        style: f => {
            const d = f.properties.ds_nome; // Nome do distrito
            const v = window.indicadores[d]?.[ano] ?? 0;
            return {
                color: "#333",
                weight: 1,
                fillColor: color(v),
                fillOpacity: 0.75
            };
        },
        onEachFeature: (f, l) => {
            const d = f.properties.ds_nome;
            const v = window.indicadores[d]?.[ano] ?? 0;

            l.bindPopup(`
                <b>${d}</b><br>
                Ano ${ano}: <b>${v.toFixed(2)}</b>
            `);
        }
    }).addTo(map);
}

/* ===========================
   CARREGA O GEOJSON
   =========================== */
fetch(GEOJSON_URL)
    .then(r => r.json())
    .then(j => {
        geojsonData = j;
        render();
    });

/* ===========================
   FILTRO DE ANO
   =========================== */
document.addEventListener("change", e => {
    if (e.target.id === "ano") render();
});
