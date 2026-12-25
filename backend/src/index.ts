import fs from 'node:fs';
import path from "node:path";
import express, { type Request, type Response} from 'express';

import { Deposit, Sending, type TransactionType, type AllTransactionsUnion, type Transaction } from './types.ts';

import { absolutePath } from "swagger-ui-dist";

import * as dbh from './db_handlers.ts';
import { type User } from './types.ts';

const app = express();
const port = 3141;

let user : User | undefined = undefined;

app.use(express.json());

//swagger stuff, irrelevant to the application
const pathToSwaggerUi = absolutePath();
const yamlPath = path.resolve("./src/openapi.yaml");

app.get("/openapi.yaml", (_req, res) => {
  res.type("text/yaml").send(fs.readFileSync(yamlPath, "utf8"));
});

app.get("/swagger/swagger-initializer.js", (_req, res) => {
  res.type("application/javascript").send(`
    window.onload = function () {
      window.ui = SwaggerUIBundle({
        url: "/openapi.yaml",
        dom_id: "#swagger-ui",
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        layout: "StandaloneLayout"
      });
    };
  `);
});

app.use("/swagger", express.static(pathToSwaggerUi));

//convinence functions
const server_error = (res : Response, extra_content : string = '', err_code : number = 500)=>{

	console.error(`[API ERROR (server fault)]${extra_content.length > 0 ? `\n>> ${extra_content}` : ''}`);
	res.status(err_code).send('something went wrong on our end. please try again');

};

const client_error = (res : Response, extra_content : string = '', err_code : number =  400)=>{
	console.error(`[API ERROR (client fault)]${extra_content.length > 0 ? `\n>> ${extra_content}` : ''}`);
	res.status(err_code).send('your request look weird, are you sure you did everything right?');
};

//auto-rejects the request if the payload is incorrectly set
const broken_payload = (req : Request, res : Response, ...payload : any[])=>{
	if( payload.includes(undefined) ){

		client_error(res, `broken request payload ${JSON.stringify(req.query)}`);
		return true;

	}
	return false;
}

//all operations except one, require an actively 'logged in' user. if these operations
//are requested without sufficient authoritization this function refuses them
//from the getgo. also, all references to the user object have a '!' opertor
//next to it. since unauthenticated_request function auto rejects requests without
//auth, if the portions of the code that require access to the user object come
//after the auth check, it can be accessed without worry
const unauthenticated_request = (res : Response)=>{
	if(user == undefined){
		client_error(res, 'user attempted an unauthorized action', 403);
		return true;
	}
	return false;

};

//there is no login functions since the requirements did not ask for one
//that being said, if there was a login functionality, securing the passwords
//by hashing and implementing a session mechanic would have been needed
app.post('/create_user', async(req : Request, res : Response)=>{

	const username = req.body.username as string | undefined;
	const password = req.body.password as string | undefined;

	if(broken_payload(req,res, username, password)){ return; }

	const user_exists = await dbh.user_exists(username!)
	.catch((err : Error)=>{
		server_error(res, `failed to create user ${err}`, 409);
		return true;//hence do nothing
	});

	if(user_exists){ client_error(res, `someone tried to re-create user`); return; }
	else{

		await dbh.create_user(username!, password!)
		.catch((err : Error) => {server_error(res, `failed to create the user ${err}`)})
		.then( uid => {
			user = {
				id : uid as number,
				username : username!,
				password : password!
			};
			res.status(201).send(`user ${username} created`);
		} );

	}

});

app.post('/create_account', async (req : Request, res : Response)=>{

	if(unauthenticated_request(res)){ return; }

	const account_name = req.body.account_name as string ?? '';

	if(broken_payload(req, res, account_name)){ return; }

	//the user can give a name to an account. in those cases multiple accounts that
	//belong to the same user with the same name can not be created. multiple accounts
	//with no name ('') can be created however
	await dbh.account_exists_on_user(user!.id, account_name)
	.catch((err : Error)=> {
		server_error(res, `failed to create new account for user ${err}`);
	})
	.then( async(account_exists)=>{

		if(account_exists as boolean){

			client_error(res, `user tried to creat the same account twice`);
		}
		else{

			await dbh.create_account(user!.id, account_name)
			.catch((err : Error)=>{ server_error(res, `failed to create new account for user ${err}`) })
			.then(account_id => { res.status(201).send(`account ${account_name} with id ${account_id as number} created`); })

		}

	} )

});

