/*
  One row per person with transactions, rebuilt from transaction by the engine9 server
  (TransactionWorker.loadLastClickStats). Same fields as appendTransactionSummary.
  Recurring transactions are recurs_id>0 with a positive amount.
*/
const personStatColumns = {
  transaction_count: 'int',
  transaction_revenue: 'currency',
  recurring_transactions: 'int',
  recurring_revenue: 'currency',
  first_transaction_id: 'uuid',
  first_transaction_date: 'datetime',
  first_transaction_amount: 'currency',
  last_transaction_id: 'uuid',
  last_transaction_date: 'datetime',
  last_transaction_amount: 'currency',
  largest_transaction_id: 'uuid',
  largest_transaction_date: 'datetime',
  largest_transaction_amount: 'currency',
  first_recurring_transaction_id: 'uuid',
  first_recurring_date: 'datetime',
  first_recurring_amount: 'currency',
  last_recurring_transaction_id: 'uuid',
  last_recurring_date: 'datetime',
  last_recurring_amount: 'currency'
};
const personStatNames = Object.keys(personStatColumns);

export const tables = [
  {
    name: 'transaction',
    columns: {
      id: 'id_uuid',
      ts: 'datetime',
      input_id: 'uuid', // keep as uuid because it's required
      entry_type_id: 'int',
      person_id: 'person_id',
      amount: 'currency',
      remote_entry_id: 'string',
      remote_page_name: 'string',
      remote_recurring_id: 'string',
      recurs_id: {
        type: 'int',
        nullable: false,
        default_value: 0
      },
      recurring_number: 'int',
      refund_amount: 'currency',
      source_code_id: 'source_code_id',
      override_source_code_id: 'source_code_id',
      final_source_code_id: 'source_code_id',
      recommended_message_id: 'uuid',
      override_message_id: 'uuid',
      final_message_id: 'uuid',
      extra: 'json',
      created_at: 'created_at',
      modified_at: 'modified_at'
    },
    indexes: [
      { columns: 'id', primary: true },
      { columns: 'ts' },
      { columns: 'person_id' },
      { columns: 'remote_entry_id' },
      { columns: 'modified_at' }
    ]
  },
  {
    name: 'person_transaction_stats',
    columns: {
      person_id: { type: 'person_id', nullable: false },
      ...personStatColumns,
      modified_at: 'modified_at'
    },
    indexes: [{ columns: 'person_id', primary: true }]
  },
  {
    name: 'person_transaction_stats_by_fiscal_year',
    columns: {
      person_id: { type: 'person_id', nullable: false },
      fiscal_year: { type: 'int', nullable: false },
      transaction_count: 'int',
      transaction_revenue: 'currency',
      recurring_transactions: 'int',
      recurring_revenue: 'currency',
      modified_at: 'modified_at'
    },
    indexes: [{ columns: ['person_id', 'fiscal_year'], primary: true }, { columns: ['fiscal_year'] }]
  },
  {
    name: 'person_transaction_summary',
    type: 'view',
    sql: `select p.id as person_id,
      ${personStatNames
        .map((name) =>
          personStatColumns[name] === 'int' || personStatColumns[name] === 'currency'
            ? `coalesce(s.${name}, 0) as ${name}`
            : `s.${name}`
        )
        .join(',\n      ')}
    from person p
    left join person_transaction_stats s on s.person_id = p.id`
  }
];
export default {
  tables
};
