import pg from 'pg';

const { Pool } = pg;

const base_url = 'http://localhost:3141';
const db = new Pool({ connectionString: 'postgresql://postgres@localhost:5432/postgres' });
const client_error_message = 'your request look weird, are you sure you did everything right?';

type TestCase = { name: string; run: () => Promise<void> };
const tests: TestCase[] = [];
const test = (name: string, run: () => Promise<void>) => { tests.push({ name, run }); };

const rows = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows;
const reset_db = async () => {
	for (let attempt = 0; attempt < 5; attempt++) {
		try {
			await db.query('TRUNCATE TABLE users, accounts, deposits, withdrawls, sendings RESTART IDENTITY CASCADE');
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
const waiting_count = async () => (await rows(`SELECT (
	(SELECT count(*) FROM deposits WHERE state = 'WAITING') +
	(SELECT count(*) FROM withdrawls WHERE state = 'WAITING') +
	(SELECT count(*) FROM sendings WHERE state = 'WAITING')
)::int AS n`))[0].n as number;
const process_waiting_transactions = async () => {
	const deadline = Date.now() + 5000;
	while (await waiting_count() > 0) {
		if (Date.now() > deadline) throw new Error('periodic transaction processor did not resolve waiting transactions');
		await new Promise(resolve => setTimeout(resolve, 50));
	}
};

test('handle money io 7', async () => {
	await reset_db();
	const before = await count_rows('deposits') + await count_rows('withdrawls') + await count_rows('sendings');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '100.00', self_account: 1 }), 403, client_error_message);
	const after = await count_rows('deposits') + await count_rows('withdrawls') + await count_rows('sendings');
	assert(after === before, 'no waiting transaction record should be created');
});

test('user balance 7', async () => {
	await reset_db();
	await expect_status(await get('/user_balance'), 403, client_error_message);
});

test('history by balance change 6', async () => {
	await reset_db();
	await expect_status(await get('/history_by_balance_change?delta_balance=123'), 403, client_error_message);
});

test('report 8', async () => {
	await reset_db();
	await expect_status(await get('/report?type_of_report=statistics'), 403, client_error_message);
});

test('create user 1', async () => {
	await reset_db();
	await expect_status(await post('/create_user', { username: 'joe', password: 'joe' }), 201, 'user joe created');
	const users = await rows('SELECT id, username, password FROM users');
	assert(users.length === 1, 'expected exactly one user');
	assert(users[0].username === 'joe' && users[0].password === 'joe', 'expected joe/joe entry in users');
});

test('create user 2', async () => {
	await reset_db();
	const before = await count_rows('users');
	await expect_client_error(await post('/create_user', { username: 'joe' }));
	assert(await count_rows('users') === before, 'no entry should be created in users');
});

test('create user 3', async () => {
	await reset_db();
	const before = await count_rows('users');
	await expect_client_error(await post('/create_user', { password: 'joe' }));
	assert(await count_rows('users') === before, 'no entry should be created in users');
});

test('create account 1', async () => {
	await reset_db();
	const before = await count_rows('accounts');
	await expect_client_error(await post('/create_account'));
	assert(await count_rows('accounts') === before, 'no entry should be created in accounts');
});

test('create account 2', async () => {
	await reset_db();
	const joe_id = await create_user('joe', 'joe');
	await expect_status(await post('/create_account', { account_name: '' }), 201);
	const accounts = await rows('SELECT * FROM accounts');
	assert(accounts.length === 1, 'expected exactly one account');
	assert(accounts[0].balance === 0, 'expected balance 0');
	assert(accounts[0].owner === joe_id, 'expected owner to be joe');
	assert(accounts[0].account_name === '', "expected account_name ''");
});

test('create account 3', async () => {
	await reset_db();
	const joe_id = await create_user('joe', 'joe');
	await expect_status(await post('/create_account', { account_name: 'my account' }), 201);
	const accounts = await rows('SELECT * FROM accounts');
	assert(accounts.length === 1, 'expected exactly one account');
	assert(accounts[0].balance === 0, 'expected balance 0');
	assert(accounts[0].owner === joe_id, 'expected owner to be joe');
	assert(accounts[0].account_name === 'my account', "expected account_name 'my account'");
});

test('create account 4', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const before = await count_rows('accounts');
	await expect_client_error(await post('/create_account'));
	assert(await count_rows('accounts') === before, 'no entry should be created in accounts');
});

test('create account 5', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await expect_status(await post('/create_account', { account_name: 'first account' }), 201);
	const before = await rows('SELECT * FROM accounts');
	await expect_client_error(await post('/create_account', { account_name: 'first account' }));
	const after = await rows('SELECT * FROM accounts');
	assert(after.length === before.length, 'no entry should be created for the duplicate account');
	assert(after.length === 1, 'expected exactly one account');
});

