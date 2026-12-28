import * as migration_20261225_212340_initial from './20261225_212340_initial';
import * as migration_20261228_151436_user_invitations from './20261228_151436_user_invitations';

export const migrations = [
  {
    up: migration_20261225_212340_initial.up,
    down: migration_20261225_212340_initial.down,
    name: '20261225_212340_initial',
  },
  {
    up: migration_20261228_151436_user_invitations.up,
    down: migration_20261228_151436_user_invitations.down,
    name: '20261228_151436_user_invitations'
  },
];
