export const ANALYSIS_QUESTIONS = [
  {
    id: 'skin-type',
    step: 'SKIN TYPE',
    question: 'What is your skin type?',
    description: 'This will allow us to provide personalized products just for you.',
    options: [
      {
        text: 'Normal',
        description:
          'Well-balanced, with an even tone and smooth texture. It is neither too oily nor too dry.',
        points: { glow: 2, clear: 1 },
      },
      {
        text: 'Dry',
        description:
          'Tends to feel tight, rough, or flaky and may appear dull due to lower natural oil production.',
        points: { glow: 3, baby: 2 },
      },
      {
        text: 'Oily',
        description:
          'Produces excess sebum, often shiny in the T-zone and prone to clogged pores and breakouts.',
        points: { clear: 3 },
      },
      {
        text: 'Combination',
        description:
          'Has both oily and dry areas, usually oily in the T-zone with drier cheeks.',
        points: { glow: 2, clear: 2 },
      },
      {
        text: 'Sensitive / Delicate',
        description: 'Prone to redness and irritation, and needs gentle, soothing care.',
        points: { baby: 3, clear: 1 },
      },
    ],
  },
  {
    id: 'main-concern',
    step: 'MAIN SKIN CONCERN',
    question: 'What is your main skin concern?',
    description: 'Select your primary skincare goal.',
    options: [
      { text: 'Brightening & Radiance', points: { glow: 3 } },
      { text: 'Hydration & Moisture', points: { glow: 2, baby: 2 } },
      { text: 'Blemishes & Breakouts', points: { clear: 3 } },
      { text: 'Scalp Care & Dryness', points: { bold: 3 } },
      { text: 'Sensitive & Gentle Care', points: { baby: 3 } },
    ],
  },
  {
    id: 'secondary-concern',
    step: 'SECONDARY CONCERN',
    question: 'What is your secondary concern?',
    description: "Any additional skin concerns you'd like to address.",
    options: [
      { text: 'Even skin tone', points: { glow: 2, clear: 1 } },
      { text: 'Redness & Irritation', points: { clear: 2, bold: 1 } },
      { text: 'Texture & Smoothness', points: { glow: 2 } },
      { text: 'Overall Nourishment', points: { glow: 1, clear: 1, bold: 1, baby: 1 } },
      { text: 'Anti-aging & Prevention', points: { glow: 2 } },
    ],
  },
  {
    id: 'lifestyle',
    step: 'YOUR LIFESTYLE',
    question: 'What describes your lifestyle?',
    description: 'Help us understand your daily routine preferences.',
    options: [
      { text: 'Busy & Minimal routine', points: { glow: 2, clear: 1 } },
      { text: 'Detailed skincare routine', points: { glow: 1, clear: 2 } },
      { text: 'Natural & Organic focused', points: { glow: 2, baby: 2 } },
      { text: 'Active & Outdoorsy', points: { clear: 2, bold: 1 } },
      { text: 'Sensitive to products', points: { baby: 3 } },
    ],
  },
];

