+ withdraw_money_from
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'withdraw_money_from' with the following parameters
            + account : 1,
            + amount : 999
    + test
        + query the table 'withdrawls'
            + CHECK : there should be only one entry
            + CHECK : the entry should have the following values
                + id : 1
                + account : 1
                + amount : 999
                + state : WAITING

+ deposit_money_into
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'deposit_money_into' with the following parameters
            + account : 1,
            + amount : 999
    + test
        + query the table 'deposits'
            + CHECK : there should be only one entry
            + CHECK : the entry should have the following values
                + id : 1
                + account : 1
                + amount : 999
                + state : WAITING

+ send_money_to
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'send_money_to' with the following parameters
            + account : 1,
            + amount : 999
    + test
        + query the table 'sendings'
            + CHECK : there should be only one entry
            + CHECK : the entry should have the following values
                + id : 1
                + from : 1
                + to : 2
                + amount : 999
                + state : WAITING

+ create_user
    + setup
    + test execution
        + call the function 'create_user' with the following parameters
            + username : joe
            + password : joe
    + test
        + query the table 'users'
            + CHECK : there should be only one entry
            + CHECK : the entry should have the following values
                + id : 1
                + username : 'joe'
                + password : 'joe'

+ can_reduce_by_amount1
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'can_reduce_by_amount' with the following parameters
            + account : 1,
            + amount : 998
        + store the test result temporaryly
    + test
        + CHECK : the result should be true

+ can_reduce_by_amount2
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'can_reduce_by_amount' with the following parameters
            + account : 1,
            + amount : 999
        + store the test result temporaryly
    + test
        + CHECK : the result should be true

+ can_reduce_by_amount3
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'can_reduce_by_amount' with the following parameters
            + account : 1,
            + amount : 1000
        + store the test result temporaryly
    + test
        + CHECK : the result should be false

+ get_account_details
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'get_account_details' with the following parameters
            + account : 1,
        + store the test result temporaryly
    + test
        + CHECK : the result should have the following fields
            + id : 1
            + balance : 999
            + account_name : ''
            + owner : 1

+ get_user_balance1
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
    + test execution
        + call on the function 'get_user_balance' with the following parameters
            + user_id : 1,
        + store the test result temporaryly
    + test
        + CHECK : the saved value should be 0

+ get_user_balance2
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'get_user_balance' with the following parameters
            + user_id : 1,
        + store the test result temporaryly
    + test
        + CHECK : the saved value should be 999

+ get_user_balance3
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 1
    + test execution
        + call on the function 'get_user_balance' with the following parameters
            + user_id : 1,
        + store the test result temporaryly
    + test
        + CHECK : the saved value should be 1000

+ get_action_history_by_balance_change
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 1
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 2
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 3

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 3

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 3

    + test execution
        + call the 'get_action_history_by_balance_change' function with the following parameters and store the value temporaryly
            + user_id : 1
            + delta_bal : 2
    + test
        + CHECK : the result have 3 elements
        + CHECK : the result should include the following objects and their fields
            + sending
                + from : 1
                + to : 2
                + amount : 2
            + withdrawl
                + account : 1
                + amount : 2
            + deposit
                + account : 1
                + amount : 2

+ get_action_history_of_type1
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 1
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 2
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 3

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 3

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 3

        + call the 'get_action_history_by_balance_change' function with the following parameters and store the value temporaryly
            + user_id : 1
            + delta_bal : 2

    + test execution
        + call the 'get_action_history_of_type' function with the following parameters and store the result temporaryly
            + user_id : 1
            + transaction_type : 'withdrawl'
    + test
        + CHECK : the result should have 3 objects
        + CHECK : the objects should have the following values
            + {account : 1, amount, 1}
            + {account : 1, amount, 2}
            + {account : 1, amount, 3}

    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 1
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 2
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 3

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 3

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 3

        + call the 'get_action_history_by_balance_change' function with the following parameters and store the value temporaryly
            + user_id : 1
            + delta_bal : 2

    + test execution
        + call the 'get_action_history_of_type' function with the following parameters and store the result temporaryly
            + user_id : 1
            + transaction_type : 'withdrawl'
    + test
        + CHECK : the result should have 3 objects
        + CHECK : the objects should have the following values
            + {account : 1, amount, 1}
            + {account : 1, amount, 2}
            + {account : 1, amount, 3}

+ get_action_history_of_type2
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 1
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 2
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 3

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 3

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 3

        + call the 'get_action_history_by_balance_change' function with the following parameters and store the value temporaryly
            + user_id : 1
            + delta_bal : 2

    + test execution
        + call the 'get_action_history_of_type' function with the following parameters and store the result temporaryly
            + user_id : 1
            + transaction_type : 'withdrawl'
    + test
        + CHECK : the result should have 3 objects
        + CHECK : the objects should have the following values
            + {account : 1, amount, 1}
            + {account : 1, amount, 2}
            + {account : 1, amount, 3}

    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 1
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 2
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 3

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 3

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 3

        + call the 'get_action_history_by_balance_change' function with the following parameters and store the value temporaryly
            + user_id : 1
            + delta_bal : 2

    + test execution
        + call the 'get_action_history_of_type' function with the following parameters and store the result temporaryly
            + user_id : 1
            + transaction_type : 'deposit'
    + test
        + CHECK : the result should have 3 objects
        + CHECK : the objects should have the following values
            + {account : 1, amount, 1}
            + {account : 1, amount, 2}
            + {account : 1, amount, 3}


