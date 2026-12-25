import pg from 'pg';

const { Pool } = pg;

const base_url = 'http://localhost:3141';
const db = new Pool({ connectionString: 'postgresql://postgres@localhost:5432/postgres' });
const client_error_message = 'your request look weird, are you sure you did everything right?';
const server_error_message = 'something went wrong on our end. please try again';

type TestCase = { name: string; run: () => Promise<void> };
const tests: TestCase[] = [];
const test = (name: string, run: () => Promise<void>) => { tests.push({ name, run }); };

const rows = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows;
const reset_db = async () => {
	for (let attempt = 0; attempt < 5; attempt++) {
		try {
			const tables = await db.query(`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`);
			const names = (tables.rows as { tablename: string }[]).map(r => r.tablename).filter(Boolean);
			if (names.length === 0) return;
			const quoted = names.map(n => `"${n.replace(/"/g, '""')}"`).join(', ');
			await db.query(`TRUNCATE TABLE ${quoted} RESTART IDENTITY CASCADE`);
			return;
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			if (!message.includes('deadlock detected') || attempt === 4) throw err;
			await new Promise(resolve => setTimeout(resolve, 50));
		}
	}
};
const fetch_with_retry = async (url: string, init: RequestInit = {}) => {
	for (let attempt = 0; attempt < 4; attempt++) {
		try {
			return await fetch(url, init);
		} catch (err) {
			if (attempt === 3) throw err;
			await new Promise(resolve => setTimeout(resolve, 30));
		}
	}
	throw new Error('unreachable');
};
const post = (endpoint: string, payload: Record<string, unknown> = {}) => fetch_with_retry(base_url + endpoint, {
	method: 'POST',
	headers: { 'Content-Type': 'application/json' },
	body: JSON.stringify(payload)
});
const get = (endpoint: string) => fetch_with_retry(base_url + endpoint);
const assert = (condition: unknown, message: string) => {
	if (!condition) throw new Error(message);
};
const expect_status = async (res: Response, status: number, expected_body?: string) => {
	const body = await res.text();
	if (res.status !== status) throw new Error(`expected status ${status} but got ${res.status} (body: ${body})`);
	if (expected_body !== undefined && body !== expected_body) throw new Error(`expected body '${expected_body}' but got '${body}'`);
	return body;
};
const expect_client_error = (res: Response) => expect_status(res, 400, client_error_message);
const create_user = async (username: string, password: string) => {
	await expect_status(await post('/create_user', { username, password }), 201, `user ${username} created`);
	return (await rows('SELECT id FROM users WHERE username = $1', [username]))[0].id as number;
};
const create_account = async (account_name?: string) => {
	const body = await expect_status(await post('/create_account', account_name === undefined ? {} : { account_name }), 201);
	const match = /with id (\d+) created/.exec(body);
	if (!match) throw new Error(`could not parse account id from '${body}'`);
	return Number(match[1]);
};
const count_rows = async (table: string) => (await rows(`SELECT count(*)::int AS n FROM ${table}`))[0].n as number;
const transaction_count = async () => await count_rows('deposits') + await count_rows('withdrawls') + await count_rows('sendings');

test('create account 1', async () => {
	await reset_db();
	const before = await count_rows('accounts');
	await expect_status(await post('/create_account'), 403, client_error_message);
	const after = await count_rows('accounts');
	assert(after === before, "no entry should be created in table 'accounts'");
});

test('handle money io 7', async () => {
	await reset_db();
	const before = await transaction_count();
	await expect_status(
		await post('/handle_money_io', { io_type: 'deposit', amount: '100.00', self_account: 1 }),
		403,
		client_error_message
	);
	const after = await transaction_count();
	assert(after === before, 'no waiting transaction record should be created');
});

test('report 8', async () => {
	await reset_db();
	await expect_status(await get('/report?type_of_report=statistics'), 403, client_error_message);
});

test('create user 1', async () => {
	await reset_db();
	const res = await post('/create_user', { username: 'joe', password: 'joe' });
	await expect_status(res, 201, 'user joe created');
	const users = await rows("SELECT username, password FROM users WHERE username = 'joe' AND password = 'joe'");
	assert(users.length === 1, "expected an entry in users with username 'joe' and password 'joe'");
});

test('create user 2', async () => {
	await reset_db();
	const before = await count_rows('users');
	await expect_client_error(await post('/create_user', { username: 'joe' }));
	const after = await count_rows('users');
	assert(after === before, 'no entry should be created in table users');
});

test('create user 3', async () => {
	await reset_db();
	const before = await count_rows('users');
	await expect_client_error(await post('/create_user', { password: 'joe' }));
	const after = await count_rows('users');
	assert(after === before, 'no entry should be created in table users');
});

test('create account 2', async () => {
	await reset_db();
	const owner = await create_user('joe', 'joe');
	const body = await expect_status(await post('/create_account', { account_name: '' }), 201);
	assert(/account\s+with id 1 created/.test(body), `expected message 'account with id 1 created' but got '${body}'`);
	const accounts = await rows('SELECT balance, owner FROM accounts');
	assert(accounts.length === 1, 'expected exactly one account');
	assert(Number(accounts[0].balance) === 0, `expected balance 0 but got ${accounts[0].balance}`);
	assert(accounts[0].owner === owner, `expected owner ${owner} but got ${accounts[0].owner}`);
});

