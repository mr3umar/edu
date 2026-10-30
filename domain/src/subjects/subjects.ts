// The subjects with display names, colours and icons: a proposal for the
// backend's listSubjects (specs/learning.d.ts), from the SUBJECTS list.
// color: the subject's own hue (white text on it ≥ 4.5:1, charts, dots).
// tints: the soft card fill and its deep ink (design-system.md, Colour
// roles), for light and dark; ink on tint ≥ 4.5:1 in both.
// icon: a Lucide icon name (lucide.dev), as the apps draw them.

export const SUBJECTS = [
  {
    "key": "general-education",
    "name": {
      "ar": "التعليم العام",
      "en": "General education"
    },
    "description": "General education programs covering foundational knowledge and multiple subjects, especially at the primary level.",
    "color": "#006EB3",
    "tints": {
      "light": {
        "tint": "#DDF3FF",
        "ink": "#003B67"
      },
      "dark": {
        "tint": "#172836",
        "ink": "#BEE3FF"
      }
    },
    "icon": "book-open",
    "order": 1
  },
  {
    "key": "languages",
    "name": {
      "ar": "اللغات",
      "en": "Languages"
    },
    "description": "Language learning, reading, writing, grammar, linguistics, literature, vocabulary, and communication.",
    "color": "#7652AC",
    "tints": {
      "light": {
        "tint": "#F3EBFF",
        "ink": "#412963"
      },
      "dark": {
        "tint": "#292335",
        "ink": "#E4D6FF"
      }
    },
    "icon": "languages",
    "order": 2
  },
  {
    "key": "mathematics",
    "name": {
      "ar": "الرياضيات",
      "en": "Mathematics"
    },
    "description": "Arithmetic, algebra, geometry, measurement, calculus, probability, statistics, and mathematical reasoning.",
    "color": "#5B5CB7",
    "tints": {
      "light": {
        "tint": "#EBEEFF",
        "ink": "#2F2F6A"
      },
      "dark": {
        "tint": "#232537",
        "ink": "#D5DAFF"
      }
    },
    "icon": "sigma",
    "order": 3
  },
  {
    "key": "natural-sciences",
    "name": {
      "ar": "العلوم الطبيعية",
      "en": "Natural sciences"
    },
    "description": "Scientific study of the natural world, including biology, chemistry, physics, Earth science, astronomy, and environmental science.",
    "color": "#008173",
    "tints": {
      "light": {
        "tint": "#D7F8F3",
        "ink": "#00473F"
      },
      "dark": {
        "tint": "#102C29",
        "ink": "#B2ECE3"
      }
    },
    "icon": "flask-conical",
    "order": 4
  },
  {
    "key": "computing-and-technology",
    "name": {
      "ar": "الحاسب والتقنية",
      "en": "Computing and technology"
    },
    "description": "Digital literacy, computer science, programming, information technology, artificial intelligence, robotics, and cybersecurity.",
    "color": "#0077A5",
    "tints": {
      "light": {
        "tint": "#D8F6FF",
        "ink": "#00405E"
      },
      "dark": {
        "tint": "#112A33",
        "ink": "#B4E7FC"
      }
    },
    "icon": "laptop",
    "order": 5
  },
  {
    "key": "engineering-and-design",
    "name": {
      "ar": "الهندسة والتصميم",
      "en": "Engineering and design"
    },
    "description": "Engineering principles, technical design, electronics, manufacturing, construction, materials, and applied problem-solving.",
    "color": "#007E8F",
    "tints": {
      "light": {
        "tint": "#D6F8FB",
        "ink": "#004550"
      },
      "dark": {
        "tint": "#0E2B2F",
        "ink": "#B0EAF1"
      }
    },
    "icon": "drafting-compass",
    "order": 6
  },
  {
    "key": "social-sciences",
    "name": {
      "ar": "العلوم الاجتماعية",
      "en": "Social sciences"
    },
    "description": "Study of human society and behavior, including sociology, psychology, political science, civics, and human geography.",
    "color": "#94468F",
    "tints": {
      "light": {
        "tint": "#FEE8FC",
        "ink": "#532150"
      },
      "dark": {
        "tint": "#30202F",
        "ink": "#F6D0F1"
      }
    },
    "icon": "users",
    "order": 7
  },
  {
    "key": "history-and-geography",
    "name": {
      "ar": "التاريخ والجغرافيا",
      "en": "History and geography"
    },
    "description": "Study of historical events, civilizations, people, places, physical geography, cultures, and human-environment relationships.",
    "color": "#A34D00",
    "tints": {
      "light": {
        "tint": "#FFEBDA",
        "ink": "#5D2500"
      },
      "dark": {
        "tint": "#342215",
        "ink": "#FED4B9"
      }
    },
    "icon": "landmark",
    "order": 8
  },
  {
    "key": "religious-studies",
    "name": {
      "ar": "الدراسات الدينية",
      "en": "Religious studies"
    },
    "description": "Study of religious beliefs, sacred texts, theology, religious traditions, ethics, and religious practices.",
    "color": "#00804C",
    "tints": {
      "light": {
        "tint": "#DDF8E8",
        "ink": "#004725"
      },
      "dark": {
        "tint": "#162C20",
        "ink": "#BCEBD1"
      }
    },
    "icon": "moon-star",
    "order": 9
  },
  {
    "key": "arts-and-humanities",
    "name": {
      "ar": "الفنون والعلوم الإنسانية",
      "en": "Arts and humanities"
    },
    "description": "Visual arts, music, performing arts, philosophy, cultural studies, creative expression, and humanistic inquiry.",
    "color": "#A14174",
    "tints": {
      "light": {
        "tint": "#FFE7F3",
        "ink": "#5C1D3F"
      },
      "dark": {
        "tint": "#341F29",
        "ink": "#FECEE4"
      }
    },
    "icon": "palette",
    "order": 10
  },
  {
    "key": "business-and-economics",
    "name": {
      "ar": "الأعمال والاقتصاد",
      "en": "Business and economics"
    },
    "description": "Business management, accounting, economics, finance, entrepreneurship, marketing, and organizational studies.",
    "color": "#367B24",
    "tints": {
      "light": {
        "tint": "#E4F6E0",
        "ink": "#154409"
      },
      "dark": {
        "tint": "#1D2B1A",
        "ink": "#CAE8C3"
      }
    },
    "icon": "briefcase-business",
    "order": 11
  },
  {
    "key": "law-and-governance",
    "name": {
      "ar": "القانون والحوكمة",
      "en": "Law and governance"
    },
    "description": "Legal systems, laws, rights, justice, public administration, governance, citizenship, and civic institutions.",
    "color": "#3A65B8",
    "tints": {
      "light": {
        "tint": "#E4F1FF",
        "ink": "#19356B"
      },
      "dark": {
        "tint": "#1D2638",
        "ink": "#C9DFFF"
      }
    },
    "icon": "scale",
    "order": 12
  },
  {
    "key": "health-and-medicine",
    "name": {
      "ar": "الصحة والطب",
      "en": "Health and medicine"
    },
    "description": "Human health, anatomy, physiology, nutrition, medicine, healthcare, disease prevention, and public health.",
    "color": "#AA3F4E",
    "tints": {
      "light": {
        "tint": "#FFE7E9",
        "ink": "#611C27"
      },
      "dark": {
        "tint": "#361F21",
        "ink": "#FFCFD1"
      }
    },
    "icon": "heart-pulse",
    "order": 13
  },
  {
    "key": "physical-education-and-sports",
    "name": {
      "ar": "التربية البدنية والرياضة",
      "en": "Physical education and sports"
    },
    "description": "Physical education, sports, exercise, fitness, motor skills, athletic performance, and physical wellbeing.",
    "color": "#AA442B",
    "tints": {
      "light": {
        "tint": "#FFE8E1",
        "ink": "#611F0E"
      },
      "dark": {
        "tint": "#36201B",
        "ink": "#FFD1C4"
      }
    },
    "icon": "dumbbell",
    "order": 14
  },
  {
    "key": "life-and-family-skills",
    "name": {
      "ar": "المهارات الحياتية والأسرية",
      "en": "Life and family skills"
    },
    "description": "Practical life skills, family education, home economics, personal development, communication, and everyday problem-solving.",
    "color": "#965900",
    "tints": {
      "light": {
        "tint": "#FEEDD7",
        "ink": "#552D00"
      },
      "dark": {
        "tint": "#302412",
        "ink": "#F6D9B2"
      }
    },
    "icon": "house",
    "order": 15
  },
  {
    "key": "agriculture-and-environment",
    "name": {
      "ar": "الزراعة والبيئة",
      "en": "Agriculture and environment"
    },
    "description": "Agriculture, crop and livestock production, forestry, fisheries, conservation, sustainability, and natural resource management.",
    "color": "#5F7300",
    "tints": {
      "light": {
        "tint": "#EDF4DA",
        "ink": "#323E00"
      },
      "dark": {
        "tint": "#242915",
        "ink": "#D8E5B8"
      }
    },
    "icon": "sprout",
    "order": 16
  },
  {
    "key": "vocational-and-technical-education",
    "name": {
      "ar": "التعليم المهني والتقني",
      "en": "Vocational and technical education"
    },
    "description": "Practical occupational training, trade skills, technical qualifications, workplace competencies, and career preparation.",
    "color": "#836600",
    "tints": {
      "light": {
        "tint": "#F7F0D6",
        "ink": "#483600"
      },
      "dark": {
        "tint": "#2C2612",
        "ink": "#EADEB2"
      }
    },
    "icon": "wrench",
    "order": 17
  },
  {
    "key": "hospitality-and-services",
    "name": {
      "ar": "الضيافة والخدمات",
      "en": "Hospitality and services"
    },
    "description": "Hospitality, tourism, food services, personal services, transportation, safety, and other service-oriented fields.",
    "color": "#AB413E",
    "tints": {
      "light": {
        "tint": "#FFE8E4",
        "ink": "#621D1C"
      },
      "dark": {
        "tint": "#36201E",
        "ink": "#FFCFCA"
      }
    },
    "icon": "concierge-bell",
    "order": 18
  },
  {
    "key": "interdisciplinary-studies",
    "name": {
      "ar": "الدراسات متعددة التخصصات",
      "en": "Interdisciplinary studies"
    },
    "description": "Learning programs that integrate knowledge and methods from multiple academic subjects or fields.",
    "color": "#874C9F",
    "tints": {
      "light": {
        "tint": "#F9EAFF",
        "ink": "#4B245B"
      },
      "dark": {
        "tint": "#2D2132",
        "ink": "#EDD3FA"
      }
    },
    "icon": "shapes",
    "order": 19
  }
]