+ get_action_history_of_type3
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 1
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 2
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 3

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 3

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 3

        + call the 'get_action_history_by_balance_change' function with the following parameters and store the value temporaryly
            + user_id : 1
            + delta_bal : 2

    + test execution
        + call the 'get_action_history_of_type' function with the following parameters and store the result temporaryly
            + user_id : 1
            + transaction_type : 'withdrawl'
    + test
        + CHECK : the result should have 3 objects
        + CHECK : the objects should have the following values
            + {account : 1, amount, 1}
            + {account : 1, amount, 2}
            + {account : 1, amount, 3}

    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 1
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 2
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 3

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 3

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 1
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 2
        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 3

        + call the 'get_action_history_by_balance_change' function with the following parameters and store the value temporaryly
            + user_id : 1
            + delta_bal : 2

    + test execution
        + call the 'get_action_history_of_type' function with the following parameters and store the result temporaryly
            + user_id : 1
            + transaction_type : 'sendings'
    + test
        + CHECK : the result should have 3 objects
        + CHECK : the objects should have the following values
            + {from : 1, to : 2, amount, 1}
            + {from : 1, to : 2, amount, 2}
            + {from : 1, to : 2, amount, 3}

+ user_exists1
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
    + text execution
        + call the 'user_exists' function with the following parameters and store the result temporaryly
            + user_name : joe
    + test
        + CHECK : ther result should be true

+ user_exists2
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
    + text execution
        + call the 'user_exists' function with the following parameters and store the result temporaryly
            + user_name : jane
    + test
        + CHECK : ther result should be false

+ account_exists_on_user_by_id1
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'account_exists_on_user_by_id' with the following parameters and save the result temporaryly
            + user_id : 1
            + account_id : 1
    + test
        + CHECK : the result should be true

+ account_exists_on_user_by_id2
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'users' with the following fields
            + username : jane
            + password : jane
        + create an entry in the table 'accounts' with the following fields
            + owner : 2
            + balance : 999
    + test execution
        + call on the function 'account_exists_on_user_by_id' with the following parameters and save the result temporaryly
            + user_id : 1
            + account_id : 1
    + test
        + CHECK : the result should be false

+ account_exists_on_user_by_id3
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'users' with the following fields
            + username : jane
            + password : jane
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
    + test execution
        + call on the function 'account_exists_on_user_by_id' with the following parameters and save the result temporaryly
            + user_id : 1
            + account_id : 1
    + test
        + CHECK : the result should be true

+ account_exists_on_user1
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + account_name : 'joes account'
            + balance : 999
    + test execution
        + call on the function 'account_exists_on_user' with the following parameters and save the result temporaryly
            + user_id : 1
            + account_name : 'joes account'
    + test
        + CHECK : the result should be true

+ account_exists_on_user2
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'users' with the following fields
            + username : jane
            + password : jane
        + create an entry in the table 'accounts' with the following fields
            + owner : 2
            + account_name : 'janes account'
            + balance : 999
    + test execution
        + call on the function 'account_exists_on_user' with the following parameters and save the result temporaryly
            + user_id : 1
            + account_name : 'janes account'
    + test
        + CHECK : the result should be false

+ account_exists_on_user3
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'users' with the following fields
            + username : jane
            + password : jane
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + account_name : 'joes account'
            + balance : 999
    + test execution
        + call on the function 'account_exists_on_user' with the following parameters and save the result temporaryly
            + user_id : 1
            + account_name : 'joes account'
    + test
        + CHECK : the result should be true

+ create_account
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
    + test execution
        + call the function 'create_account' with the following parameters
            + account_owner_id : 1
    + test
        + query the 'accounts' table
            + CHECK : there should be 1 entry
            + the entry should have the following fields
                + id : 1
                + balance : 0
                + account_name : ''
                + owner : 1

+ create_account
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
    + test execution
        + call the function 'create_account' with the following parameters
            + account_owner_id : 1
    + test
        + query the 'accounts' table
            + CHECK : there should be 1 entry
            + the entry should have the following fields
                + id : 1
                + balance : 0
                + account_name : ''
                + owner : 1

