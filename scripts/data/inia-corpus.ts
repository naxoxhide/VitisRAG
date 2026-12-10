export interface IniaSeedDoc {
  id: string;
  document_title: string;
  section_heading: string;
  valley_applicability: string[];
  pathogen_tag: "oidio" | "botrytis" | "emv" | "heladas";
  content: string;
  metadata: {
    institution: string;
    year: number;
    citation_code: string;
    key_thresholds: string[];
  };
}

export const INIA_CORPUS: IniaSeedDoc[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    document_title: "Boletín INIA N° 445 — Manejo Integrado de Oídio de la Vid en Valles Costeros de Chile",
    section_heading: "Epidemiología térmica y susceptibilidad varietal en Chardonnay",
    valley_applicability: ["Casablanca", "San Antonio", "Limarí", "Maipo"],
    pathogen_tag: "oidio",
    content:
      "Erysiphe necator (oídio de la vid) desarrolla infecciones activas en una ventana térmica entre 6 °C y 33 °C, con óptimo biológico entre 20 °C y 27 °C. A diferencia de otros hongos, no requiere agua libre sobre la hoja: humedad relativa alta y nubosidad costera en el Valle de Casablanca favorecen la germinación de conidias y el desarrollo de micelio pulverulento blanco-grisáceo en haz y envés foliar. Chardonnay presenta alta susceptibilidad desde brotación hasta envero, por lo que focos tempranos deben contenerse antes del cierre de racimo.",
    metadata: {
      institution: "INIA La Platina",
      year: 2024,
      citation_code: "INIA-445-OIDIO-TEMP",
      key_thresholds: ["temp_6_33C", "optimo_20_27C", "chardonnay_envero"],
    },
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    document_title: "Manual Fitosanitario INIA / PUC — Estrategia Anti-Resistencia FRAC para Oídio en Chile",
    section_heading: "Rotación de grupos FRAC ante 22,6% de resistencia fungicida detectada en Chile",
    valley_applicability: ["Casablanca", "Maipo", "Colchagua", "Maule", "Aconcagua"],
    pathogen_tag: "oidio",
    content:
      "Monitoreos nacionales en viñedos chilenos (INIA / Pontificia Universidad Católica) han detectado un 22,6% de aislados de Erysiphe necator con pérdida de sensibilidad o resistencia a fungicidas sitio-específicos (especialmente inhibidores QoI/estrobilurinas FRAC 11 y DMI/triazoles FRAC 3). Se prohíbe aplicar consecutivamente el mismo grupo FRAC: se recomienda alternar azufre mojable o espolvoreo (FRAC M02, cuidando temperaturas < 30 °C para evitar fitotoxicidad), triazoles (FRAC 3), SDHI (FRAC 7), quinoxifen/proquinazid (FRAC 13) y productos biológicos o bicarbonato de potasio cerca de envero para respetar carencias enológicas.",
    metadata: {
      institution: "INIA / PUC Chile",
      year: 2024,
      citation_code: "INIA-PUC-FRAC-22.6",
      key_thresholds: ["resistencia_22_6_pct", "rotacion_FRAC", "azufre_menor_30C"],
    },
  },
  {
    id: "22222222-2222-4222-8222-222222222201",
    document_title: "Boletín Técnico INIA / UTalca — Pudrición Gris (Botrytis cinerea) en Uva Vinífera",
    section_heading: "Ventana de riesgo climático 15–23 °C y horas de mojado foliar",
    valley_applicability: ["Casablanca", "San Antonio", "Maule", "Curicó", "Itata"],
    pathogen_tag: "botrytis",
    content:
      "Botrytis cinerea requiere temperaturas entre 15 °C y 23 °C combinadas con agua libre o periodos prolongados de mojado foliar (leaf wetness >= 6 horas acumuladas o lluvias/neblinas costeras persistentes) para desencadenar brotes epidémicos de pudrición gris. En variedades de racimo compacto como Chardonnay y Pinot Noir durante envero y madurez, microfisuras en las bayas aceleran la esporulación grisácea. El índice combinado de temperatura 15–23 °C y mojado foliar elevado obliga a activar alertas tempranas de manejo de canopia y protección localizada.",
    metadata: {
      institution: "INIA / Universidad de Talca",
      year: 2024,
      citation_code: "INIA-UTALCA-BOTRYTIS-CLIMA",
      key_thresholds: ["temp_15_23C", "mojado_foliar_alto", "envero_racimo_compacto"],
    },
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    document_title: "Guía de Manejo Integrado INIA — Control Cultural y Rotación FRAC para Botrytis cinerea",
    section_heading: "Deshoje de zona de racimos y alternancia química/biológica en envero",
    valley_applicability: ["Casablanca", "Maipo", "Colchagua", "Maule", "Cauquenes"],
    pathogen_tag: "botrytis",
    content:
      "Para reducir la presión de Botrytis cinerea sin inducir cepas resistentes (considerando el historial de 22,6% de resistencia a fungicidas registrado en patógenos vitícolas en Chile), se debe combinar manejo cultural inmediato —deshoje moderado en cara oriente para incrementar ventilación y reducir horas de mojado del racimo, evitando exceso de nitrógeno y riego— con aplicaciones dirigidas (o spot-spraying de precisión) rotando grupos FRAC: hidroxianilidas (FRAC 17, fenhexamida), fenilpirroles (FRAC 12, fludioxonil), anilinopirimidinas (FRAC 9, ciprodinil) y biofungicidas a base de Bacillus subtilis o Trichoderma spp. respetando períodos de carencia pre-vendimia.",
    metadata: {
      institution: "INIA Chile",
      year: 2024,
      citation_code: "INIA-BOTRYTIS-FRAC-CANOPIA",
      key_thresholds: ["rotacion_FRAC_9_12_17", "deshoje_ventilacion", "spot_spray"],
    },
  },
  {
    id: "33333333-3333-4333-8333-333333333301",
    document_title: "Manual UTalca / INIA — Enfermedades de la Madera de la Vid (EMV) en Chile",
    section_heading: "Diagnóstico foliar de Yesca ('hoja atigrada') y complejo fúngico vascular",
    valley_applicability: ["Casablanca", "Maipo", "Colchagua", "Curicó", "Maule", "Cauquenes"],
    pathogen_tag: "emv",
    content:
      "Las Enfermedades de la Madera de la Vid (EMV), causadas por complejos fúngicos como Phaeomoniella chlamydospora, Phaeoacremonium spp., Eutypa lata y Botryosphaeriaceae, se manifiestan en verano y envero mediante el síntoma foliar característico de 'hoja atigrada' (clorosis y necrosis internerval amarillenta o pardo-rojiza delimitada por nervaduras verdes) acompañado de caída del vigor (NDVI local reducido) y necrosis sectorial en brazos. Los fungicidas foliares NO curan infecciones vasculares ya establecidas en la madera.",
    metadata: {
      institution: "Universidad de Talca / INIA",
      year: 2024,
      citation_code: "UTALCA-INIA-EMV-DIAG",
      key_thresholds: ["hoja_atigrada", "sin_cura_foliar", "caida_ndvi"],
    },
  },
  {
    id: "33333333-3333-4333-8333-333333333302",
    document_title: "Protocolo INIA / UTalca — Prevención Post-Poda y Cirugía de Madera para EMV",
    section_heading: "Protección inmediata de heridas de poda, desinfección y renovación de brazos",
    valley_applicability: ["Casablanca", "Maipo", "Colchagua", "Maule", "Cauquenes", "Itata"],
    pathogen_tag: "emv",
    content:
      "La principal vía de ingreso de las EMV son las heridas de poda invernal expuestas a esporas transportadas por lluvia y viento. Protocolo obligatorio post-poda: 1) Marcar georreferenciadamente las cepas sintomáticas en verano para podarlas al final del cuartel; 2) Evitar podar durante lluvias o dentro de las 48 h posteriores; 3) Sellar inmediatamente todo corte > 2 cm con pasta fungicida o biocontrolador a base de Trichoderma atroviride (aplicable dentro de las primeras 24 h post-poda); 4) Desinfectar tijeras de poda entre cepas enfermas; 5) Ejecutar cirugía de madera / renovación de tronco desde brotes basales sanos y retirar restos de poda del huerto.",
    metadata: {
      institution: "INIA Quilamapu / UTalca",
      year: 2024,
      citation_code: "INIA-EMV-POSTPODA",
      key_thresholds: ["proteccion_post_poda", "trichoderma_heridas", "desinfeccion_tijeras"],
    },
  },
  {
    id: "44444444-4444-4444-8444-444444444401",
    document_title: "Boletín Agroclimático INIA Raihuén — Heladas Primaverales en Viñedos del Secano Interior",
    section_heading: "Umbrales críticos de daño (-2 °C a -4 °C) en brotación en Cauquenes",
    valley_applicability: ["Cauquenes", "Maule", "Itata", "Bio-Bío", "Casablanca"],
    pathogen_tag: "heladas",
    content:
      "Durante el estado fenológico de brotación (punta verde a 3–5 hojas desplegadas), las yemas y brotes tiernos de vid (cv. País, Pinot Noir y Chardonnay) sufren necrosis celular irreversible al exponerse a heladas radiativas entre -2,0 °C y -4,0 °C. En el Secano Interior de Cauquenes, temperaturas mínimas registradas entre -2,8 °C y -3,2 °C provocan marchitez acuosa, ennegrecimiento de ápices y colapso foliar que NO debe confundirse con ataques fúngicos ni tratarse con fungicidas curativos innecesarios.",
    metadata: {
      institution: "INIA Raihuén (Cauquenes)",
      year: 2024,
      citation_code: "INIA-RAIHUEN-HELADAS-2A4",
      key_thresholds: ["helada_-2_a_-4C", "brotacion_critica", "cauquenes_secano"],
    },
  },
  {
    id: "44444444-4444-4444-8444-444444444402",
    document_title: "Guía INIA — Mitigación Activa/Pasiva y Recuperación Post-Helada en Vid",
    section_heading: "Protocolo de respuesta tras temperaturas de -2,8 °C a -3,2 °C en brotación",
    valley_applicability: ["Cauquenes", "Maule", "Casablanca", "Curicó"],
    pathogen_tag: "heladas",
    content:
      "Ante alertas de heladas entre -2 °C y -4 °C en brotación: aplicar manejo pasivo previo (mantener suelo desnudo, compacto y húmedo sin maleza alta para maximizar radiación nocturna, evitar laboreo reciente) y activar sistemas de control activo (aspersión sobre-foliar continua o torres de viento si están disponibles). Tras un evento de -2,8 °C a -3,2 °C: esperar 7 a 10 días antes de intervenir para evaluar la brotación de yemas secundarias/latentes, evitar fertilización nitrogenada excesiva inmediata, proteger tejidos necrosados solo si sobrevienen lluvias (riesgo secundario de Botrytis) y ajustar la carga en poda verde.",
    metadata: {
      institution: "INIA Quilamapu / Raihuén",
      year: 2024,
      citation_code: "INIA-POST-HELADA-RECUP",
      key_thresholds: ["esperar_7_10_dias", "yemas_secundarias", "control_pasivo_activo"],
    },
  },
];
