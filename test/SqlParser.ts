import assert from 'node:assert/strict';
import { parseSQL, conditionToES } from '../src/core/util/file/SqlParser';

const testSQL = `
    SELECT CONCAT(name, '!!') AS \`full name\`, DATE_FORMAT(created_at, '%Y') 
    FROM users 
    WHERE (age >= 18 AND status TERM 'active') 
      AND (role = 'admin' OR role = 'moderator')
      AND email IS NOT NULL
      AND name LIKE 'john%'
    ORDER BY created_at DESC
    LIMIT 10 OFFSET 20
  `;

const ast = parseSQL(testSQL);
assert.equal(ast.limit, 10);
assert.equal(ast.offset, 20);
assert.ok(ast.where);
console.log('✅ AST:', JSON.stringify(ast, null, 2));
console.log('✅ ES DSL:', JSON.stringify(conditionToES(ast.where), null, 2));

const lowerCaseSQL = `
  select *
  from users
  where age >= 18
    and status = 'active'
    and (role = 'admin' or role = 'moderator');
`;
const lowerCaseAst = parseSQL(lowerCaseSQL);
assert.ok(lowerCaseAst.where);
assert.deepEqual(conditionToES(lowerCaseAst.where), {
  bool: {
    must: [
      {
        bool: {
          must: [
            { range: { age: { gte: 18 } } },
            { term: { status: 'active' } }
          ]
        }
      },
      {
        bool: {
          should: [
            { term: { role: 'admin' } },
            { term: { role: 'moderator' } }
          ],
          minimum_should_match: 1
        }
      }
    ]
  }
});

assert.throws(() => parseSQL("select * from users where age >= 18 status = 'active'"));
console.log('✅ 小写 AND/OR 与未解析内容检查通过');