+ get_action_history_between_date
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'accounts' with the following fields
            + owner : 1
            + balance : 999
        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 1
            + date : 1970-01-01

        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 2
            + date : 1970-01-01

        + create an entry in the table 'sendings' with the following fields
            + from : 1
            + to : 2
            + amount : 3
            + date : 2016-14-03

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 1
            + date : 2016-14-03

        + create an entry in the table 'deposits' with the following fields
            + account : 1
            + amount : 2
            + date : 1970-01-01

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 1
            + date : 2016-14-03

        + create an entry in the table 'withdrawls' with the following fields
            + account : 1
            + amount : 2
            + date : 1970-01-01

    + test execution
        + call the 'get_action_history_between_date' function with the following parameters
            + user_id : 1
            + begin : 1970-01-01
            + end : 1970-12-30
        + store the result temporaryly
    + test
        + CHECK : the result should have 3 element
        + CHECK : all the elements should have the field 'date' set to a date within the year 1970

+ get_operation_success_statistics
    + setup
        + create an entry in the table 'users' with the following fields
            + username : joe
            + password : joe
        + creat an entry in the table 'accounts' with the following parameters
            + owner : 1
            + balance : 999
        + creat an entry in the table 'accounts' with the following parameters
            + owner : 1
            + balance : 888

        + create an entry in the table 'withdraws' with the following parameters
            + withdrawl1
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
            + withdrawl2
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
            + withdrawl3
                + account : 1
                + amount : 1
                + state : FAILED
            + withdrawl4
                + account : 1
                + amount : 1
                + state : FAILED

        + create an entry in the table 'deposits' with the following parameters
            + deposit1
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
            + deposit2
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
            + deposit3
                + account : 1
                + amount : 1
                + state : FAILED
            + deposit4
                + account : 1
                + amount : 1
                + state : FAILED

        + create an entry in the table 'sendings' with the following parameters
            + sending1
                + from : 1
                + to : 2
                + amount : 1
                + state : SUCCESSFULL
            + sending2
                + from : 1
                + to : 2
                + amount : 1
                + state : SUCCESSFULL
            + sending3
                + from : 1
                + to : 2
                + amount : 1
                + state : SUCCESSFULL
            + sending4
                + from : 1
                + to : 2
                + amount : 1
                + state : SUCCESSFULL

    + test execution
        + call the 'get_operation_success_statistics' function with the following parameters
            + user_id : 1
        + store the value temporaryly
    + test
        + TEST : each field in the returned value should be assingned to a list of numbers with lenght 2
        + TEST : the lists assigned to the fields of the retrun value should have no value other than 2

+ get_money_io1
    + setup
        + create an entry in the table 'users' with the following parameters
            + username : joe
            + password : joe
        + create an entry in the table 'users' with the following parameters
            + username : jane
            + password : jane
        + create an entry in the table 'accounts' with the following parameters
            + balance : 0
            + account_name? : 'joes account'
            + owner : 1
            + balance : 0
            + account_name? : 'janes account'
            + owner : 2

        + create an entry in the table 'withdraws' with the following parameters
            + withdrawl1
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : one month before today
            + withdrawl2
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : one week before today
            + withdrawl3
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : 10 minutes before now
            + withdrawl4
                + account : 1
                + amount : 1
                + state : FAILED
                + date : 10 minutes before now

        + create an entry in the table 'deposits' with the following parameters
            + deposit1
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : one month before today
            + deposit2
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : one week before today
            + deposit3
                + account : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : 10 minutes before now
            + deposit4
                + account : 1
                + amount : 1
                + state : FAILED
                + date : 10 minutes before now

        + create an entry in the table 'sendings' with the following parameters
            + sending1
                + from : 2
                + to : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : one month before today
            + sending2
                + from : 2
                + to : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : one week before today
            + sending3
                + from : 2
                + to : 1
                + amount : 1
                + state : SUCCESSFULL
                + date : 10 minutes before now
            + sending4
                + from : 2
                + to : 1
                + amount : 1
                + state : FAILED
                + date : 10 minutes before now

    + test execution
        + call the 'get_money_io' function with the following parameters and store the result temporaryly
            + user_id : 1
            + time_frame : daily
        + call the 'get_money_io' function with the following parameters and store the result temporaryly
            + user_id : 1
            + time_frame : monthly
        + call the 'get_money_io' function with the following parameters and store the result temporaryly
            + user_id : 1
            + time_frame : weekly

    + test
        + test1
            + CHECK : for the function call with time_frame : daily
                //should be 2 because once for deposit and once for sending
                + the result should have the field 'in' set to 2
                //becuaes of the withdrawl
                + the result should have the field 'out' set to 1
        
        + test2
            + CHECK : for the function call with time_frame : weekly
                //2 times because of the daily, 2 because of the weekly
                + the result should have the field 'in' equal to 4
                //once from daily, once from weekly
                + the result should have the field 'out' equal to 2

        + test3
            + CHECK : for the function call with time_frame : monthly
                //2 times becuase of the daily, 2 times because of the weekly
                //2 times because of the montly
                + the result should have the field 'in' equal to 6
                //1 time because of the daily, 1 time because of the weekly
                //1 time because of the monthly
                + the result should have the field 'out' equal to 3
