# Weft whole-app audit

The audit covers the registered route tree, the surfaces opened within those
routes, and the journeys that connect them. The owner's Obsidian observations
are mapped below. The checked-in Weft blueprint is a visual reference. Resolve
conflicts between the reference and the app through the user's task, the
existing visual system, and an observable check.

## Verification method

1. Start from a named commit and a populated local workspace. Record the URL,
   role, viewport, theme, and data state. Use a separate browser session for
   the audit. Keep the demo workspace available.
2. Record the expected behavior before editing and capture the reproduction.
   Inspect settled content and the transition into it. Test refresh or focus
   while interacting, especially with expanded lists and transient panels.
3. Apply the rule at its shared owner if it serves more than one feature. Use
   feature code for product decisions. Check the existing consumers and
   variants before adding another one.
4. Repeat the original interaction and check another consumer of any shared
   change. Use keyboard and touch or a narrow viewport where relevant. Repeat
   in light and dark when color, borders, or contrast carry information.
5. Treat a browser observation, a test result, and a source inspection as
   separate evidence. A route opening establishes coverage of the entry only.
   A code change stays unverified until the relevant check passes.

## Pattern checklist

The binding code conventions and component catalog remain in
[Web architecture, visual design](../../apps/web/ARCHITECTURE.md#11-visual-design).
Use this checklist to exercise those conventions on real screens.

| Pattern | What to exercise | Owner |
| --- | --- | --- |
| Drawer and form window | Forms open as centred windows; a side sheet is for reading one item beside its list. Open from keyboard and pointer. Use a labelled header, independently scrolling content, and a common footer for actions. Cancel comes before the main action. Escape returns focus. Closing preserves the parent page's scroll and selection. Check nested overlays separately. | `Sheet` and its slots |
| Confirmation | Describe the consequence and name the final action. Keep controls visible, even on short or narrow viewports. Focus the safe choice for destructive actions. | `ConfirmDialog`, `DialogFooter` |
| List and detail | Hover beside a selected row, tab to a contained action, open a detail, return to the list, and inspect a long title. The surface is rounded with space between highlighted neighbors. Dividers belong between rows. | `RowList`, `Row`, `DetailRowControl`, `ListDetail` |
| Data grid | Read the column labels and row on wide and narrow layouts. Test filter, sort, paging, and editable versus read-only states. An editable data grid keeps table semantics. | Data Tables rows and shared form controls |
| Navigation | Exercise the parent link on a child route. The current destination uses the navigation tokens and is announced. Check overflow, keyboard focus, tooltips, and mobile navigation. | Workspace spine, mobile bar, navigation tile |
| Search and filters | Search before the controls that refine it. Test slash focus outside editable controls, changing one filter, clearing a filter, and returning by Back. Dates and counts should not move adjacent controls. | Shared controls, route search schemas, shared search shortcut |
| Status and run timeline | Compare the same state in overview, lists, detail, inbox, and canvas. Read the text without relying on color. Only ongoing work carries motion or an extended thread. Check reduced motion. | `StatusMark`, status tones, Core timeline |
| Settings and forms | Keep labels and descriptions readable, field state stable, and actions in predictable places. Test error recovery, pending states, disabled controls, and permission changes. | `SettingsGroup`, `SettingRow`, shared fields |
| Chart and usage | Check zero data, one day with activity, multiple series, and long ranges on narrow screens. Put exact values in an accessible table and give rankings a meaningful measure. | Usage chart and rankings |
| Canvas and editor | Open and dismiss the inspector, assistant, setup, and step picker. Check keyboard and pointer node navigation, links, notes, and issue discovery. Maintain live workflow data and explicit focus order. | Editor workspace, inspector, canvas |

## Coverage inventory

Baseline `359d7b375`, read through the registered route tree. The populated
local demo at port 8485 uses the Weft web build at `d42acb5d1`. **Opened**
means the desktop owner route rendered a heading in a real browser in the
initial session. Interaction, role, theme, and viewport checks remain
outstanding unless listed in the verification log.

| Surface | Routes and within-route checks | Baseline |
| --- | --- | --- |
| Entry and identity | Root redirect, login, organization sign-in, sign-up, password recovery and reset, logout, account security, invitation acceptance and OAuth callback | Login, account security opened. Other flows untested |
| Workspace chooser | Workspace cards, empty state, new workspace drawer, active and inaccessible workspace | Opened |
| Overview | Status key, live timeline, run list disclosure, needs attention, recently changed, getting started | Opened |
| Workflows | Search, status filters, list loading and pagination, import/create, folders, tags, archived workflows, row actions | Opened |
| Runs | Workspace runs, name and value filters, calendar, summaries, run detail timeline, diagram, events, inputs and outputs, failure and recovery variants | Runs and waiting detail opened |
| Inbox and requests | Notices, task deep links, status and audience filters, waiting/resolved approvals and forms, approval redirect aliases | Inbox redirect and requests opened. Direct task detail and aliases untested |
| Forms | Public form, member form, submission and refusal, form without publication | Untested |
| Connections | List, add and provider paths, detail, testing, reconnect, use, sharing, revoke, OAuth return | Opened |
| Team | List, roles, invites, invitation states, member access and transfer | Opened |
| Data Tables | List and deep link, row grid, filtering and sorting, pagination, create and edit, columns, import/export, limits, deletion | List and detail entry opened |
| Workspace settings | Identity, assistant, automatic pause, leave and lifecycle | Opened |
| Settings and limits | Usage and trends, variables, alerts, promotion, audit, SSO, notifications, API tokens | All nine routes opened |
| Account in workspace | Identity, appearance, sessions, security, workspace access | Opened |
| Workflow Build | Canvas, step picker, node setup, issue guidance, inspector, assistant, comments, notes, drafts, test and publish overlays | Opened |
| Workflow hub | Runs, triggers, versions, settings, and comments, including pending and unavailable states | All five tabs opened |
| Publication review | Review deep link, pending, approved, and denied access | Untested |
| Notification unsubscribe | Valid link, invalid link, and completed state | Untested |
| Global shells | Not found, denied, loading, navigation, shortcut palette, account menu, mobile navigation, toast | Workspace desktop shell opened. Remaining variants untested |

## Findings and verification

Each finding records the change, evidence and anything still open. Component
and mocked browser scenarios verify the interface against the states they
provide. The live runs have their own evidence because the demo also contains
simulated running, queued and failed histories.

| ID | Observed issue and change | Evidence | Open |
| --- | --- | --- | --- |
| W01 | Sign-in threads reach the orb, with clearer color variation and contrast. Sign-in choices retain their account and organization boundaries. | Authentication and appearance tests, reduced motion and theme repaint in Chromium. | Actual third-party sign-in where the service is configured. |
| W02 | Running and waiting carry a thread. Completed states use distinct terminals. Overview marks its counts, brings Refresh up to the heading and keeps rendered content during refresh. Rows use the shared inset divider and hover. Timeline links have explicit tab stops. | Overview component tests, mobile daily totals and 24-hour failures in Weft browser cases. WebKit reproduced the missing timeline tab stop and passed after it was added. | Real event-stream transition of simulated demo runs. |
| W03 | Workflows puts slash search ahead of refinements. Trigger type has a specific glyph. Folders stay visible while searching and paging. Opening a drawer or refreshing keeps expanded rows. Folder creation, tags and import share drawer actions. | List controls regression failed on the base and passed with the fix. Core flow at 390 px light and 1440 px dark covered folders, tags, paging and search. | Real folder and tag authority across all roles. |
| W04 | Runs holds filters and date width stable and compacts same-month ranges. Search, presets and advanced options use predictable positions. Day totals and history filters remain distinct. | Run component tests, Chromium filter and viewport cases. | Real runs crossing a local day boundary. |
| W05 | Run detail has a quiet background, unboxed markers, aligned event counts, standard detail drawers and explanations for Retry and Replay. It keeps attempts and variables in their existing data and execution sections. Error details still follow role and data-access rules. | Chromium run and replay cases, including 375 px. Component tests cover visible failure detail and role restrictions. | All live failure and recovery variants. |
| W06 | Approvals and Requests keep their kind when status and audience change. List rows emphasize the request and timestamp, with Reject before Approve. | Chromium navigation and filter probe. Component tests cover decisions. The Inbox suite including event-driven refresh passed on Linux after a clean-baseline timeout on Windows. | Verify a real worker event reaching the live Inbox. |
| W07 | Data Tables uses common filter and row patterns, and its long create, edit, import and limit forms keep actions visible. The grid keeps table semantics and editable cells. | Live filter drawer retained 1181 px of content before, during and after, returned focus to Filter, and preserved four rows. A 390 × 450 creation test reproduced the offscreen actions before the migration and then verified their fixed positions and focus return. Browser tests cover column changes, import and horizontal fit. | Large live datasets beyond the demo fixtures. |
| W08 | Connections shares rounded list rows, uses the Active state once in the detail and says Reconnect for expired grants. Test, usage and sharing remain available where the connection type and role allow them. | Mocked browser cases for grants, usage, keyboard and provider landing. Live owner list and detail opened. | Verify real OAuth consent and service-specific test results. |
| W09 | Team makes role comparison easier to find. Invite actions use the same footer. Workspace naming uses the shared settings row and buttons. | Chromium member directory, role change, invite states and owner recovery; component tests for inaccessible and suspended workspaces. | Live invitation delivery depends on the configured mail service. |
| W10 | Usage gives workflow rankings a measured value and keeps daily values available in a table. Light theme retains readable chart and row surfaces. Appearance remains available in Account and through navigation shortcuts. | Chromium Usage at 375 and 1280 px, both themes in the layout matrix, plus denied and stale data cases. | Live capacity and historical drilldown against an isolated backend. |
| W11 | Build frames the weave, holds the validation sweep for slow work, and exposes issue, edge and note actions. Step and Assistant share one visible panel and dismissal restores focus. Existing step cards keep content-sized geometry and notes retain explicit resize controls. | 64 focused Chromium cases, 24 screenshot cases and 15 final smoke scenarios across isolated runs. The hub's five entry tabs were opened live. | Real-model Assistant behavior and live concurrent authoring. |
| W12 | Shared lists separate highlighted neighbors. Drawer body scrolls independently, including legacy account, settings, data and editor consumers. Active navigation uses semantic tokens. | Data Tables regressions for focus, stable layout and short screens; Chromium layout matrix at six widths; targeted checks for migrated drawer actions. Firefox and WebKit smoke both passed. | Native mobile devices and manual assistive technology beyond the automated keyboard and screen-reader cases. |
| W13 | Non-note findings include missing page headings on invalid forms and publication review, and a misleading unsubscribe confirmation on an unavailable link. | Direct live and mocked routes, invitation and review component suites, and unsubscribe regression failed before the fix and passed afterward. | Extend live checks for valid invitation, member/public form, review decisions and unsubscribe. |

### Second pass, 23 December 2026

The owner asked for every page to be used and questioned again, including
decisions from the first pass. Pages were opened at 1440 and 1920 px and on a
phone, in light and dark, and compared side by side.

| ID | Observed issue and change | Evidence | Open |
| --- | --- | --- | --- |
| W14 | Dead ends (missing page, run or workflow, lost access, offline, finished links) each had their own look, with a decorative line and a code. They share `MissingState` or `FullScreen`: the Core, one sentence and buttons that lead somewhere. | Every state opened in both themes; shell test for home and search. | |
| W15 | Settings forms filled two thirds of the page or less. `SettingRow` puts the words left and the fields right across the full width, and `SettingActions` ends the form at the right edge. | All settings pages at 1440 and 1920 px and on a phone. | |
| W16 | Short forms opened as full-height side sheets. They are centred windows with Cancel first. | New workflow, New table, connection, import, organize and replay opened on desktop and phone. | |
| W17 | The Inbox opened on empty Approvals while its badge counted unread notices. It opens on notices when only they wait. Filters keep one place on every tab. | Route test for the three cases. | |
| W18 | Runs hid filters behind History options and repeated its dates in presets and a calendar. Filters are one row, and Explain sits beside Retry and Replay. | Filter, history and run detail browser cases. | |
| W19 | The canvas shifted between hub tabs, its header cut text and moving marks ran over the diagram. The bar keeps one height, the surface below it is one rounded panel, and nothing moves unless work is live. | Editor and hub browser cases; editor opened in both themes. | |
| W20 | Behaviour that misled: "1024 MB", a version number promised before the first check, a waiting step timed by its last second, a deleted table read again, archived workflows suggested in search. | A test for each, seen failing without its fix. | |
| W21 | At 1280px Publish covered the ⋯ button, and its label was cut whenever it said more than “Publish”. The label has a short form that fits its one width. | Header browser tests check that no command covers or cuts another at ten widths. | |
| W22 | The workflow header was taller on Build than on the other tabs on phones and tablets, so the panel jumped. Every width uses one grid. | A browser test compares the bar's height across the five tabs at four widths. | |
| W23 | On a phone the approval buttons covered the comment field, a decided request still said when it was due, and Settings showed a bare “…” as its path. | Approval opened, commented on and approved on a phone; breadcrumb and answered-request unit tests. | |
| W24 | A failed read of the pause state hid behind the header on workflow tabs. It floats over the bottom of the page and takes no room. | Browser test presses its Retry on the Runs tab at 1280px and 375px. | |
| W25 | Text fields were 4px taller than the choices and buttons beside them. All controls share one height. | Heights measured on eleven pages; browser test on workflow settings. | |
| W26 | The draft row in Versions read “candidate v2 · 0 unpublished changes”. It says “becomes v2” when there is something to publish and “Nothing to publish” when there isn't. | Unit test for both cases. | |
| W27 | Workflows showed five rows and a “Show more” on a page that is only that list. It lists every loaded workflow, as Runs does, with one Load more. | Unit test seen failing before the change; list browser cases; page opened on desktop and phone. | |
| W28 | On phones a message such as “Replay started” covered the run's own buttons, so “Retry from this step” could not be pressed until it left. Messages stand above any page's floating actions. | Phone browser test seen failing before the change; live recovery journey at 375px. | |
| W29 | A message that appeared under a resting pointer never left, so it kept covering what was below it. Only a pointer moving over a message holds it open. | Browser test seen failing before the change, for a resting and a moving pointer. | |

## Route and state evidence

The [live workflow and node audit](weft-workflow-node-audit.md) records the
hands-on pass through all 52 picker types, their sampled runtime outputs and
failures, and the nine connection forms. It also records the completed
two-tab conflict, live Inbox, table workflow, and Retry/Replay journeys.
Home's run count missed an eight-second run between statistics polls. Home
and Runs now show when the server measured their counts, to the second. The
node audit tracks outstanding external delivery and device checks.

The updated worktree was probed at 390 px light, 768 px dark and 1440 px dark,
with 38 path probes at each size. The probes checked route rendering, heading
presence, horizontal overflow and labelled controls. They included the
workspace chooser and shell, workspace settings pages, workflow hub tabs,
runs, team, connections, data tables, requests and account. Direct probes
verified the resulting headings for invalid public and member forms, missing
reviews and unsubscribe links. An invalid OAuth return and an incomplete
invitation also provided a next action.

At 390 px, the live demo rendered queued, running, failed, waiting and
succeeded lists under their corresponding status filters. History options
exposed Trigger when opened. Team showed all five roles in its comparison
table, and Usage exposed 30 dated rows in Daily data. Those views stayed
within the viewport.
The Runs date control stayed 176 px wide when empty and when showing ranges
within a month, across months and across years. The compact labels kept the
year where needed.

### Filter and layout consistency

- Compare the gaps between the heading, controls and results on list pages
  using the shared list-page spacing. Audit, Data Tables, Connections, Inbox,
  Requests, Runs and Workflows use the same 24 px spacing for these sections.
  [Carbon spacing guidance](https://carbondesignsystem.com/elements/spacing/overview/)
- Use the shared filter row for equivalent inline controls. A selected value
  stays readable on its control, and a filter inside a closed panel has a
  removable chip. Check keyboard focus after applying and clearing a filter,
  and keep the drawer's Apply action for a filter composed of multiple fields.
  [Applied filters](https://baymard.com/blog/how-to-design-applied-filters)
- Hold a filter or sort response while measuring the rendered page. Data
  Tables and Audit retain the last readable results in the same scope while
  the next read is pending. Data Tables pauses editing, deletion and paging
  until the displayed rows match the selected query again. Check the loading,
  populated and empty states in both themes. On Workflows, the count occupies
  one line in all three states so it cannot move the filter controls.
- Refresh Overview with the updated failure sample delayed. Needs you keeps
  its previous sample while the new one is loading so the timeline stays in
  place.
- Hold the unread notices response. The previous list stays in place, and
  the previous notice actions wait until the filter finishes.
- Measure the same step before opening an editor sheet, while it is open, and
  after closing it. Phone and tablet sheets leave the graph in place. The
  framing area still accounts for persistent desktop side panels.
- Keep request filters in one full-width row below the Inbox views so switching
  between Approvals and Requests does not move them between header columns.
- Keep connection actions beside the connection state, before usage and detail
  facts, and use the same light surface for the connection-test thread in both
  themes.
- The workflow tab layout owns the rounded surface and spacing below the hub
  bar. The loading and ready routes render into the same layout.
- Center the workflow tabs on the full header, including on Build. Chromium
  checks the link group's midpoint on Build, Runs, Triggers, Versions and
  Settings at 390, 768, 1280 and 1536 px. On narrower phones the tab row can
  scroll when the links need more room.

The seeded Chromium pass sampled 51 screens and states across 78 loads and 44
interactions with desktop, phone and tablet viewports. Follow-up measurements
held the Data Tables sort response at a constant grid height of 2,075 px and
found zero displacement on Overview refresh. The Workflows sort regression
reproduced a 4 px movement before the count line was fixed.

The cross-app transition pass found two shared causes for the flicker. Same-
workspace URL changes could present the route pending screen while the scope
guard rechecked the session, and uncached list keys could replace their result
subtree with a first-read skeleton. Workspace pages now keep the settled shell
mounted while same-page loaders finish. Workflow lists, approval queues and
usage trends retain their prior scoped results while the next response loads.
Connections prefetches the selected detail before its URL state commits.

The retained-result rule stays opt-in and scope-bound. It does not carry data
across users, workspaces, resources or access-denial responses.

Additional scenario evidence is available in the corresponding suites.

| Journey | Checks |
| --- | --- |
| Identity and workspace entry | Sign-in persistence, keyboard and mobile navigation, valid and incomplete invitations, loss of access with a signed-in session, suspension and deletion-pending behavior. |
| Notices, requests and forms | Kind and audience filtering, approval recovery, form submission and refusal, uploads, and unsubscribe confirmation and completion. |
| Workflow authoring and publication | Step setup and mapping, open drawer and canvas focus, notes, proposals, version navigation, approved versions and stale publication review recovery. |
| Connections and team | Add and manage controls, connection expiry and consent return copy, membership permissions and invite batches. |
| Operational settings | Usage pagination and access, audit date selection, session security, table schema changes and stored-refusal recovery. |

## Verification runs

- The 936-case Chromium run covered Weft layout, connections, data tables,
  account security, team, usage, public/member forms and appearance. It
  reported 923 passed, eight skipped, four timeouts before page readiness and
  one trigger-disclosure regression. An isolated seven-case run passed after
  the trigger selector returned to History options. This retained the
  History options section above the results.
- After the drawer migration, 75 Chromium cases passed for editor controls,
  notes, workflow organization, Data Tables, invitations and publication
  review. Another 34 Chromium cases passed for account and settings, with two
  opt-in visual cases skipped. The default Firefox and WebKit smoke passed all
  ten cases.
- WebKit ran 38 additional cases covering Overview, Runs, Inbox, Usage, forms
  and Data Tables, including accessibility checks in both themes. There were
  37 passes and one timeline keyboard failure. The failing case passed after
  the SVG link gained an explicit tab stop.
- The complementary Chromium run reported 460 passes and 12 skips. Its one
  sign-in failure sent both Tab presses while the form was still loading.
  The fixture now waits for the Email field, and all existing screen-reader
  assertions passed on the isolated recheck. The complete core-flow suite
  passed all 18 cases, including its six widths in both themes.
- The full Linux web unit run reported 2,816 passes across 496 files. Four
  assertions still expected the previous orb palette or glow. The revised
  assertions failed against the previous renderer and passed on the current
  one. The final focused run passed all 255 cases for the renderer, Runs,
  Usage and shared formatting.
- The Linux repository check passed formatting, build, lint, typecheck,
  dependencies, contracts and schema checks. Its last architecture validator
  reads the Git index. After syncing that index in the isolated validation
  checkout, the complete architecture command passed. The working branch
  stays uncommitted.
- The supported browser combinations were exercised on Windows. A Linux
  container runs the repository checks with the same checkout diff. Native
  macOS or mobile devices and production provider accounts were unavailable.
- After findings W14 to W26, the complete mocked Chromium run reported 1,488
  passes, 20 skips and no failures. W27 followed with 41 workflow browser
  cases. The web unit run on Windows reported 2,813 passes across 500 files;
  its four failures compare source paths and pass on Linux.
- A clean Linux clone of the branch passed the build, typecheck, format,
  dependency, contract, schema and architecture checks. CI then ran the
  live journeys: thirteen failed, one for W28 and the rest because their specs
  still expected the earlier screens.
- Those thirteen journeys passed in a Linux container against the real API,
  worker and services.
