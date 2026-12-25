> all calls should be made to `http://localhost:3141`

+ create user 1
    + `POST` request to `/create_user`
    + parameters
        + username : joe
        + password : joe
    + CHECK
        + in the database table 'users' there should be an entry with the values
            + username : joe
            + password : joe
        + the response should have the code 201 and the message 'user joe created'

+ create user 2
    + `POST` request to `/create_user`
    + parameters
        + username : joe
    + CHECK
        + no entry should be created in table users
        + the response should have the error code 400 and the message 'your request look weird, are you sure you did everything right?'

+ create user 3
    + `POST` request to `/create_user`
    + parameters
        + password : joe
    + CHECK
        + no entry should be created in table users
        + the response should have the error code 400 and the message 'your request look weird, are you sure you did everything right?'

+ create account 1
    + `POST` request to `/create_account`
    + CHECK
        + no entry should be created in table 'accounts'
        + the response should have the error code 403 and the message 'your request look weird, are you sure you did everything right?'

+ create account 2
    + `POST` request to `create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + account_name : ''
    + CHECK
        + the response should have the message 'account with id 1 created' with the status code of 201 an entry with the following fields should be created in the accounts table
            + balance : 0
            + owner : 1

+ create account 3
    + `POST` request to `create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'my account'
    + CHECK
        + an entry with the following fields should be created in the accounts table
            + balance : 0
            + owner : 1
            + account_name : 'my account'

+ create account 4
    + `POST` request to `create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
    + CHECK
        + the response should have a status code of 201 and a message 'account with id 1 created'
        + an entry in the table accounts should be created with the following parameters
            + owner : 1
            + amoun : 0

+ create account 5
    + `POST` request to `create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters:
            + account_name : 'first account'
    + `POST` request to `/create_account`
        + parameters:
            + account_name : 'first account'
    + CHECK
        + no entry should be created on the table accounts
        + the response should have the code 400 and the message 'your request look weird, are you sure you did everything right?'

+ handle money io 1 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'checking'
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'deposit'
            + amount : '250.00'
            + self_account : 1
    + CHECK
        + a waiting transaction record is created for depositing `250.00` into account `1`
        + the response should have the code `200` and the message `your request to deposit 250.00 has been created`

+ handle money io 2 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'checking'
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'withdrawl'
            + amount : '100.00'
            + self_account : 1
    + CHECK
        + a waiting transaction record is created for withdrawing `100.00` from account `1`
        + the response should have the code `200` and the message `your request to withdraw 100.00 has been created`

+ handle money io 3 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'sender'
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'recipient'
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'sending'
            + amount : '75.50'
            + self_account : 1
            + other_account : 2
    + CHECK
        + a waiting transaction record is created for sending `75.50` from account `1` to account `2`
        + the response should have the code `200` and the message `your request to send 75.50 to account 2 has been created`

+ handle money io 4 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'sender'
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'sending'
            + amount : '50.00'
            + self_account : 1
    + CHECK
        + no waiting transaction record is created
        + the response should have the code `400` and the message `you have attempted to send money.. without a recipient account..`

+ handle money io 5 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'checking'
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'unknown_op'
            + amount : '10.00'
            + self_account : 1
    + CHECK
        + no waiting transaction record is created
        + the response should have the code `500` and the message `something went wrong on our end. please try again` (and log `THE INCOMING IO_TYPE IS NOT BEING RECOGNIZED!!!`)

+ handle money io 6 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'deposit'
            + amount : '100.00'
            + self_account : 999
    + CHECK
        + no waiting transaction record is created
        + the response should have the code `200` and the message `are you sure you have an account like this?`

+ handle money io 7 
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'deposit'
            + amount : '100.00'
            + self_account : 1
    + CHECK
        + no waiting transaction record is created
        + the response matches whatever `unauthenticated_request(res)` sends (since the handler does not return early, it also proceeds into `account_exists_on_user_by_id` and may throw on `user!.id` or trigger a double-send error)

+ handle money io 8 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'deposit'
    + CHECK
        + no waiting transaction record is created
        + `broken_payload` calls `client_error`, which sends code `400` and message `your request look weird, are you sure you did everything right?` (because the handler does not return early, it also continues into `account_exists_on_user_by_id` and may trigger a second send / headers-already-sent error)

+ report 6 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `GET` request to `/report?type_of_report=yearly`
    + CHECK
        + the request is rejected by the client error guard with a message containing `which does not exist`

+ report 7 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `GET` request to `/report`
    + CHECK
        + the request is rejected by the payload validation guard

+ report 8 
    + `GET` request to `/report?type_of_report=statistics`
    + CHECK
        + the request is rejected by the authentication guard
