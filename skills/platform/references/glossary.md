# Glossary

Keep every token below verbatim in queries and answers — do not expand an abbreviation the user typed into a filter
value, and do not "correct" a short code.

## Products

| Abbreviation | Meaning |
| --- | --- |
| FXO | FX option |
| DDI | Dual digital |
| KO / DKO | Knockout / double knockout |
| NDF | Non-deliverable forward |
| IRD | Interest rate derivative |
| IRS | Interest rate swap |
| DNT | Double no-touch |
| PO | Payout |

## Counterparty short codes (common examples)

GS (Goldman Sachs), MS (Morgan Stanley), MSIP (Morgan Stanley & Co. International), JPM (JP Morgan), BARC
(Barclays), CITI (Citibank), DB (Deutsche Bank), UBS, CS (Credit Suisse), BNPP (BNP Paribas). The organization's own
short codes come from `get_session_context`; trust those over this list.

## Documents and legal

| Term | Meaning |
| --- | --- |
| Confirm / confirmation | The legal document recording a trade's terms, sent by the dealer (party 1) |
| Confirm template | The form a confirmation is struck under |
| MCA | Master confirmation agreement (`MASTER_CONFIRMATION`); governs a family of confirms with supplemental confirmations |
| Master agreement | Usually the ISDA Master Agreement between the two parties |
| ISDA definitions | The ISDA definitions booklet (2006, 2021, FX and Currency Option, …) a confirm incorporates |
| Library | A collection of documents (a DOCUMENT dataset) |
| Recap | A dealer's trade recap email, the source for booking a trade |

## Trading and operations

| Term | Meaning |
| --- | --- |
| Party 1 / party 2 | The counterparty (dealer) / the user's own organization |
| Blotter | The organization's booked trades (the party 2 side) |
| Trade match | The pairing of the dealer's and the organization's version of one trade |
| Break | A discrepancy on a trade match, recorded as an issue with a sub-issue per field |
| Structure | A bundle of trades; how trades are created and edited |
| Deal | A trade across its versions and lifecycle events (amend, unwind, novate) |
| Book | A trading account under a portfolio |
| Strategy | A sub-allocation under a book |
| Allocation | Portfolio / book / strategy / trader, often written `PORTFOLIO/BOOK/STRATEGY` |
| Authorized signatory | The person who signs a confirmation for the organization |

## Work tracking and CRM

| Term | Meaning |
| --- | --- |
| Initiative ⊃ project ⊃ issue | Ticket hierarchy |
| Cycle | A sprint; issues are planned into one; unfinished issues roll into the next |
| RAG | Red / amber / green status (projects, initiatives, client health) |
| Client | A relationship with another organization (client, prospect, vendor, partner, …) |
| Coverage | The team responsible for a client relationship |
