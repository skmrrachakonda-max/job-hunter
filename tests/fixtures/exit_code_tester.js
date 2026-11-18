// tests/fixtures/exit_code_tester.js
const code = parseInt(process.argv[2] || '0', 10);
console.log(`exit_code_tester: requested exit code is ${code}`);
process.exit(code);
