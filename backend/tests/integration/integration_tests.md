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
        + the response should have the error code 400 and the message 'your request look weird, are you sure you did everything right?'

+ create account 2
    + `POST` request to `create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + account_name : ''
    + CHECK
        + an entry with the following fields should be created in the accounts table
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
        + no entry should be created on the table accounts
        + the response should have the code 400 and the message 'your request look weird, are you sure you did everything right?'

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
        + the response should have a `500` server error and log `THE INCOMING IO_TYPE IS NOT BEING RECOGNIZED!!!`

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
        + the request is rejected by the authentication guard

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
        + the request is rejected by the payload validation guard

+ user balance 1 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `GET` request to `/user_balance`
    + CHECK
        + the response should have the code `200` and the message `your total balance is 0`

+ user balance 2 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'checking'
    + `GET` request to `/user_balance`
    + CHECK
        + the response should have the code `200` and the message `your total balance is 0`

+ user balance 3 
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
    + run the periodic transaction processor once
    + `GET` request to `/user_balance`
    + CHECK
        + the response should have the code `200` and the message `your total balance is 250`

+ user balance 4 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'checking'
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'savings'
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'deposit'
            + amount : '200.00'
            + self_account : 1
    + `POST` request to `/handle_money_io`
        + parameters
            + io_type : 'deposit'
            + amount : '55.50'
            + self_account : 2
    + run the periodic transaction processor once
    + `GET` request to `/user_balance`
    + CHECK
        + the response should have the code `200` and the message `your total balance is 255.5`

+ user balance 5 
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
            + amount : '100.00'
            + self_account : 1
    + `GET` request to `/user_balance`
    + CHECK
        + the response should have the code `200` and the message `your total balance is 0`

+ user balance 6 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_user`
        + parameters
            + username : jane
            + password : jane
    + `POST` request to `/create_account` 
        + parameters
            + account_name : 'jane_checking'
    + `POST` request to `/handle_money_io` 
        + parameters
            + io_type : 'deposit'
            + amount : '900.00'
            + self_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/user_balance` 
    + CHECK
        + the response should have the code `200` and the message `your total balance is 0`

+ user balance 7 
    + `GET` request to `/user_balance`
    + CHECK
        + the request is rejected by the authentication guard
+ history by balance change 1 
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
            + amount : '123'
            + self_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/history_by_balance_change?delta_balance=123`
    + CHECK
        + the response should have the code `200`
        + the response body starts with `all operations at 123` and contains the matching transaction record

+ history by balance change 2 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'checking'
    + `GET` request to `/history_by_balance_change?delta_balance=500`
    + CHECK
        + the response should have the code `200`
        + the response body starts with `all operations at 500` and contains an empty list

+ history by balance change 3 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `GET` request to `/history_by_balance_change?delta_balance=abc`
    + CHECK
        + the request is rejected by the client error guard with a message containing `delta_balance, which is not numberable`

+ history by balance change 4 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `GET` request to `/history_by_balance_change?delta_balance=Infinity`
    + CHECK
        + the request is rejected by the client error guard with a message containing `delta_balance, which is not numberable`

+ history by balance change 5 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_user`
        + parameters
            + username : jane
            + password : jane
    + `POST` request to `/create_account` 
        + parameters
            + account_name : 'jane_checking'
    + `POST` request to `/handle_money_io` 
        + parameters
            + io_type : 'deposit'
            + amount : '123'
            + self_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/history_by_balance_change?delta_balance=123` 
    + CHECK
        + the response should have the code `200`
        + the response body starts with `all operations at 123` and contains an empty list

+ history by balance change 6 
    + `GET` request to `/history_by_balance_change?delta_balance=123`
    + CHECK
        + the request is rejected by the authentication guard

+ history between dates 1 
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
            + amount : '100.00'
            + self_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/history_between_dates?begin=1970-01-01&end=2099-12-31`
    + CHECK
        + the response should have the code `200`
        + the response body starts with `all operations between 1970-01-01 and 2099-12-31` and includes the transaction

+ history between dates 2 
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
            + amount : '100.00'
            + self_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/history_between_dates?begin=1970-01-01&end=1970-01-02`
    + CHECK
        + the response should have the code `200`
        + the response body starts with `all operations between 1970-01-01 and 1970-01-02` and contains an empty list

+ history between dates 3 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account` 
        + parameters
            + account_name : 'joe_acc'
    + `POST` request to `/create_user`
        + parameters
            + username : jane
            + password : jane
    + `POST` request to `/create_account` 
        + parameters
            + account_name : 'jane_acc'
    + `POST` request to `/handle_money_io` 
        + parameters
            + io_type : 'deposit'
            + amount : '200.00'
            + self_account : 2
    + run the periodic transaction processor once
    + `POST` request to `/handle_money_io` 
        + parameters
            + io_type : 'sending'
            + amount : '50.00'
            + self_account : 2
            + other_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/history_between_dates?begin=1970-01-01&end=2099-12-31` 
    + CHECK
        + the response should have the code `200`
        + the response body includes the incoming transfer to account `1`

+ history between dates 4 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `GET` request to `/history_between_dates?begin=1970-01
+ report 1 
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
            + amount : '100.00'
            + self_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/report?type_of_report=statistics`
    + CHECK
        + the response should have the code `200`
        + the response body is JSON mapping transaction types to `[successful_transactions, failed_transactions]` counts

+ report 2 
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
            + amount : '200.00'
            + self_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/report?type_of_report=monthly`
    + CHECK
        + the response should have the code `200`
        + the response body is JSON containing the monthly money-io summary for joe

+ report 3 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'checking'
    + `GET` request to `/report?type_of_report=weekly`
    + CHECK
        + the response should have the code `200`
        + the response body is JSON containing the weekly money-io summary for joe

+ report 4 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_account`
        + parameters
            + account_name : 'checking'
    + `GET` request to `/report?type_of_report=daily`
    + CHECK
        + the response should have the code `200`
        + the response body is JSON containing the daily money-io summary for joe

+ report 5 
    + `POST` request to `/create_user`
        + parameters
            + username : joe
            + password : joe
    + `POST` request to `/create_user`
        + parameters
            + username : jane
            + password : jane
    + `POST` request to `/create_account` 
        + parameters
            + account_name : 'jane_checking'
    + `POST` request to `/handle_money_io` 
        + parameters
            + io_type : 'deposit'
            + amount : '500.00'
            + self_account : 1
    + run the periodic transaction processor once
    + `GET` request to `/report?type_of_report=monthly` 
    + CHECK
        + the response should have the code `200`
        + the response body does not include jane's `500.00` deposit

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
