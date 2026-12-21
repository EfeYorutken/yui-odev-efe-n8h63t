+ in this directory, there is a file named `test_cases.md`. read the contents of this file
+ content of this file describes the unit tests for the file `../../src/db_handlers.ts`
+ based on the content of the `test_cases.md` file, a file with the name `unit_tests_db_handlers_by_llm.ts`
    + the functions `resolve` and `get_all_waiting` have been left out of the test cases intentionally
    + if there is a function in  `../../src/db_handlers.ts` that has no unit test
        + inform the user of this situation
        + suggest test cases that cover all the branches of the functions with missing test cases
        + if the changes are confirmed, keep the confirmed additions in mind
    + convert these unit test descriptions into actual a collection of test cases, runable via nodejs in the same directory as `test_case_formation_fro_llms.md` called `unit_tests_db_handlers_by_llm.ts`
        + utilize the TypeScript language in the code rathar than JavaScript
        + if there is a function without a test case and the user has confirmed the addition of the unit tests for this function, you may add them into the `unit_tests_db_handlers_by_llm.ts`
+ under no circumstances modifie the contents of any files apart from the ones listed below
    + `unit_tests_db_handlers_by_llm.ts`
+ ignore the linest that start with the substring //
