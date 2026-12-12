/* Radar de natalidad municipal — the method, in short English texts that the agents can read
   (get_method). The same content as the "Cómo se calcula y cuánto se equivoca" section of the
   page and the README; a test checks the figures quoted here against resultados/resumen.json. */

export const METHOD_TOPICS = ["idea", "formula", "backtest", "intervals", "where_it_fails", "data_sources", "limits"];

export const METHOD = {
  idea: {
    title: "The idea: these children have already been born",
    text: "A child who starts the first grade of primary school in the 2030/31 school year turns 6 in 2030, so was born in 2024. The births of 2024 are already published, so first grade can be forecast up to 2030/31 without assuming anything about future births. Preschool (ages 3 to 5) can be forecast up to 2027/28 for the same reason.",
  },
  formula: {
    title: "How a forecast is worked out",
    text: "Forecast of first-grade pupils = the municipality's births six years earlier × the municipality's own factor × a regional correction. The factor is measured in the municipality's own enrolment: preschool pupils aged 3 to 5 per child born there in those three cohorts. It captures families moving in or out and children who go to school in another town. The regional correction (1.0227 with base 2024/25) aligns the preschool scale with the first-grade scale. Births alone are not enough: they are counted by the mother's residence, pupils by the school's municipality.",
  },
  backtest: {
    title: "The backtest: forecasting the past with only what was known then",
    text: "The method is run as if it were a past school year (bases 2018/19 to 2023/24), using only data up to that year, and its forecasts for 1 to 6 years ahead are compared with what then happened. A test checks that no forecast uses later data. Errors are reported by size of municipality and by years ahead, next to two simple alternatives: assuming nothing changes, and counting births only. One check the model never saw: for 2025/26 it forecast 56,969 first-grade pupils in the region and the provisional published figure is 56,482 (0.9% off, inside the interval). Ten specifications were tried and the one with the lowest median error was kept, on the same sample, so its errors are somewhat optimistic.",
  },
  intervals: {
    title: "The 80% interval",
    text: "Every forecast comes with an 80% interval. Its ends are the 10% and 90% quantiles of the real backtest errors in municipalities of the same size group, for the same number of years ahead. So the interval is as wide as the method's past mistakes. Measured on forecasts made without the year being evaluated, the 80% intervals contained the real figure in 78.2% of cases for first grade. The city of Madrid uses the large municipalities' errors; the regional total uses the errors of the long regional series (1999/00 to 2025/26).",
  },
  where_it_fails: {
    title: "Where it fails",
    text: "Small municipalities (fewer than 50 first-grade pupils): a median error of 15% to 23% with any method, and very wide intervals; two or three families change the percentage. Municipalities that gain young families: the more children aged 0 to 4 per birth, the more the method falls short. Towns that school a whole district's children, such as Buitrago del Lozoya, where it has missed by 34% on average at 2 to 4 years ahead. A change of migration cycle: municipal intervals come from 2018 to 2024, stable years. Each municipality's page warns when its own past error is above 15%.",
  },
  data_sources: {
    title: "Data",
    text: "Seven resources from the open data catalogue of the Comunidad de Madrid (datos.comunidad.madrid), all under a Creative Commons Attribution licence: births by the mother's municipality of residence (1985 to 2024), pupils enrolled by municipality and school year (2018/19 to 2024/25), the regional first-grade series from 1999/00, the annual census of children aged 0 to 4, the population register and the municipal boundaries. The URL, date, size and SHA-256 hash of each download are recorded. No source from outside the regional catalogue is used.",
  },
  limits: {
    title: "What the radar does not know",
    text: "It has no data on school places or capacity, so it cannot say whether a school, a classroom or a teaching post is needed or not: classrooms are only an equivalence at a number of pupils per classroom. It does not split public and publicly funded private schools, does not forecast the whole of primary school, and cannot go below the municipality (no births by district of the city of Madrid). It is a prototype with no users or clients yet, and a forecast is not a certainty.",
  },
};
