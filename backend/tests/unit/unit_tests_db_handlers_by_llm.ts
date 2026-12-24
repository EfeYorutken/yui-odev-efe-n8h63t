import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import * as dbh from '../../src/db_handlers.ts';
import { users, accounts, withdrawls, deposits, sendings } from '../../src/db/schema.ts';

const db = drizzle('postgresql://postgres@localhost:5432/postgres');

type Test = { name: string; fn: () => Promise<void> };

const tests: Test[] = [];
const test = (name: string, fn: () => Promise<void>) => tests.push({ name, fn });

const reset = async () => {
	await db.execute(sql`TRUNCATE TABLE sendings, withdrawls, deposits, accounts, users RESTART IDENTITY CASCADE`);
};

const must = (cond: boolean, msg: string) => {
	if (!cond) throw new Error(msg);
};

const eqv = (a: unknown, b: unknown, msg: string) => {
	const as = JSON.stringify(a);
	const bs = JSON.stringify(b);
	if (as !== bs) throw new Error(`${msg} | expected ${bs} got ${as}`);
};

const minutesAgo = (n: number) => new Date(Date.now() - n * 60 * 1000);
const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

test('withdraw_money_from', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await dbh.withdraw_money_from(1, 999);
	const rows = await db.select().from(withdrawls);
	must(rows.length === 1, `withdrawls count expected 1 got ${rows.length}`);
	const r = rows[0]!;
	eqv({ id: r.id, account: r.account, amount: r.amount, state: r.state }, { id: 1, account: 1, amount: 999, state: 'WAITING' }, 'withdraw row mismatch');
});

test('deposit_money_into', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await dbh.deposit_money_into(1, 999);
	const rows = await db.select().from(deposits);
	must(rows.length === 1, `deposits count expected 1 got ${rows.length}`);
	const r = rows[0]!;
	eqv({ id: r.id, account: r.account, amount: r.amount, state: r.state }, { id: 1, account: 1, amount: 999, state: 'WAITING' }, 'deposit row mismatch');
});

test('send_money_to', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await dbh.send_money_to(1, 2, 999);
	const rows = await db.select().from(sendings);
	must(rows.length === 1, `sendings count expected 1 got ${rows.length}`);
	const r = rows[0]!;
	eqv({ id: r.id, from: r.from, to: r.to, amount: r.amount, state: r.state }, { id: 1, from: 1, to: 2, amount: 999, state: 'WAITING' }, 'sending row mismatch');
});

test('create_user', async () => {
	await reset();
	const id = await dbh.create_user('joe', 'joe');
	const rows = await db.select().from(users);
	must(rows.length === 1, `users count expected 1 got ${rows.length}`);
	const r = rows[0]!;
	eqv({ id: r.id, username: r.username, password: r.password }, { id: 1, username: 'joe', password: 'joe' }, 'user row mismatch');
	must(id === 1, `create_user returned ${id} expected 1`);
});

test('can_reduce_by_amount1', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	const result = await dbh.can_reduce_by_amount(1, 998);
	must(result === true, `expected true got ${result}`);
});

test('can_reduce_by_amount2', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	const result = await dbh.can_reduce_by_amount(1, 999);
	must(result === true, `expected true got ${result}`);
});

test('can_reduce_by_amount3', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	const result = await dbh.can_reduce_by_amount(1, 1000);
	must(result === false, `expected false got ${result}`);
});

test('get_account_details', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	const result = await dbh.get_account_details(1);
	eqv({ id: result.id, balance: result.balance, account_name: result.account_name, owner: result.owner }, { id: 1, balance: 999, account_name: '', owner: 1 }, 'account details mismatch');
});

test('get_user_balance1', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	const result = await dbh.get_user_balance(1);
	must(result === 0, `expected 0 got ${result}`);
});

test('get_user_balance2', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	const result = await dbh.get_user_balance(1);
	must(result === 999, `expected 999 got ${result}`);
});

