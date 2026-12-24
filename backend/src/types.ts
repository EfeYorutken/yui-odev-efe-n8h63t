export type TransactionState = 'WAITING' | 'SUCCESSFULL' | 'FAILED';

export type TransactionType = 'Deposit' | 'Withdrawl' | 'Sending';
export type AllTransactionsUnion = Deposit | Withdrawl | Sending;

export class User {

	id : number;
	username : string;
	password : string;

	constructor(){
		this.id = -1;
		this.username = 'DEFAULT USER';
		this.password = 'DEFAULT USER PASSWORD';
	};

};

export class Account {

	id : number;
	balance : number;
	account_name? : string;
	owner : number;

	constructor(){
		this.id = -1;
		this.balance = -1;
		this.account_name = 'DEFAULT ACCOUNT';
		this.owner = -1;
	}

};

export class Sending {

	id : number;
	from : number;
	to : number;
	amount : number;
	state : TransactionState;
	date : Date

	constructor(){

		this.id = -1;
		this.from = -1;
		this.to = -1;
		this.amount = -1;
		this.state = 'FAILED';
		this.date = new Date('1970-01-01')

	}

};

export class Withdrawl {

	id : number;
	account : number;
	amount : number;
	state : TransactionState;
	date : Date

	constructor(){

		this.id = -1;
		this.account = -1;
		this.amount = -1;
		this.state = 'FAILED';
		this.date = new Date('1970-01-01')

	}

};

export class Deposit {

	id : number;
	account : number;
	amount : number;
	state : TransactionState;
	date : Date

	constructor(){

		this.id = -1;
		this.account = -1;
		this.amount = -1;
		this.state = 'FAILED';
		this.date = new Date('1970-01-01')

	}

};

export type Transaction = {
	value : AllTransactionsUnion,
	type : TransactionType
};