test('handle money io 1', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	const before = await count_rows('deposits');
	const body = await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '250.00', self_account: account }), 200, 'your request to deposit 250.00 has been created');
	assert(body === 'your request to deposit 250.00 has been created', 'unexpected response message');
	const deposits = await rows('SELECT * FROM deposits WHERE account = $1 AND amount = 250', [account]);
	assert(deposits.length === before + 1, 'a deposit record should be created');
	assert(['WAITING', 'SUCCESSFULL'].includes(deposits.at(-1).state), 'expected a waiting deposit transaction');
});

test('handle money io 2', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	const before = await count_rows('withdrawls');
	await expect_status(await post('/handle_money_io', { io_type: 'withdrawl', amount: '100.00', self_account: account }), 200, 'your request to withdraw 100.00 has been created');
	const withdrawls = await rows('SELECT * FROM withdrawls WHERE account = $1 AND amount = 100', [account]);
	assert(withdrawls.length === before + 1, 'a withdrawl record should be created');
	assert(['WAITING', 'SUCCESSFULL'].includes(withdrawls.at(-1).state), 'expected a waiting withdrawl transaction');
});

test('handle money io 3', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const from = await create_account('sender');
	const to = await create_account('recipient');
	const before = await count_rows('sendings');
	await expect_status(await post('/handle_money_io', { io_type: 'sending', amount: '75.50', self_account: from, other_account: to }), 200, `your request to send 75.50 to account ${to} has been created`);
	const sendings = await rows('SELECT * FROM sendings WHERE "from" = $1 AND "to" = $2 AND amount = 75.5', [from, to]);
	assert(sendings.length === before + 1, 'a sending record should be created');
	assert(['WAITING', 'SUCCESSFULL'].includes(sendings.at(-1).state), 'expected a waiting sending transaction');
});

test('handle money io 4', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('sender');
	const before = await count_rows('sendings');
	await expect_status(await post('/handle_money_io', { io_type: 'sending', amount: '50.00', self_account: account }), 400, 'you have attempted to send money.. without a recipient account..');
	assert(await count_rows('sendings') === before, 'no waiting transaction record should be created');
});

test('handle money io 5', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	const before = await waiting_count();
	await expect_status(await post('/handle_money_io', { io_type: 'unknown_op', amount: '10.00', self_account: account }), 500, 'something went wrong on our end. please try again');
	assert(await waiting_count() === before, 'no waiting transaction record should be created');
});

test('handle money io 6', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const before = await waiting_count();
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '100.00', self_account: 999 }), 200, 'are you sure you have an account like this?');
	assert(await waiting_count() === before, 'no waiting transaction record should be created');
});

test('handle money io 8', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const before = await waiting_count();
	await expect_client_error(await post('/handle_money_io', { io_type: 'deposit' }));
	assert(await waiting_count() === before, 'no waiting transaction record should be created');
});

test('user balance 1', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await expect_status(await get('/user_balance'), 200, 'your total balance is 0');
});

test('user balance 2', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await create_account('checking');
	await expect_status(await get('/user_balance'), 200, 'your total balance is 0');
});

test('user balance 3', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '250.00', self_account: account }), 200, 'your request to deposit 250.00 has been created');
	await process_waiting_transactions();
	await expect_status(await get('/user_balance'), 200, 'your total balance is 250');
});

test('user balance 4', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const checking = await create_account('checking');
	const savings = await create_account('savings');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '200.00', self_account: checking }), 200, 'your request to deposit 200.00 has been created');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '55.50', self_account: savings }), 200, 'your request to deposit 55.50 has been created');
	await process_waiting_transactions();
	await expect_status(await get('/user_balance'), 200, 'your total balance is 255.5');
});

test('user balance 5', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '100.00', self_account: account }), 200, 'your request to deposit 100.00 has been created');
	await expect_status(await get('/user_balance'), 200, 'your total balance is 0');
});

test('user balance 6', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await create_account('joe_checking');
	await create_user('jane', 'jane');
	await create_account('jane_checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '900.00', self_account: 1 }), 200, 'are you sure you have an account like this?');
	await process_waiting_transactions();
	await expect_status(await get('/user_balance'), 200, 'your total balance is 0');
});

test('history by balance change 1', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '123', self_account: account }), 200, 'your request to deposit 123 has been created');
	await process_waiting_transactions();
	const body = await expect_status(await get('/history_by_balance_change?delta_balance=123'), 200);
	assert(body.startsWith('all operations at 123\n'), 'expected header for 123');
	const result = JSON.parse(body.split('\n')[1]);
	assert(Array.isArray(result) && result.some(entry => entry.type === 'Deposit' && entry.value.account === account && entry.value.amount === 123), 'expected matching transaction record');
});

test('history by balance change 2', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await create_account('checking');
	const body = await expect_status(await get('/history_by_balance_change?delta_balance=500'), 200);
	assert(body.startsWith('all operations at 500\n'), 'expected header for 500');
	assert(JSON.stringify(JSON.parse(body.split('\n')[1])) === '[]', 'expected an empty list');
});