test('get_user_balance3', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await db.insert(accounts).values({ owner: 1, balance: 1 });
	const result = await dbh.get_user_balance(1);
	must(result === 1000, `expected 1000 got ${result}`);
});

test('get_action_history_by_balance_change', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 1 });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 2 });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 3 });
	await db.insert(deposits).values({ account: 1, amount: 1 });
	await db.insert(deposits).values({ account: 1, amount: 2 });
	await db.insert(deposits).values({ account: 1, amount: 3 });
	await db.insert(withdrawls).values({ account: 1, amount: 1 });
	await db.insert(withdrawls).values({ account: 1, amount: 2 });
	await db.insert(withdrawls).values({ account: 1, amount: 3 });

	const result = await dbh.get_action_history_by_balance_change(1, 2);
	must(result.length === 3, `expected 3 results got ${result.length}`);

	const norm = result.map((t: any) => {
		if (t.type === 'Sending') return { type: t.type, from: t.value.from, to: t.value.to, amount: t.value.amount };
		if (t.type === 'Withdrawl') return { type: t.type, account: t.value.account, amount: t.value.amount };
		return { type: t.type, account: t.value.account, amount: t.value.amount };
	}).sort((a: any, b: any) => a.type.localeCompare(b.type));

	eqv(norm, [
		{ type: 'Deposit', account: 1, amount: 2 },
		{ type: 'Sending', from: 1, to: 2, amount: 2 },
		{ type: 'Withdrawl', account: 1, amount: 2 },
	], 'balance change history mismatch');
});

const seedHistory = async () => {
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 1 });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 2 });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 3 });
	await db.insert(deposits).values({ account: 1, amount: 1 });
	await db.insert(deposits).values({ account: 1, amount: 2 });
	await db.insert(deposits).values({ account: 1, amount: 3 });
	await db.insert(withdrawls).values({ account: 1, amount: 1 });
	await db.insert(withdrawls).values({ account: 1, amount: 2 });
	await db.insert(withdrawls).values({ account: 1, amount: 3 });
};

test('get_action_history_of_type1', async () => {
	await reset();
	await seedHistory();
	const result = await dbh.get_action_history_of_type(1, 'Withdrawl') as any[];
	must(result.length === 3, `expected 3 got ${result.length}`);
	const got = result.map((r: any) => ({ account: r.account, amount: r.amount })).sort((a: any, b: any) => a.amount - b.amount);
	eqv(got, [
		{ account: 1, amount: 1 },
		{ account: 1, amount: 2 },
		{ account: 1, amount: 3 },
	], 'withdrawl history mismatch');
});

test('get_action_history_of_type2', async () => {
	await reset();
	await seedHistory();
	const result = await dbh.get_action_history_of_type(1, 'Deposit') as any[];
	must(result.length === 3, `expected 3 got ${result.length}`);
	const got = result.map((r: any) => ({ account: r.account, amount: r.amount })).sort((a: any, b: any) => a.amount - b.amount);
	eqv(got, [
		{ account: 1, amount: 1 },
		{ account: 1, amount: 2 },
		{ account: 1, amount: 3 },
	], 'deposit history mismatch');
});

test('get_action_history_of_type3', async () => {
	await reset();
	await seedHistory();
	const result = await dbh.get_action_history_of_type(1, 'Sending') as any[];
	must(result.length === 3, `expected 3 got ${result.length}`);
	const got = result.map((r: any) => ({ from: r.from, to: r.to, amount: r.amount })).sort((a: any, b: any) => a.amount - b.amount);
	eqv(got, [
		{ from: 1, to: 2, amount: 1 },
		{ from: 1, to: 2, amount: 2 },
		{ from: 1, to: 2, amount: 3 },
	], 'sending history mismatch');
});

test('user_exists1', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	const result = await dbh.user_exists('joe');
	must(result === true, `expected true got ${result}`);
});

test('user_exists2', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	const result = await dbh.user_exists('jane');
	must(result === false, `expected false got ${result}`);
});

