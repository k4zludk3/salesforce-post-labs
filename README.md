# Salesforce Post Labs

Small Salesforce demos that support my LinkedIn posts. Each demo shows one idea, runs in a free Developer Edition org, and uses fake data only.

| # | Topic | Post | Demo | Tested |
|---|---|---|---|---|
| 01 | Send the same lead twice, get one record | Not published yet | [demos/01-lead-upsert-retry](demos/01-lead-upsert-retry) | Dec 17, 2026 |

## Run a demo

You need [Salesforce CLI](https://developer.salesforce.com/tools/salesforcecli), [Node.js](https://nodejs.org) 20 or later, and a [Developer Edition org](https://developer.salesforce.com/signup).

```
node demos/01-lead-upsert-retry/run.mjs
```

The first run opens the browser so you can log in. The script uses the org alias `post-labs` and stops if that org is not a Developer Edition org.

## About

Lucas Duque, Senior Salesforce Engineer. [LinkedIn](https://www.linkedin.com/in/lucasduque97/)