//returns the account object with the given account_id.
app.get('/account_details', async(req : Request, res : Response)=>{

	if(unauthenticated_request(res)){return;}

	const account_id = Number(req.query.account_id);

	if(broken_payload(req, res, account_id)){return;}

	//authentication does not mean autherization: the user must own the account
	//account_on_user checks for that
	const account_on_user : boolean = await dbh.account_exists_on_user_by_id(user!.id, account_id)
	.catch((err : Error)=>{ server_error(res, `failed to check if user has this account ${err}`); return false; })
	.then(res => res)

	if(account_on_user){
		await dbh.get_account_details(account_id)
		.catch((err : Error)=>{ server_error( res, `failed to get account details ${err}`) })
		.then(r => {

			res.status(200).send(JSON.stringify(r));
		})
	}
	else{
		client_error(res, `user ${user!.id} tried to get the details of account ${account_id}`);
	}

});

//returns all the transactions that fit into one of the classifications of
//	+ withdraw
//	+ deposit
//	+ send
app.get('/action_history_of_type', async(req : Request, res : Response)=>{

	let transaction_type = req.query.transaction_type as string;
	if(broken_payload(req, res, transaction_type)){return;}
	if(unauthenticated_request(res)){return;}

	if(transaction_type == 'undefined'){
		client_error(res, `user has sent 'transaction_type' which evelated to 'undefined'`);
	}
	if(transaction_type.length <= 2){
		client_error(res, `user has sent 'transaction_type' as ${transaction_type} which has unsufficient length`);
	}

	//the type TransactionType is a union of strings, the first leter of the variants
	//is capitalized. rather than changing the type and adjusting the rest of the application
	//the transaction type parameter is mutated to have its first letter capitalized
	const first_letter = transaction_type!.at(0)!.toUpperCase();
	const the_rest = transaction_type.substring(1).toLowerCase();
	transaction_type = `${first_letter}${the_rest}` as TransactionType;

	await dbh.get_action_history_of_type(user!.id, transaction_type as TransactionType)
	.catch((err : Error)=>{
		server_error(res, `failed to get action history of type ${transaction_type} => ${err}`)
	})
	.then((transactions )=>{//not sure why erroring here
		res.status(200).send( JSON.stringify(transactions) );//will investigate [TODO]
	});

});

//all input and outputs to an account are handled here, behavior depends on
//the io_type parameter
app.post('/handle_money_io', async(req : Request, res : Response)=>{

	const {amount, self_account, other_account, io_type} = req.body;

	if(broken_payload(req, res, amount, self_account)){return;}
	if(unauthenticated_request(res)){return;}

	if(!Number.isFinite(self_account)){
		client_error(res, `user tried to enter ${self_account} which is not a number`);
	}

	await dbh.account_exists_on_user_by_id(user!.id, Number(self_account))
	.catch((err : Error)=>{
		client_error(res, `failed to detect if user has an acctoun ${err}`);
	})
	.then(async (exists) => {

		if(exists as boolean){

			//all money io operations only create a transaction record in the waiting
			//state. the server periodically collects and processes these transactions
			switch(io_type){
				case 'sending':
					if(other_account == undefined){
					res.status(400).send('you have attempted to send money.. without a recipient account..');
				}
				else{

					await dbh.send_money_to(Number(self_account), Number(other_account), Number(amount));
					res.status(200).send(`your request to send ${Number(amount)} to account ${Number(other_account)} has been created`);

				}
				break;
				case 'withdrawl':

					await dbh.withdraw_money_from(Number(self_account), Number(amount))
				.catch((err : Error)=>{ server_error(res, `failed to withdraw money ${err}`); })
				.then(() =>{
					res.status(200).send(`your request to withdraw ${Number(amount)} has been created`);
				})
					break;

				case 'deposit':
					await dbh.deposit_money_into(Number(self_account), Number(amount))
				.catch((err : Error)=>{ server_error(res, `failed to deposit money ${err}`); })
				.then(() =>{
					res.status(200).send(`your request to deposit ${Number(amount)} has been created`);
				})
					break;

				default://this should never happen
					server_error(res, 'THE INCOMING IO_TYPE IS NOT BEING RECOGNIZED!!!');
					break;
			}

		}
		else{
			res.status(200).send(`are you sure you have an account like this?`);
		}
	});


});