test('account_exists_on_user_by_id1', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	const result = await dbh.account_exists_on_user_by_id(1, 1);
	must(result === true, `expected true got ${result}`);
});

test('account_exists_on_user_by_id2', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(users).values({ username: 'jane', password: 'jane' });
	await db.insert(accounts).values({ owner: 2, balance: 999 });
	const result = await dbh.account_exists_on_user_by_id(1, 1);
	must(result === false, `expected false got ${result}`);
});

test('account_exists_on_user_by_id3', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(users).values({ username: 'jane', password: 'jane' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	const result = await dbh.account_exists_on_user_by_id(1, 1);
	must(result === true, `expected true got ${result}`);
});

test('account_exists_on_user1', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, account_name: 'joes account', balance: 999 });
	const result = await dbh.account_exists_on_user(1, 'joes account');
	must(result === true, `expected true got ${result}`);
});

test('account_exists_on_user2', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(users).values({ username: 'jane', password: 'jane' });
	await db.insert(accounts).values({ owner: 2, account_name: 'janes account', balance: 999 });
	const result = await dbh.account_exists_on_user(1, 'janes account');
	must(result === false, `expected false got ${result}`);
});

test('account_exists_on_user3', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(users).values({ username: 'jane', password: 'jane' });
	await db.insert(accounts).values({ owner: 1, account_name: 'joes account', balance: 999 });
	const result = await dbh.account_exists_on_user(1, 'joes account');
	must(result === true, `expected true got ${result}`);
});

test('create_account', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	const id = await dbh.create_account(1);
	const rows = await db.select().from(accounts);
	must(rows.length === 1, `accounts count expected 1 got ${rows.length}`);
	const r = rows[0]!;
	eqv({ id: r.id, balance: r.balance, account_name: r.account_name, owner: r.owner }, { id: 1, balance: 0, account_name: '', owner: 1 }, 'account row mismatch');
	must(id === 1, `create_account returned ${id} expected 1`);
});

test('get_action_history_between_date', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await db.insert(accounts).values({ owner: 1, balance: 999 });

	const d1970 = new Date('1970-01-01T00:00:00Z');
	const d2016 = new Date('2016-03-14T00:00:00Z');

	await db.insert(sendings).values({ from: 1, to: 2, amount: 1, date: d1970 });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 2, date: d1970 });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 3, date: d2016 });
	await db.insert(deposits).values({ account: 1, amount: 1, date: d2016 });
	await db.insert(deposits).values({ account: 1, amount: 2, date: d1970 });
	await db.insert(withdrawls).values({ account: 1, amount: 1, date: d2016 });
	await db.insert(withdrawls).values({ account: 1, amount: 2, date: d1970 });

	const result = await dbh.get_action_history_between_date(1, new Date('1970-01-01T00:00:00Z'), new Date('1970-12-30T23:59:59Z'));
	must(result.length === 4, `expected 4 elements got ${result.length}`);
	for (const item of result as any[]) {
		const dt = new Date(item.value.date);
		must(dt.getUTCFullYear() === 1970, `expected year 1970 got ${dt.toISOString()}`);
	}
});

