enum TransactionState {
	WAITING,
	SUCCESSFULL,
	FAILED
};

export type User = {

	id? : number;
	username : string;
	password : string;

};

export type Account = {

	id? : number;
	balance : number;
	account_name? : string;
	owner : number;

};

export type Transaction = {

	id? : number;
	from? : number;
	to? : number;
	amount : number;
	state : TransactionState;

};
