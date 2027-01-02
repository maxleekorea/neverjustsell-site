import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { safeSiteReturnTo } from './src/onboarding.js';

// The active classroom release was independent of the www site release.
const workerRef='8442205c53efb3c2b15a083e48afa9028f40b7b8';
const workerSource=execFileSync('git',['show',workerRef+':worker/src/config.js'],{encoding:'utf8'});
const {validCustomerReturn}=await import('data:text/javascript;base64,'+Buffer.from(workerSource).toString('base64'));
const origin='https://www.neverjustsell.com';
const cases=[
  [
    "",
    "/"
  ],
  [
    "/",
    "/"
  ],
  [
    "/start",
    "/start"
  ],
  [
    "/start/",
    "/start/"
  ],
  [
    "/knowledge",
    "/knowledge"
  ],
  [
    "/knowledge/",
    "/knowledge/"
  ],
  [
    "/knowledge/saved",
    "/knowledge/saved"
  ],
  [
    "/knowledge/seo?ref=class#definition",
    "/knowledge/seo?ref=class#definition"
  ],
  [
    "https://www.neverjustsell.com/knowledge/seo",
    "/knowledge/seo"
  ],
  [
    " https://www.neverjustsell.com/start ",
    "/start"
  ],
  [
    "/\\example.invalid",
    "/"
  ],
  [
    "//example.invalid",
    "/"
  ],
  [
    "https://example.invalid",
    "/"
  ],
  [
    "http://www.neverjustsell.com/start",
    "/"
  ],
  [
    "https://www.neverjustsell.com.evil.invalid/start",
    "/"
  ],
  [
    "javascript:alert(1)",
    "/"
  ],
  [
    "https://u:p@www.neverjustsell.com/start",
    "/"
  ],
  [
    "/class",
    "/"
  ],
  [
    "/store",
    "/"
  ],
  [
    "/login?return_to=/start",
    "/"
  ],
  [
    "/knowledge/../store",
    "/"
  ],
  [
    "/knowledge/a/../seo",
    "/knowledge/seo"
  ],
  [
    "/knowledges",
    "/"
  ],
  [
    "/knowledge/\nseo",
    "/"
  ]
];
let count=0;
for(const [input,expected] of cases){
  const value=safeSiteReturnTo(input);
  assert.equal(value,origin+expected,input);count++;
  assert.equal(validCustomerReturn(value),value,'worker accepts sanitized '+input);count++;
}
console.log('PASS '+count+'/'+count);
