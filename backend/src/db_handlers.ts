import { type Account, type User, type Transaction } from './types.ts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { users, transactions, accounts } from './db/schema.ts';

import { eq, count } from 'drizzle-orm';
import { nchar } from 'drizzle-orm/mssql-core';

const db = drizzle(process.env.DATABASE_URL!);

export const withdraw_money_from = (self : Account, amount : number)=>{
	console.log(`[db handler] withdrawing ${amount} from ${JSON.stringify(self)}`);
};

export const create_user = (username : string, password : string)=>{
	console.log(`[db handler] creating user name ${username} with pass ${password}`);
};

export const send_money_to = (from : Account, to : Account, amount : number)=>{
	console.log(`[db handler] transferring money between ${JSON.stringify(from)} and ${JSON.stringify(to)}`);
};

export const can_reduce_by_amount = (account : Account, amount : number)=>{
	console.log(`[db handler] checking if ${JSON.stringify(account)} has funds to reduce ${amount}`);
};

export const get_account_details = ( account_id : number )=>{

	console.log(`[db handler] getting account details for account id ${account_id}`);

};

export const get_user_balance = ( user_id : number )=>{

	console.log(`[db handler] getting balance for user id ${user_id}`);

};

export const get_action_history_all = ( user_id : number )=>{

	console.log(`[db handler] getting the entire history of user id ${user_id}`);

};

export const get_action_history_by_balance_change = ( user_id : number, delta_bal : number )=>{

	console.log(`[db handler] getting history of user id ${user_id} sorted by delta balance ${delta_bal}`);

};

export const get_action_history_of_type = ( user_id : number, type : any )=>{

	console.log(`[db handler] getting history of user id ${user_id} filtered with type ${type}`);

};

export const get_action_history_between_date = ( user_id : number, begin_date : Date, end_date : Date )=>{

	console.log(`[db handler] getting history of user id ${user_id} filtered date range [${begin_date}, ${end_date}]`);

};

export const user_exists = async (user_name : string) : Promise<boolean> =>{

	return db.select({ count : count() })
	.from(users)
	.where(eq(users.username, user_name))
	.then(x => { return x.at(0)?.count != 0; })
	.catch(err => { throw new Error(`selection from users errored ${err}`) });

};

export const account_exists = async (account : Account) : Promise<boolean>=>{

	if(account.account_name == null){ return false; }//many different accounts with no name can exist
	return db.select({ count : count() })
	.from(users)
	.where(eq( accounts.account_name, account.account_name ))
	.then(x => { return x.at(0)?.count != 0; })
	.catch(err => { throw new Error(`selection from accounts errored ${err}`) });

};

export const create_account = async (account : Account) : Promise<number> =>{

	return db.insert(accounts).values({
		account_name : account.account_name,
		owner : account.owner,
		balance : '0'
	}).returning({ id : accounts.id })
	.then(row => {
		if(row.length == 0) { throw new Error(`error in inserting account, insertion did not return an id`) }
		else{ return row.at(0)?.id as number }
	})
	.catch(err => { throw new Error(`error int inserting account, ${err}`); })

};
