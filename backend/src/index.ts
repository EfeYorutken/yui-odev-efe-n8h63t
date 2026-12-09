import express, { type Request, type Response} from 'express';

import { create_user, user_exists } from './db_handlers.ts';

const app = express();
const port = 3141;

app.use(express.json);

app.post('create_user', (req : Request, res : Response)=>{

	const { username : username, password : password } = req.body;

	if( user_exists( username ) ){
		console.warn(`attempt at re-creating user ${username}`);
		res.send(403);
	}

	create_user( username, password );
	res.send(200);

});

app.post('create_account', (req : Request, res : Response)=>{
});

app.post('get_account_details', (req : Request, res : Response)=>{});

app.post('handle_money_io', (req : Request, res : Response)=>{});

app.listen(port, ()=> { console.log('works'); });
