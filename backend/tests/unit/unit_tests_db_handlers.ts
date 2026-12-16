import * as dbh from '../../src/db_handlers.ts' ;
import { type Deposit, type Sending, type Account, type User, type Withdrawl } from '../../src/types.ts';
import { users, accounts, withdrawls, deposits, sendings } from '../../src/db/schema.ts';

import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';

const db = drizzle("postgresql://postgres@localhost:5432/postgres");

let user_id = -1;
let account_id = -1;
let rich_account_id = -1;

class TestCase {

	name : string;
	setup : ()=>Promise<void>;
	execute : ()=>Promise<void>;

	correct_value : any;
	collected_value : any;

	constructor(name : string, setup : ()=>Promise<void>, execute : ()=>Promise<any>, correct : any){

		this.name = name;
		this.setup = setup;
		this.execute = execute;

		this.collected_value =  correct;
		this.collected_value = null;

	}

	test = async() : Promise<string> =>{

		let error = '';

		await this.setup();
		this.collected_value = await this.execute()
		.catch(err => { error = err });

		if(error.length != 0){
			return error;
		}

		if(this.correct_value == this.collected_value){
			return '';
		}

		return `expected ${this.correct_value} but got ${this.collected_value}`;
	};

}

const reset_db = async()=>{
	await db.delete(users);
	await db.delete(accounts);
	await db.delete(withdrawls);
	await db.delete(sendings);
	await db.delete(deposits);
}

const tests : TestCase[] = [

	new	TestCase('withdraw_money_from', async()=>{ await db }, ()=>{}, undefined),
	new	TestCase('deposit_money_into', async()=>{}, ()=>{}, undefined),
	new	TestCase('send_money_to', async()=>{}, ()=>{}, undefined),
	new	TestCase('create_user', async()=>{}, ()=>{}, undefined),
	new	TestCase('can_reduce_by_amount', async()=>{}, ()=>{}, undefined),
	new	TestCase('get_account_details', async()=>{}, ()=>{}, undefined),
	new	TestCase('get_user_balance', async()=>{}, ()=>{}, undefined),
	new	TestCase('get_action_history_all', async()=>{}, ()=>{}, undefined),
	new	TestCase('get_action_history_by_balance_change', async()=>{}, ()=>{}, undefined),
	new	TestCase('get_action_history_of_type', async()=>{}, ()=>{}, undefined),
	new	TestCase('get_action_history_between_date', async()=>{}, ()=>{}, undefined),
	new	TestCase('user_exists', async()=>{}, ()=>{}, undefined),
	new	TestCase('account_exists_on_user_by_id', async()=>{}, ()=>{}, undefined),
	new	TestCase('account_exists_on_user', async()=>{}, ()=>{}, undefined),
	new	TestCase('create_account', async()=>{}, ()=>{}, undefined),
	new	TestCase('resolve', async()=>{}, ()=>{}, undefined),
	new	TestCase('get_all_waiting', async()=>{}, ()=>{}, undefined),

];

for(const test of tests){

	const result = await test.test();

	if( result.length == 0 ){ console.log(`+ PASSED : ${test.name}`); }
	else{  console.error(`+ FAILED : ${test.name} => ${result}`);  }

}
