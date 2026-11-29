import citiesJson from "@/data/indianCities.json";
import scenariosJson from "@/data/evaluatorScenarios.json";
import { CityPresetSchema, EvaluatorScenarioSchema } from "@/types/prana";
import { z } from "zod";

export const CURATED_INDIAN_CITIES = z.array(CityPresetSchema).parse(citiesJson);
export const EVALUATOR_SCENARIOS = z.array(EvaluatorScenarioSchema).parse(scenariosJson);
