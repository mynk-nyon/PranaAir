import { PROFILE_LABELS } from "@/lib/aqiStyles";
import { SUSTAINABILITY_CONSTANTS } from "@/lib/sustainability";
import type {
  AirQualitySnapshot,
  CommuteAdvisorResponse,
  DailyActionPlanResponse,
  HouseholdProfile,
  HourlyPoint,
  IndoorAirGuideResponse,
} from "@/types/prana";

const SENSITIVE_PROFILES = new Set(["senior_citizen", "family_young_children", "working_parent"]);
const BUS_CO2_PER_PKM = 0.042;
const CARPOOL_CO2_PER_PKM = SUSTAINABILITY_CONSTANTS.CAR_CO2_KG_PER_KM / 2.5;

type TimeBlock = DailyActionPlanResponse["time_blocks"][number];
type SeverityBand = "low" | "moderate" | "high" | "severe" | "unknown";

interface PlanContext {
  city: string;
  profileLabel: string;
  band: SeverityBand;
  isSensitive: boolean;
  pm25Text: string;
  aqiText: string;
  obsTime: string;
  cleanestNote: string;
}

function extractPm25AndAqi(snapshot: AirQualitySnapshot): { pm25: number | null; usAqi: number | null } {
  const pm25Item = snapshot.pollutants.find((p) => p.code === "pm2_5");
  return { pm25: pm25Item?.value ?? null, usAqi: snapshot.primary_aqi.value };
}

function severityBand(pm25: number | null, usAqi: number | null): SeverityBand {
  if (usAqi !== null) {
    if (usAqi <= 100) return "low";
    if (usAqi <= 150) return "moderate";
    if (usAqi <= 200) return "high";
    return "severe";
  }
  if (pm25 !== null) {
    if (pm25 <= 35) return "low";
    if (pm25 <= 55) return "moderate";
    if (pm25 <= 150) return "high";
    return "severe";
  }
  return "unknown";
}

function slicePeriodPm25Range(hourly: HourlyPoint[], startHour: number, endHour: number): string | null {
  const vals: number[] = [];
  for (const pt of hourly.slice(0, 36)) {
    if (!pt.timestamp.includes("T") || pt.pm2_5 === null) continue;
    const hour = Number.parseInt(pt.timestamp.split("T")[1].slice(0, 2), 10);
    if (!Number.isNaN(hour) && hour >= startHour && hour <= endHour) vals.push(pt.pm2_5);
  }
  return vals.length ? `${Math.min(...vals).toFixed(1)}–${Math.max(...vals).toFixed(1)} μg/m³` : null;
}

