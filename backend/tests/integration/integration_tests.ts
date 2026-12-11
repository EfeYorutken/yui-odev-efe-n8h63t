import { drizzle } from 'drizzle-orm/node-postgres';

import { eq, sql, count, sum, and, or, between } from 'drizzle-orm';
const db = drizzle(process.env.DATABASE_URL!);
const N = parseInt(process.env.N!);

/*
 *
 * SCENARIO
 * --------
 *  there are N people, each of which have N accounts. initially they create accounts
 *  and deposit N * (N-1) units of currency into their accounts, at which point there will
 *  be some units of money in the system. for N itterations, each person will circle
 *  1/Nth of their money amongst their own accounts and send 1/Nth of the money in
 *  each of their acconts to each others accounts: P1 will send money from his accont
 *  A1 to P2s accounts A2, A3.. and will repeat the process with the rest of their
 *  accounts, so on and so forth.
 *
 *  at the end, the total amount of money in the system should be the same as the
 *  initial amount, prooving the protection of data
 *
 */

let people = [];
let total_money_in_the_system = 0;

for(let i = 0; i < N; i++){

	const itteration = async()=>{

		//user creation
		await fetch('http://localhost:3141/create_user', {

			method : 'POST',
			 headers : {
			'content-type': 'application/json;charset=UTF-8',
		},

		body : JSON.stringify({
			username : `user #${i}`,
			password : `123`
		})

		});

		//account creation
		for(let j = 0; j < N; j++){
			await fetch('http://localhost:3141/create_account', {

				method : 'POST',
				headers : {
					'content-type': 'application/json;charset=UTF-8',
				},

				body : JSON.stringify({
					account_name : `Person ${i} - account ${j}`
				})

			});
		}

		//deposing
		for(let j = 0; j < N; j++){
			await fetch('http://localhost:3141/handle_money_io', {

				method : 'POST',
				headers : {
					'content-type': 'application/json;charset=UTF-8',
				},

				body : JSON.stringify({
					io_type : 'deposit',
					amount : (N-1) * N,
				})

			});
		}

	};

}
