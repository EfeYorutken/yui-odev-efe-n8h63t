import * as dbh from '../../src/db_handlers.ts' ;
import { type Deposit, type Sending, type Account, type User, type Withdrawl } from '../../src/types.ts';
import { users, accounts, withdrawls, deposits, sendings } from '../../src/db/schema.ts';

import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';

const db = drizzle(process.env.DATABASE_URL!);

let user_id = -1;
let account_id = -1;
let rich_account_id = -1;

const tests = [

	{
		case_name : 'create_user',
		test_case : async()=>{
			user_id = await dbh.create_user('joe', '123');

			let res = (await db.select().from(users).where(eq(users.username, 'joe')));

			//await db.delete(users).where(eq(users.username, 'joe'));
			return res;
		},
			checker : async(x : any) : Promise<boolean> => {

				return x.length == 1
				&& x.at(0)?.username == 'joe' && x.at(0)?.password == '123';

		}
	},

	{
		case_name : 'create_account',
		test_case : async()=>{

			const new_account_id = await dbh.create_account(user_id/*joes id*/, 'test account')
			.catch(err => {throw err})
			.then(a => { return a })

			account_id = new_account_id;

			return new_account_id;
		},
			checker : async(x : any) : Promise<boolean> => {

				const created_account = await db.select().from(accounts)
				.where(eq(accounts.id, x))
				.catch(err => { throw err })
				.then(res => {

					return res.at(0) as Account;
				})

				return created_account.account_name == 'test account' &&
					created_account.balance == 0 &&
					created_account.owner == user_id;
			}

	},

	{
		case_name : 'create_account2: rich account creation',
		test_case : async()=>{

			const new_account_id = await dbh.create_account(user_id/*joes id*/, 'rich account')
			.catch(err => {throw err})
			.then(a => { return a })

			rich_account_id = new_account_id;

			return new_account_id;
		},
			checker : async(x : any) : Promise<boolean> => {

				const created_account = await db.select().from(accounts)
				.where(eq(accounts.id, x))
				.catch(err => { throw err })
				.then(res => {

					return res.at(0) as Account;
				})

				return created_account.account_name == 'rich account' &&
					created_account.balance == 0 &&
					created_account.owner == user_id;
			}

	},

	{
		case_name : 'deposit_money_into',
		test_case : async()=>{
			await dbh.deposit_money_into(rich_account_id, 999);

			return await db.select().from(deposits).where(eq(deposits.account, rich_account_id))
			.then(x => {return x as Deposit[]})
		},
		checker : async(x : any) : Promise<boolean> => {

			await db.update(accounts).set({balance : 999}).where(eq(accounts.id, rich_account_id));

			return x.at(0)?.amount == 999;
		}
	},

	{
		case_name : 'withdraw_money_from',
		test_case : async()=>{

			await dbh.withdraw_money_from(rich_account_id, 100);

			return await db.select().from(withdrawls).where(eq(withdrawls.account, rich_account_id));
		},
		checker : async(x : any) : Promise<boolean> => {

			return x.at(0).amount == 100;
		}
	},

	{
		case_name : 'send_money_to',
		test_case : async()=>{
			await dbh.send_money_to(rich_account_id, account_id, 100);
		},
		checker : async(x : any) : Promise<boolean> => {

			return await db.select().from(sendings).where(eq(sendings.from, rich_account_id))
			.then(x => { return x.at(0)?.amount == 100 && x.at(0)?.to == account_id });

		}
	},

	{
		case_name : 'can_reduce_by_amount(cant)',//cant reduce
		test_case : async()=>{
			return await dbh.can_reduce_by_amount(account_id, 999);
		},
		checker : async(x : any) : Promise<boolean> => {
			return !x;
		}
	},

	{
		case_name : 'can_reduce_by_amount(can)',//can reduce
		test_case : async()=>{
			return await dbh.can_reduce_by_amount(rich_account_id, 10);
		},
		checker : async(x : any) : Promise<boolean> => {
			return x;
		}
	},

	{
		case_name : 'get_account_details',
		test_case : async()=>{
			return await dbh.get_account_details(rich_account_id);
		},
		checker : async(x : any) : Promise<boolean> => {

			return x.balance == 999 &&
				x.account_name == 'rich account' &&
				x.owner == user_id;

		}
	},

	{
		case_name : 'get_user_balance',
		test_case : async()=>{

			const new_account = await dbh.create_account(user_id, 'rich users extra account');

			await db.update(accounts).set({balance : 100}).where(eq(accounts.id, new_account));

			return await dbh.get_user_balance(user_id)
		},
		checker : async(x : any) : Promise<boolean> => {

			const answer = (await dbh.get_account_details(rich_account_id)).balance + 100;

			return x == answer;
		}
	},

	{
		case_name : 'get_action_history_all;',
		test_case : async()=>{
			return await dbh.get_action_history_all(user_id);
		},
		checker : async(x : (Deposit | Withdrawl | Sending)[]) : Promise<boolean> => {
			//not the most testable function apperantly
			//will work on it later TODO
			return false;
		}
	},

	{
		case_name : 'user_exists',
		test_case : async()=>{return await dbh.user_exists('joe')},
			checker : async(x : any) : Promise<boolean> => {
			return x;
		}
	},

	{
		case_name : 'user_exists',
		test_case : async()=>{return await dbh.user_exists('jane')},
			checker : async(x : any) : Promise<boolean> => {
			return !x;
		}
	},

	{
		case_name : 'account_exists_on_user(yes)',
		test_case : async()=>{return await dbh.account_exists_on_user(user_id, 'rich users extra account')},
			checker : async(x : any) : Promise<boolean> => { return x; }
	},

	{
		case_name : 'account_exists_on_user(no)',
		test_case : async()=>{return await dbh.account_exists_on_user(user_id,'mystery account')},
			checker : async(x : any) : Promise<boolean> => { return !x; }
	},

];

let success = 0;
let failing : string[] = [];

for(const pair of tests){

	const {case_name, test_case, checker} = pair;

	await test_case().catch(err => {
		console.error(`${case_name} failed with error with ${err}`);
		failing.push(case_name);
	})
	.then(async(res) => {

		await checker(res)
		.catch(err => {console.error(`somehow the test for ${case_name} errored ${err} => ${err.cause}`)})
		.then(r => {
			if(r){
				console.log(`+ passed ${case_name}`);
				success+=1;
			}
			else{
				console.error(`+ failed ${case_name}`);
				failing.push(case_name);
			}
		})

	})

}

console.log(`${tests.length} tests ran`);
console.log(`${success} tests passed`);

if(failing.length != 0){
	console.error(`failing`);

	for(const fail of failing){
		console.error(`\t+ ${fail}`);
	}
}

//cleanup

await db.delete(withdrawls);
await db.delete(sendings);
await db.delete(deposits);
await db.delete(accounts);
await db.delete(users);

console.log(`clean up done`);

export {};
