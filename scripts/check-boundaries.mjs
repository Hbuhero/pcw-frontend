// Fails when code goes around the GraphQL gateway (docs/GRAPHQL_STORE_PLAN.md):
// only GraphqlService and the GraphQL module may import apollo-angular, and nothing may import the
// retired ApiService or shared/domain. Run by `npm run validate:graphql`.
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

const root = new URL('../src/app/', import.meta.url).pathname;
const apolloAllowed = new Set(['services/graphql.service.ts', 'graphql.module.ts']);
const rules = [
  {name: 'imports apollo-angular (use GraphqlService)', test: (file, text) => !apolloAllowed.has(file) && /from\s+['"]apollo-angular(\/[^'"]*)?['"]/.test(text) && !/from\s+['"]apollo-angular\/http['"]/.test(text)},
  {name: 'imports ApiService (use GraphqlService)', test: (_, text) => /from\s+['"][^'"]*services\/api\.service['"]/.test(text)},
  {name: 'imports shared/domain (use store/entities or shared/helpers)', test: (_, text) => /from\s+['"][^'"]*\/domain\/[^'"]*['"]/.test(text)},
];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) yield path;
  }
}

const problems = [];
for (const path of files(root)) {
  const file = relative(root, path);
  const text = readFileSync(path, 'utf8');
  for (const rule of rules) if (rule.test(file, text)) problems.push(`${file}: ${rule.name}`);
}
if (problems.length) {
  console.error(problems.join('\n') + `\n${problems.length} boundary problem(s).`);
  process.exit(1);
}
console.log('Boundaries OK: GraphQL goes through GraphqlService.');
