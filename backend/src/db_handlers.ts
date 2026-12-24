import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, count, sum, and, between, ne } from 'drizzle-orm';

import { is_user_deposit, is_user_withdrawl, is_user_sending } from './db_helpers.ts';
import { select_deposits, select_sendings, select_withdrawls } from './db_helpers.ts';
import { add_to_account, get_waiting_transaction_of_type } 		 from './db_helpers.ts';
import { users, withdrawls, sendings, accounts, deposits } 		 from './db/schema.ts';
import { Deposit, Sending, type Transaction, Withdrawl, type Account,
	type TransactionType, type AllTransactionsUnion } from './types.ts';

const db = drizzle("postgresql://postgres@localhost:5432/postgres");

//the next 3 are the functions for creating a transaction waiting to be resolved
export const withdraw_money_from = async (account : number, amount : number)  =>{

	await db.insert(withdrawls)
	.values({
		account,
		amount : amount,
	})
	.catch(err => {throw new Error(`failed to insert into withdrawls ${err}`);})

};

export const deposit_money_into = async (account : number, amount : number) =>{

	await db.insert(deposits)
	.values({
		account,
		amount,
	})
	.catch(err => {throw new Error(`failed to insert into withdrawls ${err}`);})

};

export const send_money_to = async (from : number, to : number, amount : number) =>{

	await db.insert(sendings)
	.values({
		from,
		to,
		amount : amount

	})
	.catch(err => {throw new Error(`failed to create new sending, ${err}`);})

};

export const create_user = async (username : string, password : string) : Promise<number>=>{

	return await db.insert(users)
	.values({ username, password })
	.returning({ id : users.id })
	.catch(err => {throw new Error(`failed to create new user ${err} => ${err.cause}`)})
	.then(res => {return res.at(0)?.id as number});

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
	.then(result => { return result.length == 0 ? 0 : parseFloat(result.at(0)!.value as string) })
	//if no accounts are found in the name of the user, auto returns 0 which is 
	//why result.at(0) can never be undefined

};

export const get_action_history_by_balance_change = 
async ( user_id : number, delta_bal : number ) : Promise<Transaction[]> =>{
	let result : Transaction[] = [];

	const is_same_amount = (table : any)=>{
		return eq(table.amount, delta_bal);
	};

	await select_withdrawls()
	.where(and(is_user_withdrawl(user_id), is_same_amount(withdrawls)))
	.then(rows => { rows.forEach(row => { result.push({ value : row, type : 'Withdrawl' }) }) })

	await select_deposits()
	.where(and(is_user_deposit(user_id), is_same_amount(deposits)))
	.then(rows => { rows.forEach(row => { result.push({ value : row, type : 'Deposit' }) }) })

	await select_sendings()
	.where(and(is_user_sending(user_id), is_same_amount(sendings)))
	.then(rows => { rows.forEach(row => { result.push({ value : row, type : 'Sending' }) }) })

	return result;
};

export const get_action_history_of_type = async ( user_id : number, transaction_type : TransactionType ):
Promise<Deposit[] | Account[] | Sending[]>=>{

	switch(transaction_type){

		case 'Deposit':
			return select_deposits()
		.where(is_user_deposit(user_id))
		.then(res => {return res;})
		.catch(err => { throw new Error(`failed to select from deposits ${err}`) })

		case 'Withdrawl':
			return select_withdrawls()
		.where(is_user_withdrawl(user_id))
		.then(res => {return res;})
		.catch(err => { throw new Error(`failed to select from withdrawls ${err}`) })

		case 'Sending':
			return select_sendings()
		.where(is_user_sending(user_id))
		.then(res => {return res;})
		.catch(err => { throw new Error(`failed to select from withdrawls ${err}`) })

	}

};

export const get_action_history_between_date = async ( user_id : number, begin_date : Date, end_date : Date ) :
	Promise<Transaction[]>=>{

	let result : Transaction[] = [];

	//local functions for readability and convinience. if not used, there where
	//clauses take up too much space
	const user_deposit_in_range = ()=>{
		return and( is_user_deposit(user_id), between(deposits.date, begin_date, end_date) )
	};

	const user_withdrawl_in_range = ()=>{
		return and( is_user_withdrawl(user_id), between(withdrawls.date, begin_date, end_date) )
	};

	const user_sending_in_range = ()=>{
		return and( is_user_sending(user_id), between(sendings.date, begin_date, end_date) )
	};

	await select_deposits()
	.where(user_deposit_in_range)
	.then(rows => { rows.forEach( row => { result.push( {value : row, type : 'Deposit'} ) } ) })

	await select_withdrawls()
	.where(user_withdrawl_in_range())
	.then(rows => { rows.forEach( row => { result.push( {value : row, type : 'Withdrawl'} ) } ) })

	await select_sendings()
	.where(user_sending_in_range())
	.then(rows => { rows.forEach( row => { result.push( {value : row, type : 'Sending'} ) } ) })

	 return result;
};

export const user_exists = async (user_name : string) : Promise<boolean> =>{

	return db.select({ count : count() })
	.from(users)
	.where(eq(users.username, user_name))
	.then(x => { return x.at(0)?.count != 0; })
	.catch(err => { throw new Error(`selection from users errored ${err}`) });

};

export const account_exists_on_user_by_id =
	async (user_id : number, account_id :  number) : Promise<boolean>=>{

	return await db.select().from(accounts)
	.where(and(eq(accounts.owner, user_id), eq(accounts.id, account_id)))
	.catch(err => { throw new Error(`checking account on user errored ${err.cause}`) })
	.then(res => res.length != 0)

};

