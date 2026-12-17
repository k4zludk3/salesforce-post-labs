# 01. Send the same lead twice, get one record

**Status:** tested on December 17, 2026, in a Developer Edition org, API v68.0. It matched the docs. Full result: [RESULT.md](RESULT.md).

| Call | First time | Same call again | Leads |
|---|---|---|---|
| POST | 201 | 201 | 2 |
| PATCH with the key | 201, `"created": true` | 200, `"created": false`, same id | 1 |

A late retry after a manual edit changed Title from "Director" back to "Buyer".

## Problem

A system sends a lead to Salesforce. Salesforce saves it, but the answer gets lost. The system tries again, and the same customer can be there twice.

## Idea

Send the lead with an upsert (PATCH) and put your own key at the end of the URL. The key comes from business data, like an order number. A retry with the same key finds the same record.

```
PATCH /services/data/v68.0/sobjects/Lead/Request_Key__c/WEB-10045
```

## What is here

| File | What it does |
|---|---|
| `force-app/.../Request_Key__c.field-meta.xml` | Text field on Lead, External ID and Unique |
| `force-app/.../Lead_Upsert_Retry_Demo.permissionset-meta.xml` | Access to the field |
| `data/lead.json` | The fake lead |
| `run.mjs` | Deploys, sends the calls, counts the leads, writes `RESULT.md` |

## Run it

From the root of the project:

```
node demos/01-lead-upsert-retry/run.mjs
```

To deploy only the metadata:

```
sf project deploy start --source-dir demos/01-lead-upsert-retry/force-app --target-org post-labs
```

## How to check the result

| Call | First time | Same call again | Leads |
|---|---|---|---|
| POST | 201 | 201, or an error if a duplicate rule blocks it | 2, or 1 if blocked |
| PATCH with the key | 201, `"created": true` | 200, `"created": false`, same id | 1 |

## Limits

- A late retry writes its values again. If a person changed the same field in between, that edit is lost. Step 4 of the script shows it.
- The demo sends the calls one after the other. It does not test two calls at the same moment.
- The script deletes only leads with the company "Acme (post-labs demo)".

## Remove it from the org

```
node demos/01-lead-upsert-retry/run.mjs --clean
sf project delete source --source-dir demos/01-lead-upsert-retry/force-app --target-org post-labs
```

## Source

[Insert or Update (Upsert) a Record Using an External ID](https://developer.salesforce.com/docs/platform/api-rest/guide/dome-upsert.html), REST API Developer Guide. Checked on December 17, 2026.
