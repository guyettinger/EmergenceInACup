import type { SectionContent, SectionId } from "./types";

/**
 * All section content, in narrative order. Copy derives from the validated
 * research doc (`content/research/latte-emergence.md`); scientific sentences
 * carry citation IDs.
 */
export const SECTIONS: Record<SectionId, SectionContent> = {
  hero: {
    id: "hero",
    navLabel: "Start",
    kicker: "Emergence in a Cup",
    title: "The heart in your latte.",
    lede: "Nobody draws it. It draws itself.",
    body: [
      {
        text: "A barista decides only a few things — where to pour, how fast, how high, at what angle. They never place a single bubble. Yet a heart, a fern, a tulip appears. The pattern organizes itself out of simple physics.",
        cites: ["wikipedia-latte-art", "nature-2017"],
      },
      {
        text: "This is emergence: simple local rules, followed by countless tiny parts, adding up to a pattern far more complex than any one of them. Scroll down and we'll build the idea one cup at a time — then you'll pour your own.",
      },
    ],
  },

  history: {
    id: "history",
    navLabel: "History",
    kicker: "A Short History",
    title: "A young art on very old physics.",
    body: [
      {
        text: "Latte art is only a few decades old. It appeared once espresso machines could whip milk into silky “microfoam,” independently in Italy and in Seattle in the 1980s and ’90s.",
        cites: ["wikipedia-latte-art"],
      },
      {
        text: "In Seattle, David Schomer made it famous — the heart was his signature by 1989, and he worked out the rosetta in 1992 from a photo he saw at an Italian café. In Italy, Luigi Lupi spread it through instructional videos; the two later collaborated across the Atlantic.",
        cites: ["wikipedia-latte-art"],
      },
    ],
  },

  micro: {
    id: "micro",
    navLabel: "Micro",
    kicker: "The Micro Level",
    title: "Meet the agents.",
    lede: "Thousands of tiny parts, each obeying the same simple rules.",
    body: [
      {
        text: "An agent is just a simple individual that follows its own local rules, with no view of the whole. Zoom in and a latte is a crowd of them: microfoam — milk steamed into countless tiny, even bubbles held together by milk proteins — floating on espresso topped with crema, a foam of coffee oils, gas, and tiny coffee particles.",
        cites: ["livescience-2016", "wikipedia-latte-art"],
      },
      {
        text: "No agent can see the whole cup. Each just follows its rules: float if you're lighter than your surroundings, sink if you're heavier, and hold your neighbors with surface tension.",
        cites: ["livescience-2016"],
      },
    ],
    conceptsIntro:
      "Every particle you just watched obeys the same simple rules:",
    concepts: [
      {
        term: "Density & buoyancy",
        plain:
          "The lighter microfoam rose and the heavier coffee sank — which is why the white settles on top instead of mixing in.",
        cites: ["livescience-2016"],
      },
      {
        term: "Surface tension",
        plain:
          "Watch the foam: its films pull on each other, so it gathers into one connected skin rather than scattered specks.",
        cites: ["livescience-2016"],
      },
      {
        term: "Local, not global",
        plain:
          "No particle could see the whole cup. Each reacted only to its neighbors — there was no master plan, and that's the whole point.",
      },
    ],
  },

  macro: {
    id: "macro",
    navLabel: "Macro",
    kicker: "The Macro Level",
    title: "How a pattern appears from chaos.",
    lede: "Local rules, repeated a million times, become a shape.",
    body: [
      {
        text: "Take the rules from the last section — float, sink, hold your neighbors — and run them across the millions of foam bubbles in a single pour. Out of that, a shape builds itself: the white-on-brown contrast gathers into a heart, a fern, a tulip that nobody drew. No single bubble knows it's part of a heart; the shape is simply what a million tiny float-and-spread decisions add up to.",
        cites: ["wikipedia-latte-art", "nature-2017"],
      },
      {
        text: "Why does it hold a clean edge instead of smearing? A gentle pour lets milk and coffee glide past each other in smooth, separate sheets rather than churning together. Picture two decks of cards sliding past one another — that smooth, layered flow is called laminar flow, and it's a helpful way to see why a sharp boundary can form at all.",
      },
      {
        text: "So if the rules are always the same, what decides which shape you get? The very first instant of the pour. Tiny differences get amplified as the shape assembles: a hair's difference in where, how fast, or how high the milk goes in is the gap between a crisp rosetta and a muddy blob. The shape isn't drawn; it's set in motion, and the opening moment chooses which one grows.",
        cites: ["nature-2017"],
      },
      {
        text: "Shapes don't only form across the surface — they can build downward through the cup too. Pour espresso into warm milk fast enough and, instead of blending, it settles into clean horizontal stripes: a layered latte. The local rule is still simple — every bit of liquid sinks or rises to the level that matches its own weight. No single drop is trying to build a stripe, but let every drop do that at once and the whole glass sorts itself top to bottom.",
        cites: ["nature-2017", "jfm-2020"],
      },
      {
        text: "The cool walls of the glass finish the job, chilling the edges so the sorted bands lock into place and hold for minutes. Princeton researchers identified this self-stacking as double-diffusive convection — the same pattern-building at work in oceans and stars.",
        cites: [
          "nature-2017",
          "jfm-2020",
          "princeton-news-2017",
          "smithsonian-2017",
        ],
      },
    ],
    conceptsIntro:
      "Four facets of one shape-building engine — each is the same story: simple local rules, repeated, assembling structure.",
    concepts: [
      {
        term: "Simple rules → complex pattern",
        plain:
          "Floating, sinking, and spreading are dead simple. Run them across millions of bubbles and a detailed shape builds itself.",
        cites: ["wikipedia-latte-art", "nature-2017"],
      },
      {
        term: "Laminar flow",
        plain:
          "A gentle pour keeps milk and coffee sliding past each other in smooth, separate sheets instead of churning together — which is how a crisp edge can survive at all. (A helpful picture, not a precise measurement.)",
      },
      {
        term: "Sensitivity to initial conditions",
        plain:
          "The rules stay fixed, but the opening instant of the pour decides which shape grows: a minuscule nudge at the start can build a completely different picture at the end.",
        cites: ["nature-2017"],
      },
      {
        term: "Double-diffusive convection",
        plain:
          "Every parcel of liquid seeks the level that matches its own density; repeat that across the whole glass and it sorts into layers, which the cool walls then lock into crisp, stable bands — the same physics that layers oceans and stars.",
        cites: ["nature-2017", "jfm-2020", "princeton-news-2017"],
      },
    ],
  },

  simulator: {
    id: "simulator",
    navLabel: "Pour",
    kicker: "The Latte Art Simulator",
    title: "Pour my friends.",
    lede: "Change the rules. Watch the pattern change with them.",
    body: [
      {
        text: "This is a real fluid simulation. You set the initial conditions — pour height, speed, angle, flow rate, milk temperature — and the pattern emerges from the physics, not from a script. Pour slowly and it blends; pour faster and structure appears, just as the research describes.",
        cites: ["nature-2017", "smithsonian-2017"],
      },
    ],
  },

  recap: {
    id: "recap",
    navLabel: "Recap",
    kicker: "What You Just Learned",
    title: "Emergence, in plain words.",
    body: [
      {
        text: "Everything you just poured came from one idea: simple local rules — float, sink, spread — repeated across millions of tiny parts until a pattern no one drew appears. In the simulator you set only the initial conditions; the shape emerged from the physics, not from a script.",
        cites: ["wikipedia-latte-art", "nature-2017"],
      },
    ],
    conceptsIntro:
      "The four ideas you can now explain — and where you just saw each one:",
    concepts: [
      {
        term: "Simple rules → complex pattern",
        plain:
          "Float, sink, and spread are dead simple. Run them across millions of bubbles — as every demo did — and a detailed shape builds itself.",
        cites: ["wikipedia-latte-art", "nature-2017"],
      },
      {
        term: "Sensitivity to initial conditions",
        plain:
          "A hair's change to pour height or speed in the simulator sent the whole result down a different path — a crisp rosetta or a muddy blob.",
        cites: ["nature-2017"],
      },
      {
        term: "Laminar flow",
        plain:
          "Pour gently and milk and coffee glide past each other in smooth sheets, holding a clean edge instead of churning together. (A helpful picture, not a precise measurement.)",
      },
      {
        term: "Double-diffusive convection",
        plain:
          "Pour fast into the cup and the chaos sorts itself into stable layers — the same physics that layers oceans and stars.",
        cites: ["nature-2017", "princeton-news-2017", "smithsonian-2017"],
      },
    ],
    outro: {
      text: "That's emergence. No single bubble was trying to make something beautiful — each just did its one small job, blind to the whole. That's nature's quiet habit, from a cup to the oceans and the stars: let many small parts each follow simple rules, and a beauty no one could have drawn appears on its own.",
      cites: ["nature-2017", "princeton-news-2017", "smithsonian-2017"],
    },
  },
};

/**
 * Sections in display order.
 */
export const SECTION_ORDER: SectionId[] = [
  "hero",
  "history",
  "micro",
  "macro",
  "simulator",
  "recap",
];

/**
 * Sections that appear in the persistent jump-to nav, in order.
 */
export const NAV_SECTIONS: SectionContent[] = SECTION_ORDER.map(
  (id) => SECTIONS[id],
);