test('history by balance change 3', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await expect_client_error(await get('/history_by_balance_change?delta_balance=abc'));
});

test('history by balance change 4', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await expect_client_error(await get('/history_by_balance_change?delta_balance=Infinity'));
});

test('history by balance change 5', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await create_user('jane', 'jane');
	await create_account('jane_checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '123', self_account: 1 }), 200);
	await process_waiting_transactions();
	const body = await expect_status(await get('/history_by_balance_change?delta_balance=123'), 200);
	assert(body.startsWith('all operations at 123\n'), 'expected header for 123');
	assert(JSON.stringify(JSON.parse(body.split('\n')[1])) === '[]', 'expected an empty list');
});

test('history between dates 1', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '100.00', self_account: account }), 200, 'your request to deposit 100.00 has been created');
	await process_waiting_transactions();
	const body = await expect_status(await get('/history_between_dates?begin=1970-01-01&end=2099-12-31'), 200);
	assert(body.startsWith('all operations between 1970-01-01 and 2099-12-31\n'), 'expected header for date range');
	const result = JSON.parse(body.split('\n')[1]);
	assert(Array.isArray(result) && result.some(entry => entry.type === 'Deposit' && entry.value.account === account && entry.value.amount === 100), 'expected the transaction in the result');
});

test('history between dates 2', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '100.00', self_account: account }), 200, 'your request to deposit 100.00 has been created');
	await process_waiting_transactions();
	const body = await expect_status(await get('/history_between_dates?begin=1970-01-01&end=1970-01-02'), 200);
	assert(body.startsWith('all operations between 1970-01-01 and 1970-01-02\n'), 'expected header for date range');
	assert(JSON.stringify(JSON.parse(body.split('\n')[1])) === '[]', 'expected an empty list');
});

test('history between dates 3', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await create_account('joe_acc');
	await create_user('jane', 'jane');
	const jane_account = await create_account('jane_acc');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '200.00', self_account: jane_account }), 200, 'your request to deposit 200.00 has been created');
	await process_waiting_transactions();
	await expect_status(await post('/handle_money_io', { io_type: 'sending', amount: '50.00', self_account: jane_account, other_account: 1 }), 200, 'your request to send 50.00 to account 1 has been created');
	await process_waiting_transactions();
	const body = await expect_status(await get('/history_between_dates?begin=1970-01-01&end=2099-12-31'), 200);
	const result = JSON.parse(body.split('\n')[1]);
	assert(Array.isArray(result) && result.some(entry => entry.type === 'Sending' && entry.value.to === 1 && entry.value.amount === 50), 'expected the transfer to account 1 in the result');
});

test('history between dates 4', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await expect_client_error(await get('/history_between_dates?begin=1970-01'));
});

test('report 1', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '100.00', self_account: account }), 200, 'your request to deposit 100.00 has been created');
	await process_waiting_transactions();
	const body = await expect_status(await get('/report?type_of_report=statistics'), 200);
	const result = JSON.parse(body);
	assert(['withdrawl', 'sending', 'deposit'].every(key => Array.isArray(result[key]) && result[key].length === 2 && result[key].every(n => typeof n === 'number')), 'expected transaction type to [successful, failed] counts');
});

test('report 2', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	const account = await create_account('checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '200.00', self_account: account }), 200, 'your request to deposit 200.00 has been created');
	await process_waiting_transactions();
	const body = await expect_status(await get('/report?type_of_report=monthly'), 200);
	const result = JSON.parse(body);
	assert(typeof result.in === 'number' && typeof result.out === 'number', 'expected joe monthly money-io summary');
});

test('report 3', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await create_account('checking');
	const body = await expect_status(await get('/report?type_of_report=weekly'), 200);
	const result = JSON.parse(body);
	assert(typeof result.in === 'number' && typeof result.out === 'number', 'expected joe weekly money-io summary');
});

test('report 4', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await create_account('checking');
	const body = await expect_status(await get('/report?type_of_report=daily'), 200);
	const result = JSON.parse(body);
	assert(typeof result.in === 'number' && typeof result.out === 'number', 'expected joe daily money-io summary');
});

test('report 5', async () => {
	await reset_db();
	await create_user('joe', 'joe');
	await create_user('jane', 'jane');
	await create_account('jane_checking');
	await expect_status(await post('/handle_money_io', { io_type: 'deposit', amount: '500.00', self_account: 1 }), 200);
	await process_waiting_transactions();
	const body = await expect_status(await get('/report?type_of_report=monthly'), 200);
	const result = JSON.parse(body);
	assert(result.in !== 500, "expected jane's 500.00 deposit not to appear in the report");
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
	}
}
console.log(`${passed} passed, ${failed} failed`);
await db.end();
if (failed > 0) process.exitCode = 1;
