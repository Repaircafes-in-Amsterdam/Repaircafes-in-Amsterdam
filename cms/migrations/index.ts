import * as migration_20261225_212340_initial from './20261225_212340_initial';

export const migrations = [
  {
    up: migration_20261225_212340_initial.up,
    down: migration_20261225_212340_initial.down,
    name: '20261225_212340_initial'
  },
];