test('get_operation_success_statistics', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(accounts).values({ owner: 1, balance: 999 });
	await db.insert(accounts).values({ owner: 1, balance: 888 });

	await db.insert(withdrawls).values({ account: 1, amount: 1, state: 'SUCCESSFULL' });
	await db.insert(withdrawls).values({ account: 1, amount: 1, state: 'SUCCESSFULL' });
	await db.insert(withdrawls).values({ account: 1, amount: 1, state: 'FAILED' });
	await db.insert(withdrawls).values({ account: 1, amount: 1, state: 'FAILED' });

	await db.insert(deposits).values({ account: 1, amount: 1, state: 'SUCCESSFULL' });
	await db.insert(deposits).values({ account: 1, amount: 1, state: 'SUCCESSFULL' });
	await db.insert(deposits).values({ account: 1, amount: 1, state: 'FAILED' });
	await db.insert(deposits).values({ account: 1, amount: 1, state: 'FAILED' });

	await db.insert(sendings).values({ from: 1, to: 2, amount: 1, state: 'SUCCESSFULL' });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 1, state: 'SUCCESSFULL' });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 1, state: 'SUCCESSFULL' });
	await db.insert(sendings).values({ from: 1, to: 2, amount: 1, state: 'SUCCESSFULL' });

	const result = await dbh.get_operation_success_statistics(1);
	must(Array.isArray(result.withdrawl) && result.withdrawl.length === 2, 'withdrawl should be length-2 list');
	must(Array.isArray(result.deposit) && result.deposit.length === 2, 'deposit should be length-2 list');
	must(Array.isArray(result.sending) && result.sending.length === 2, 'sending should be length-2 list');
	eqv(result.withdrawl, [2, 2], 'withdrawl stats mismatch');
	eqv(result.deposit, [2, 2], 'deposit stats mismatch');
	eqv(result.sending, [4, 0], 'sending stats mismatch');
});

test('get_money_io1', async () => {
	await reset();
	await db.insert(users).values({ username: 'joe', password: 'joe' });
	await db.insert(users).values({ username: 'jane', password: 'jane' });
	await db.insert(accounts).values({ balance: 0, account_name: 'joes account', owner: 1 });
	await db.insert(accounts).values({ balance: 0, account_name: 'janes account', owner: 2 });

	const dayAgo = minutesAgo(10);
	const weekAgo = daysAgo(3);
	const monthAgo = daysAgo(15);

	await db.insert(withdrawls).values({ account: 1, amount: 1, state: 'SUCCESSFULL', date: monthAgo });
	await db.insert(withdrawls).values({ account: 1, amount: 1, state: 'SUCCESSFULL', date: weekAgo });
	await db.insert(withdrawls).values({ account: 1, amount: 1, state: 'SUCCESSFULL', date: dayAgo });
	await db.insert(withdrawls).values({ account: 1, amount: 1, state: 'FAILED', date: dayAgo });

	await db.insert(deposits).values({ account: 1, amount: 1, state: 'SUCCESSFULL', date: monthAgo });
	await db.insert(deposits).values({ account: 1, amount: 1, state: 'SUCCESSFULL', date: weekAgo });
	await db.insert(deposits).values({ account: 1, amount: 1, state: 'SUCCESSFULL', date: dayAgo });
	await db.insert(deposits).values({ account: 1, amount: 1, state: 'FAILED', date: dayAgo });

	await db.insert(sendings).values({ from: 2, to: 1, amount: 1, state: 'SUCCESSFULL', date: monthAgo });
	await db.insert(sendings).values({ from: 2, to: 1, amount: 1, state: 'SUCCESSFULL', date: weekAgo });
	await db.insert(sendings).values({ from: 2, to: 1, amount: 1, state: 'SUCCESSFULL', date: dayAgo });
	await db.insert(sendings).values({ from: 2, to: 1, amount: 1, state: 'FAILED', date: dayAgo });

	const daily = await dbh.get_money_io(1, 'daily');
	const weekly = await dbh.get_money_io(1, 'weekly');
	const monthly = await dbh.get_money_io(1, 'monthly');

	eqv(daily, { in: 2, out: 1 }, 'daily money_io mismatch');
	eqv(weekly, { in: 4, out: 2 }, 'weekly money_io mismatch');
	eqv(monthly, { in: 6, out: 3 }, 'monthly money_io mismatch');
});

const run = async () => {
	let passed = 0;
	let failed = 0;
	for (const t of tests) {
		try {
			await t.fn();
			console.log(`PASS: ${t.name}`);
			passed++;
		} catch (err: any) {
			console.error(`FAIL: ${t.name}`);
			console.error(String(err?.stack ?? err));
			failed++;
		}
	}
	console.log(`--- ${passed} passed, ${failed} failed ---`);
	process.exit(failed === 0 ? 0 : 1);
};

run().catch((e) => {
	console.error(e);
	process.exit(1);
});
