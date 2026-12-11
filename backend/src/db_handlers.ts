import { Deposit, Sending, Withdrawl, type Account, type TransactionType } from './types.ts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { users, withdrawls, sendings, accounts, deposits } from './db/schema.ts';

import { eq, sql, count, sum, and, or, between } from 'drizzle-orm';

const db = drizzle("postgresql://postgres@localhost:5432/postgres");

export const withdraw_money_from = async (account : number, amount : number) : Promise<void> =>{

	await db.insert(withdrawls)
	.values({
		account,
		amount : amount,
	})
	.catch(err => {throw new Error(`failed to insert into withdrawls ${err}`);})

};

export const deposit_money_into = async (account : number, amount : number) : Promise<void> =>{

	await db.insert(deposits)
	.values({
		account,
		amount,
	})
	.catch(err => {throw new Error(`failed to insert into withdrawls ${err}`);})

};

export const create_user = async (username : string, password : string) : Promise<number>=>{

	return await db.insert(users)
	.values({ username, password })
	.returning({ id : users.id })
	.catch(err => {throw new Error(`failed to create new user ${err} => ${err.cause}`)})
	.then(res => {return res.at(0)?.id as number});

};

export const send_money_to = async (from : number, to : number, amount : number) : Promise<void>=>{

	await db.insert(sendings)
	.values({
		from,
		to,
		amount : amount

	})
	.catch(err => {throw new Error(`failed to create new sending, ${err}`);})

};

export const can_reduce_by_amount = async (account_id : number, amount : number) : Promise<boolean>=>{

	return await db.select()
	.from(accounts)
	.where( eq(accounts.id, account_id ) )
	.then( x => { 
		if(x.length == 0){ throw new Error(`no account with id ${account_id} could be found (how)`) }
		return x.at(0)?.balance as number >= amount;
	} )
	.catch(err => { throw new Error(`selection from accounts errored ${err}`) })

};

export const get_account_details = async ( account_id : number ) : Promise<Account>=>{

	return await db.select()
	.from(accounts)
	.where( eq(accounts.id, account_id) )
	.then( (results ) => {
		if(results.length > 1){ throw new Error(`scanning for account id ${account_id} returned multiple accounts`) }
		if(results.length == 0){ throw new Error(`no account with id ${account_id} found`) }

		return results.at(0) as Account;
	} )
	.catch(err => { throw new Error(`failed to select account with id ${account_id}, ${err}`) });

};

export const get_user_balance = async( user_id : number ) : Promise<number>=>{

	return db.select({value : sum(accounts.balance)})
	.from(accounts)
	.where(eq(accounts.owner, user_id))
	.groupBy(accounts.owner)
	.catch(err => { throw new Error(`error while selecting from accounts ${err}`); })
	.then(result => { return result.length == 0 ? 0 : parseFloat(result.at(0)?.value as string) })

};

export const get_action_history_all = async ( user_id : number ) :
	Promise<(Deposit | Withdrawl | Sending)[]>=>{

	let res : (Deposit | Withdrawl | Sending)[] = [];

	await db.select().from(deposits).catch(err => {throw new Error(`error in deposit scanning => ${err}: ${err.cause}`)})
	.then(r => { r.forEach(i => { res.push(i); }) });

	await db.select().from(withdrawls).catch(err => {throw new Error(`error in withdrawl scanning => ${err}: ${err.cause}`)})
	.then(r => { r.forEach(i => { res.push(i); }) });

	await db.select().from(sendings).catch(err => {throw new Error(`error in sending scanning => ${err}: ${err.cause}`)})
	.then(r => { r.forEach(i => { res.push(i); }) });

	return res;
	};

export const get_action_history_by_balance_change = 
async ( user_id : number, delta_bal : number ) :
Promise<{ deposits : Deposit[], withdrawls : Withdrawl[], sendings : Sending[] }> =>{

	let result =  { deposits : [] as Deposit[], withdrawls : [] as Withdrawl[], sendings : [] as Sending[] };

	db.select().from(deposits).where(and(eq(deposits.account, user_id), eq(deposits.amount, delta_bal)))
	.then(res => {result.deposits = res;})
	.catch(err => { throw new Error(`failed to select from deposits ${err}`) })

	db.select().from(withdrawls).where(and(eq(withdrawls.account, user_id), eq(withdrawls.amount, delta_bal)))
	.then(res => {result.withdrawls = res;})
	.catch(err => { throw new Error(`failed to select from withdrawls ${err}`) })

	db.select().from(sendings).where(and(eq( sendings.amount, delta_bal ),
																			 or(eq(sendings.to, user_id), eq(sendings.from, user_id))))
	.then(res => {result.sendings = res;})
	.catch(err => { throw new Error(`failed to select from sendings ${err}`) })

	return result;
};

export const get_action_history_of_type = async ( user_id : number, transaction_type : TransactionType ):
Promise<Deposit[] | Account[] | Sending[]>=>{

	switch(transaction_type){

		case 'Deposit':
			return db.select().from(deposits).where(eq(deposits.account, user_id))
		.then(res => {return res;})
		.catch(err => { throw new Error(`failed to select from deposits ${err}`) })

		case 'Withdrawl':
			return db.select().from(withdrawls).where(eq(withdrawls.account, user_id))
		.then(res => {return res;})
		.catch(err => { throw new Error(`failed to select from withdrawls ${err}`) })

		case 'Sending':
			return db.select().from(sendings).where(or(eq(sendings.to, user_id), eq(sendings.from, user_id)))
		.then(res => {return res;})
		.catch(err => { throw new Error(`failed to select from withdrawls ${err}`) })

	}

};