function buildMorningBlock(snapshot: AirQualitySnapshot, profile: HouseholdProfile, ctx: PlanContext): TimeBlock {
  let exerciseAction = "Outdoor walking, jogging, or cycling is suitable; prefer parks or low-traffic streets.";
  let exerciseReason = `Current PM2.5 (${ctx.pm25Text}) and AQI (${ctx.aqiText}) indicate relatively dispersed morning air.`;
  let ventAction = "Open cross-ventilating windows for 20–30 minutes to refresh indoor CO₂.";

  if (ctx.band === "high" || ctx.band === "severe") {
    exerciseAction =
      "Move morning exercise indoors (mobility, yoga, or indoor cycling) and wear a snug N95/FFP2 respirator if outdoor travel or school drop-off is unavoidable.";
    exerciseReason = `Cool winter morning boundary-layer inversions trap fine particulates near ground level; current readings show PM2.5 at ${ctx.pm25Text} (AQI ${ctx.aqiText}), which elevates inhaled dose during brisk breathing.`;
    ventAction = "Keep exterior windows and balcony doors closed through mid-morning.";
  } else if (ctx.band === "moderate") {
    exerciseAction =
      ctx.isSensitive || profile.profile_type === "outdoor_athlete"
        ? "Keep outdoor sessions light-to-moderate away from arterial roads, or shift high-intensity runs to midday."
        : "Proceed with moderate morning activity on green/low-traffic lanes; avoid main road intersections.";
    exerciseReason = `Current PM2.5 is ${ctx.pm25Text} (AQI ${ctx.aqiText}); traffic-corridor spikes can push local exposure higher for ${ctx.profileLabel.toLowerCase()} routines.`;
    ventAction = "Limit morning cross-ventilation to 10–15 minutes unless traffic smoke is visible.";
  }

  const commuteAction =
    profile.commute_method === "solo_car" || profile.commute_method === "solo_two_wheeler"
      ? `Switch today's ${profile.commute_distance_km_one_way.toFixed(0)} km one-way trip to Metro/enclosed public transit or batch errands into a single journey.`
      : `Continue using enclosed/low-emission transit (${profile.commute_method.replace(/_/g, " ")}) and combine any return errands.`;

  return {
    period: "morning",
    label: "Morning Routine",
    time_window: "06:00 – 11:30",
    window_outlook: "Highest inversion risk between sunrise and 09:30 in Indian winter conditions.",
    estimated_pm2_5_range: slicePeriodPm25Range(snapshot.hourly_trend, 6, 11),
    recommendations: [
      {
        pillar: "Low-Emission Daily Routines",
        title: "Morning Activity & Respiratory Protection",
        recommended_action: exerciseAction,
        reason: exerciseReason,
        supporting_data: `Observed ${ctx.obsTime} (${snapshot.source.timezone}): PM2.5 = ${ctx.pm25Text}, ${snapshot.primary_aqi.standard} = ${ctx.aqiText}.`,
        expected_benefit: "Reduces peak morning particulate inhalation when breathing rate is elevated.",
        limitations_or_uncertainty: "Regional model estimates (Open-Meteo CAMS) may understate hyper-local roadside or construction dust peaks.",
        priority: ctx.band === "high" || ctx.band === "severe" ? "high" : "medium",
      },
      {
        pillar: "Low-Emission Daily Routines",
        title: "Smart Morning Commute & Trip Planning",
        recommended_action: commuteAction,
        reason: `Tailored for ${ctx.profileLabel} (${profile.work_schedule}): enclosed rail reduces both tailpipe CO₂ and personal road-corridor inhalation compared with open two-wheelers.`,
        supporting_data: `Profile commute: ${profile.commute_method.replace(/_/g, " ")}, ${profile.commute_distance_km_one_way.toFixed(1)} km one-way.`,
        expected_benefit: "Cuts per-km transport CO₂ while shielding commuters from exhaust plumes at traffic signals.",
        limitations_or_uncertainty: "Actual exposure inside transit depends on station crowding and train filtration.",
        priority: "high",
      },
      {
        pillar: "Indoor Air Quality Optimization",
        title: "Morning Window & Draft Control",
        recommended_action: ventAction,
        reason: "Preventing cool smog-laden outdoor air from pooling indoors keeps baseline bedroom PM2.5 lower.",
        supporting_data: `Cleanest upcoming window: ${ctx.cleanestNote}.`,
        expected_benefit: "Avoids unnecessary morning infiltration spike.",
        limitations_or_uncertainty: "Older window frames still allow infiltration; wet-seal gaps where practical.",
        priority: "medium",
      },
    ],
  };
}

