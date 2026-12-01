export const FISCAL_YEAR_START_SETTING = 'fiscal_year_start';
export const MAJOR_DONOR_THRESHOLD_SETTING = 'major_donor_threshold';

export const settings = [
  {
    name: FISCAL_YEAR_START_SETTING,
    type: 'string',
    default: '01-01',
    description:
      'First day of the fiscal year as MM-DD (07-01 starts the year on July 1). A date on or after it belongs to the next fiscal year, so 2026-07-01 is in FY2027.'
  },
  {
    name: MAJOR_DONOR_THRESHOLD_SETTING,
    type: 'int',
    default: 1200,
    description: 'A person who gives at least this much in a fiscal year is a major donor for that year.'
  }
];

export default {
  settings
};
