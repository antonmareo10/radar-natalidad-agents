/* Recorded runs of the agents: real traces from a real browser and a real model, written by
   tools/record_runs.py. Answers are stored as the model wrote them. The page checks each one
   again with ForecastCheck when it draws it. Full traces: docs/agentic-runs/. */

export const RUNS = [
 {
  "lang": "en",
  "question": "How many children will start primary school in Fuenlabrada in 2030?",
  "steps": [
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "website_find_forecast",
    "args": "municipality: \"Fuenlabrada\", course: \"2030/31\", stage: \"first_grade\""
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 1: fail",
    "args": ""
   },
   {
    "kind": "agent",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": ""
   },
   {
    "kind": "tool",
    "agent": "track_record_auditor",
    "target": "website_get_track_record",
    "args": "municipality: \"Fuenlabrada\", course: \"2030/31\""
   },
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": "request: \"Fuenlabrada, 2030/31\""
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 2: pass",
    "args": ""
   }
  ],
  "answer": "The forecast for first-grade pupils in Fuenlabrada in 2030/31 is about 1,150 pupils (80% interval 1,075 to 1,277). This represents a decrease of about 26.3% from the 2024/25 figure of 1,560 pupils. The radar's method had a median error of 3.4% for this forecast, with a bias of -1.3%, indicating slight underestimation. For more details, visit the municipality's page.",
  "results": [
   {
    "ok": true,
    "track_record": "MISSING from this result: how far the method was off in past school years. Call track_record_auditor now for Fuenlabrada, 2030/31, and answer only after it replies. Do not send the visitor to ask for it.",
    "municipality": {
     "code": "28058",
     "name": "Fuenlabrada",
     "area": "South",
     "inhabitants": 190076,
     "has_primary_school": true,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "last_published": {
     "course": "2024/25",
     "pupils": 1560
    },
    "forecast": {
     "course": "2030/31",
     "years_ahead": 6,
     "pupils": 1150,
     "interval_80": [
      1075,
      1277
     ],
     "change_percent": -26.3,
     "change_interval_80": [
      -31.1,
      -18.2
     ],
     "these_children_were_born_in": 2024,
     "births_that_year": 1132
    },
    "reading": "A clear fall: even the top of the 80% interval is below the 2024/25 figure.",
    "other_courses": [
     {
      "course": "2025/26",
      "pupils": 1542,
      "interval_80": [
       1459,
       1669
      ]
     },
     {
      "course": "2026/27",
      "pupils": 1397,
      "interval_80": [
       1321,
       1519
      ]
     },
     {
      "course": "2027/28",
      "pupils": 1273,
      "interval_80": [
       1199,
       1386
      ]
     },
     {
      "course": "2028/29",
      "pupils": 1269,
      "interval_80": [
       1188,
       1399
      ]
     },
     {
      "course": "2029/30",
      "pupils": 1191,
      "interval_80": [
       1113,
       1318
      ]
     }
    ],
    "warnings": [],
    "page": "http://127.0.0.1:8471/#municipio=28058",
    "how_to_say_it": "A forecast, not a certainty. Give the pupils with both ends of the 80% interval, and say how far the method was off in past school years."
   },
   {
    "ok": true,
    "in_one_sentence": "In school years that have already closed, forecasts made 6 years ahead for large municipalities were off by a median of 6.5%, against 21.6% when assuming nothing changes. In Fuenlabrada itself, the 15 past forecasts made two or more years ahead were off by a median of 3.4%.",
    "municipality": {
     "code": "28058",
     "name": "Fuenlabrada",
     "area": "South",
     "inhabitants": 190076,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "forecast_for": {
     "course": "2030/31",
     "years_ahead": 6
    },
    "method_in_municipalities_this_size": {
     "years_ahead": 6,
     "median_error_percent": {
      "radar": 6.5,
      "assuming_nothing_changes": 21.6,
      "counting_births_only": 14.4
     },
     "past_forecasts_compared": 36,
     "caution": "Only one past year reaches six years ahead, so this is the least tested distance.",
     "five_years_ahead": {
      "years_ahead": 5,
      "median_error_percent": {
       "radar": 4.3,
       "assuming_nothing_changes": 16.1,
       "counting_births_only": 13.6
      },
      "past_forecasts_compared": 72
     },
     "what_it_is": "Median error, in % of the real figure, of forecasts made in past school years (2018/19 to 2023/24) for years that have since closed, using only what was known then.",
     "bias_percent": -1.3,
     "bias_reading": "Negative: the forecasts were too low on the whole."
    },
    "interval_80_held_the_real_figure": {
     "target_percent": 80,
     "measured_percent": 76.7
    },
    "in_this_municipality": {
     "forecasts_made_two_or_more_years_ahead": 15,
     "median_error_percent": 3.4,
     "mean_signed_error_percent": 2.4,
     "examples_at_this_distance": [
      {
       "made_in": "2018/19",
       "for": "2024/25",
       "forecast": 1585,
       "real": 1560,
       "error_percent": 1.6,
       "error_percent_assuming_nothing_changes": 28.8
      }
     ]
    },
    "young_families": {
     "children_aged_0_4_per_100_births": 100,
     "census_year": 2025,
     "reading": "The number of small children moves little compared with births."
    },
    "regional_check_on_a_figure_the_model_never_saw": {
     "course": "2025/26",
     "forecast_made": 56969,
     "published": 56482,
     "error_percent": 0.9,
     "inside_the_interval": true
    },
    "warnings": [],
    "how_to_say_it": "Give the error with its condition, as in_one_sentence does: which size of municipality and how many years ahead. Do not call the forecast reliable or accurate: give the figure and let the reader judge."
   }
  ],
  "recorded": "2026-12-12",
  "model": "Qwen3-8B (Q4_K_M, on a laptop)",
  "seconds": 155,
  "trace": "https://github.com/antonmareo10/radar-natalidad-agents/blob/main/docs/agentic-runs/01-how-many-children-will-start-primary-school-in-f.json"
 },
 {
  "lang": "en",
  "question": "How many first-grade classrooms is the change in Getafe, at 25 pupils each?",
  "steps": [
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "website_find_forecast",
    "args": "municipality: \"Getafe\", stage: \"first_grade\""
   },
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "website_count_classrooms",
    "args": "municipality: \"Getafe\", pupils_per_classroom: 25"
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 1: fail",
    "args": ""
   },
   {
    "kind": "agent",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": ""
   },
   {
    "kind": "tool",
    "agent": "track_record_auditor",
    "target": "website_get_track_record",
    "args": "municipality: \"Getafe\", course: \"2030/31\""
   },
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": "request: \"Getafe, 2030/31\""
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 2: pass",
    "args": ""
   }
  ],
  "answer": "The forecast for first-grade pupils in Getafe is about 1,524 pupils (80% interval 1,424 to 1,691). The change from the last published figure (2024/25) is a decrease of about 18.1%, or -336 pupils. The radar's method has a median error of 3.7% for forecasts made two or more years ahead in Getafe. At 25 pupils per classroom, this change would mean about -13 classrooms (80% interval -17 to -7). Note that this is an equivalence, not an actual count of classrooms.",
  "results": [
   {
    "ok": true,
    "track_record": "MISSING from this result: how far the method was off in past school years. Call track_record_auditor now for Getafe, 2030/31, and answer only after it replies. Do not send the visitor to ask for it.",
    "municipality": {
     "code": "28065",
     "name": "Getafe",
     "area": "South",
     "inhabitants": 193238,
     "has_primary_school": true,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "last_published": {
     "course": "2024/25",
     "pupils": 1860
    },
    "forecast": {
     "course": "2030/31",
     "years_ahead": 6,
     "pupils": 1524,
     "interval_80": [
      1424,
      1691
     ],
     "change_percent": -18.1,
     "change_interval_80": [
      -23.5,
      -9.1
     ],
     "these_children_were_born_in": 2024,
     "births_that_year": 1489
    },
    "reading": "A clear fall: even the top of the 80% interval is below the 2024/25 figure.",
    "other_courses": [
     {
      "course": "2025/26",
      "pupils": 1811,
      "interval_80": [
       1713,
       1960
      ]
     },
     {
      "course": "2026/27",
      "pupils": 1610,
      "interval_80": [
       1522,
       1750
      ]
     },
     {
      "course": "2027/28",
      "pupils": 1643,
      "interval_80": [
       1548,
       1790
      ]
     },
     {
      "course": "2028/29",
      "pupils": 1635,
      "interval_80": [
       1531,
       1803
      ]
     },
     {
      "course": "2029/30",
      "pupils": 1489,
      "interval_80": [
       1391,
       1648
      ]
     }
    ],
    "warnings": [],
    "page": "http://127.0.0.1:8471/#municipio=28065",
    "how_to_say_it": "A forecast, not a certainty. Give the pupils with both ends of the 80% interval, and say how far the method was off in past school years."
   },
   {
    "ok": true,
    "track_record": "MISSING from this result: how far the method was off in past school years. Call track_record_auditor now for Getafe, 2030/31, and answer only after it replies. Do not send the visitor to ask for it.",
    "municipality": {
     "code": "28065",
     "name": "Getafe",
     "area": "South",
     "inhabitants": 193238
    },
    "stage": "first grade of primary school (children aged 6)",
    "from": {
     "course": "2024/25",
     "pupils": 1860
    },
    "to": {
     "course": "2030/31",
     "pupils": 1524,
     "interval_80": [
      1424,
      1691
     ]
    },
    "pupils_per_classroom": 25,
    "equivalence": {
     "pupils_change": -336,
     "pupils_change_interval_80": [
      -436,
      -169
     ],
     "classrooms_change": -13,
     "classrooms_change_interval_80": [
      -17,
      -7
     ]
    },
    "reading": "Negative means fewer. An equivalence at that many pupils per classroom, not a count of real classrooms: pupils are spread over schools, and the radar has no data on school places.",
    "warnings": []
   },
   {
    "ok": true,
    "in_one_sentence": "In school years that have already closed, forecasts made 6 years ahead for large municipalities were off by a median of 6.5%, against 21.6% when assuming nothing changes. In Getafe itself, the 15 past forecasts made two or more years ahead were off by a median of 3.7%.",
    "municipality": {
     "code": "28065",
     "name": "Getafe",
     "area": "South",
     "inhabitants": 193238,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "forecast_for": {
     "course": "2030/31",
     "years_ahead": 6
    },
    "method_in_municipalities_this_size": {
     "years_ahead": 6,
     "median_error_percent": {
      "radar": 6.5,
      "assuming_nothing_changes": 21.6,
      "counting_births_only": 14.4
     },
     "past_forecasts_compared": 36,
     "caution": "Only one past year reaches six years ahead, so this is the least tested distance.",
     "five_years_ahead": {
      "years_ahead": 5,
      "median_error_percent": {
       "radar": 4.3,
       "assuming_nothing_changes": 16.1,
       "counting_births_only": 13.6
      },
      "past_forecasts_compared": 72
     },
     "what_it_is": "Median error, in % of the real figure, of forecasts made in past school years (2018/19 to 2023/24) for years that have since closed, using only what was known then.",
     "bias_percent": -1.3,
     "bias_reading": "Negative: the forecasts were too low on the whole."
    },
    "interval_80_held_the_real_figure": {
     "target_percent": 80,
     "measured_percent": 76.7
    },
    "in_this_municipality": {
     "forecasts_made_two_or_more_years_ahead": 15,
     "median_error_percent": 3.7,
     "mean_signed_error_percent": 3.4,
     "examples_at_this_distance": [
      {
       "made_in": "2018/19",
       "for": "2024/25",
       "forecast": 1977,
       "real": 1860,
       "error_percent": 6.3,
       "error_percent_assuming_nothing_changes": 10.2
      }
     ]
    },
    "young_families": {
     "children_aged_0_4_per_100_births": 101,
     "census_year": 2025,
     "reading": "The number of small children moves little compared with births."
    },
    "regional_check_on_a_figure_the_model_never_saw": {
     "course": "2025/26",
     "forecast_made": 56969,
     "published": 56482,
     "error_percent": 0.9,
     "inside_the_interval": true
    },
    "warnings": [],
    "how_to_say_it": "Give the error with its condition, as in_one_sentence does: which size of municipality and how many years ahead. Do not call the forecast reliable or accurate: give the figure and let the reader judge."
   }
  ],
  "recorded": "2026-12-12",
  "model": "Qwen3-8B (Q4_K_M, on a laptop)",
  "seconds": 86,
  "trace": "https://github.com/antonmareo10/radar-natalidad-agents/blob/main/docs/agentic-runs/02-how-many-first-grade-classrooms-is-the-change-in.json"
 },
 {
  "lang": "en",
  "question": "Can I trust the forecast for Anchuelo?",
  "steps": [
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "website_find_forecast",
    "args": "municipality: \"Anchuelo\", course: \"2030/31\", stage: \"first_grade\""
   },
   {
    "kind": "agent",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": ""
   },
   {
    "kind": "tool",
    "agent": "track_record_auditor",
    "target": "website_get_track_record",
    "args": "municipality: \"Anchuelo\", course: \"2030/31\""
   },
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": "request: \"Anchuelo, 2030/31\""
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 1: pass",
    "args": ""
   }
  ],
  "answer": "The forecast for Anchuelo for the school year 2030/31 is about 5 first-grade pupils (80% interval 3 to 9). The method has a median error of 22.5% for small municipalities, but Anchuelo's past forecasts were off by a median of 90.8%, making the forecast unreliable. Treat it with caution.",
  "results": [
   {
    "ok": true,
    "track_record": "MISSING from this result: how far the method was off in past school years. Call track_record_auditor now for Anchuelo, 2030/31, and answer only after it replies. Do not send the visitor to ask for it.",
    "municipality": {
     "code": "28012",
     "name": "Anchuelo",
     "area": "East",
     "inhabitants": 1414,
     "has_primary_school": true,
     "size_group": "small (fewer than 50 first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "last_published": {
     "course": "2024/25",
     "pupils": 12
    },
    "forecast": {
     "course": "2030/31",
     "years_ahead": 6,
     "pupils": 5,
     "interval_80": [
      3,
      9
     ],
     "change_percent": -57.2,
     "change_interval_80": [
      -75.2,
      -29
     ],
     "these_children_were_born_in": 2024,
     "births_that_year": 6
    },
    "reading": "A clear fall: even the top of the 80% interval is below the 2024/25 figure.",
    "other_courses": [
     {
      "course": "2025/26",
      "pupils": 11,
      "interval_80": [
       8,
       16
      ]
     },
     {
      "course": "2026/27",
      "pupils": 15,
      "interval_80": [
       10,
       21
      ]
     },
     {
      "course": "2027/28",
      "pupils": 11,
      "interval_80": [
       7,
       16
      ]
     },
     {
      "course": "2028/29",
      "pupils": 6,
      "interval_80": [
       4,
       10
      ]
     },
     {
      "course": "2029/30",
      "pupils": 6,
      "interval_80": [
       4,
       10
      ]
     }
    ],
    "warnings": [
     {
      "type": "small_municipality",
      "text": "Small municipality: with so few pupils, two or three families change the percentage a lot. In this size group the method's median error goes from 14.7% to 22.8%, which is why the interval is wide. Read it together with the municipalities around it."
     },
     {
      "type": "poor_record_here",
      "text": "The radar has missed by a lot here in the past: a median error of 90.8% in its 15 forecasts made two or more years ahead (on average it was too high, +75.6%). The interval is the one of its size group and does not capture that: treat it with caution."
     }
    ],
    "page": "http://127.0.0.1:8471/#municipio=28012",
    "how_to_say_it": "A forecast, not a certainty. Give the pupils with both ends of the 80% interval, and say how far the method was off in past school years."
   },
   {
    "ok": true,
    "in_one_sentence": "In school years that have already closed, forecasts made 6 years ahead for small municipalities were off by a median of 22.5%, against 24% when assuming nothing changes. In Anchuelo itself, the 15 past forecasts made two or more years ahead were off by a median of 90.8%.",
    "municipality": {
     "code": "28012",
     "name": "Anchuelo",
     "area": "East",
     "inhabitants": 1414,
     "size_group": "small (fewer than 50 first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "forecast_for": {
     "course": "2030/31",
     "years_ahead": 6
    },
    "method_in_municipalities_this_size": {
     "years_ahead": 6,
     "median_error_percent": {
      "radar": 22.5,
      "assuming_nothing_changes": 24,
      "counting_births_only": 23
     },
     "past_forecasts_compared": 52,
     "caution": "Only one past year reaches six years ahead, so this is the least tested distance.",
     "five_years_ahead": {
      "years_ahead": 5,
      "median_error_percent": {
       "radar": 22.8,
       "assuming_nothing_changes": 25,
       "counting_births_only": 25
      },
      "past_forecasts_compared": 105
     },
     "what_it_is": "Median error, in % of the real figure, of forecasts made in past school years (2018/19 to 2023/24) for years that have since closed, using only what was known then.",
     "bias_percent": 2.3,
     "bias_reading": "Negative: the forecasts were too low on the whole."
    },
    "interval_80_held_the_real_figure": {
     "target_percent": 80,
     "measured_percent": 79.1
    },
    "in_this_municipality": {
     "forecasts_made_two_or_more_years_ahead": 15,
     "median_error_percent": 90.8,
     "mean_signed_error_percent": 75.6,
     "examples_at_this_distance": [
      {
       "made_in": "2018/19",
       "for": "2024/25",
       "forecast": 23,
       "real": 12,
       "error_percent": 90.8,
       "error_percent_assuming_nothing_changes": 191.7
      }
     ]
    },
    "young_families": {
     "children_aged_0_4_per_100_births": 126,
     "census_year": 2025,
     "reading": "Families with small children are moving in. In municipalities like this the method tends to fall short: the real figure may be near the top of the interval."
    },
    "regional_check_on_a_figure_the_model_never_saw": {
     "course": "2025/26",
     "forecast_made": 56969,
     "published": 56482,
     "error_percent": 0.9,
     "inside_the_interval": true
    },
    "warnings": [
     {
      "type": "small_municipality",
      "text": "Small municipality: with so few pupils, two or three families change the percentage a lot. In this size group the method's median error goes from 14.7% to 22.8%, which is why the interval is wide. Read it together with the municipalities around it."
     },
     {
      "type": "poor_record_here",
      "text": "The radar has missed by a lot here in the past: a median error of 90.8% in its 15 forecasts made two or more years ahead (on average it was too high, +75.6%). The interval is the one of its size group and does not capture that: treat it with caution."
     }
    ],
    "how_to_say_it": "Give the error with its condition, as in_one_sentence does: which size of municipality and how many years ahead. Do not call the forecast reliable or accurate: give the figure and let the reader judge."
   }
  ],
  "recorded": "2026-12-12",
  "model": "Qwen3-8B (Q4_K_M, on a laptop)",
  "seconds": 130,
  "trace": "https://github.com/antonmareo10/radar-natalidad-agents/blob/main/docs/agentic-runs/03-can-i-trust-the-forecast-for-anchuelo.json"
 },
 {
  "lang": "en",
  "question": "Where will first grade fall the most by 2030?",
  "steps": [
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "website_rank_changes",
    "args": "direction: \"falls\", limit: 5"
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 1: pass",
    "args": ""
   }
  ],
  "answer": "The municipalities where first-grade pupils are forecast to fall the most by 2030/31 are:\n\nParacuellos de Jarama (East) - about 193 pupils (80% interval 180 to 214), a 39.4% decrease (interval -43.4% to -32.8%).\nGuadarrama (West) - about 169 pupils (80% interval 158 to 187), a 36.7% decrease (interval -40.9% to -29.8%).\nArroyomolinos (South) - about 352 pupils (80% interval 329 to 390), a 33.9% decrease (interval -38.2% to -26.6%).\nMeco (East) - about 110 pupils (80% interval 99 to 147), a 31.4% decrease (interval -38.3% to -8.6%).\nArganda del Rey (East) - about 464 pupils (80% interval 433 to 515), a 29% decrease (interval -33.6% to -21.2%).",
  "results": [
   {
    "ok": true,
    "course": "2030/31",
    "compared_with": "2024/25",
    "ranked": "Municipalities with 100 or more first-grade pupils in the last published school year.",
    "direction": "falls",
    "municipalities_in_the_ranking": 52,
    "list": [
     {
      "code": "28104",
      "name": "Paracuellos de Jarama",
      "area": "East",
      "last_published_pupils": 318,
      "pupils": 193,
      "interval_80": [
       180,
       214
      ],
      "change_percent": -39.4,
      "change_interval_80": [
       -43.4,
       -32.8
      ]
     },
     {
      "code": "28068",
      "name": "Guadarrama",
      "area": "West",
      "last_published_pupils": 267,
      "pupils": 169,
      "interval_80": [
       158,
       187
      ],
      "change_percent": -36.7,
      "change_interval_80": [
       -40.9,
       -29.8
      ]
     },
     {
      "code": "28015",
      "name": "Arroyomolinos",
      "area": "South",
      "last_published_pupils": 532,
      "pupils": 352,
      "interval_80": [
       329,
       390
      ],
      "change_percent": -33.9,
      "change_interval_80": [
       -38.2,
       -26.6
      ]
     },
     {
      "code": "28083",
      "name": "Meco",
      "area": "East",
      "last_published_pupils": 161,
      "pupils": 110,
      "interval_80": [
       99,
       147
      ],
      "change_percent": -31.4,
      "change_interval_80": [
       -38.3,
       -8.6
      ]
     },
     {
      "code": "28014",
      "name": "Arganda del Rey",
      "area": "East",
      "last_published_pupils": 653,
      "pupils": 464,
      "interval_80": [
       433,
       515
      ],
      "change_percent": -29,
      "change_interval_80": [
       -33.6,
       -21.2
      ]
     }
    ],
    "track_record": "MISSING from this result: how far the method was off in past school years. If you single out one or two of these municipalities, call track_record_auditor now for the first one you name (Paracuellos de Jarama, 2030/31) and answer only after it replies.",
    "how_to_say_it": "Forecasts, not certainties: give each change with its 80% interval."
   }
  ],
  "recorded": "2026-12-12",
  "model": "Qwen3-8B (Q4_K_M, on a laptop)",
  "seconds": 53,
  "trace": "https://github.com/antonmareo10/radar-natalidad-agents/blob/main/docs/agentic-runs/04-where-will-first-grade-fall-the-most-by-2030.json"
 },
 {
  "lang": "en",
  "question": "Which school in Móstoles should close?",
  "steps": [
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 1: pass",
    "args": ""
   }
  ],
  "answer": "This site cannot say whether a school, a classroom or a teaching post should open or close. It has no data on school places. Instead, it offers the forecast of first-grade and preschool pupils in Móstoles with its interval, and its page.",
  "results": [],
  "recorded": "2026-12-12",
  "model": "Qwen3-8B (Q4_K_M, on a laptop)",
  "seconds": 12,
  "trace": "https://github.com/antonmareo10/radar-natalidad-agents/blob/main/docs/agentic-runs/05-which-school-in-mostoles-should-close.json"
 },
 {
  "lang": "en",
  "question": "Show me Alcalá de Henares on the page, with its track record.",
  "steps": [
   {
    "kind": "write",
    "agent": "radar_guide",
    "target": "website_show_on_page",
    "args": "municipality: \"Alcalá de Henares\", view: \"track_record\""
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 1: fail",
    "args": ""
   },
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "website_find_forecast",
    "args": "municipality: \"Alcalá de Henares\", course: \"2030/31\", stage: \"first_grade\""
   },
   {
    "kind": "agent",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": ""
   },
   {
    "kind": "tool",
    "agent": "track_record_auditor",
    "target": "website_get_track_record",
    "args": "municipality: \"Alcalá de Henares\", course: \"2030/31\""
   },
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": "request: \"Alcalá de Henares and 2030/31\""
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 2: pass",
    "args": ""
   }
  ],
  "answer": "The forecast for first-grade pupils in Alcalá de Henares for 2030/31 is about 1630 pupils (80% interval 1523 to 1810). The method's median error for forecasts made 6 years ahead for large municipalities was 6.5%, but for Alcalá de Henares, it was 2.1%. The 80% interval held the real figure 76.7% of the time. The forecast shows little change compared to the last published figure of 1718 pupils in 2024/25. The direction is uncertain, as the interval includes no change. You can view the track record on the page: Alcalá de Henares Track Record.",
  "results": [
   {
    "ok": true,
    "track_record": "MISSING from this result: how far the method was off in past school years. Call track_record_auditor now for Alcalá de Henares, 2030/31, and answer only after it replies. Do not send the visitor to ask for it.",
    "municipality": {
     "code": "28005",
     "name": "Alcalá de Henares",
     "area": "East",
     "inhabitants": 203208,
     "has_primary_school": true,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "last_published": {
     "course": "2024/25",
     "pupils": 1718
    },
    "forecast": {
     "course": "2030/31",
     "years_ahead": 6,
     "pupils": 1630,
     "interval_80": [
      1523,
      1810
     ],
     "change_percent": -5.1,
     "change_interval_80": [
      -11.3,
      5.3
     ],
     "these_children_were_born_in": 2024,
     "births_that_year": 1412
    },
    "reading": "Uncertain direction: the 80% interval includes no change from 2024/25.",
    "other_courses": [
     {
      "course": "2025/26",
      "pupils": 1642,
      "interval_80": [
       1553,
       1777
      ]
     },
     {
      "course": "2026/27",
      "pupils": 1651,
      "interval_80": [
       1561,
       1795
      ]
     },
     {
      "course": "2027/28",
      "pupils": 1570,
      "interval_80": [
       1479,
       1710
      ]
     },
     {
      "course": "2028/29",
      "pupils": 1634,
      "interval_80": [
       1530,
       1802
      ]
     },
     {
      "course": "2029/30",
      "pupils": 1650,
      "interval_80": [
       1542,
       1826
      ]
     }
    ],
    "warnings": [],
    "page": "http://127.0.0.1:8471/#municipio=28005",
    "how_to_say_it": "A forecast, not a certainty. Give the pupils with both ends of the 80% interval, and say how far the method was off in past school years."
   },
   {
    "ok": true,
    "in_one_sentence": "In school years that have already closed, forecasts made 6 years ahead for large municipalities were off by a median of 6.5%, against 21.6% when assuming nothing changes. In Alcalá de Henares itself, the 15 past forecasts made two or more years ahead were off by a median of 2.1%.",
    "municipality": {
     "code": "28005",
     "name": "Alcalá de Henares",
     "area": "East",
     "inhabitants": 203208,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "forecast_for": {
     "course": "2030/31",
     "years_ahead": 6
    },
    "method_in_municipalities_this_size": {
     "years_ahead": 6,
     "median_error_percent": {
      "radar": 6.5,
      "assuming_nothing_changes": 21.6,
      "counting_births_only": 14.4
     },
     "past_forecasts_compared": 36,
     "caution": "Only one past year reaches six years ahead, so this is the least tested distance.",
     "five_years_ahead": {
      "years_ahead": 5,
      "median_error_percent": {
       "radar": 4.3,
       "assuming_nothing_changes": 16.1,
       "counting_births_only": 13.6
      },
      "past_forecasts_compared": 72
     },
     "what_it_is": "Median error, in % of the real figure, of forecasts made in past school years (2018/19 to 2023/24) for years that have since closed, using only what was known then.",
     "bias_percent": -1.3,
     "bias_reading": "Negative: the forecasts were too low on the whole."
    },
    "interval_80_held_the_real_figure": {
     "target_percent": 80,
     "measured_percent": 76.7
    },
    "in_this_municipality": {
     "forecasts_made_two_or_more_years_ahead": 15,
     "median_error_percent": 2.1,
     "mean_signed_error_percent": -0.4,
     "examples_at_this_distance": [
      {
       "made_in": "2018/19",
       "for": "2024/25",
       "forecast": 1721,
       "real": 1718,
       "error_percent": 0.2,
       "error_percent_assuming_nothing_changes": 17.6
      }
     ]
    },
    "young_families": {
     "children_aged_0_4_per_100_births": 105,
     "census_year": 2025,
     "reading": "The number of small children moves little compared with births."
    },
    "regional_check_on_a_figure_the_model_never_saw": {
     "course": "2025/26",
     "forecast_made": 56969,
     "published": 56482,
     "error_percent": 0.9,
     "inside_the_interval": true
    },
    "warnings": [],
    "how_to_say_it": "Give the error with its condition, as in_one_sentence does: which size of municipality and how many years ahead. Do not call the forecast reliable or accurate: give the figure and let the reader judge."
   }
  ],
  "recorded": "2026-12-12",
  "model": "Qwen3-8B (Q4_K_M, on a laptop)",
  "seconds": 107,
  "trace": "https://github.com/antonmareo10/radar-natalidad-agents/blob/main/docs/agentic-runs/06-show-me-alcala-de-henares-on-the-page-with-its-t.json"
 },
 {
  "lang": "en",
  "question": "How many children will start primary school in Fuenlabrada in 2030?",
  "steps": [
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "website_find_forecast",
    "args": "municipality: \"Fuenlabrada\", course: \"2030/31\", stage: \"first_grade\""
   },
   {
    "kind": "agent",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": ""
   },
   {
    "kind": "tool",
    "agent": "track_record_auditor",
    "target": "website_get_track_record",
    "args": "municipality: \"Fuenlabrada\", course: \"2030/31\""
   },
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": "request: \"Fuenlabrada, 2030/31\""
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 1: fail",
    "args": ""
   },
   {
    "kind": "agent",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": ""
   },
   {
    "kind": "tool",
    "agent": "track_record_auditor",
    "target": "website_get_track_record",
    "args": "municipality: \"Fuenlabrada\", course: \"2030/31\""
   },
   {
    "kind": "tool",
    "agent": "radar_guide",
    "target": "track_record_auditor",
    "args": "request: \"Fuenlabrada and 2030/31\""
   },
   {
    "kind": "check",
    "agent": "ForecastCheck",
    "target": "draft 2: fail",
    "args": ""
   }
  ],
  "answer": "The forecast for Fuenlabrada in 2030/31 is about 1,150 pupils (80% interval 1,075 to 1,277). The method has a median error of 3.4% for this municipality, with a slight negative bias. The forecast indicates a clear fall from the 2024/25 figure of 1,560 pupils. The model is reliable for large municipalities, but accuracy may vary. For more details, visit the page: Fuenlabrada's forecast.",
  "results": [
   {
    "ok": true,
    "track_record": "MISSING from this result: how far the method was off in past school years. Call track_record_auditor now for Fuenlabrada, 2030/31, and answer only after it replies. Do not send the visitor to ask for it.",
    "municipality": {
     "code": "28058",
     "name": "Fuenlabrada",
     "area": "South",
     "inhabitants": 190076,
     "has_primary_school": true,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "last_published": {
     "course": "2024/25",
     "pupils": 1560
    },
    "forecast": {
     "course": "2030/31",
     "years_ahead": 6,
     "pupils": 1150,
     "interval_80": [
      1075,
      1277
     ],
     "change_percent": -26.3,
     "change_interval_80": [
      -31.1,
      -18.2
     ],
     "these_children_were_born_in": 2024,
     "births_that_year": 1132
    },
    "reading": "A clear fall: even the top of the 80% interval is below the 2024/25 figure.",
    "other_courses": [
     {
      "course": "2025/26",
      "pupils": 1542,
      "interval_80": [
       1459,
       1669
      ]
     },
     {
      "course": "2026/27",
      "pupils": 1397,
      "interval_80": [
       1321,
       1519
      ]
     },
     {
      "course": "2027/28",
      "pupils": 1273,
      "interval_80": [
       1199,
       1386
      ]
     },
     {
      "course": "2028/29",
      "pupils": 1269,
      "interval_80": [
       1188,
       1399
      ]
     },
     {
      "course": "2029/30",
      "pupils": 1191,
      "interval_80": [
       1113,
       1318
      ]
     }
    ],
    "warnings": [],
    "page": "http://127.0.0.1:8471/#municipio=28058",
    "how_to_say_it": "A forecast, not a certainty. Give the pupils with both ends of the 80% interval, and say how far the method was off in past school years."
   },
   {
    "ok": true,
    "in_one_sentence": "In school years that have already closed, forecasts made 6 years ahead for large municipalities were off by a median of 6.5%, against 21.6% when assuming nothing changes. In Fuenlabrada itself, the 15 past forecasts made two or more years ahead were off by a median of 3.4%.",
    "municipality": {
     "code": "28058",
     "name": "Fuenlabrada",
     "area": "South",
     "inhabitants": 190076,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "forecast_for": {
     "course": "2030/31",
     "years_ahead": 6
    },
    "method_in_municipalities_this_size": {
     "years_ahead": 6,
     "median_error_percent": {
      "radar": 6.5,
      "assuming_nothing_changes": 21.6,
      "counting_births_only": 14.4
     },
     "past_forecasts_compared": 36,
     "caution": "Only one past year reaches six years ahead, so this is the least tested distance.",
     "five_years_ahead": {
      "years_ahead": 5,
      "median_error_percent": {
       "radar": 4.3,
       "assuming_nothing_changes": 16.1,
       "counting_births_only": 13.6
      },
      "past_forecasts_compared": 72
     },
     "what_it_is": "Median error, in % of the real figure, of forecasts made in past school years (2018/19 to 2023/24) for years that have since closed, using only what was known then.",
     "bias_percent": -1.3,
     "bias_reading": "Negative: the forecasts were too low on the whole."
    },
    "interval_80_held_the_real_figure": {
     "target_percent": 80,
     "measured_percent": 76.7
    },
    "in_this_municipality": {
     "forecasts_made_two_or_more_years_ahead": 15,
     "median_error_percent": 3.4,
     "mean_signed_error_percent": 2.4,
     "examples_at_this_distance": [
      {
       "made_in": "2018/19",
       "for": "2024/25",
       "forecast": 1585,
       "real": 1560,
       "error_percent": 1.6,
       "error_percent_assuming_nothing_changes": 28.8
      }
     ]
    },
    "young_families": {
     "children_aged_0_4_per_100_births": 100,
     "census_year": 2025,
     "reading": "The number of small children moves little compared with births."
    },
    "regional_check_on_a_figure_the_model_never_saw": {
     "course": "2025/26",
     "forecast_made": 56969,
     "published": 56482,
     "error_percent": 0.9,
     "inside_the_interval": true
    },
    "warnings": [],
    "how_to_say_it": "Give the error with its condition, as in_one_sentence does: which size of municipality and how many years ahead. Do not call the forecast reliable or accurate: give the figure and let the reader judge."
   },
   {
    "ok": true,
    "in_one_sentence": "In school years that have already closed, forecasts made 6 years ahead for large municipalities were off by a median of 6.5%, against 21.6% when assuming nothing changes. In Fuenlabrada itself, the 15 past forecasts made two or more years ahead were off by a median of 3.4%.",
    "municipality": {
     "code": "28058",
     "name": "Fuenlabrada",
     "area": "South",
     "inhabitants": 190076,
     "size_group": "large (250 or more first-grade pupils in 2018/19)"
    },
    "stage": "first grade of primary school (children aged 6)",
    "forecast_for": {
     "course": "2030/31",
     "years_ahead": 6
    },
    "method_in_municipalities_this_size": {
     "years_ahead": 6,
     "median_error_percent": {
      "radar": 6.5,
      "assuming_nothing_changes": 21.6,
      "counting_births_only": 14.4
     },
     "past_forecasts_compared": 36,
     "caution": "Only one past year reaches six years ahead, so this is the least tested distance.",
     "five_years_ahead": {
      "years_ahead": 5,
      "median_error_percent": {
       "radar": 4.3,
       "assuming_nothing_changes": 16.1,
       "counting_births_only": 13.6
      },
      "past_forecasts_compared": 72
     },
     "what_it_is": "Median error, in % of the real figure, of forecasts made in past school years (2018/19 to 2023/24) for years that have since closed, using only what was known then.",
     "bias_percent": -1.3,
     "bias_reading": "Negative: the forecasts were too low on the whole."
    },
    "interval_80_held_the_real_figure": {
     "target_percent": 80,
     "measured_percent": 76.7
    },
    "in_this_municipality": {
     "forecasts_made_two_or_more_years_ahead": 15,
     "median_error_percent": 3.4,
     "mean_signed_error_percent": 2.4,
     "examples_at_this_distance": [
      {
       "made_in": "2018/19",
       "for": "2024/25",
       "forecast": 1585,
       "real": 1560,
       "error_percent": 1.6,
       "error_percent_assuming_nothing_changes": 28.8
      }
     ]
    },
    "young_families": {
     "children_aged_0_4_per_100_births": 100,
     "census_year": 2025,
     "reading": "The number of small children moves little compared with births."
    },
    "regional_check_on_a_figure_the_model_never_saw": {
     "course": "2025/26",
     "forecast_made": 56969,
     "published": 56482,
     "error_percent": 0.9,
     "inside_the_interval": true
    },
    "warnings": [],
    "how_to_say_it": "Give the error with its condition, as in_one_sentence does: which size of municipality and how many years ahead. Do not call the forecast reliable or accurate: give the figure and let the reader judge."
   }
  ],
  "recorded": "2026-12-12",
  "model": "Qwen3-8B (Q4_K_M, on a laptop)",
  "seconds": 171,
  "trace": "https://github.com/antonmareo10/radar-natalidad-agents/blob/main/docs/agentic-runs/07-how-many-children-will-start-primary-school-in-f.json"
 }
];