function buildAfternoonBlock(snapshot: AirQualitySnapshot, profile: HouseholdProfile, ctx: PlanContext): TimeBlock {
  const ventAction =
    ctx.band === "high" || ctx.band === "severe"
      ? `Use the cleanest forecasted window (${ctx.cleanestNote}) for a brief 15–20 minute controlled cross-ventilation if outdoor haze visibly clears; otherwise rely on kitchen exhaust.`
      : `Open opposite-side windows for 25–30 minutes during ${ctx.cleanestNote} to flush indoor CO₂ and cooking aerosols.`;

  return {
    period: "afternoon",
    label: "Afternoon Window",
    time_window: "12:00 – 16:30",
    window_outlook: "Thermal mixing usually creates the lowest particulate concentrations of the day.",
    estimated_pm2_5_range: slicePeriodPm25Range(snapshot.hourly_trend, 12, 16),
    recommendations: [
      {
        pillar: "Indoor Air Quality Optimization",
        title: "Strategic Midday Ventilation",
        recommended_action: ventAction,
        reason: "Daytime solar heating raises the atmospheric mixing height, diluting trapped surface pollutants.",
        supporting_data: `Upcoming forecast cleanest 3h window: ${ctx.cleanestNote}.`,
        expected_benefit: "Refreshes indoor oxygen/CO₂ levels with lower outdoor PM2.5 penalty than morning or night.",
        limitations_or_uncertainty: "On stagnant overcast winter days, midday dispersion improvement can remain modest.",
        priority: "medium",
      },
      {
        pillar: "Low-Emission Daily Routines",
        title: "Combine Errands & Shift Outdoor Tasks",
        recommended_action:
          "Schedule necessary outdoor errands, elder medical visits, or light walks during midday rather than dusk, and combine grocery/pharmacy stops into one loop.",
        reason: "Consolidating trips eliminates cold-start vehicle emissions and takes advantage of better midday dispersion.",
        supporting_data: `Household size: ${profile.household_size}; Peak pollution forecast: ${snapshot.peak_pollution_window || "evening hours"}.`,
        expected_benefit: "Avoids 1–2 extra short motorized trips and lowers cumulative PM2.5 exposure.",
        limitations_or_uncertainty: "Work schedules may restrict midday flexibility; batch stops along the return commute if needed.",
        priority: "medium",
      },
    ],
  };
}

function buildEveningBlock(snapshot: AirQualitySnapshot, profile: HouseholdProfile, ctx: PlanContext): TimeBlock {
  const eveningRange = slicePeriodPm25Range(snapshot.hourly_trend, 17, 22);
  const purifierAction = profile.has_air_purifier
    ? ctx.band === "high" || ctx.band === "severe"
      ? "Run HEPA air purifier on Medium/High for 45–60 minutes before bedtime in occupied bedrooms, then switch to Sleep/Auto mode overnight."
      : "Run HEPA purifier on Auto/Eco mode in the primary bedroom during evening cooking and sleeping hours."
    : "Create a low-dust 'clean room' bedroom: keep doors/windows latched after 17:30, wet-mop floors (never dry sweep), and place a damp rolled towel along major door gaps.";

  return {
    period: "evening",
    label: "Evening & Next-Day Prep",
    time_window: "17:00 – 22:30",
    window_outlook: "Evening traffic peak + falling temperatures rapidly rebuild ground-level smog.",
    estimated_pm2_5_range: eveningRange,
    recommendations: [
      {
        pillar: "Indoor Air Quality Optimization",
        title: "Bedroom Air Protection & Filtration",
        recommended_action: purifierAction,
        reason: "Evening cooling traps vehicular and cooking emissions overnight, affecting 7–8 hours of sleep exposure.",
        supporting_data: `Air purifier available: ${profile.has_air_purifier ? "Yes" : "No (low-cost containment mode)"}; Evening forecast PM2.5: ${eveningRange || ctx.pm25Text}.`,
        expected_benefit: "Lowers overnight indoor fine particle concentration during prolonged sleep hours.",
        limitations_or_uncertainty: "Without an indoor PM2.5 sensor, actual indoor reduction depends on room sealing and purifier CADR.",
        priority: "high",
      },
      {
        pillar: "Indoor Air Quality Optimization",
        title: "Zero-Combustion Kitchen & Home Practices",
        recommended_action:
          "Always run kitchen exhaust or crack only the kitchen window while frying/tadka, avoid incense sticks (agarbatti), dhoop, or scented candles tonight, and wet-wipe dusty surfaces.",
        reason: "Indoor combustion sources can spike indoor PM2.5 above outdoor levels even with closed windows.",
        supporting_data: `Household profile: ${ctx.profileLabel} (size ${profile.household_size}).`,
        expected_benefit: "Prevents avoidable indoor PM2.5 and ultrafine particle surges.",
        limitations_or_uncertainty: "Cultural/religious practices vary; even reducing duration or ventilating the specific room helps.",
        priority: "high",
      },
      {
        pillar: "Sustainable Alternatives & Impact",
        title: "Prepare Next-Day Low-Emission Commute",
        recommended_action:
          "Pack N95 masks, recharge transit smartcard, and confirm carpool/metro timing tonight so tomorrow's rush doesn't force a solo vehicle trip.",
        reason: "Pre-commute preparation is the single strongest predictor of sticking to Metro or carpooling on busy mornings.",
        supporting_data: `City: ${ctx.city}; Peak window outlook: ${snapshot.peak_pollution_window || "early morning & late evening"}.`,
        expected_benefit: "Sustains weekly CO₂ and fuel savings without morning stress.",
        limitations_or_uncertainty: "Last-mile transit availability varies by neighbourhood.",
        priority: "low",
      },
    ],
  };
}

