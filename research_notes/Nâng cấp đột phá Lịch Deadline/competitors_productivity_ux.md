# Competitors, productivity evidence, and UX patterns for "Lịch Deadline"

Scope note: research done 2026-11-27 with ~15 searches/fetches. Many pricing and feature claims come from third-party review sites, several written by competing vendors (Morgen, Akiflow, Reclaim, ClickUp). They are flagged where relevant. Evidence is kept separate from marketing.

## 1. Feature comparison of leading task/calendar products (2025–2026)

### Takeaway
The features that set these products apart for deadlines are: (a) **separating "when I start" from "when it's due"** (Things 3 start date vs deadline, Todoist Deadlines), (b) **capacity/overcommitment warnings** (Sunsama's workload limit, which reviewers call its standout feature), (c) **guided daily planning and shutdown rituals** (Sunsama), (d) **fast natural-language capture** (Todoist, Apple Reminders quick capture), and (e) **gamification you can tune or turn off** (Todoist Karma with days off, vacation mode and streak restore). Auto-scheduling (Motion/Reclaim) needs calendar integration and a backend, so it is the least portable to a backend-less PWA.

### Cited Findings
**Todoist**
- Natural-language entry is a core free feature. Typing "Submit report every second Thursday" sets date, time and recurrence. The "Ramble" voice feature turns dictation into tasks with due dates and priorities — [Morgen (third-party, 2026)](https://morgen.so/blog-posts/todoist-pricing)
- "Deadlines" (a key date separate from the due/scheduled date) are a Pro feature — [Todoist help via search snippet](https://www.todoist.com/help/articles/todoist-pro-pricing-update-in-2025-bxBvHZuJZ); also [Morgen](https://morgen.so/blog-posts/todoist-pricing)
- Pro price rose effective 10 Dec 2025. The German official page shows €7/month or €60/year. A third-party source gives roughly $5/month billed annually. USD figures are unverified because the sources were inconsistent — [Todoist help](https://www.todoist.com/help/articles/todoist-pro-pricing-update-in-2025-bxBvHZuJZ); [Morgen](https://morgen.so/blog-posts/todoist-pricing)
- Reviewers say the Today and Upcoming views help them see their workload — [Capterra reviews](https://www.capterra.com/p/149339/Todoist-for-Business/reviews/6291838/)
- How Karma works: default daily goal 5 tasks and weekly goal 25, both editable. A goal of 0 disables it. Streaks count consecutive days or weeks that hit the goal, and the longest streak is shown. Users can choose "days off" so those days don't break streaks, and turn on vacation mode. Support can restore a broken streak up to 3 times per account. Karma can be switched off entirely. Gotcha: lowering the goal mid-day without completing another task still breaks the streak — [Todoist Help: Introduction to Karma](https://todoist.com/help/articles/introduction-to-karma-OgWkWy); [Todoist Help: vacation mode](https://todoist.com/help/articles/turn-on-or-off-vacation-mode-in-todoist-pAQmRp)

**TickTick**
- Has an Eisenhower Matrix view that plots tasks by urgency and importance — [App Store listing](https://apps.apple.com/app/ticktick-todo-task-list/id626144601); [Asian Efficiency 2026](https://www.asianefficiency.com/task-management/todoist-vs-ticktick/)
- The Pomodoro timer is built in and available on free and premium plans. Habit tracking is built in but less robust than dedicated habit apps — [ClickUp review 2026 (competitor)](https://clickup.com/learn/topic/task-management/tools/ticktick/)
- An App Store release note says TickTick added alternate calendars (Hijri, Hebrew, Lunar, Indian). I could not confirm whether this is free or Premium — [App Store](https://apps.apple.com/app/ticktick-todo-task-list/id626144601)
- Premium costs about $35.99/year or $2.99/month in the US, and regional prices vary — [Capterra](https://www.capterra.com/p/170641/TickTick/); [ClickUp](https://clickup.com/learn/topic/task-management/tools/ticktick/)

**Things 3 (Cultured Code)**
- Today has an optional "This Evening" section. Items with a future **start date** wait in Upcoming and move to Today automatically when that date arrives. **Deadlines** are separate from start dates (set with the flag button), and items with deadlines stay visible in Anytime. Upcoming merges scheduled to-dos, repeating to-dos, deadlines and calendar events into one agenda. Someday hides items from Anytime and Upcoming — [Cultured Code support](https://culturedcode.com/things/support/articles/2803579/); [MacStories review](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)
- I found no 2026 changes to these features, so the descriptions may reflect older versions.

**Sunsama**
- Users set a desired daily workload in hours. Sunsama warns as planned time nears the limit and warns of overcommitment when it goes over. One reviewer calls this the standout feature: "Most planning tools let you add unlimited tasks without ever telling you it's too much" — [Asian Efficiency review, updated 2026-07](https://www.asianefficiency.com/schedule-management/sunsama-review/)
- Guided daily planning ritual and Daily Shutdown. While planning, the user sets when they intend to stop working. At shutdown they review and reflect on the day and move unfinished tasks forward — [Sunsama changelog: daily shutdown](https://roadmap.sunsama.com/changelog/daily-shutdown); [Sunsama feature page](https://www.sunsama.com/features/daily-planning-and-shutdown)
- Price: sources disagree, from $16/month (or $12/month annual) to $20–25/month — [ClickUp](https://clickup.com/blog/sunsama-review/); [Dupple](https://dupple.com/tools/sunsama). Sunsama says Wirecutter named it best scheduling tool of 2025 (vendor page) — [Sunsama](https://www.sunsama.com/wirecutters-best-scheduling-tool-2025)

**Motion / Reclaim / Akiflow / Amie / Notion Calendar**
- Motion is an AI auto-scheduler that has grown into docs, wikis, sheets, a meeting notetaker and workflow builders. Users praise the scheduling engine but complain about price increases, feature bloat and uneven support — [Morgen Motion review (competitor)](https://www.morgen.so/blog-posts/motion-review)
- Motion's price is disputed. Some sources give $19/month for Pro AI after a mid-2026 repricing; Morgen gives $29/month with AI credits — [DEV Community comparison](https://dev.to/pickuma/motion-vs-akiflow-vs-sunsama-ai-calendar-planners-compared-in-2026-525h); [Morgen](https://morgen.so/blog-posts/motion-vs-reclaim)
- Akiflow is built around manual control: time slots you set yourself, command-bar scheduling and lockable durations. Sunsama and Akiflow give you "a daily plan you build yourself in ten minutes" — [DEV Community](https://dev.to/pickuma/motion-vs-akiflow-vs-sunsama-ai-calendar-planners-compared-in-2026-525h)
- Amie Pro is about $12.50/month annual or $15/month (source is Akiflow's blog, a competitor) — [Akiflow blog](https://akiflow.com/blog/amie-vs-motion)
- Reclaim's cheapest paid plan is about $10/month annual. It is positioned as the cheaper auto-scheduler that protects focus time. Notion Calendar has no auto-scheduling — [Morgen](https://morgen.so/blog-posts/motion-vs-reclaim); [Reclaim blog](https://reclaim.ai/blog/motion-alternatives)

**Apple Reminders (iOS 26.x)**
- Quick-capture "New Reminder" control for Control Center, Lock Screen and Action Button. Apple Intelligence auto-categorizes lists into sections. Each reminder can have its own time zone. Suggested reminders are pulled from other content — [9to5Mac](https://9to5mac.com/2025/06/17/heres-everything-new-in-reminders-with-ios-26/); [9to5Mac quick add](https://9to5mac.com/2025/07/15/ios-26-gives-apples-reminders-app-a-new-faster-way-to-add-tasks/)
- iOS 26.2 added an "Urgent" flag with an alarm at the due time. iOS 26.4 added an "Urgent" Smart List near the top of the home screen — [Supercar Blondie (low-tier source)](https://supercarblondie.com/apple-reminders-app-new-improvement-ios-26-4); [MacRumors guide](https://www.macrumors.com/guide/ios-26-notes-app-reminders-app/)

### Inferences
- The common thread among the products people love is reducing overcommitment and planning anxiety, not adding more task fields. Sunsama's capacity warning and Things 3's start/due split both work by limiting what is visible or committed today.
- Lịch Deadline's "Gấp" priority already matches Apple's new "Urgent" concept. A dedicated "Gấp" smart view or pinned strip would follow Apple's iOS 26.4 pattern.
- Motion/Reclaim auto-scheduling depends on calendar APIs and a server, so it doesn't fit a backend-less app. A lighter version that suggests a start date from an estimate is feasible.

### Gaps
- Google Tasks 2025–2026 features: no source found in this pass.
- I didn't do Reddit or Product Hunt sentiment mining (within the tool budget), so "most loved features" relies on reviewers, not quantified user data.
- Sunsama, Motion and Todoist USD pricing is unconfirmed on vendor pricing pages.

## 2. Evidence-based productivity research relevant to deadlines

### Takeaway
The strongest evidence supports **planning-fallacy corrections** (people underestimate their own task times, and recalling past performance helps), **implementation intentions** ("when/where/how" plans, d≈0.65 across 94 studies), and **making a concrete plan for an open task**, which removes the intrusive thoughts usually blamed on the Zeigarnik effect. Self-imposed and interim deadlines look **weaker than popularly claimed**: the Ariely & Wertenbroch proofreading result has replication problems, and subgoal effects are modest (+7–8%). Streaks raise engagement but **broken streaks reduce motivation**, more so when people blame themselves. Repair and forgiveness mechanisms soften this.

### Cited Findings
**Planning fallacy**
- Buehler, Griffin & Ross (1994, JPSP): students predicted they would finish their theses in an average of 33.9 days, but took 55.5 days on average. About 30% finished within their predicted time. The bias applies to predictions about one's own tasks, while observers are pessimistic. In Study 4, the bias disappeared when people were told to connect their prediction to relevant past experiences — [Buehler et al. 1994 PDF](https://bear.warrington.ufl.edu/brenner/mar7588/Papers/buehler-et-al-1994.pdf); exact figures via [Wikipedia](https://en.wikipedia.org/wiki/Planning_fallacy) (the original PDF was not opened in this pass)

**Implementation intentions**
- Gollwitzer & Sheeran (2006) meta-analysis: 94 independent studies, more than 8,000 participants. "If-then" plans had a medium-to-large effect on goal attainment (d = .65) compared with goal intentions alone — [Uni Konstanz record](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes); [NCI summary](https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions)

**Zeigarnik effect and plan-making**
- A 2025 meta-analysis (Ghibellini & Meier, Humanities & Social Sciences Communications; 59 publications) found **no general memory advantage for unfinished tasks**. It did find a general tendency to resume them (the Ovsiankina effect). The Zeigarnik effect "lacks universal validity" — [IDEAS/RePEc](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html); [PDF](https://www.kog.psy.unibe.ch/e48276/e1785865/s41599-025-05000-w1_ger.pdf)
- Masicampo & Baumeister (2011, JPSP 101(4)): unfulfilled goals stayed mentally active and intrusive, but **writing a specific plan eliminated the intrusion and interference effects** without completing the task — [PubMed](https://pubmed.ncbi.nlm.nih.gov/21688924/)

**Self-imposed and interim deadlines**
- Ariely & Wertenbroch (2002, Psychological Science 13(3)): people do impose costly deadlines on themselves, and those deadlines reduce procrastination, but they work less well than evenly spaced external deadlines — [PubMed](https://pubmed.ncbi.nlm.nih.gov/12009041/)
- Replication concerns: a replication of the proofreading study did not reproduce the original results, and other work found deadlines did not increase completion rates. A 2026 *Psychological Science* paper reports that changing deadlines had "a negligible effect" on the original performance metrics. I could not open the full text, so this comes from a search snippet — [SAGE 2026](https://journals.sagepub.com/doi/full/10.1177/09567976261460772); [NBER w19874](https://www.nber.org/papers/w19874.pdf)
- Subgoals: in a field experiment (Milkman et al.), splitting a 200-hour volunteering goal into 4 h/week or 8 h/2-weeks subgoals **raised hours by 7–8%**. Caveats: subgoals can breed complacency ("I've done a lot already"), and very small subgoals become inflexible — [Wharton Knowledge](https://knowledge.wharton.upenn.edu/article/want-to-achieve-your-dreams-try-subdividing-your-goals/); [JAP 2022 paper](https://faculty.wharton.upenn.edu/wp-content/uploads/2018/07/2022_subgoals-granularity-and-flexibility_JAP.pdf)
- Theory: for present-biased people, interim deadlines are a useful commitment device and can improve performance — [Bonn GSE discussion paper](https://www.wiwi.uni-bonn.de/bgsepapers/old%20series/bonedp/bgse3_2008.pdf)

**Gamification and streaks**
- Duolingo A/B test: letting a single lesson extend the streak, separately from the daily goal, gave **+3.3% Day-14 retention**, **+1% daily active learners** and **+10.5% learners on a streak**. The trade-off was that fewer learners hit their daily goals. Learners with 7-day streaks were 2.4x more likely to return the next day. Lesson: lowering the bar to keep the habit mattered more than daily volume — [Duolingo blog: Improving the streak](https://blog.duolingo.com/improving-the-streak)
- Duolingo's Streak Wager test improved D1, D7 and D14 retention, with D7 up 14%. The Weekend Amulet aimed to protect weekend streaks — [Duolingo engineering blog](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals). Streak Freeze lets learners pause for a day, and up to 2 can be equipped. No retention numbers are published for it — [Duolingo blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
- Silverman & Barasch (2023, J. Consumer Research, 7 studies): intact streaks increase later engagement compared with broken ones. The drop is **larger when people blame themselves** for the break and **smaller when they can repair** the streak. In one study, about 66% vs 58% repeated the behavior. People will pay costs (such as watching an ad) to repair a streak — [CU Boulder summary](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions); [Psychology Today](https://www.psychologytoday.com/us/blog/ulterior-motives/202306/how-broken-streaks-sap-motivation)
- "What-the-hell effect": after a first slip, people tend either to course-correct or to abandon the goal, and each person's tendency is consistent across domains — [Virginia Tech 2014](https://news.vt.edu/articles/2014/05/050214-pamplin-failureresponse.html). Sharif & Shu (2019) found that building an "emergency reserve" of allowed skips improved goal persistence — [OBHDP 2019 PDF](https://anderson-review.ucla.edu/wp-content/uploads/2021/03/Sharif-Shu_EmergencyReserveFailure_OBHDP2019.pdf)

### Inferences
- An **overdue list is a "broken streak" in disguise**. Labels like "Quá hạn 5 ngày" in red, with self-blame framing, likely trigger the what-the-hell effect. Neutral copy plus one-tap "replan" (the app's existing "move all overdue to today" is a good start) matches the repair finding. Better still, the replan should ask for a *specific* new date and time, which is a plan-making step that relieves intrusive thoughts (Masicampo & Baumeister).
- If streaks are added, do it the Todoist/Duolingo way: a low bar (one completed deadline or one planning action), days off, freeze/skip tokens and an off switch.
- Time-estimate fields should show the user's *own past* estimate-vs-actual ratio (Buehler Study 4). Locally stored history is enough, with no backend.
- Milestones can be offered as optional, coarse steps (2–4), not micro-tasks, because of the complacency and inflexibility caveat.

### Gaps
- Timeboxing: I found no peer-reviewed effect sizes in this pass. Popular claims (such as HBR) are not evidence.
- Weekly review / daily shutdown: I found no controlled studies, only vendor rationale (Sunsama). The closest evidence is Masicampo & Baumeister on plan-making.
- Gamification effects in task apps specifically (not language learning): no data found.
- Full text of the 2026 Psychological Science deadline replication was not accessible (fetch failed). Its authorship and exact design are unverified.

## 3. Concrete UX patterns and Vietnam-specific needs

### Takeaway
Patterns with both precedent and evidence behind them: per-day **capacity bar** (Sunsama), **start date / lead time** separate from deadline (Things 3, Todoist Deadlines), **guided weekly or daily review with forward-moving of unfinished items** (Sunsama shutdown), **urgent smart list** (Apple 26.4), **quick-capture parsing** (Todoist NLP), and **Eisenhower view** (TickTick). For Vietnam, **lunar-date support** (rằm, mùng 1, giỗ recurring yearly by lunar date) and **Zalo-friendly sharing** are the clearest local differentiators. Zalo reaches about 79–80 million monthly users. Dedicated "Lịch Vạn Niên" apps show the demand for giỗ reminders but are calendar-only, not deadline trackers.

### Cited Findings
- Sunsama's workload model: a user-set hours/day limit, a warning near it and an overcommit warning past it — [Asian Efficiency](https://www.asianefficiency.com/schedule-management/sunsama-review/)
- Things 3's start date hides an item until it should start, then surfaces it in Today. The deadline is shown separately, and Upcoming combines both into an agenda — [Cultured Code](https://culturedcode.com/things/support/articles/2803579/)
- Akiflow's command-bar scheduling is a keyboard-first pattern — [DEV Community](https://dev.to/pickuma/motion-vs-akiflow-vs-sunsama-ai-calendar-planners-compared-in-2026-525h)
- Vietnamese lunar calendar apps on the App Store: "Lịch Vạn Niên (Âm Lịch)" has more than 100 văn khấn (prayer texts) and marks Rằm, mùng Một and Tết (about 205 ratings, 4.4/5) — [App Store](https://apps.apple.com/us/app/id877914778). "Lịch Việt" lets users create personal events (giỗ, weddings, birthdays) with reminders — [App Store](https://apps.apple.com/us/app/l%E1%BB%8Bch-vi%E1%BB%87t-l%E1%BB%8Bch-v%E1%BA%A1n-ni%C3%AAn-2021/id585253443). "Vạn Niên Lịch" Premium costs 59,000đ/month — [App Store](https://apps.apple.com/app/id1616628435). Many near-duplicate apps exist (for example the "Lịch Vạn Niên 2026" listings) — [App Store](https://apps.apple.com/app/id980481486)
- Zalo: 77.8M MAU at end of 2024 and 79.2M MAU in Q3 2025 (VNG), with about 2.1B messages a day — [Tuoi Tre News](https://news.tuoitre.vn/vietnams-80-million-user-messaging-giant-zalo-puts-spotlight-on-parent-vngs-business-103251229150347905.htm); [Vietnamnet](https://vietnamnet.vn/en/zalo-s-number-of-users-hits-78-3-million-putting-telcos-at-pipeline-trap-2436470.html). Vietnamnet reports 80.2M by Q1 2026; one unverified figure gives 82.6M for Q3 2026 — [Wikipedia](https://en.wikipedia.org/wiki/Zalo). There was a late-2025 backlash over Zalo's expanded personal-data terms — [Tuoi Tre News](https://news.tuoitre.vn/zalo-updates-terms-to-expand-personal-data-collection-sparks-backlash-in-vietnam-103251229133905443.htm)
- TickTick already supports a Lunar alternate calendar, so this is a competitive feature among global apps — [App Store](https://apps.apple.com/app/ticktick-todo-task-list/id626144601)

### Inferences (candidate upgrades for a single-developer, backend-less PWA, ranked by impact divided by effort)
1. **"Ngày bắt đầu / báo trước" (lead time) + capacity bar per day.** Optional estimate in hours or "size" S/M/L per deadline. The month grid shades days whose summed load in the lead window exceeds a user limit (Sunsama warning plus Things start date). Pure client-side computation. Evidence: planning fallacy, Sunsama's top-rated feature.
2. **Gentle overdue replan flow ("Lên lại kế hoạch").** Replace guilt-red with neutral copy. For each overdue item, offer Today / Tomorrow / Pick a date / Split / Drop, and require a concrete date. Evidence: Masicampo & Baumeister plan-making, Silverman & Barasch repair, what-the-hell effect.
3. **Weekly review ritual** (for example Sunday evening): see done items, see next week's load, replan overdue items, add "if-then" notes ("Khi … thì tôi sẽ …"). Evidence: implementation intentions d≈.65; Sunsama shutdown precedent (no RCT).
4. **Milestones / 2–4 steps per deadline**, each with its own date auto-spread backward from the due date. Evidence: subgoals +7–8%, with complacency caveats. Keep it coarse.
5. **Estimate calibration**: after marking done, ask "mất bao lâu?" (how long did it take?) and show a personal multiplier ("bạn thường mất gấp 1.6 lần dự tính", "you usually take 1.6x your estimate"). Evidence: Buehler Study 4. Stored in localStorage.
6. **Lunar calendar layer**: âm lịch dates in cells, rằm/mùng 1 markers, yearly giỗ recurring by lunar date, a Tết countdown. The lunar conversion algorithm (Hồ Ngọc Đức's well-known algorithm) runs offline. The algorithm was not researched in this pass; verify the licence. Differentiates the app from Todoist and Things in Vietnam.
7. **Zalo-friendly share**: the existing read-only share link plus a pre-filled text summary or OG image, ready to paste into Zalo. No backend needed.
8. **Natural-language quick add in Vietnamese** ("nộp báo cáo thứ 6 lúc 17h gấp #học"), modelled on Todoist NLP. Moderate effort; Vietnamese date phrases must be hand-parsed.
9. **Optional, forgiving streak** (for example "tuần không trễ hạn", a week with nothing late) with days off, freeze tokens and an off switch, following the Todoist/Duolingo patterns. Lower priority because the evidence for task apps is weak and broken streaks hurt motivation.
10. Smaller wins competitors all have: a "Gấp" smart list pinned at the top (Apple 26.4), an Eisenhower 2x2 view using Thường/Gấp plus due-date proximity (TickTick), a keyboard command palette (Akiflow), a week/timeline view, and dark mode.

### Gaps
- No market-share or survey data found on which to-do apps Vietnamese users use (TickTick, Todoist, Google Tasks share in VN unknown).
- No download counts found for Vietnamese lunar calendar apps, only App Store listings.
- Zalo Mini App or Zalo sharing API constraints for a backend-less PWA were not researched.
- Reddit r/productivity sentiment on overdue guilt and rescheduling UX was not gathered in this pass.
