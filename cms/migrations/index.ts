import * as migration_20261225_212340_initial from './20261225_212340_initial';
import * as migration_20261228_151436_user_invitations from './20261228_151436_user_invitations';
import * as migration_20261228_174720_extra_date_times from './20261228_174720_extra_date_times';
import * as migration_20261229_015036_assistant from './20261229_015036_assistant';
import * as migration_20261230_012357_organisers from './20261230_012357_organisers';
import * as migration_20261230_141025_approval from './20261230_141025_approval';
import * as migration_20261230_215045_pages from './20261230_215045_pages';
import * as migration_20261231_150310_donations from './20261231_150310_donations';

export const migrations = [
  {
    up: migration_20261225_212340_initial.up,
    down: migration_20261225_212340_initial.down,
    name: '20261225_212340_initial',
  },
  {
    up: migration_20261228_151436_user_invitations.up,
    down: migration_20261228_151436_user_invitations.down,
    name: '20261228_151436_user_invitations',
  },
  {
    up: migration_20261228_174720_extra_date_times.up,
    down: migration_20261228_174720_extra_date_times.down,
    name: '20261228_174720_extra_date_times',
  },
  {
    up: migration_20261229_015036_assistant.up,
    down: migration_20261229_015036_assistant.down,
    name: '20261229_015036_assistant',
  },
  {
    up: migration_20261230_012357_organisers.up,
    down: migration_20261230_012357_organisers.down,
    name: '20261230_012357_organisers',
  },
  {
    up: migration_20261230_141025_approval.up,
    down: migration_20261230_141025_approval.down,
    name: '20261230_141025_approval',
  },
  {
    up: migration_20261230_215045_pages.up,
    down: migration_20261230_215045_pages.down,
    name: '20261230_215045_pages',
  },
  {
    up: migration_20261231_150310_donations.up,
    down: migration_20261231_150310_donations.down,
    name: '20261231_150310_donations'
  },
];