/** Generate Morning, Afternoon, and Evening action blocks grounded in live air quality. */
export function buildDailyActionPlan(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
): DailyActionPlanResponse {
  const { pm25, usAqi } = extractPm25AndAqi(snapshot);
  const pm25Text = pm25 !== null ? `${pm25.toFixed(1)} μg/m³` : "unavailable";
  const aqiText = usAqi !== null ? `${usAqi} (${snapshot.primary_aqi.standard})` : "unavailable";
  const profileLabel = PROFILE_LABELS[profile.profile_type] ?? "Household";

  const ctx: PlanContext = {
    city: snapshot.location.city,
    profileLabel,
    band: severityBand(pm25, usAqi),
    isSensitive: SENSITIVE_PROFILES.has(profile.profile_type),
    pm25Text,
    aqiText,
    obsTime: snapshot.source.observation_time_local,
    cleanestNote: snapshot.cleanest_upcoming_window || "midday afternoon hours (typically 13:00–16:00)",
  };

  return {
    city: ctx.city,
    profile_type: profileLabel,
    generated_at_utc: new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00"),
    aqi_summary: `${snapshot.primary_aqi.standard}: ${aqiText} (${snapshot.primary_aqi.category}) • PM2.5: ${pm25Text}`,
    source_provider: snapshot.source.provider_name,
    generation_mode: "deterministic_engine",
    time_blocks: [
      buildMorningBlock(snapshot, profile, ctx),
      buildAfternoonBlock(snapshot, profile, ctx),
      buildEveningBlock(snapshot, profile, ctx),
    ],
  };
}

