#!/usr/bin/env node

import { Command } from 'commander';
import { configCommand } from './commands/config.mjs';
import { punchInCommand } from './commands/punchIn.mjs';
import { tcsCommand } from './commands/tcs.mjs';
import { configureLoggerFromEnv } from '@workerrr/core';
import { currentVersion } from './utils/update.mjs';

configureLoggerFromEnv();

const program = new Command();

program
  .name('workerrr')
  .description('Workerrr CLI')
  .version(currentVersion);

program.addCommand(configCommand);
program.addCommand(punchInCommand);
program.addCommand(tcsCommand);

program.parse();
