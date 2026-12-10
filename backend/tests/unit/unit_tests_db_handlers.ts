import * as dbh from '../../src/db_handlers.ts' ;
import { type Deposit, type Sending, type Account, type User, type Withdrawl } from '../../src/types.ts';
import { users, accounts, withdrawls, deposits, sendings } from '../../src/db/schema.ts';

import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';

const db = drizzle(process.env.DATABASE_URL!);

const tests = [

	{
		case_name : 'create_user',
		test_case : async()=>{
			await dbh.create_user('joe', '123');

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

			await dbh.create_account(1/*joes id*/, 'test account');
			const result = await db.insert(accounts).values({//for transaction testing later
				balance : 999,
				account_name : 'rich test account',
				owner : 1
			});

			return result;
		},
			checker : async(x : any) : Promise<boolean> => {

				const accounts_found = await db.select().from(accounts)
				.where(eq(accounts.owner, 1));

				if(accounts_found.length != 2){ return false; }

				const [acc1, acc2] = accounts_found;

				if( acc1.owner != acc2.owner && acc1.owner != 1 ){ return false; }

				if( acc1.account_name == 'test account'){
					return acc1.balance == 0 && acc2.balance == 999;
				}
				else{
					return acc2.balance == 0 && acc1.balance == 999;
				}
			}
	},

	{
		case_name : 'withdraw_money_from',
		test_case : async()=>{

			await dbh.withdraw_money_from(2/*rich account*/, 100);

			return await db.select().from(accounts).where(eq(accounts.id, 2));
		},
			checker : async(x : any) : Promise<boolean> => {

				return x.balance == 899;
			}
	},

	{
		case_name : 'ssend_money_to',
		test_case : async()=>{
			await dbh.send_money_to(2, 1, 100);

			return await db.select().from(accounts).where(eq(accounts.owner, 1))
		},
			checker : async(x : any) : Promise<boolean> => {

				if(x.length == 2){ return false; }

				const [acc1, acc2] = x;

				if( acc1.owner != acc2.owner && acc1.owner != 1 ){ return false; }

				if( acc1.account_name == 'test account'){
					acc1.balance == 100 && acc2.balance == 799;
				}
				else{
					acc2.balance == 100 && acc1.balance == 799;
				}

			}
	},

	{
		case_name : 'can_reduce_by_amount',//cant reduce
		test_case : async()=>{
			return await dbh.can_reduce_by_amount(1, 999);
		},
			checker : async(x : any) : Promise<boolean> => {
				return !x;
			}
	},

	{
		case_name : 'can_reduce_by_amount',//can reduce
		test_case : async()=>{
			return await dbh.can_reduce_by_amount(1, 10);
		},
			checker : async(x : any) : Promise<boolean> => {
				return x;
			}
	},

	{
		case_name : 'get_account_details',
		test_case : async()=>{
			return await dbh.get_account_details(1);
		},
			checker : async(x : any) : Promise<boolean> => {

				return x == {
					balance : 100,
					account_name : 'test account',
					owner : 1,
					id : 1

				} as Account;

			}
	},

	{
		case_name : 'deposit_money_into',
		test_case : async()=>{
			await dbh.deposit_money_into(1, 100);

			return db.select().from(accounts).where(eq(accounts.id, 1))
		},
			checker : async(x : any) : Promise<boolean> => {

				return x.at(0)?.balance == 200;

			}
	},

	{
		case_name : 'get_user_balance',
		test_case : async()=>{
			return await dbh.get_user_balance(1)
		},
			checker : async(x : any) : Promise<boolean> => {
				return x == 999; //initial 999 in all accounts, withdrew 100, put back in 100, should be the same
			}
	},

	{
		case_name : 'get_action_history_all;',
		test_case : async()=>{
			return await dbh.get_action_history_all(1);
		},
			checker : async(x : any) : Promise<boolean> => {

				const { withdrawls, sendings, deposits } = x;

				const actual_withdrawls = await db.select().from(withdrawls) as Withdrawl[];
				const actual_sendings = await db.select().from(sendings) as Sending[];
				const actual_deposit = await db.select().from(deposits) as Deposit[];

				return JSON.stringify(withdrawls) == JSON.stringify(actual_withdrawls) &&
					JSON.stringify(sendings) == JSON.stringify(actual_sendings) &&
					JSON.stringify(deposits) == JSON.stringify(actual_deposit);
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
		case_name : 'account_exists',
		test_case : async()=>{return await dbh.account_exists('rich test account')},
			checker : async(x : any) : Promise<boolean> => { return x; }
	},

	{
		case_name : 'account_exists',
		test_case : async()=>{return await dbh.account_exists('mystery account')},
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
		.catch(err => {console.error(`somehow the test for ${case_name} errored ${err}`)})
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
