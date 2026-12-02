export const settings = [
  {
    name: 'table_prefix_counter',
    type: 'int',
    default: 2729,
    hidden: true,
    description: 'Hex table-prefix allocator. Incremented by PluginWorker.getNextTablePrefixCounter.'
  },
  {
    // No default: install writes declared defaults to the setting table, and a stored 01-01 would
    // override the fiscal year Frakture accounts still keep in Mongo. Blank means not set.
    name: 'fiscal_year_start',
    type: 'string',
    description:
      "First day of the account's fiscal year as MM-DD (07-01 starts it on July 1). A date on or after it belongs to the next fiscal year, so 2026-07-01 is in FY2027. Blank is a calendar year. Drives the FISCAL_YEAR() and DAY_OF_FISCAL_YEAR() SQL functions."
  }
];
export default {
  settings
};