export const get_action_history_between_date = async ( user_id : number, begin_date : Date, end_date : Date ) :
	Promise<{ deposits : Deposit[], withdrawls : Withdrawl[], sendings : Sending[] }>=>{


	let result =  { deposits : [] as Deposit[], withdrawls : [] as Withdrawl[], sendings : [] as Sending[] };

	db.select().from(deposits).where(and(eq(deposits.account, user_id), between(deposits.date, begin_date, end_date)))
	.then(res => {result.deposits = res;})
	.catch(err => { throw new Error(`failed to select from deposits ${err}`) })

	db.select().from(withdrawls).where(and(eq(withdrawls.account, user_id), between(withdrawls.date, begin_date, end_date)))
	.then(res => {result.withdrawls = res;})
	.catch(err => { throw new Error(`failed to select from withdrawls ${err}`) })

	db.select().from(sendings).where(and(between(sendings.date, begin_date, end_date),
																			 or(eq(sendings.to, user_id), eq(sendings.from, user_id))))
																			 .then(res => {result.sendings = res;})
																			 .catch(err => { throw new Error(`failed to select from sendings ${err}`) })

	 return result;
};

export const user_exists = async (user_name : string) : Promise<boolean> =>{

	return db.select({ count : count() })
	.from(users)
	.where(eq(users.username, user_name))
	.then(x => { return x.at(0)?.count != 0; })
	.catch(err => { throw new Error(`selection from users errored ${err}`) });

};

export const account_exists_on_user_by_id = async (user_id : number, account_id :  number) : Promise<boolean>=>{

	return await db.select().from(accounts)
	.where(and(eq(accounts.owner, user_id), eq(accounts.id, account_id)))
	.catch(err => { throw new Error(`checking account on user errored ${err.cause}`) })
	.then(res => res.length != 0)

};

export const account_exists_on_user = async (user_id : number, account_name : string | number) : Promise<boolean>=>{

	return await db.select().from(accounts)
	.where(and(eq(accounts.owner, user_id), eq(accounts.account_name, account_name)))
	.catch(err => { throw new Error(`checking account on user errored ${err.cause}`) })
	.then(res => res.length != 0)

};

export const create_account = async (account_owner_id : number, account_name : string = '') : Promise<number> =>{

	return await db.insert(accounts).values({
		account_name : account_name,
		owner : account_owner_id,
		balance : 0
	})
	.returning({ id : accounts.id })
	.then(row => {
		if(row.length == 0) { throw new Error(`error in inserting account, insertion did not return an id`) }
		else{ return row.at(0)?.id as number }
	})
	.catch(err => {
		throw new Error(`error in inserting account, ${err.cause}`); 
	})

};

const add_to_account = async(id : number, amount : number)=>{
	await db.update(accounts)
	.set({ balance : sql`${accounts.balance} + ${amount}` })
	.where(eq(accounts.id, id))
	.catch(err => { throw new Error(err) });
};

export const resolve = async<T extends Deposit | Sending | Withdrawl>(transaction_itself : T, transaction_type : TransactionType, successfull : boolean)=>{

	let table_to_update = null;

	switch(transaction_type){

		case 'Deposit':
			table_to_update = deposits; 
			break;
		case 'Withdrawl':
			table_to_update = withdrawls; 
			break;
		case 'Sending':
			table_to_update = sendings; 
			break;

	}

	await db.update(table_to_update)
	.set({ state : successfull ? 'SUCCESSFULL' : 'FAILED' })
	.where(eq(table_to_update.id, transaction_itself.id))
	.catch(err => { throw new Error(`failed to update transaction state ${err} => ${err.cause}`) })
	.then(async()=>{

		if(successfull){

			switch(transaction_type){

				case 'Deposit':
					await add_to_account((transaction_itself as Deposit).account, transaction_itself.amount)
				break;
				case 'Withdrawl':
					await add_to_account((transaction_itself as Withdrawl).account, -transaction_itself.amount)
				break;
				case 'Sending':
					await add_to_account((transaction_itself as Sending).to, transaction_itself.amount)
				await add_to_account((transaction_itself as Sending).from, -transaction_itself.amount)
				break;

			}

		}

	});

};

const get_waiting_transaction_of_type = async<T extends Deposit | Withdrawl | Sending>(tt : TransactionType) : Promise<T[]> => {
	let table_to_get = null;

	switch(tt){
		case 'Deposit' as TransactionType:
			table_to_get = deposits;
		break;
		case 'Withdrawl'as TransactionType:
			table_to_get = withdrawls;
		break;
		case 'Sending'as TransactionType:
			table_to_get = sendings;
		break;
		default:
			throw new Error('transaction type not recognised');
	}

	return await db.select().from(table_to_get).where(eq(table_to_get.state, 'WAITING'))
	.catch(err => {
		throw new Error(`failed to get waiting deposits => ${err} => ${err.cause}`) 
	})
	.then(res => {
		return res as  T[];
	})


}

export const get_all_waiting = async() : Promise<{ value : (Deposit | Withdrawl | Sending), type : TransactionType }[]> =>{

	let result : { value : Deposit | Withdrawl | Sending, type : TransactionType }[] = [];

	await get_waiting_transaction_of_type('Deposit')
	.catch(err => { throw new Error(err) })
	.then( R => { R.forEach(r => { result.push( {value : r, type : 'Deposit'} ) }) } );

	await get_waiting_transaction_of_type('Sending')
	.catch(err => { throw new Error(err) })
	.then( R => { R.forEach(r => { result.push( {value : r, type : 'Sending'} ) }) } );

	await get_waiting_transaction_of_type('Withdrawl')
	.catch(err => { throw new Error(err) })
	.then( R => { R.forEach(r => { result.push( {value : r, type : 'Withdrawl'} ) }) } );

	return result;
}
