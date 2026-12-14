---
name: data
description: Query Float platform data directly — datasets (trades, matches, valuations, assets, documents, workflows, tasks, tickets) and any simple platform record (organizations, entities, portfolios, accounts, people, groups, comments, documents, folders, emails, workflows). Use this skill when the user wants counts, breakdowns, group-bys or aggregates over Float data, asks for something no domain tool covers, wants to look a record up by id or filter records by a field, or asks what data or fields are available in Float.
---

# Query Float data

Prefer the domain tools first (trades, tickets, documents, CRM — see the other skills): they resolve names and
search text. Use these when no domain tool fits, or for aggregates.

When the organization has a procedure for a report, reconciliation or check (the `knowledge-base` skill,
`browse_knowledge_base`), follow it for which data to pull and how to present it.

## Datasets — tables you can filter, sort and group

1. `list_datasets(name, dataset_type)` — find the dataset; only queryable ones can be read.
2. `get_dataset_schema(dataset_id)` — exact field ids, types and enum values.
3. `query_dataset(dataset_id, query | data_query, max_results, page)`:
   - `query`: plain English; the reply shows the structured query it ran — reuse and correct it as `data_query`.
   - `data_query`: a structured query run exactly as given — `query` (selector or AND/OR operator), `search`,
     `sort`, `fields`, `group` (e.g. `{"id": "priority", "operators": [{"name": "count", "expression": "COUNT"}]}`).
   - Grouped results page by group; a full page means more groups may remain.

## Records — one resource type at a time

1. `list_resource_types()` — the types these tools serve (trades and deals are deliberately not among them).
2. `describe_resource_type(resource_type)` — field paths; references to other records end in `.id`
   (`organization.id`, `assignedTo.id`).
3. `query_resources(resource_type, filter, sort, columns, max_results, page)` — e.g.
   `{"field": "status", "type": "EQUAL", "value": "OPEN"}` or an `AND`/`OR` operator over selectors.
4. `get_resources(resource_type, resource_ids)` — records in full by id; pass every id you need in one call.

## Which dataset or resource type

The platform datasets mirror Float's objects. Common ones (confirm the exact id with `list_datasets`):

| Question about | Dataset | Resource type |
| --- | --- | --- |
| Booked trades | `FLOAT_TRADE_DATA` | — (use `search_trades`) |
| Trade matches | `FLOAT_TRADE_MATCH_DATA` | — |
| Confirmations | `FLOAT_CONFIRM_DOCUMENT_DATA` | `DOCUMENT` |
| Confirmation review workflows / tasks | `FLOAT_CONFIRM_WORKFLOW_DATA` / `FLOAT_WORKFLOW_TASK_DATA` | `WORKFLOW` / `WORKFLOW_TASK` |
| Issues, breaks | `FLOAT_ISSUE_DATA`, `FLOAT_ISSUES_BREAKS_DATA` | `ISSUE` |
| Projects, initiatives, cycles | `FLOAT_PROJECT_DATA`, `FLOAT_INITIATIVE_DATA`, `FLOAT_CYCLE_DATA` | `PROJECT`, `INITIATIVE`, `CYCLE` |
| Comments | `FLOAT_COMMENTS_DATASET` | `COMMENT` (filter `resource.id` for one object's comments) |
| Email | `FLOAT_MAIL_DATA` | `EMAIL_MESSAGE` |
| Valuations, securities | `FLOAT_VALUATIONS_DATA`, `FLOAT_ASSET_DATA` | — |

A **document library** is itself a dataset of type DOCUMENT; its documents are read with the document tools
(`list_library_documents`, `search_documents`), not `query_dataset`. For what each object is and how they link,
load the `platform` skill.

Everything is scoped to the current organization and the user's entitlements, as in the web app.