/** Compare urban commute modes while explicitly separating CO2 emissions from personal exposure. */
export function buildCommuteComparison(
  snapshot: AirQualitySnapshot,
  oneWayDistanceKm: number,
): CommuteAdvisorResponse {
  const { pm25, usAqi } = extractPm25AndAqi(snapshot);
  const band = severityBand(pm25, usAqi);
  const roundTripKm = oneWayDistanceKm * 2;
  const soloCarCo2 = Math.round(roundTripKm * SUSTAINABILITY_CONSTANTS.CAR_CO2_KG_PER_KM * 100) / 100;
  const severeSmog = band === "high" || band === "severe";
  const walkViable = oneWayDistanceKm <= 4 && !severeSmog;

  const rawOptions = [
    {
      mode: "remote_hybrid",
      label: "Remote Work / Shift Timing",
      co2: 0,
      exposure: "low" as const,
      rationale: "Eliminates road-corridor travel entirely during peak rush hours.",
      adv: ["Zero commute tailpipe emissions", "Avoids peak traffic exposure"],
      dis: ["Only feasible for desk-based roles or flexible days"],
      score: severeSmog ? 90 : 75,
    },
    {
      mode: "metro_rail",
      label: "Urban Metro Rail (+ Short Last Mile)",
      co2: Math.round(roundTripKm * SUSTAINABILITY_CONSTANTS.METRO_CO2_KG_PER_PKM * 100) / 100,
      exposure: severeSmog ? ("moderate" as const) : ("low" as const),
      rationale: "Enclosed / underground stations and AC coaches buffer riders from direct tailpipe exhaust compared with open roads.",
      adv: ["~84% lower CO₂/km than solo petrol car", "Predictable travel time, lower roadside exhaust inhalation"],
      dis: ["Requires first/last-mile connection; wear N95 during outdoor walk in smog"],
      score: 96,
    },
    {
      mode: "public_bus",
      label: "AC / Electric Public Bus",
      co2: Math.round(roundTripKm * BUS_CO2_PER_PKM * 100) / 100,
      exposure: severeSmog ? ("elevated" as const) : ("moderate" as const),
      rationale: "High passenger occupancy lowers emissions per person; non-AC buses experience open-window road dust.",
      adv: ["~75% lower CO₂/km than solo car", "Affordable and widely connected"],
      dis: ["Road congestion delays; non-AC buses expose riders to roadside PM"],
      score: 82,
    },
    {
      mode: "carpool",
      label: "Carpool / Shared Cab (2–3 Riders)",
      co2: Math.round(roundTripKm * CARPOOL_CO2_PER_PKM * 100) / 100,
      exposure: "moderate" as const,
      rationale: "Cabin recirculation mode filters coarse dust; splits fuel and emissions across riders.",
      adv: ["60% lower per-person CO₂ than solo driving", "Enclosed cabin shields against dust"],
      dis: ["Still contributes to road congestion; requires schedule coordination"],
      score: 78,
    },
    {
      mode: "walk_cycle",
      label: "Walking or Cycling",
      co2: 0,
      exposure: severeSmog ? ("high" as const) : ("moderate" as const),
      rationale: "Zero tailpipe emissions, but increased breathing rate (2–4x rest) elevates inhaled PM2.5 dose when outdoor air is unhealthy.",
      adv: ["Zero fuel cost and zero emissions", "Great cardiovascular benefit on clean days"],
      dis: [
        severeSmog
          ? "High personal PM2.5 inhalation dose during severe smog or next to heavy diesel traffic"
          : "Not practical beyond ~4–5 km in heavy rain or heat",
      ],
      score: walkViable ? 88 : 35,
    },
    {
      mode: "solo_two_wheeler",
      label: "Solo Two-Wheeler",
      co2: Math.round(roundTripKm * SUSTAINABILITY_CONSTANTS.TWO_WHEELER_CO2_KG_PER_KM * 100) / 100,
      exposure: "high" as const,
      rationale: "Lowest motorized fuel burn, yet riders sit directly in exhaust wakes with zero cabin barrier.",
      adv: ["Lower CO₂ and fuel than a solo car", "Fast through congestion"],
      dis: ["Highest direct roadside PM2.5 & NO₂ inhalation exposure; N95 under helmet essential"],
      score: 45,
    },
    {
      mode: "solo_car",
      label: "Solo Petrol Car",
      co2: soloCarCo2,
      exposure: "moderate" as const,
      rationale: "Cabin AC recirculation reduces personal particle intake vs open riders, but generates highest per-person tailpipe CO₂ and urban congestion.",
      adv: ["Door-to-door shelter with cabin AC recirculation"],
      dis: ["Highest per-person CO₂ and fuel cost; worsens urban NO₂/PM congestion"],
      score: 40,
    },
  ];

  const best = rawOptions.reduce((a, b) => (b.score > a.score ? b : a));
  const pm25Str = pm25 !== null ? `${pm25.toFixed(1)} μg/m³` : "unavailable";

  return {
    city: snapshot.location.city,
    one_way_distance_km: oneWayDistanceKm,
    current_pm2_5: pm25,
    current_us_aqi: usAqi,
    recommended_mode: best.mode,
    recommendation_summary: `For a ${oneWayDistanceKm.toFixed(1)} km one-way commute in ${snapshot.location.city} (current PM2.5: ${pm25Str}), ${best.label} offers the strongest balance of low emissions and controlled personal exposure.`,
    emissions_vs_exposure_note:
      "Important distinction: Tailpipe emissions (kg CO₂ emitted to the atmosphere) are separate from personal pollution exposure (PM2.5/NO₂ you inhale). For example, cycling emits 0 kg CO₂, yet in severe smog it causes higher personal lung dose than riding inside an air-conditioned Metro coach.",
    calculation_assumptions: [
      `Solo petrol car baseline: ${SUSTAINABILITY_CONSTANTS.CAR_CO2_KG_PER_KM.toFixed(3)} kg CO₂/km over ${roundTripKm.toFixed(1)} km round trip.`,
      `Urban Metro rail baseline: ${SUSTAINABILITY_CONSTANTS.METRO_CO2_KG_PER_PKM.toFixed(3)} kg CO₂/passenger-km.`,
      `AC/Electric Bus baseline: ${BUS_CO2_PER_PKM.toFixed(3)} kg CO₂/passenger-km; Carpool assumes 2.5 occupants.`,
      "Personal exposure categories are qualitative comparisons based on enclosure and exertion level, not exact μg inhaled.",
    ],
    options: rawOptions.map((o) => ({
      mode: o.mode,
      label: o.label,
      estimated_co2_kg_round_trip: o.co2,
      co2_savings_vs_solo_car_kg: Math.round(Math.max(0, soloCarCo2 - o.co2) * 100) / 100,
      relative_pollution_exposure: o.exposure,
      exposure_rationale: o.rationale,
      advantages: o.adv,
      disadvantages: o.dis,
      is_recommended: o.mode === best.mode,
    })),
  };
}

