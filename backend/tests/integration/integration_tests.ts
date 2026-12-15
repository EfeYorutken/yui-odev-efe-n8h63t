const default_config : any = {
	method : 'POST',
	headers : {
		'Content-Type' : 'application/json'
	}

};

const request = async(endpoint : string, payload : Object, config : any  = default_config)=>{
	config.body = JSON.stringify(payload);
	return await fetch('http://localhost:3141' + endpoint, config);
};

let faileds : string[] = [];

const basic = async()=>{

	await request('/create_user', { username : 'joe', password : 'pass123' });

	await request('/create_account', {account_name : 'first account'});

	await request('/handle_money_io', {
		io_type : 'deposit',
		amount : '999',
		self_account : '1'
	});

	const result =  await new Promise( resolve => {
		return setTimeout(async()=>{
			const res = await (await request('/user_balance', {})).text();

			resolve(res);
		}, 1000)
	} );

	const passes =  result == `your total balance is 999`;

	console.log(result);

	return passes;
};

const send_between_accounts = async()=>{

	await request('/create_user', { username : 'joe', password : 'pass123' });

	let first_account_id = await (await request('/create_account', {account_name : 'first account'})).text();

	first_account_id = first_account_id.split('id')[1].split(' ')[0];

	let second_account_id = await (await request('/create_account', {account_name : 'second account'})).text();

	second_account_id = second_account_id.split('id')[1].split(' ')[0];

	//deposit money to the first account
	await request('/handle_money_io', {
		io_type : 'deposit',
		amount : '999',
		self_account : '1'
	});

	//send money from the first account to the second one
	await request('/handle_money_io', {
		io_type : 'sending',
		amount : '100',
		self_account : first_account_id,
		other_account : second_account_id
	});

	const balance_of_first = await (await request('/get_account_details', {account_id : first_account_id})).text()
	const balance_of_second = await (await request('/get_account_details', {account_id : second_account_id})).text()

	console.log(balance_of_first);

};

const tests = [

	basic,
	send_between_accounts

];

/*
for(const test of tests){

	const passes = test()
	.catch(err => { console.error(`[HOW] error occured ${err}`); return false; })
	.then(res => {

		if(res as boolean){ console.log(`+ PASSED`); }
		else{{ console.log(`+ FAILED`); }}

	});

}
*/

basic();
