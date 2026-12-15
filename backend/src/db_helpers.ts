import { type TransactionType, type AllTransactionsUnion } from './types.ts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { withdrawls, sendings, accounts, deposits } from './db/schema.ts';

import { eq, sql, or } from 'drizzle-orm';

const db = drizzle("postgresql://postgres@localhost:5432/postgres");

export const add_to_account = async(id : number, amount : number)=>{
	await db.update(accounts)
	.set({ balance : sql`${accounts.balance} + ${amount}` })
	.where(eq(accounts.id, id))
	.catch(err => { throw new Error(err) });
};

export const select_withdrawls = ()=>{ return db.select().from(withdrawls); };

export const select_deposits = ()=>{ return db.select().from(deposits); };

export const select_sendings = ()=>{ return db.select().from(sendings); };

export const is_user_withdrawl = (user_id : number)=>{ return eq(withdrawls.account, user_id) };
export const is_user_deposit = (user_id : number)=>{ return eq(deposits.account, user_id) };
export const is_user_sending = (user_id : number)=>{ return or(eq(sendings.from, user_id), eq(sendings.to, user_id)) };

export const get_waiting_transaction_of_type = async(tt : TransactionType) : Promise<AllTransactionsUnion[]> => {
	let table_to_get = null;

	switch(tt){

		case 'Deposit':
			table_to_get = deposits;
		break;

		case 'Withdrawl':
			table_to_get = withdrawls;
		break;

		case 'Sending':
			table_to_get = sendings;
		break;

		default:
			console.error('transaction type not recognised');
		return [];

	}

	return await db.select().from(table_to_get).where(eq(table_to_get.state, 'WAITING'))
	.catch(err => {
		console.error(`failed to get waiting deposits => ${err} => ${err.cause}`) 
		return [];
	})
	.then(res => {
		return res as  AllTransactionsUnion[];
	})


}
