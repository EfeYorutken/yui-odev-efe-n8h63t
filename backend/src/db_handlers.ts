import { type Deposit, type Sending, type Withdrawl, type Account, type TransactionType } from './types.ts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { users, withdrawls, sendings, deposits, accounts } from './db/schema.ts';

import { eq, count, sum, and, or, between } from 'drizzle-orm';
const db = drizzle(process.env.DATABASE_URL!);

export const withdraw_money_from = async (account : number, amount : number) : Promise<void> =>{

	db.insert(withdrawls)
	.values({
		account,
		amount : amount,
	})
	.catch(err => {throw new Error(`failed to insert into withdrawls ${err}`);})


};

export const create_user = async (username : string, password : string) : Promise<void>=>{

	db.insert(users)
	.values({ username, password })
	.catch(err => {throw new Error(`failed to create new user ${err}`)})

};

export const send_money_to = async (from : number, to : number, amount : number) : Promise<void>=>{

	db.insert(sendings)
	.values({
		from,
		to,
		amount : amount

	})
	.catch(err => {throw new Error(`failed to create new sending, ${err}`);})

};

export const can_reduce_by_amount = async (account : Account, amount : number) : Promise<boolean>=>{

	return db.select()
	.from(accounts)
	.where( eq(accounts.id, account.id ) )
	.then( x => { 
		if(x.length == 0){ throw new Error(`no account with id ${account.id} could be found (how)`) }
		return x.at(0)?.balance as number >= amount;
	} )
	.catch(err => { throw new Error(`selection from accounts errored ${err}`) })

};

export const get_account_details = async ( account_id : number ) : Promise<Account>=>{

	return db.select()
	.from(accounts)
	.where( eq(accounts.id, account_id) )
	.then( (results ) => {
		if(results.length > 1){ throw new Error(`scanning for account id ${account_id} returned multiple accounts`) }
		if(results.length == 0){ throw new Error(`no account with id ${account_id} found`) }
		const result = results[0];

		return {

			id : result.id,
			balance : result.balance,
			account_name : result.account_name,
			owner : result.owner,

		} as Account;

	} )
	.catch(err => { throw new Error(`failed to select account with id ${account_id}, ${err}`) });

};

export const get_user_balance = async( user_id : number ) : Promise<void>=>{

	db.select({value : sum(accounts.balance)})
	.from(accounts)
	.where(eq(accounts.owner, user_id))
	.groupBy(accounts.owner)
	.catch(err => { throw new Error(`error while selecting from accounts ${err}`); })

};

export const get_action_history_all = async ( user_id : number ) :
	Promise<{ deposits : Deposit[], withdrawls : Withdrawl[], sendings : Sending[] }>=>{
	let result =  { deposits : [] as Deposit[], withdrawls : [] as Withdrawl[], sendings : [] as Sending[] };

	db.select().from(deposits).where(eq(deposits.account, user_id))
	.then(res => { res.forEach(r => { result.deposits.push( r as Deposit ) }) })
	.catch(err => { throw new Error(`failed to select from deposits ${err}`) })

	db.select().from(withdrawls).where(eq(withdrawls.account, user_id))
	.then(res => { res.forEach(r => { result.withdrawls.push(r as Withdrawl) }) })
	.catch(err => { throw new Error(`failed to select from withdrawls ${err}`) })

	db.select().from(sendings).where(or(eq(sendings.to, user_id), eq(sendings.from, user_id)))
	.then(res => { res.forEach(r => { result.sendings.push(r as Sending) }) })
	.catch(err => { throw new Error(`failed to select from sendings ${err}`) })

	return result;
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
		balance : 0
	}).returning({ id : accounts.id })
	.then(row => {
		if(row.length == 0) { throw new Error(`error in inserting account, insertion did not return an id`) }
		else{ return row.at(0)?.id as number }
	})
	.catch(err => { throw new Error(`error int inserting account, ${err}`); })

};
