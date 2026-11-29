C - asfor date that we account for and search for everything before this date.
Y - real event that happened after date C that are confirmed by sources.
X - found by us event X that leads to a tender (indirect or butterfly effect.)
Y' - prognosed event derived from event X.
1. Input - Domain(e.g. Contruction materials) CPV (Can be derived from domain for example), Date asFor C, we look for signals X that are older than C. (We get it from frontend for current state check projects state.)
2. Hypothesis generator - agent that generater hypothesis what new concrete exact new signals X we can find which will lead to real Y (Y is a real tender that happens) it leads to them indirectly or even in multiple steps like butterfly effect but potential lead time shouldn't be super long around 2-12 months, later on we prognose Y' that we think a tender will occur, and then on past data compare if we can find real Y tender with Y' that we predicted. For example it generates a hypothesis "if we need to sell construction materials (based on domain and CPV) -> we need to find recent or close to C date event (e.g. A company, developer or investor acquires land for potential construction
Lead time: 4–12 months · Medium-high confidence if the land is zoned for construction and the buyer has development intentions.
Land acquisition → commitment to a specific location → feasibility assessment → architectural planning → construction permit → contractor selection → construction material procurement.
Materials: Concrete, cement, reinforcement steel, timber, insulation, foundation materials, roofing, facade panels, drainage systems.)"
it generates (our whole idea is to generate a ton of hypothesis, than search a potential proof that will support them). (Starting prompt for example: I want to sell construction materials, generate 20 hypothesis of concrete events that can indirectly (or it can be very long butterfly effect)  lead for demand for it in Finland and prompts to search them on the web but potential lead time shouldn't be super long around 2-12 months)
3. Researcher - another agent that makes a search based on hypothesis (e.g. 
Search for recent land acquisitions, plot purchases, land lease agreements and industrial or commercial plot allocations in Finland that could lead to new construction within the next 2–12 months.

Include acquisitions by property developers, industrial companies, logistics operators, retail chains, housing developers and private investors.

Search Finnish, Swedish and English-language sources, including municipal meeting minutes, land allocation decisions, corporate announcements and property transaction news.

Prioritize transactions involving:

Undeveloped construction plots.

Industrial and commercial land.

Residential development plots.

Land adjacent to existing production facilities.

Land acquired for warehouses, factories or retail facilities.

Land with existing construction rights or approved zoning.

Exclude agricultural and forestry acquisitions without development intentions, speculative land banking, ownership transfers without development plans, and projects where construction has already started.

Only include events supported by verifiable sources and with a credible potential for material procurement within 2–12 months.)
(agent with web search tool and search for results only prior to C) if it finds such X events from hypothesis (e.g. we had ) -> he raises confidence level significantly for that hypothesis and makes evaluation if we keep them based on adjustable (by us for fine tuning) threshold. It should also record successful hypothesis searches and record these signals X and date of their occurence on the web.
4. Forecaster - another agent that takes these good hypothesis results from researcher(So it gets confirmation about finding some good event X based on generated hypothesis, and it gets sources where it was found from this source it finds a company that was involved in this event or will be involved -> figures out tender products based on event and domain (e.g. we) (not super important) -> ) and make a Y' date predictions for tender occurence
The Forecaster:
-Identifies potential purchasing companies involved in the causal chain.
-Determines likely tender products and corresponding CPV codes.
-Finds similar historical events and their subsequent tender dates, using only information available before C.
-Calculates the median historical delay between X and Y.
-Adjusts the delay based on confirmed project conditions (financing, permits, planning stage, deadlines).
\[
Y'_{\text{date}}=X_{\text{date}}+\text{Historical delay}+\text{Adjustments}
\]
Example:
Factor	Value
Land acquisition date X	01.09.2025
Historical median delay	+180 days
Financing secured	−30 days
Construction-ready land	−20 days
Predicted tender date Y′	09.01.2026
Output: Predicted company, tender description, CPV, date Y′, prediction interval, confidence and calculation explanation.
Controls: Historical similarity criteria, adjustment rules, confidence threshold, minimum sample size and forecast horizon.
Validation: Find actual tender Y after C, match it against Y′ by company, project and CPV, and measure prediction error. Never use information published after C during forecasting.
If historical data is insufficient, use configurable expert-defined milestone durations as a fallback and assign lower confidence.

IMPLEMENT THIS PLANNED WORKFLOW USING INSTRUMENTS IN THIS PROJECT (Vercel AI SDK for agents (use official documentation as a reference: https://ai-sdk.dev) use models place haiku as placeholder, use openrouter take values from .env also make .env.example) 

-- *We also need to implement streaming feature for front-end use vercel's implementation of streaming.* streaming works the whole time as our pipeline works. for agent to agent communication use structured format of outputs figure out what the formats would be and dont make them too bloated, (only important info needed for next step and date for logging.)*