test('create account 3', async () => {
	await reset_db();
	const owner = await create_user('joe', 'joe');
	await expect_status(await post('/create_account', { account_name: 'my account' }), 201);
	const accounts = await rows('SELECT balance, owner, account_name FROM accounts');
	assert(accounts.length === 1, 'expected exactly one account');
	assert(Number(accounts[0].balance) === 0, `expected balance 0 but got ${accounts[0].balance}`);
	assert(accounts[0].owner === owner, `expected owner ${owner} but got ${accounts[0].owner}`);
	assert(accounts[0].account_name === 'my account', `expected account_name 'my account' but got '${accounts[0].account_name}'`);
});

test('create account 4', async () => {
	await reset_db();
	const owner = await create_user('joe', 'joe');
	const body = await expect_status(await post('/create_account', { account_name: '' }), 201);
	assert(/account\s+with id 1 created/.test(body), `expected message 'account with id 1 created' but got '${body}'`);
	const accounts = await rows('SELECT balance, owner FROM accounts');
	assert(accounts.length === 1, 'expected exactly one account');
	assert(Number(accounts[0].balance) === 0, `expected balance 0 but got ${accounts[0].balance}`);
	assert(accounts[0].owner === owner, `expected owner ${owner} but got ${accounts[0].owner}`);
});

test('create account 5', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await expect_status(await post('/create_account', { account_name: 'first account' }), 201);
	const before = await count_rows('accounts');
	await expect_client_error(await post('/create_account', { account_name: 'first account' }));
	const after = await count_rows('accounts');
	assert(after === before, 'no entry should be created on the table accounts');
	assert(after === 1, 'expected exactly one account');
});

test('handle money io 1', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	const before = await count_rows('deposits');
	await expect_status(
		await post('/handle_money_io', { io_type: 'deposit', amount: '250.00', self_account: account }),
		200,
		'your request to deposit 250.00 has been created'
	);
	const deposits = await rows('SELECT account, amount FROM deposits WHERE account = $1 AND amount = 250', [account]);
	assert(deposits.length === before + 1, `a waiting transaction record should be created for depositing 250.00 into account ${account}`);
});

test('handle money io 2', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	const before = await count_rows('withdrawls');
	await expect_status(
		await post('/handle_money_io', { io_type: 'withdrawl', amount: '100.00', self_account: account }),
		200,
		'your request to withdraw 100.00 has been created'
	);
	const withdrawls = await rows('SELECT account, amount FROM withdrawls WHERE account = $1 AND amount = 100', [account]);
	assert(withdrawls.length === before + 1, `a waiting transaction record should be created for withdrawing 100.00 from account ${account}`);
});

test('handle money io 3', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const from = await create_account('sender');
	const to = await create_account('recipient');
	const before = await count_rows('sendings');
	await expect_status(
		await post('/handle_money_io', { io_type: 'sending', amount: '75.50', self_account: from, other_account: to }),
		200,
		`your request to send 75.50 to account ${to} has been created`
	);
	const sendings = await rows('SELECT "from", "to", amount FROM sendings WHERE "from" = $1 AND "to" = $2 AND amount = 75.5', [from, to]);
	assert(sendings.length === before + 1, `a waiting transaction record should be created for sending 75.50 from account ${from} to account ${to}`);
});

test('handle money io 4', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('sender');
	const before = await count_rows('sendings');
	await expect_status(
		await post('/handle_money_io', { io_type: 'sending', amount: '50.00', self_account: account }),
		400,
		'you have attempted to send money.. without a recipient account..'
	);
	const after = await count_rows('sendings');
	assert(after === before, 'no waiting transaction record should be created');
});

test('handle money io 5', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	const before = await transaction_count();
	await expect_status(
		await post('/handle_money_io', { io_type: 'unknown_op', amount: '10.00', self_account: account }),
		500,
		server_error_message
	);
	const after = await transaction_count();
	assert(after === before, 'no waiting transaction record should be created');
});

test('handle money io 6', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const before = await transaction_count();
	await expect_status(
		await post('/handle_money_io', { io_type: 'deposit', amount: '100.00', self_account: 999 }),
		200,
		'are you sure you have an account like this?'
	);
	const after = await transaction_count();
	assert(after === before, 'no waiting transaction record should be created');
});

test('handle money io 8', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const before = await transaction_count();
	await expect_client_error(await post('/handle_money_io', { io_type: 'deposit' }));
	const after = await transaction_count();
	assert(after === before, 'no waiting transaction record should be created');
});

test('report 6', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await expect_client_error(await get('/report?type_of_report=yearly'));
});

test('report 7', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await expect_client_error(await get('/report'));
});

let passed = 0;
let failed = 0;
for (const test_case of tests) {
	try {
		await test_case.run();
		console.log(`+ PASSED : ${test_case.name}`);
		passed++;
	} catch (err) {
		console.error(`+ FAILED : ${test_case.name} => ${err instanceof Error ? err.message : String(err)}`);
		failed++;
	} finally {
		try {
			await reset_db();
		} catch (err) {
			console.error(`+ CLEANUP FAILED : ${test_case.name} => ${err instanceof Error ? err.message : String(err)}`);
		}
	}
}
console.log(`${passed} passed, ${failed} failed`);
await db.end();
if (failed > 0) process.exitCode = 1;