/** Generate practical indoor air optimization guidance adapted to live outdoor pollution. */
export function buildIndoorAirGuide(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
): IndoorAirGuideResponse {
  const { pm25, usAqi } = extractPm25AndAqi(snapshot);
  const band = severityBand(pm25, usAqi);
  const cleanest = snapshot.cleanest_upcoming_window || "13:00–16:00 midday window";

  let ventWindow = "Outdoor air is relatively clean; open windows morning and midday for healthy fresh-air exchange.";
  let purifierSched = profile.has_air_purifier
    ? "Eco/Auto mode only during cooking or dusty sweeping."
    : "Natural cross-ventilation is effective today; keep basic dust hygiene.";

  if (band === "high" || band === "severe") {
    ventWindow = `Brief 10–15 min cross-ventilation ONLY during ${cleanest}; keep tightly sealed at dawn/dusk.`;
    purifierSched = profile.has_air_purifier
      ? "Run HEPA purifier continuously in occupied rooms (Medium/High during evening peak, Auto/Sleep overnight)."
      : "Without a purifier, prioritize bedroom draft-sealing, wet mopping, and exhaust-assisted cooking.";
  } else if (band === "moderate") {
    ventWindow = `Open cross-windows for 20–30 min during ${cleanest}; close during evening rush hour.`;
    purifierSched = profile.has_air_purifier
      ? "Operate HEPA purifier in bedrooms from 19:00 to 07:00 on Auto/Eco mode."
      : "Ventilate at midday, keep bedroom doors shut near busy roads, and avoid indoor smoke.";
  }

  const cadrGuidance =
    "Target 4–5 Air Changes per Hour (ACH) for severe Indian winter smog: for a typical 150 sq ft (14 m²) bedroom with 9 ft ceilings (~38 m³), choose a true HEPA (H13) unit with Clean Air Delivery Rate (CADR) ≥ 200–250 m³/h. Place 30–50 cm away from walls/curtains and avoid corner obstructions.";

  return {
    city: snapshot.location.city,
    outdoor_pm2_5: pm25,
    outdoor_us_aqi: usAqi,
    recommended_ventilation_window: ventWindow,
    purifier_schedule_advice: purifierSched,
    cadr_guidance: cadrGuidance,
    sections: [
      {
        category: "ventilation",
        title: "Smart Window & Ventilation Timing",
        summary: ventWindow,
        budget_tier: "zero_cost",
        action_steps: [
          "Check the hourly PM2.5 trend before opening windows; avoid 06:00–09:30 and 18:30–23:00 winter inversions.",
          "Use cross-ventilation (two opposite windows open briefly) rather than leaving one window cracked all day.",
          "Add low-cost foam weatherstripping or door sweeps to bedrooms facing busy roads.",
        ],
        evidence_and_limitations:
          "Natural ventilation dilutes indoor CO₂ and cooking fumes, but brings in outdoor PM2.5 whenever ambient air exceeds indoor levels.",
      },
      {
        category: "air_purification",
        title: "HEPA Air Purifier Placement, CADR & Maintenance",
        summary: purifierSched,
        budget_tier: "equipment",
        action_steps: [
          cadrGuidance,
          "Close bedroom doors and windows while the purifier runs so it cleans a bounded air volume.",
          "Vacuum or gently wipe the washable pre-filter every 10–14 days during winter smog; replace main HEPA filter every 6–12 months (not washed with water).",
          "Avoid 'ionizer / ozone-generating' modes, as ozone irritates airways.",
        ],
        evidence_and_limitations:
          "True HEPA H13 filters capture ≥99.95% of 0.3 μm particles in the air passing through them, but effectiveness drops sharply if windows remain open or CADR is undersized.",
      },
      {
        category: "household_practices",
        title: "Zero-Cost Household Pollution Reduction",
        summary: "Eliminating indoor combustion often cuts peak bedroom PM2.5 faster than running a purifier alone.",
        budget_tier: "low_cost",
        action_steps: [
          "Turn on the kitchen chimney/exhaust fan 2 minutes before high-heat frying or tadka and keep it on 10 minutes after.",
          "Avoid burning agarbatti (incense), dhoop, mosquito coils, or scented candles inside closed winter rooms.",
          "Wet-mop floors and damp-wipe shelves instead of dry broom sweeping or feather dusting (which re-suspends settled PM10/PM2.5).",
          "Leave outdoor shoes at the entryway to keep tracked heavy dust out of living areas.",
        ],
        evidence_and_limitations:
          "Indoor activities like frying and incense burning routinely generate short-term PM2.5 spikes above 200–500 μg/m³ in unventilated rooms.",
      },
      {
        category: "indoor_plants",
        title: "Indoor Plants: Realistic Benefits & Limitations",
        summary:
          "Houseplants improve visual comfort and indoor humidity slightly, but CANNOT replace HEPA filtration or ventilation for PM2.5.",
        budget_tier: "low_cost",
        action_steps: [
          "Keep hardy indoor plants (e.g., Snake Plant, Spider Plant, Peace Lily) for biophilic calm and dust-wiping on leaves.",
          "Wipe plant leaves weekly with a damp cloth so settled dust doesn't accumulate.",
          "Avoid damp, moldy potting soil in poorly ventilated bedrooms if family members have asthma or dust-mite allergies.",
        ],
        evidence_and_limitations:
          "Scientific chamber studies show you would need dozens to hundreds of plants per square meter to match a single mechanical air purifier's CADR. Never rely on plants as a substitute for HEPA filtration or source control.",
      },
    ],
  };
}
