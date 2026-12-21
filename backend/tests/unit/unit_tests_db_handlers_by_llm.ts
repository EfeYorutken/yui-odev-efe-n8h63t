import assert from 'node:assert/strict';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';

import * as dbh from '../../src/db_handlers.ts';
import { users, accounts, withdrawls, deposits, sendings } from '../../src/db/schema.ts';

const db = drizzle('postgresql://postgres@localhost:5432/postgres');

type TestCase = {
	name: string;
	run: () => Promise<void>;
};

const resetDb = async () => {
	await db.execute(sql`TRUNCATE TABLE sendings, withdrawls, deposits, accounts, users RESTART IDENTITY CASCADE`);
};

const createUser = async (username: string, password: string) => {
	const rows = await db.insert(users).values({ username, password }).returning({ id: users.id });
	return rows[0]!.id;
};

const createAccount = async (owner: number, balance: number, accountName = '') => {
	const rows = await db.insert(accounts).values({ owner, balance, account_name: accountName }).returning({ id: accounts.id });
	return rows[0]!.id;
};

const tests: TestCase[] = [
	{
		name: 'withdraw_money_from',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await dbh.withdraw_money_from(1, 999);
			const rows = await db.select().from(withdrawls);
			assert.equal(rows.length, 1);
			assert.deepEqual(
				{ id: rows[0]!.id, account: rows[0]!.account, amount: rows[0]!.amount, state: rows[0]!.state },
				{ id: 1, account: 1, amount: 999, state: 'WAITING' },
			);
		},
	},
	{
		name: 'deposit_money_into',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await dbh.deposit_money_into(1, 999);
			const rows = await db.select().from(deposits);
			assert.equal(rows.length, 1);
			assert.deepEqual(
				{ id: rows[0]!.id, account: rows[0]!.account, amount: rows[0]!.amount, state: rows[0]!.state },
				{ id: 1, account: 1, amount: 999, state: 'WAITING' },
			);
		},
	},
	{
		name: 'send_money_to',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await createAccount(1, 999);
			await dbh.send_money_to(1, 2, 999);
			const rows = await db.select().from(sendings);
			assert.equal(rows.length, 1);
			assert.deepEqual(
				{ id: rows[0]!.id, from: rows[0]!.from, to: rows[0]!.to, amount: rows[0]!.amount, state: rows[0]!.state },
				{ id: 1, from: 1, to: 2, amount: 999, state: 'WAITING' },
			);
		},
	},
	{
		name: 'create_user',
		run: async () => {
			const id = await dbh.create_user('joe', 'joe');
			const rows = await db.select().from(users);
			assert.equal(id, 1);
			assert.equal(rows.length, 1);
			assert.deepEqual(
				{ id: rows[0]!.id, username: rows[0]!.username, password: rows[0]!.password },
				{ id: 1, username: 'joe', password: 'joe' },
			);
		},
	},
	{
		name: 'can_reduce_by_amount1',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			const result = await dbh.can_reduce_by_amount(1, 998);
			assert.equal(result, true);
		},
	},
	{
		name: 'can_reduce_by_amount2',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			const result = await dbh.can_reduce_by_amount(1, 999);
			assert.equal(result, true);
		},
	},
	{
		name: 'can_reduce_by_amount3',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			const result = await dbh.can_reduce_by_amount(1, 1000);
			assert.equal(result, false);
		},
	},
	{
		name: 'get_account_details',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			const result = await dbh.get_account_details(1);
			assert.deepEqual(
				{ id: result.id, balance: result.balance, account_name: result.account_name, owner: result.owner },
				{ id: 1, balance: 999, account_name: '', owner: 1 },
			);
		},
	},
	{
		name: 'get_user_balance1',
		run: async () => {
			await createUser('joe', 'joe');
			const result = await dbh.get_user_balance(1);
			assert.equal(result, 0);
		},
	},
	{
		name: 'get_user_balance2',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			const result = await dbh.get_user_balance(1);
			assert.equal(result, 999);
		},
	},
	{
		name: 'get_user_balance3',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await createAccount(1, 1);
			const result = await dbh.get_user_balance(1);
			assert.equal(result, 1000);
		},
	},
	{
		name: 'get_action_history_by_balance_change',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await createAccount(1, 999);
			await db.insert(sendings).values([
				{ from: 1, to: 2, amount: 1 },
				{ from: 1, to: 2, amount: 2 },
				{ from: 1, to: 2, amount: 3 },
			]);
			await db.insert(deposits).values([
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);
			await db.insert(withdrawls).values([
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);

			const result = await dbh.get_action_history_by_balance_change(1, 2);
			assert.equal(result.length, 3);

			const normalized = result.map((r) => {
				if (r.type === 'Sending') {
					const v = r.value as any;
					return { type: r.type, from: v.from, to: v.to, amount: v.amount };
				}
				const v = r.value as any;
				return { type: r.type, account: v.account, amount: v.amount };
			});

			assert.deepEqual(
				normalized.sort((a, b) => a.type.localeCompare(b.type)),
				[
					{ type: 'Deposit', account: 1, amount: 2 },
					{ type: 'Sending', from: 1, to: 2, amount: 2 },
					{ type: 'Withdrawl', account: 1, amount: 2 },
				].sort((a, b) => a.type.localeCompare(b.type)),
			);
		},
	},
	{
		name: 'get_action_history_of_type1',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await createAccount(1, 999);
			await db.insert(sendings).values([
				{ from: 1, to: 2, amount: 1 },
				{ from: 1, to: 2, amount: 2 },
				{ from: 1, to: 2, amount: 3 },
			]);
			await db.insert(deposits).values([
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);
			await db.insert(withdrawls).values([
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);

			const result = await dbh.get_action_history_of_type(1, 'Withdrawl');
			assert.equal(result.length, 3);
			const got = result.map((r: any) => ({ account: r.account, amount: r.amount })).sort((a, b) => a.amount - b.amount);
			assert.deepEqual(got, [
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);
		},
	},
	{
		name: 'get_action_history_of_type2',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await createAccount(1, 999);
			await db.insert(sendings).values([
				{ from: 1, to: 2, amount: 1 },
				{ from: 1, to: 2, amount: 2 },
				{ from: 1, to: 2, amount: 3 },
			]);
			await db.insert(deposits).values([
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);
			await db.insert(withdrawls).values([
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);

			const result = await dbh.get_action_history_of_type(1, 'Deposit');
			assert.equal(result.length, 3);
			const got = result.map((r: any) => ({ account: r.account, amount: r.amount })).sort((a, b) => a.amount - b.amount);
			assert.deepEqual(got, [
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);
		},
	},
	{
		name: 'get_action_history_of_type3',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await createAccount(1, 999);
			await db.insert(sendings).values([
				{ from: 1, to: 2, amount: 1 },
				{ from: 1, to: 2, amount: 2 },
				{ from: 1, to: 2, amount: 3 },
			]);
			await db.insert(deposits).values([
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);
			await db.insert(withdrawls).values([
				{ account: 1, amount: 1 },
				{ account: 1, amount: 2 },
				{ account: 1, amount: 3 },
			]);

			const result = await dbh.get_action_history_of_type(1, 'Sending');
			assert.equal(result.length, 3);
			const got = result.map((r: any) => ({ from: r.from, to: r.to, amount: r.amount })).sort((a, b) => a.amount - b.amount);
			assert.deepEqual(got, [
				{ from: 1, to: 2, amount: 1 },
				{ from: 1, to: 2, amount: 2 },
				{ from: 1, to: 2, amount: 3 },
			]);
		},
	},
	{
		name: 'user_exists1',
		run: async () => {
			await createUser('joe', 'joe');
			const result = await dbh.user_exists('joe');
			assert.equal(result, true);
		},
	},
	{
		name: 'user_exists2',
		run: async () => {
			await createUser('joe', 'joe');
			const result = await dbh.user_exists('jane');
			assert.equal(result, false);
		},
	},
	{
		name: 'account_exists_on_user_by_id1',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			const result = await dbh.account_exists_on_user_by_id(1, 1);
			assert.equal(result, true);
		},
	},
	{
		name: 'account_exists_on_user_by_id2',
		run: async () => {
			await createUser('joe', 'joe');
			await createUser('jane', 'jane');
			await createAccount(2, 999);
			const result = await dbh.account_exists_on_user_by_id(1, 1);
			assert.equal(result, false);
		},
	},
	{
		name: 'account_exists_on_user_by_id3',
		run: async () => {
			await createUser('joe', 'joe');
			await createUser('jane', 'jane');
			await createAccount(1, 999);
			const result = await dbh.account_exists_on_user_by_id(1, 1);
			assert.equal(result, true);
		},
	},
	{
		name: 'account_exists_on_user1',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999, 'joes account');
			const result = await dbh.account_exists_on_user(1, 'joes account');
			assert.equal(result, true);
		},
	},
	{
		name: 'account_exists_on_user2',
		run: async () => {
			await createUser('joe', 'joe');
			await createUser('jane', 'jane');
			await createAccount(2, 999, 'janes account');
			const result = await dbh.account_exists_on_user(1, 'janes account');
			assert.equal(result, false);
		},
	},
	{
		name: 'account_exists_on_user3',
		run: async () => {
			await createUser('joe', 'joe');
			await createUser('jane', 'jane');
			await createAccount(1, 999, 'joes account');
			const result = await dbh.account_exists_on_user(1, 'joes account');
			assert.equal(result, true);
		},
	},
	{
		name: 'create_account',
		run: async () => {
			await createUser('joe', 'joe');
			const id = await dbh.create_account(1);
			const rows = await db.select().from(accounts);
			assert.equal(id, 1);
			assert.equal(rows.length, 1);
			assert.deepEqual(
				{ id: rows[0]!.id, balance: rows[0]!.balance, account_name: rows[0]!.account_name, owner: rows[0]!.owner },
				{ id: 1, balance: 0, account_name: '', owner: 1 },
			);
		},
	},
	{
		name: 'create_account2',
		run: async () => {
			await createUser('joe', 'joe');
			const id = await dbh.create_account(1);
			const rows = await db.select().from(accounts);
			assert.equal(id, 1);
			assert.equal(rows.length, 1);
			assert.deepEqual(
				{ id: rows[0]!.id, balance: rows[0]!.balance, account_name: rows[0]!.account_name, owner: rows[0]!.owner },
				{ id: 1, balance: 0, account_name: '', owner: 1 },
			);
		},
	},
	{
		name: 'get_action_history_between_date',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await createAccount(1, 999);

			await db.insert(sendings).values([
				{ from: 1, to: 2, amount: 1, date: new Date('1970-01-01') },
				{ from: 1, to: 2, amount: 2, date: new Date('1970-01-01') },
				{ from: 1, to: 2, amount: 3, date: new Date('2016-03-14') },
			]);
			await db.insert(deposits).values([
				{ account: 1, amount: 1, date: new Date('2016-03-14') },
				{ account: 1, amount: 2, date: new Date('1970-01-01') },
			]);
			await db.insert(withdrawls).values([
				{ account: 1, amount: 1, date: new Date('2016-03-14') },
				{ account: 1, amount: 2, date: new Date('1970-01-01') },
			]);

			const result = await dbh.get_action_history_between_date(1, new Date('1970-01-01'), new Date('1970-12-30'));
			assert.equal(result.length, 4);
			for (const r of result) {
				const d = (r.value as any).date as Date;
				assert.equal(d.getUTCFullYear(), 1970);
			}
		},
	},
	{
		name: 'get_operation_success_statistics',
		run: async () => {
			await createUser('joe', 'joe');
			await createAccount(1, 999);
			await createAccount(1, 888);

			await db.insert(withdrawls).values([
				{ account: 1, amount: 1, state: 'SUCCESSFULL' },
				{ account: 1, amount: 1, state: 'SUCCESSFULL' },
				{ account: 1, amount: 1, state: 'FAILED' },
				{ account: 1, amount: 1, state: 'FAILED' },
			]);

			await db.insert(deposits).values([
				{ account: 1, amount: 1, state: 'SUCCESSFULL' },
				{ account: 1, amount: 1, state: 'SUCCESSFULL' },
				{ account: 1, amount: 1, state: 'FAILED' },
				{ account: 1, amount: 1, state: 'FAILED' },
			]);

			await db.insert(sendings).values([
				{ from: 1, to: 2, amount: 1, state: 'SUCCESSFULL' },
				{ from: 1, to: 2, amount: 1, state: 'SUCCESSFULL' },
				{ from: 1, to: 2, amount: 1, state: 'SUCCESSFULL' },
				{ from: 1, to: 2, amount: 1, state: 'SUCCESSFULL' },
			]);

			const result = await dbh.get_operation_success_statistics(1);
			assert.equal(Array.isArray(result.withdrawl), true);
			assert.equal(Array.isArray(result.sending), true);
			assert.equal(Array.isArray(result.deposit), true);
			assert.equal(result.withdrawl.length, 2);
			assert.equal(result.sending.length, 2);
			assert.equal(result.deposit.length, 2);
			assert.deepEqual(result.withdrawl, [2, 2]);
			assert.deepEqual(result.sending, [4, 0]);
			assert.deepEqual(result.deposit, [2, 2]);
		},
	},
	{
		name: 'get_money_io',
		run: async () => {
			await createUser('joe', 'joe');
			await createUser('jane', 'jane');
			await createAccount(1, 0, 'joes account');
			await createAccount(2, 0, 'janes account');

			const now = Date.now();
			const oneDay = new Date(now - 24 * 60 * 60 * 1000);
			const oneWeek = new Date(now - 7 * 24 * 60 * 60 * 1000);
			const oneMonth = new Date(now - 30 * 24 * 60 * 60 * 1000);

			await db.insert(withdrawls).values([
				{ account: 1, amount: 1, state: 'SUCCESSFULL', date: oneMonth },
				{ account: 1, amount: 1, state: 'SUCCESSFULL', date: oneWeek },
				{ account: 1, amount: 1, state: 'SUCCESSFULL', date: oneDay },
				{ account: 1, amount: 1, state: 'FAILED', date: oneDay },
			]);

			await db.insert(deposits).values([
				{ account: 1, amount: 1, state: 'SUCCESSFULL', date: oneMonth },
				{ account: 1, amount: 1, state: 'SUCCESSFULL', date: oneWeek },
				{ account: 1, amount: 1, state: 'SUCCESSFULL', date: oneDay },
				{ account: 1, amount: 1, state: 'FAILED', date: oneDay },
			]);

			await db.insert(sendings).values([
				{ from: 2, to: 1, amount: 1, state: 'SUCCESSFULL', date: oneMonth },
				{ from: 2, to: 1, amount: 1, state: 'SUCCESSFULL', date: oneWeek },
				{ from: 2, to: 1, amount: 1, state: 'SUCCESSFULL', date: oneDay },
				{ from: 2, to: 1, amount: 1, state: 'FAILED', date: oneDay },
			]);

			const daily = await dbh.get_money_io(1, 'daily');
			const weekly = await dbh.get_money_io(1, 'weekly');
			const monthly = await dbh.get_money_io(1, 'monthly');

			assert.deepEqual(daily, { in: 2, out: 1 });
			assert.deepEqual(weekly, { in: 4, out: 2 });
			assert.deepEqual(monthly, { in: 6, out: 3 });
		},
	},
];

let failed = 0;
for (const test of tests) {
	try {
		await resetDb();
		await test.run();
		console.log(`PASS: ${test.name}`);
	} catch (err) {
		failed++;
		console.error(`FAIL: ${test.name}`);
		console.error(err);
	}
}

await resetDb();
process.exit(failed === 0 ? 0 : 1);
