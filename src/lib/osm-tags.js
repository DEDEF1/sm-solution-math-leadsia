// Catálogo de tags do OpenStreetMap usadas pelo agente de captação.
// Compartilhado entre a tela do agente (rótulos) e o backend (consulta Overpass QL).

export const OSM_SEGMENTS = {
  "Clínicas e consultórios": [
    ["amenity", "clinic"],
    ["amenity", "dentist"],
    ["amenity", "doctors"],
    ["healthcare", "clinic"],
    ["healthcare", "dentist"],
  ],
  "Restaurantes e food service": [
    ["amenity", "restaurant"],
    ["amenity", "fast_food"],
    ["amenity", "cafe"],
    ["amenity", "bar"],
    ["amenity", "ice_cream"],
  ],
  "Comércio e varejo": [
    ["shop", "clothes"],
    ["shop", "furniture"],
    ["shop", "electronics"],
    ["shop", "hardware"],
    ["shop", "shoes"],
    ["shop", "florist"],
  ],
  "Indústria": [
    ["man_made", "works"],
    ["office", "company"],
    ["craft", "metal_construction"],
    ["craft", "carpenter"],
  ],
  "Logística e transportes": [
    ["office", "logistics"],
    ["office", "moving_company"],
  ],
  "Construção civil": [
    ["craft", "builder"],
    ["craft", "electrician"],
    ["craft", "plumber"],
    ["craft", "painter"],
    ["office", "construction_company"],
  ],
  "Imobiliárias": [
    ["office", "estate_agent"],
    ["office", "property_management"],
  ],
  "Advocacia": [
    ["office", "lawyer"],
    ["office", "notary"],
  ],
  "Contabilidade": [
    ["office", "accountant"],
    ["office", "tax_advisor"],
  ],
  "Salões de beleza e estética": [
    ["shop", "beauty"],
    ["shop", "hairdresser"],
    ["shop", "massage"],
  ],
  "Academias": [
    ["leisure", "fitness_centre"],
    ["leisure", "sports_centre"],
  ],
  "Educação": [
    ["amenity", "school"],
    ["amenity", "language_school"],
    ["amenity", "driving_school"],
    ["amenity", "college"],
    ["office", "educational_institution"],
  ],
  "Oficinas e automotivo": [
    ["shop", "car_repair"],
    ["shop", "car"],
    ["shop", "tyres"],
    ["shop", "car_parts"],
    ["amenity", "car_wash"],
  ],
  "Prestadores de serviços": [
    ["shop", "travel_agency"],
    ["shop", "laundry"],
    ["shop", "dry_cleaning"],
    ["craft", "photographer"],
  ],
  "Agronegócio": [
    ["shop", "agrarian"],
    ["shop", "garden_centre"],
  ],
  "Tecnologia": [
    ["office", "it"],
    ["office", "telecommunication"],
  ],
};

export const OSM_PLACE_TYPES = {
  "Farmácia": [["amenity", "pharmacy"]],
  "Padaria": [["shop", "bakery"]],
  "Supermercado / mercado": [
    ["shop", "supermarket"],
    ["shop", "convenience"],
  ],
  "Hotel / pousada": [
    ["tourism", "hotel"],
    ["tourism", "guest_house"],
  ],
  "Posto de combustível": [["amenity", "fuel"]],
  "Pet shop / veterinária": [
    ["shop", "pet"],
    ["amenity", "veterinary"],
  ],
  "Clínica odontológica": [
    ["amenity", "dentist"],
    ["healthcare", "dentist"],
  ],
  "Restaurante": [["amenity", "restaurant"]],
  "Salão de beleza": [
    ["shop", "hairdresser"],
    ["shop", "beauty"],
  ],
  "Academia": [["leisure", "fitness_centre"]],
  "Oficina mecânica": [["shop", "car_repair"]],
  "Escola": [["amenity", "school"]],
  "Escritório de advocacia": [["office", "lawyer"]],
  "Contabilidade": [["office", "accountant"]],
};

export const OSM_PLACE_TYPE_OPTIONS = Object.keys(OSM_PLACE_TYPES);

// Rótulo legível para cada par tag=valor (tipo de estabelecimento tem prioridade).
export const OSM_TAG_LABELS = (() => {
  const map = {};
  for (const [label, tags] of Object.entries(OSM_SEGMENTS)) {
    for (const [k, v] of tags) if (!map[`${k}=${v}`]) map[`${k}=${v}`] = label;
  }
  for (const [label, tags] of Object.entries(OSM_PLACE_TYPES)) {
    for (const [k, v] of tags) map[`${k}=${v}`] = label;
  }
  return map;
})();

// Chaves usadas para descobrir a categoria de um estabelecimento retornado.
export const OSM_CATEGORY_KEYS = ["amenity", "healthcare", "shop", "office", "craft", "tourism", "leisure", "man_made"];

/** Combina segmentos e tipos de estabelecimento em uma lista única de tags OSM. */
export function tagsForSelection(segments, placeTypes) {
  const seen = new Set();
  const tags = [];
  for (const label of [...(segments || []), ...(placeTypes || [])]) {
    const group = OSM_SEGMENTS[label] || OSM_PLACE_TYPES[label];
    if (!group) continue;
    for (const [k, v] of group) {
      const key = `${k}=${v}`;
      if (seen.has(key)) continue;
      seen.add(key);
      tags.push([k, v]);
    }
  }
  return tags.slice(0, 12);
}

/** Cidades usadas quando o administrador não informa cidade alguma. */
export const BR_CITIES = [
  { city: "São Paulo", uf: "SP", region: "Sudeste" },
  { city: "Rio de Janeiro", uf: "RJ", region: "Sudeste" },
  { city: "Belo Horizonte", uf: "MG", region: "Sudeste" },
  { city: "Vitória", uf: "ES", region: "Sudeste" },
  { city: "Campinas", uf: "SP", region: "Sudeste" },
  { city: "Curitiba", uf: "PR", region: "Sul" },
  { city: "Porto Alegre", uf: "RS", region: "Sul" },
  { city: "Florianópolis", uf: "SC", region: "Sul" },
  { city: "Londrina", uf: "PR", region: "Sul" },
  { city: "Salvador", uf: "BA", region: "Nordeste" },
  { city: "Recife", uf: "PE", region: "Nordeste" },
  { city: "Fortaleza", uf: "CE", region: "Nordeste" },
  { city: "Natal", uf: "RN", region: "Nordeste" },
  { city: "Maceió", uf: "AL", region: "Nordeste" },
  { city: "João Pessoa", uf: "PB", region: "Nordeste" },
  { city: "São Luís", uf: "MA", region: "Nordeste" },
  { city: "Brasília", uf: "DF", region: "Centro-Oeste" },
  { city: "Goiânia", uf: "GO", region: "Centro-Oeste" },
  { city: "Cuiabá", uf: "MT", region: "Centro-Oeste" },
  { city: "Campo Grande", uf: "MS", region: "Centro-Oeste" },
  { city: "Manaus", uf: "AM", region: "Norte" },
  { city: "Belém", uf: "PA", region: "Norte" },
  { city: "Porto Velho", uf: "RO", region: "Norte" },
  { city: "Palmas", uf: "TO", region: "Norte" },
  { city: "Rio Branco", uf: "AC", region: "Norte" },
  { city: "Macapá", uf: "AP", region: "Norte" },
  { city: "Boa Vista", uf: "RR", region: "Norte" },
];