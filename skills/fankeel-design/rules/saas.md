---
status: current
last_verified: 2026-11-09
source_of_truth: distilled on 2026-11-09 from the sources named by each tag (OWASP, NIST 800-63B, WCAG 2.2, WAI-ARIA APG, GOV.UK, NN/g, Baymard, MDN, web.dev, Cloudscape, Primer, PatternFly, GitHub, Linear, Stripe, Android window size classes, Pleo); see docs/90-agent/plans/2026-11-09-saas-webapp-design-rules-design.md
---

# saas — rules for a SaaS product's screens

Loaded by a mockup when `scripts/design-traits.js --saas` returns `saas` or the map's `nature:` has saas on an operate surface, after the guide and `operate` — or without `operate` when `--nature landing --saas` is given, since `--saas` loads this module whatever the nature says. The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
Where this module and `operate` differ on navigation, the rules here win: the five-item cap applies to horizontal bars, and a sidebar is grouped instead.

## Draw

### Data tables

- Every sortable column header is a button that toggles ascending and descending and shows the current direction, and the table opens in a stated order such as newest first, never database order. [primer]
- A table paginates from a default of 20 rows with a rows-per-page choice, and its footer says position against total, such as "21-40 of 312"; the footer still shows when everything fits on one page. (operate.md's 100-200 is the ceiling, this is the starting size.) [primer]
- A table wider or taller than its frame freezes the header row and the first column, and the first column holds a human-readable name rather than an auto-generated ID. [nngroup]
- A column menu shows and hides columns and reorders them without needing drag, and once any column is hidden the table says so, for example "3 columns hidden". [nngroup]
- The header checkbox selects only the rows on the visible page; sorting, changing page and changing preferences clear the selection. [cloudscape]
- When rows are selected, a bulk-action bar above the table states the count ("3 selected") and the actions; a separate "Select all N results" link appears only for actions that make sense on the whole set. [nngroup]
- A row shows at most two inline actions, the rest sit in a menu, and no action is reachable by hover alone. [nngroup]
- Editing a record in depth opens a non-modal side panel so neighbouring rows stay visible, never a modal that covers the table. [nngroup]
- Every filter, sort and page change writes to the URL query, so reload, back and a shared link reproduce the same view; values read from the URL are validated and an invalid part falls back to the default, and no personal or secret data is put in it. [cloudscape]
- Applied filters show above the table as removable chips carrying the actual value (and the field name where the value is ambiguous), with one "Clear all" beside them; a bare "4 filters applied" count never stands alone. [baymard]
- Only one collection per page keeps its filters in the URL; a page holding several tables with their own filters does not. [cloudscape]

### Forms

- A form is a single column with the label above its field; only short related fields such as city, region and postcode share a row. [nngroup]
- Related fields sit under a visible section heading and are tagged as a group in the markup (fieldset and legend), with a larger gap between groups than inside one (operate.md's 2x rule). [nngroup]
- A form carries at most two optional fields, each labelled "(optional)", and required fields are never marked with an asterisk. [govuk]
- Format requirements sit in a one-sentence hint above the input, before the user submits, not only in the error. [govuk]
- A multi-step form has 3 to 5 steps (7 at most), one page per step, and no fact is asked twice; known answers are prefilled. [cloudscape]
- The last step is a review page grouped by step, in step order, with an Edit button per group that returns to that step and then straight back to the review; the review has no inline editing. [cloudscape]
- Leaving a form that holds typed input opens a confirm dialog naming what will be lost; leaving an untouched form needs no prompt. [cloudscape]
- Advanced or rare fields hide behind one labelled disclosure, closed by default, and never nest more than two levels deep. [nngroup]
- A field validates when the user leaves it (blur) and not while they are still typing; once it is in error it revalidates on each change, and nothing is flagged before first interaction. Instant checks are kept for complex inputs such as password strength. [cloudscape]
- The whole form validates again on submit, and on Next in a multi-step flow; the submit button stays enabled while the form is invalid (the pending-request busy state in data-extremes.md still applies). [cloudscape]
- An error message says what went wrong and how to fix it, keeps the user's entries in the fields, and the field ignores stray spaces, hyphens and brackets in numbers and codes. [govuk]
- An error summary, if drawn, lists each error as a link to its field and never replaces the inline message; no generic "Fix all errors on this page" banner. [cloudscape]

### Sign-in and accounts

- The sign-up password hint states a length and nothing else: at least 15 characters (8 where MFA is required), and the field accepts 64 or more; no rule demands upper case, digits or symbols. [nist]
- Password fields allow paste and password-manager fill, and carry a show/hide control. [nist]
- A rejected new password (common or breached) says why and how to pick another, rather than a bare "too weak". [nist]
- Sign-in failure, password-reset request and sign-up all show the same wording whether or not the account exists, such as "Invalid user ID or password" and "If that address is in our database, we will email a reset link". [owasp]
- Sign-up and sign-in are separate pages, the former titled "Create account" with fields "Create a password"; neither carries distracting content. [govuk]
- Bot checks never ask the user to read distorted words or pick images; use a non-visual measure instead. [govuk]
- The reset page takes a new password in one field with a show/hide control, sends the user to sign-in on success (no automatic session), and offers to sign out other devices. [owasp]
- A reset link is single use and time limited, and the page that opens it says when it expires; an expired or used link shows a state with a "send a new link" action. [owasp]
- MFA enrolment ends by showing single-use recovery codes once, with copy and download, and the user must tick "I saved these" before finishing. [owasp]
- The factor picker lists an authenticator app (TOTP) or passkey first and marks SMS as the weaker option; it never offers SMS as the only factor. [owasp]
- The code-entry screen has a "use another method" link and a recovery route, and no fallback offered is weaker than the user's primary factor. [owasp]
- Changing password or email, or switching MFA off, asks for the current password or a factor first and says in one line why. [owasp]
- A visible sign-out control is present on every signed-in page. [owasp]
- The design states its idle timeout (15 to 30 minutes for ordinary SaaS, 2 to 5 for high-value data) and its absolute limit (4 to 8 hours), and the same number appears in the security settings text. [owasp]
- A session-expiry dialog opens before the timeout, gives at least 20 seconds to answer, extends with one action ("Stay signed in"), allows at least 10 extensions, and returns the user to the exact state they left. [wcag]
- After an expiry the sign-in page says the session ended and why, and sends the user back to the page they were on once signed in again. [wcag]

### Settings and billing

- A settings page lists frequently changed options first and moves rare ones behind one labelled "Advanced" disclosure, at most two levels deep. [nngroup]
- Destructive actions form their own "Danger zone" section at the bottom of the General settings page, apart from ordinary controls. [github]
- An irreversible or non-recreatable deletion opens a modal titled "Delete <type>", names the item in bold, lists the consequences in a warning, and keeps the red button disabled until the user types the item's name. [cloudscape]
- Reversible or recreatable deletions use a plain confirm with outcome-named buttons ("Delete file" and "Keep file"), the dangerous one is not the default, and an undo is preferred where it can be built. [nngroup]
- One billing page holds payment method, billing details including tax ID, plan change, invoices and cancel. [stripe]
- Each invoice row shows number, date, amount with currency, status and a Download action, and an unpaid one a Pay action. [stripe]
- A seat-count control shows unit price times quantity as the new per-period total and the prorated charge or credit due today, before the user confirms. [stripe]
- Cancellation asks when it ends, with "at the end of the billing period" and "now" as separate choices, and shows the refund or proration outcome before the final button. [stripe]
- After scheduling cancellation the billing page reads "Ends on <date>" with a Resume button until that date; after an immediate cancel it states the plan cannot be reactivated and a new one must be started. [stripe]
- The reason survey comes after the cancellation completes, as one optional list with an "Other" free-text, and never stands between the user and the cancel button. [stripe]
- Density, theme and other personal display preferences sit in a settings area apart from account and billing settings. [cloudscape]

### Navigation shell

- The sidebar has an expanded state and a collapsed icon-rail state (labels as tooltips), with a toggle; in the rail every sibling has its own distinct icon. [cloudscape]
- The sidebar is open by default for returning users and closed on create and edit pages. [cloudscape]
- Exactly one sidebar link is active at any time; on a record's detail page the link for that record's type is active, and the record never becomes a new sidebar item. [cloudscape]
- The sidebar nests two levels at most, has no section with only two links, and does not mix labelled sections with expandable groups; a third level is handled by breadcrumbs. [cloudscape]
- Primary navigation of more than five items, or with sub-levels, goes in a vertical sidebar; a horizontal bar is only for five items or fewer and a single level. [patternfly]
- A breadcrumb trail sits under the top bar wherever the hierarchy is deeper than two levels, uses ">" as separator, shows the page's place in the hierarchy (one canonical path, not browsing history), and its last item is the current page as plain text, not a link. [nngroup] [designmotionhq]
- The breadcrumb mirrors the sidebar structure (area > record type > record), and the page title equals the last crumb. [cloudscape]
- Global search is a visible input box in the top bar, not an icon alone, present on every signed-in page. [nngroup]
- Pressing "/" outside a text field focuses search, and "?" opens a dialog listing the shortcuts of the current page. [github]
- The command palette is a modal dialog: focus lands in its input on open, Tab stays inside, Escape closes it and focus returns to the control that opened it. [apg]
- The palette input is a combobox: Down Arrow moves into the results, Enter runs the focused result, `aria-expanded` and `aria-controls` track the list, and `aria-activedescendant` names the highlighted result while DOM focus stays in the input. [apg]
- Typing a record's exact ID into the palette and pressing Enter opens that record. [linear]

### Notifications

- Route by origin: the result of the user's own action is confirmed in place (inline, or a brief toast for low stakes); an event the user did not trigger goes to the notification centre; a validation error stays beside its field and is never a toast. [nngroup]
- A message about one action or field is an inline message beside it, a page or section message is a banner at the top of the content, and a message about a dialog stays inside that dialog under its header. [primer]
- Skip the success message when the result already shows in place (a new row appearing, a toggle flipping). [primer]
- A long-running action shows a progress banner that is replaced by a success or error message, and the dialog stays open until the action ends. [primer]
- A notification centre always has a bell badge; the badge turns an "unread" colour only when items can be marked read there and arrivals are infrequent, and the red attention state is for error severity only. [patternfly]
- A notification that needs a decision stays in the centre with its action button until acted on or dismissed; it is never a self-fading toast. [nngroup]
- A saved, loaded or "N results" update is announced with `role="status"`, an error or warning with `role="alert"`, both without moving focus; `role="alert"` is not put on non-urgent content. [wcag]

### Theme and density

- `:root` sets `color-scheme: light dark` and the head carries `<meta name="color-scheme" content="light dark">` ahead of any stylesheet, so scrollbars and form controls follow the theme and the first paint does not flash. [mdn]
- Colour tokens are named by role (`--surface`, `--text`, `--accent`), each defined once for light and once for dark (`light-dark()` or a `prefers-color-scheme` block), and components reference tokens only, never a raw hex. [webdev]
- The theme follows the OS by default; the toggle offers System, Light and Dark, with System preselected, and a manual choice is saved so it survives reload. [webdev]
- Dark surfaces are not #000 and text is not #fff; body text is an off-white such as rgb(250, 250, 250), with one text colour used at different opacities for hierarchy. [webdev]
- In dark mode elevation is lightness: the page ground is the darkest step and each raised layer a lighter step, which may carry a 1px lighter top edge (operate.md's shadow steps stay for light mode). [nngroup] [designmotionhq]
- The dark-mode accent is a lighter step, about 20% less saturated than the light-mode accent, since saturated blues blur on dark grounds even when they pass contrast. [nngroup] [designmotionhq]
- Logos and illustrations are transparent SVG, WebP or PNG (never JPG with a white box); photos dim with a grayscale filter driven by a variable; inline SVG icons use `currentColor`; QR codes stay dark on light in both themes. [webdev]
- Density has two named modes, Comfortable (the default) and Compact; the choice is app-wide, stored per user and restored on every page, not set per page. [cloudscape]
- Compact mode never shrinks alerts, toasts, validation messages, dropdown option lists or chart marks; only spacing between ordinary elements tightens. [cloudscape]
- The density control is a settings entry (modal or settings page) with labels "Comfortable" and "Compact"; theme switch applies immediately, density applies on a Confirm. [cloudscape]

### Breakpoints

- The page declares five named width tokens and no others: `compact` below 600, `medium` 600 to 839, `expanded` 840 to 1199, `large` 1200 to 1599, `extra-large` 1600 and up. [material]
- Layouts are designed for `expanded` first and then narrowed: `large` and up may add a side tool panel, `expanded` is the reference layout, `medium` drops the side panel and collapses the sidebar to a rail, `compact` is the single-column layout covered by mobile-web.md, where a navigation of more than five items keeps its four most-used items in the bottom bar and puts the rest behind a fifth labelled More item that opens a sheet. [material]
- Layout switches read the available window or container width, never the device type or user-agent. [material]
- The mockup is checked at each edge pair, 599/600, 839/840, 1199/1200 and 1599/1600, and nothing breaks across them. [material]
- Height has its own classes, below 480, 480 to 899, 900 and up; below 480 high a two-pane layout is replaced by one pane. [material]

## Review

### Data tables

- Is every sortable header a button showing direction, and does the table open in a deliberate order? [primer]
- Does the footer show position of total and a rows-per-page control, starting at 20 rows? [primer]
- Do the header row and first column stay put when the table scrolls, and is column one a name, not an ID? [nngroup]
- Can columns be hidden and reordered through a menu, and does a visible note count the hidden ones? [nngroup]
- Does the header checkbox select the current page only, and does changing sort or page clear it? [cloudscape]
- With rows ticked, does a bar above the table show the count and the bulk actions, with select-all offered separately? [nngroup]
- Does any row show more than two inline actions or hide one behind hover? [nngroup]
- Does deep editing open a side panel beside the table rather than a modal over it? [nngroup]
- After applying a filter and sort and pressing reload, does the table look identical, and does a hand-edited bad value fall back to default? [cloudscape]
- Can each active filter be read and removed from outside the filter menu, and is there a Clear all? [baymard]
- If the page has two filtered tables, is URL state limited to one of them or scoped clearly? [cloudscape]

### Forms

- Is every field single-column with its label above, apart from short related groups? [nngroup]
- Does each cluster of related fields have a heading and a group tag? [nngroup]
- Are there more than two optional fields, or any asterisk marking required ones? [govuk]
- Does every field with a format rule state it in a hint before input? [govuk]
- Does the flow have 3-7 steps and ask for nothing it already has? [cloudscape]
- Does the final step summarise every step with Edit buttons and return to the review after an edit? [cloudscape]
- Does leaving a dirty form ask first and an empty one not ask? [cloudscape]
- Are rare fields behind a labelled control, and is there any third level? [nngroup]
- Does any untouched field show an error, or any field show one mid-typing? [cloudscape]
- Is the submit button clickable while fields are invalid and does clicking it surface every error? [cloudscape]
- Does each error give a fix, keep the input, and accept "4111 1111" and "4111-1111" alike? [govuk]
- Does every summary entry link to a field that also shows its own message? [cloudscape]

### Sign-in and accounts

- Does the hint list only a length, and does any rule require character classes? [nist]
- Can a password be pasted, and does the field have a show/hide toggle? [nist]
- Does a rejected password name the reason and offer guidance? [nist]
- Is the copy identical for known and unknown accounts in all three flows? [owasp]
- Are sign-up and sign-in distinct tasks with distinct titles and labels? [govuk]
- Does any auth screen present a word or image challenge? [govuk]
- After reset, does the user land on sign-in, with an option to end other sessions? [owasp]
- Is there a drawn state for an expired or used link, with a resend action? [owasp]
- Does setup end on recovery codes with a confirmation tick? [owasp]
- Is SMS the only or first factor offered, and is it labelled weaker? [owasp]
- Can a user whose factor failed reach another method and recovery from the code screen? [owasp]
- Does each sensitive action re-prompt with a stated reason? [owasp]
- Is sign-out reachable on every authenticated screen? [owasp]
- Are idle and absolute timeouts stated as numbers, and shown in settings? [owasp]
- Does the expiry prompt give 20 seconds or more and one-action extension? [wcag]
- Does the post-expiry page explain itself and return to the prior page after sign-in? [wcag]

### Settings and billing

- Are rare options behind one disclosure, with no third level? [nngroup]
- Are delete and transfer actions in a separate danger section at the foot of General? [github]
- Does the modal name the item, list consequences and gate the button on typed text? [cloudscape]
- Are confirm buttons outcome-named, with the destructive one not preselected? [nngroup]
- Are all five on a single billing area? [stripe]
- Does every invoice row show status and a download, with Pay on unpaid ones? [stripe]
- Does the seat dialog show the new total and the prorated amount before confirming? [stripe]
- Can the user pick end-of-period or immediate, and see the money outcome first? [stripe]
- Does a pending cancellation show an end date with Resume, and an immediate one say it is final? [stripe]
- Is the reason question optional and after the cancel, not before? [stripe]
- Are display preferences separated from account and billing? [cloudscape]

### Navigation shell

- Does the sidebar collapse to an icon rail with tooltip labels and distinct icons? [cloudscape]
- Is it open on ordinary pages and closed on create/edit pages? [cloudscape]
- Is one and only one link active, including on detail pages? [cloudscape]
- Is there a third nesting level, a two-link section, or both section styles together? [cloudscape]
- Does a nav of more than 5 items use a sidebar, and a horizontal bar only at 5 or fewer, and at compact does it keep four items plus a labelled More item that opens a sheet with the rest? [patternfly]
- Is the trail hierarchical, ">"-separated, and ends in unlinked current page? [nngroup]
- Does the page heading match the final breadcrumb exactly? [cloudscape]
- Is there a search box (not only an icon) on every page? [nngroup]
- Does "/" focus search and "?" list shortcuts? [github]
- Does Escape close the palette and return focus to its opener? [apg]
- Does the arrow key move through results while focus stays in the input, with aria-activedescendant set? [apg]
- Does an exact ID plus Enter jump to the record? [linear]

### Notifications

- For each message, is the channel chosen by who caused it and how urgent it is? [nngroup]
- Is any dialog-related message drawn at the top of the page? [primer]
- Is there a success message for a change the user can already see? [primer]
- Does a long job show progress and then a result, with its dialog held open till done? [primer]
- Does the bell show unread only where mark-as-read exists, and red only for errors? [patternfly]
- Does any actionable notification fade away on a timer? [nngroup]
- Is every transient message exposed as status or alert without stealing focus? [wcag]

### Theme and density

- Are both the property and the early meta present? [mdn]
- Does any component hold a hex value instead of a role token? [webdev]
- Does the toggle have a System option and persist the choice? [webdev]
- Is any dark surface pure black or any dark text pure white? [webdev]
- Do raised layers get lighter, not just shadowed, in dark mode? [nngroup]
- Is the dark accent a distinct, less saturated value from the light one? [nngroup]
- Does any image show a white box in dark mode, and do QR codes keep dark-on-light? [webdev]
- Are there exactly the two modes, defaulting to Comfortable, applied app-wide? [cloudscape]
- Does compact leave messages, pickers and charts at comfortable size? [cloudscape]
- Is density in settings with two named choices, applied on confirm? [cloudscape]

### Breakpoints

- Do all width media queries use only 600, 840, 1200 and 1600 as edges, and all height media queries only 480 and 900? [material]
- Is each class's layout drawn, starting from expanded, with the side panel dropped at medium? [material]
- Does any rule depend on a device guess rather than width? [material]
- Was every edge pair rendered and clean? [material]
- Does a window under 480 high drop to one pane? [material]
