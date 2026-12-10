export type TransactionState = 'WAITING' | 'SUCCESSFULL' | 'FAILED';

export type TransactionType = 'Deposit' | 'Withdrawl' | 'Sending';

export type User = {

	id : number;
	username : string;
	password : string;

};

export type Account = {

	id : number;
	balance : number;
	account_name? : string;
	owner : number;

};

export type Sending = {

	id : number;
	from : number;
	to : number;
	amount : number;
	state : TransactionState;
	date : Date

};

export type Withdrawl = {

	id : number;
	account : number;
	amount : number;
	state : TransactionState;
	date : Date

};

export type Deposit = {

	id : number;
	account : number;
	amount : number;
	state : TransactionState;
	date : Date

};
