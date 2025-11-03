#!/usr/bin/env node

import { Command } from 'commander';
import { saveArticle } from './lib/fetcher.js';

const program = new Command();

program
  .name('reread')
  .description('Save and read articles later')
  .version('0.1.0');

program
  .argument('<url>', 'URL of the article to save')
  .option('-f, --format <type>', 'output format (html or markdown)', 'markdown')
  .description('Save an article from a URL')
  .action(async (url, options) => {
    try {
      console.log(`Fetching article from: ${url}`);
      const result = await saveArticle(url, options.format);
      console.log(`✓ Article saved: ${result.title}`);
      console.log(`  Location: ${result.path}`);
    } catch (error) {
      console.error(`✗ Error: ${error.message}`);
      process.exit(1);
    }
  });

program.parse();
