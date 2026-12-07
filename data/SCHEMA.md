# Module JSON schema (one file per lesson: data/SE01.json, data/FB01.json ...)

```json
{
  "id": "SE01",                       // SE01..SE13 or FB01..FB12
  "subject": "SE",                    // "SE" (Software Engineering) or "FB" (Fundamentals of Business for IS)
  "n": 1,                             // lesson / lecture number
  "title_ru": "Введение в программную инженерию",
  "title_en": "Introduction to Software Engineering",
  "source": "Lesson #01 Lecture + Practice",
  "summary_ru": "3–5 предложений: о чём урок и что из него важнее всего для экзамена.",
  "exam_focus_ru": ["что преподаватель почти наверняка спросит", "..."],      // 3–6 bullets
  "topics": [
    {
      "term": "Software engineering",                 // English term exactly as in slides
      "kid_ru": "Объяснение как для 10-летнего: простая аналогия из жизни (кухня, стройка, школа, футбол).",
      "tech_ru": "Точное техническое объяснение на русском, 2–5 предложений, с терминами.",
      "en": "Short English definition in the wording of the slides/book (this is what appears in tests).",
      "asked_as": ["Which of the following best describes software engineering?", "Software engineering is concerned with ___", "..."],  // 2–4 ways the exam can phrase it (English)
      "trap_ru": "Типичная ловушка/путаница на тесте и как её не попасть.",
      "example_ru": "Конкретный пример (можно Smart Campus, банк, Kaspi, магазин)."
    }
  ],
  "questions": [
    {"type":"mc","level":1,"topic":"Software engineering","q":"English question?","options":["A","B","C","D"],"answer":0,"explain_ru":"Почему верно + почему остальные неверны (коротко про каждый)."},
    {"type":"multi","level":2,"topic":"...","q":"Choose TWO ...","options":["...","...","...","...","..."],"answer":[0,3],"explain_ru":"..."},
    {"type":"tf","level":1,"topic":"...","q":"Statement in English.","answer":true,"explain_ru":"..."},
    {"type":"match","level":2,"topic":"...","q":"Match each term with its definition.","pairs":[["Term A","Definition A"],["Term B","Definition B"],["Term C","Definition C"]],"explain_ru":"..."}
  ]
}
```

Rules
- Questions and options in ENGLISH (KBTU exams are in English); all explanations in RUSSIAN.
- mc: exactly 4 options, one correct; distractors must be plausible (real neighbouring concepts, not jokes). `answer` = 0-based index. Vary the position of the correct answer.
- multi: 4–6 options, 2–3 correct, question says how many to choose.
- match: 3–5 pairs, right side unique.
- level: 1 = definition/recall, 2 = understanding/compare, 3 = scenario/application ("A team..., which model/technique should they use?").
- The SAME concept must be asked in DIFFERENT wordings (definition → term, term → definition, scenario, true/false, odd-one-out, "which is NOT").
- Every fact must come from the course materials given (slides/book/practice); do not invent numbers or names.
- Valid JSON only (no comments, no trailing commas), UTF-8.
