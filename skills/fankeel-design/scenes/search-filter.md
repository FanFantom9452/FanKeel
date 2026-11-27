---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md, docs/90-agent/reference/ui-guide.md
---

# search-filter — finding one item among many

Loaded when a flow's `scenes` cell names `search-filter` (skills/fankeel-design/scenes/README.md). Where a line here meets a loaded rule module, the module wins; saas.md's URL-state and applied-filter-chip rules are not repeated here.

## Draw

- When a filter changes, every count tied to it (results, selected rows, the apply button) updates in the same frame as the results. [designmotionhq]
- Focusing an empty search field lists recent searches before anything is typed. [designmotionhq]
- Autocomplete highlights the first suggestion, bolds the part already typed and marks each suggestion's category. [ux-snacks]
- A search with no results offers popular searches or category links beside the way to clear filters. [designmotionhq]
- Within one filter group options combine with OR, across groups with AND, and the panel says so in words. [designmotionhq]
- Filter chips are drawn in three states: idle, active and disabled. [designmotionhq]
- Chips that overflow scroll sideways in one row with the trailing edge fading out; they do not wrap to a second row. [designmotionhq]
- The button that applies filters carries the live result count, "Show 96 results", and updates as conditions change. [designmotionhq]
- A range such as price is a two-handle slider with the band between the handles filled and both values shown, not two empty inputs. [ux-snacks]
- On a phone, search opens as a full-screen panel that does only that, and a long filter set lives in a bottom sheet. [designmotionhq]
- A command palette opens prefilled with recent items and suggestions, matches fuzzily, and groups results as recent, actions and pages. [designmotionhq]
- A command palette sits beside visible navigation and never replaces it; a nested command shows a breadcrumb and Esc steps back one level. [designmotionhq]

## Review

- Does every count tied to the filters change in the same frame as the results? [designmotionhq]
- Does focusing the empty search field show recent searches? [designmotionhq]
- Does the no-results state offer a way forward other than retyping? [designmotionhq]
- Does the filter panel state that options within a group are OR and groups are AND? [designmotionhq]
- Are chips drawn idle, active and disabled, and do overflowing chips stay in one scrolling row? [designmotionhq]
- Does the apply button show the live result count? [designmotionhq]
- Where there is a command palette, is the visible navigation still on screen? [designmotionhq]
