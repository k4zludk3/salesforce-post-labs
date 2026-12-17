# Result

Run on December 17, 2026, in a Developer Edition org, API v68.0. Written by run.mjs, without record Ids.

| Call | First time | Same call again | Leads found |
|---|---|---|---|
| POST | 201 | 201 | 2 |
| PATCH with the key | 201, "created": true | 200, "created": false | 1 |

- Same record id in both PATCH answers: **yes**
- Late retry after a person changed Title to "Director": Title is now **"Buyer"**
- The docs promise 201, then 200, and one lead: **confirmed**
