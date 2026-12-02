# Transaction Core Schema Plugin

The `@engine9/schemas/transaction/core` plugin stores payment and gift transactions for people and provides the common transaction segment definition clauses, metrics, and segment used by imports, reports, and exports.

It depends on `@engine9/schemas/person` because every transaction belongs to a person through `person_id`.

## Data Model

The plugin creates the `transaction` table. Each row is a dated amount tied to a person, an input, and optional source-code / message attribution.

The payer's name, email, phone, and address are not part of this plugin. `@engine9/schemas/transaction/contact_details` adds those columns to `transaction`; the contact edition includes it, the pii-free edition does not, and `exclude_pii` refuses it.

| Field | Type | Description |
| --- | --- | --- |
| `id` | `id_uuid` | Primary row identifier. |
| `ts` | `datetime` | When the transaction occurred. |
| `input_id` | `uuid` | Input that produced the row. Required. |
| `entry_type_id` | `int` | Timeline entry type for the transaction. |
| `person_id` | `person_id` | Person the transaction is assigned to. |
| `amount` | `currency` | Transaction amount. |
| `remote_entry_id` | `string` | Remote system transaction id when available. |
| `remote_page_name` | `string` | Remote page or form name when available. |
| `remote_recurring_id` | `string` | Remote recurring-series id when available. |
| `recurs_id` | `int` | Recurring frequency. `0` is one-time. Defaults to `0`. |
| `recurring_number` | `int` | Sequence number in a recurring series. |
| `refund_amount` | `currency` | Refunded amount when applicable. |
| `source_code_id` | `source_code_id` | Source code captured on the transaction. |
| `override_source_code_id` | `source_code_id` | Manual source-code override. |
| `final_source_code_id` | `source_code_id` | Source code after attribution. |
| `recommended_message_id` | `uuid` | Message suggested by last-click attribution. |
| `override_message_id` | `uuid` | Manual message override. |
| `final_message_id` | `uuid` | Message after attribution. |
| `extra` | `json` | Additional payload from the source system. |
| `created_at` | `created_at` | Timestamp when the row was created. |
| `modified_at` | `modified_at` | Timestamp when the row was last modified. |

Indexes:

- primary `id`
- `ts`
- `person_id`
- `remote_entry_id`
- `modified_at`

### Person transaction stats

Stored rollups of `transaction`, one row per person, rebuilt by the engine9 server (`TransactionWorker.loadTransactionRollups` once engine9 owns the transaction rollups). Recurring means `recurs_id>0` with a positive amount.

- `person_transaction_stats` (primary `person_id`): `transaction_count`, `transaction_revenue`, `recurring_transactions`, `recurring_revenue`, and the id / date / amount of the first, last, and largest transaction and of the first and last recurring transaction.
- `person_transaction_summary` (view): every `person` with their `person_transaction_stats`, with counts and amounts `0` for people with no transactions.

### Fiscal years

There is no fiscal-year table. Group or filter by `FISCAL_YEAR(ts)` (and `DAY_OF_FISCAL_YEAR(ts)`) in EQL and segment SQL; the year starts on the account's `fiscal_year_start` setting, which lives on the core plugin (`@engine9/schemas/plugin`), not here.

> **Open gap: fiscal-year donor flags.** The legacy Frakture `transaction_summary` had `is_major_customer_this_fy` (the person gave at least $1,200 in the fiscal year of that transaction) and `is_recurring_customer_this_fy` (the person had a recurring gift in that fiscal year). Frakture's ReportQueries use them for the "1x Gifts From Sustainers / Nonsustainers" breakdown and the `customer_1200` / `customer_recurring` fields. engine9 does not compute them yet: on accounts engine9 has taken over, the `transaction_summary` compatibility view returns `NULL` for both, so those reports show every gift as "Unknown". Before those reports can be trusted on engine9 we need a way to calculate them — most likely a segment clause on `transaction` (person revenue / recurring gifts in `FISCAL_YEAR(ts)`) with the threshold as a segment parameter, not a stored table or a schema setting.

## Inbound Behavior

The inbound `upsert` transform writes rows to `transaction`.

- Each row gets an `id` from the timeline-entry UUID helper and an `entry_type_id` from the entry type.
- When recurring fields are present, `recurs_id` is derived from `recurs` (`daily` through `annually`) or from `recurring_number` when no frequency is set.

## Outbound Behavior

`appendTransactionSummary` looks up a person's transactions and attaches summary fields such as count, revenue, first/last/smallest/largest gifts, and recurring totals.

## Segment definition clauses

- `all` selects people who have any transaction, optionally filtered by `plugin_id`, a `start` / `end` window on `ts` (ISO datetimes or relative expressions such as `-30d`), and `minAmount` / `maxAmount` (inclusive) on `amount`. Every filter applies to the same transaction, so `{ start: '2026-01-01', minAmount: 100 }` is one gift of at least 100 this year.

## Metrics

`summaryByDate` is a monthly card: record count and summed `amount` grouped by month of `ts`.

## Segments

Predefined audiences shipped with this schema plugin. On install, each key becomes a `segment` row whose definition path is `@engine9/schemas/transaction/core:segments:<key>`.

### Customers

| | |
| --- | --- |
| **Key** | `customers` |
| **Definition path** | `@engine9/schemas/transaction/core:segments:customers` |
| **Who is included** | People who have at least one row in `transaction` |
| **Who is excluded** | People with no transactions |
| **How it is built** | The `all` clause, which selects `person_id` from `transaction` with no extra filters |
| **Universe** | None — any transaction from any plugin, date, or amount counts |

Refunds, recurring gifts, and $0 rows are not filtered out. If a person has ever appeared on a transaction row, they are a customer.