export const account_exists_on_user =
	async (user_id : number, account_name : string ) : Promise<boolean>=>{

	return await db.select().from(accounts)
	.where(and(eq(accounts.owner, user_id), eq(accounts.account_name, account_name)))
	.catch(err => { throw new Error(`checking account on user errored ${err.cause}`) })
	.then(res => res.length != 0)

};

export const create_account =
	async (account_owner_id : number, account_name : string = '') : Promise<number> =>{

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

//given a transaction, determines the table that holds that transaction, updates
//the specific transactions state from 'WAITING' to 'SUCCESSFULL' of successfull is true,
//'FAILED' otherwise
//also if successfull, makes additions/substractions from the accounts involved
export const resolve = async(transaction_itself : Transaction, successfull : boolean)=>{

	let table_to_update = null;
	let transaction_type = transaction_itself.type;
	let transaction = null;

	switch(transaction_type){

		case 'Deposit':
			table_to_update = deposits; 
		transaction = transaction_itself.value as Deposit;
			break;
		case 'Withdrawl':
			table_to_update = withdrawls; 
		transaction = transaction_itself.value as Withdrawl;
			break;
		case 'Sending':
			table_to_update = sendings; 
		transaction = transaction_itself.value as Sending;
			break;

	}

	await db.update(table_to_update)
	.set({ state : successfull ? 'SUCCESSFULL' : 'FAILED' })
	.where(eq(table_to_update.id, transaction_itself.value.id))
	.catch(err => { throw new Error(`failed to update transaction state ${err} => ${err.cause}`) })
	.then(async()=>{

		if(successfull){

			switch(transaction_type){

				case 'Deposit':
					await add_to_account((transaction as Deposit).account, transaction.amount)
				break;

				case 'Withdrawl':
					await add_to_account((transaction as Withdrawl).account, -transaction.amount)
				break;

				case 'Sending':
					await add_to_account((transaction as Sending).to, transaction.amount)
				await add_to_account((transaction as Sending).from, -transaction.amount)
				break;

			}

		}

	});

};

//returns all the transactions with the transaction_state of `WAITING`
export const get_all_waiting = async() : Promise<Transaction[]> =>{

	let result : Transaction[] = [];

	await get_waiting_transaction_of_type('Deposit')
	.then( rows => {

		rows.forEach(row => {
			result.push({ value : row, type : 'Deposit' });
		})

	} );

	await get_waiting_transaction_of_type('Sending')
	.then( rows => {

		rows.forEach(row => {
			result.push({ value : row, type : 'Sending' });
		})

	} );

	await get_waiting_transaction_of_type('Withdrawl')
	.then( rows => {

		rows.forEach(row => {
			result.push({ value : row, type : 'Withdrawl' });
		})

	} );

	return result;
}

export const get_operation_success_statistics = async(user_id : number) :
	Promise<{ withdrawl : number[], sending : number[], deposit : number[] }>=>{
	let result = { withdrawl : [] as number[], sending : [] as number[], deposit : [] as number[] };

	result.withdrawl = await Promise.all([
  db.$count(withdrawls, and(eq(withdrawls.state, "SUCCESSFULL"), is_user_withdrawl(user_id))),
  db.$count(withdrawls, and(eq(withdrawls.state, "FAILED"), is_user_withdrawl(user_id))),
]);

	result.sending = await Promise.all([
  db.$count(sendings, and(eq(sendings.state, "SUCCESSFULL"), is_user_sending(user_id))),
  db.$count(sendings, and(eq(sendings.state, "FAILED"), is_user_sending(user_id))),
]);

	result.deposit = await Promise.all([
  db.$count(deposits, and(eq(deposits.state, "SUCCESSFULL"), is_user_deposit(user_id))),
  db.$count(deposits, and(eq(deposits.state, "FAILED"), is_user_deposit(user_id))),
]);

	return result;
};

export const get_money_io = async(user_id : number, time_frame : 'monthly' | 'daily' | 'weekly')
: Promise< { in : number, out : number } >=>{

	const today : Date = new Date(Date.now());
	const today_epoch = today.getTime();

	let result = { in : 0, out : 0 };

	let begin = today;

	switch(time_frame){
		case 'monthly':
			begin = new Date(today_epoch - 30 * 24 * 60 * 60 * 1000);
		break;
		case 'daily':
			begin = new Date(today_epoch - 24 * 60 * 60 * 1000);
		break;
		case 'weekly':
			begin = new Date(today_epoch - 7 * 24 * 60 * 60 * 1000);
		break;
	}

	const date_in_range = (date : any)=>{return between(date, begin, today);}
	const transaction_successfull = (transaction_state : any) => { return eq(transaction_state, 'SUCCESSFULL') };

	const successfull_in_range = (transaction : any) => {
		return and( date_in_range(transaction.date), transaction_successfull(transaction.state) );
	};

	result.in = (
		await db
		.select({ amount: deposits.amount })
		.from(deposits)
		.where(and(is_user_deposit(user_id), successfull_in_range(deposits)))
		.unionAll(
			db
			.select({ amount: sendings.amount })
			.from(sendings)
			.where(and(eq(sendings.to, user_id), successfull_in_range(sendings))),
		) as { amount: number }[]
	).reduce((sum, row) => sum + Number(row.amount), 0);

	result.out = (
		await db
		.select({ amount: withdrawls.amount })
		.from(withdrawls)
		.where(and(is_user_withdrawl(user_id), successfull_in_range(withdrawls)))
		.unionAll(
			db
			.select({ amount: sendings.amount })
			.from(sendings)
			.where(and(eq(sendings.from, user_id), successfull_in_range(sendings))),
		) as { amount: number }[]
	).reduce((sum, row) => sum + Number(row.amount), 0);

	return result;
};
