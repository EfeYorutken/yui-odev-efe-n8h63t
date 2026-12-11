import fs from 'node:fs';
import path from "node:path";
import express, { type Request, type Response} from 'express';

import { Deposit, Sending, Withdrawl, type TransactionType } from './types.ts';

import { absolutePath } from "swagger-ui-dist";
import swaggerJsdoc  from 'swagger-jsdoc';

import * as dbh from './db_handlers.ts';
import { type User } from './types.ts';
import { deposits } from './db/schema.ts';

const app = express();
const port = 3141;

let user : User | undefined = undefined;

const pathToSwaggerUi = absolutePath();
const yamlPath = path.resolve("./src/openapi.yaml");

app.use(express.json());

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

const server_error = (res : Response, extra_content : string = '', err_code : number = 500)=>{

	console.error(`[API ERROR (server fault)]${extra_content.length > 0 ? `\n>> ${extra_content}` : ''}`);
	res.status(err_code).send('something went wrong on our end. please try again');

};

const client_error = (res : Response, extra_content : string = '', err_code : number =  400)=>{

	console.error(`[API ERROR (server fault)]${extra_content.length > 0 ? `\n>> ${extra_content}` : ''}`);
	res.status(err_code).send('your request look weird, are you sure you did everything right?');

};

const broken_payload = (req : Request, res : Response, ...payload : any[])=>{
	if( payload.includes(undefined) ){

		client_error(res, `broken request payload ${req.body}`);

	}
}

//res.send does not terminate the function, make this return a bool and execute
//the rest of the api depending on the result
const unauthenticated_request = (res : Response)=>{
	if(user == undefined){
		client_error(res, 'user attempted an unauthorized action', 403);
	}

};

app.post('/create_user', async(req : Request, res : Response)=>{

	const { username : username, password : password } = req.body;

	broken_payload(req,res, username, password);

	const user_exists = await dbh.user_exists(username)
	.catch((err : Error)=>{
		server_error(res, `failed to create user ${err}`, 409);
		return true;//hence do nothing
	});

	if(user_exists){ client_error(res, `someone tried to re-create user`); }
	else{

		await dbh.create_user(username, password)
		.catch((err : Error) => {server_error(res, `failed to create the user ${err}`)})
		.then( uid => {
			user = {//might be a safety issue [TODO]
				id : uid as number,
				username : username,
				password : password
			};
			res.status(201).send(`user ${username} created`);
		} );

	}

});

app.post('/create_account', async (req : Request, res : Response)=>{

	unauthenticated_request(res);

	const account_name = req.body.account_name;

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


app.post('/get_account_details', async(req : Request, res : Response)=>{

	unauthenticated_request(res);

	const account_id = req.body.account_id;

	broken_payload(req, res, account_id);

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

app.post('/handle_money_io', async(req : Request, res : Response)=>{

	const { amount, self_account, other_account, io_type } = req.body;
	broken_payload(req, res, amount, self_account);
	unauthenticated_request(res);

	await dbh.account_exists_on_user_by_id(user!.id, self_account)
	.catch((err : Error)=>{
		client_error(res, `failed to detect if user has an acctoun ${err}`);
	})
	.then(async (exists) => {

		if(exists as boolean){

			switch(io_type){
				case 'sending':
					if(other_account == undefined){
					res.status(400).send('you have attempted to send money.. without a recipient account..');
				}
				break;
				case 'withdrawl':

					await dbh.withdraw_money_from(self_account, amount)
				.catch((err : Error)=>{ server_error(res, `failed to withdraw money ${err}`); })
				.then(() =>{
					res.status(200).send(`your request to withdraw ${amount} has been created`);
				})
					break;

				case 'deposit':
					await dbh.deposit_money_into(self_account, amount)
				.catch((err : Error)=>{ server_error(res, `failed to deposit money ${err}`); })
				.then(() =>{
					res.status(200).send(`your request to deposit ${amount} has been created`);
				})
					break;

				default:
					server_error(res, 'THE INCOMING IO_TYPE IS NOT BEING RECOGNIZED!!!');
					break;
			}

		}
		else{
			res.status(200).send(`are you sure you have an account like this?`);
		}
	});


});

app.post('/user_balance', async(req : Request, res : Response)=>{

	unauthenticated_request(res);

	await dbh.get_user_balance(user!.id)
	.catch((err : Error)=>{ 
		server_error(res, `failed to get total balance ${err}`);
	})
	.then((r)=>{
		res.status(200).send(`your total balance is ${r as number}`);
	});

});

app.post('/history_by_balance_change', async(req : Request, res : Response)=>{

	unauthenticated_request(res);
	const delta_balance = req.body.delta_balance;

	await dbh.get_action_history_by_balance_change(user!.id, delta_balance)
	.catch((err : Error)=>{ server_error(res, `failed to get history by balance change ${err}`) })
	.then((result)=>{
		res.status(200).send(`all operations at ${delta_balance}\n${JSON.stringify(result)}`);
	}
	);

});

app.post('/history_between_dates', async(req : Request, res : Response)=>{

	unauthenticated_request(res);

	const {begin, end} = req.body;

	await dbh.get_action_history_between_date(user!.id, new Date(begin), new Date(end))
	.catch(err => { server_error(res, `failed to get operations between ${begin} and ${end} due to ${err}`) })
	.then((r)=>{
		res.status(200).send(`all operations between ${begin} and ${end}\n${JSON.stringify(r)}`);
	});

});

app.listen(port, async()=> {

	console.log(`serving on localhost:${port}`);

	setInterval(async()=>{

const waitings : { value : (Deposit | Withdrawl | Sending), type : TransactionType }[] = await dbh.get_all_waiting()
		.catch((err : Error) => { console.error(`error in collecting the waiting values ${err} => ${err.cause}`); return []; })
		.then(r => r);

		for(const { value, type } of waitings!){

			if(type == 'Sending'){

				const val = value as Sending;

				const can_transfer = await dbh.can_reduce_by_amount(val.from, val.amount)
				.catch(err => {console.error(`failed to determine if account ${val.id} of ${typeof(val)} has funds ${err} => ${err.cause}`)})
				.then( r => r as boolean );

				await dbh.resolve( val, type, can_transfer );
			}

			else {

				const val = type == 'Deposit' ? value as Deposit : value as Withdrawl;

				const can_transfer = type == 'Deposit' ? true : (
			await dbh.can_reduce_by_amount(val.account, val.amount)
				.catch(err => {console.error(`failed to determine if account ${val.id} of ${typeof(val)} has funds ${err} => ${err.cause}`)})
				.then( r => r as boolean )
	);
				await dbh.resolve( val, type, can_transfer )
				.catch(err => { console.error(`failed to resolved waiting request ${JSON.stringify(val)} with ${err}`) })
			}

		}
	}, 500)


});