//returns the cumilative balance of the user across all of their accounts
app.get('/user_balance', async(_ : Request, res : Response)=>{

	if(unauthenticated_request(res)){return;}

	await dbh.get_user_balance(user!.id)
	.catch((err : Error)=>{ 
		server_error(res, `failed to get total balance ${err}`);
	})
	.then((r)=>{
		res.status(200).send(`your total balance is ${r as number}`);
	});

});

//of all the transactions in which the user was a participant, returns the ones
//with the given balance change
app.get('/history_by_balance_change', async(req : Request, res : Response)=>{

	if(unauthenticated_request(res)){return}
	const delta_balance_row = Number(req.query.delta_balance);

	if( !Number.isFinite(delta_balance_row)){
		client_error(res, `client passed ${delta_balance_row} as delta_balance, which is not numberable`);
	}

	const delta_balance = Number(delta_balance_row)!;

	await dbh.get_action_history_by_balance_change(user!.id, delta_balance)
	.catch((err : Error)=>{ server_error(res, `failed to get history by balance change ${err}`) })
	.then((result)=>{
		res.status(200).send(`all operations at ${delta_balance}\n${JSON.stringify(result)}`);
	}
	);

});

//of all the transactions in which the user was a participant, returns the ones
//that happened between the begin and end dates
app.get('/history_between_dates', async(req : Request, res : Response)=>{

	if(unauthenticated_request(res)){return;}

	const begin = req.query.begin as string;
	const end = req.query.end as string;

	if(broken_payload(req, res, begin, end)){return;}

	await dbh.get_action_history_between_date(user!.id, new Date(begin), new Date(end))
	.catch(err => { server_error(res, `failed to get operations between ${begin} and ${end} due to ${err}`) })
	.then((r)=>{
		res.status(200).send(`all operations between ${begin} and ${end}\n${JSON.stringify(r)}`);
	});

});

app.get('/report', async(req : Request, res : Response)=> {

	if(unauthenticated_request(res)){return}

	const type_of_report  = req.query.type_of_report as string;

	if(broken_payload(req, res, type_of_report)){return;}

	if(type_of_report == 'statistics'){
		const result = await dbh.get_operation_success_statistics(user!.id)
		.catch(err => { server_error(res, `failed to get the reports => ${err}`) })
		.then(res => res);
		//the result maps from the type of the transaction to an array of [successfull_transactions, failed_transactions]
		res.status(200).send(JSON.stringify(result));
	}
	else if(['monthly', 'weekly', 'daily',].includes(type_of_report as ('monthly' | 'weekly' | 'daily'))){
		const results = await dbh.get_money_io(user!.id, type_of_report as ('monthly' | 'weekly' | 'daily'))
		.catch(err => { server_error(res, `failed to get report of type ${type_of_report} => ${err}`) })
		.then(x => x);
		res.status(200).send(JSON.stringify(results));
	}
	else{
		client_error(res, `user asked for report in the time frame ${type_of_report} which does not exist`)
	}

});

app.listen(port, async()=> {

	console.log(`serving on localhost:${port}`);

	//periodic scanning of the database for unresolved transactions
	setInterval(async()=>{

		const waitings : Transaction[] = await dbh.get_all_waiting()
		.catch((err : Error) => { console.error(`error in collecting the waiting values ${err} => ${err.cause}`); return []; })
		.then(r => r);

		if(waitings!.length > 0){ console.log('processing transactions'); }

		for(const { value, type } of waitings!){

			const account_id = type == 'Sending' ? (value as Sending).from : (value as Deposit).account;
			const can_transfer = type == 'Deposit' ? true :  await dbh.can_reduce_by_amount(account_id, value.amount);

			await dbh.resolve({value, type}, can_transfer)

		}
	}, 500)


});
