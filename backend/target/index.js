import express from 'express';
const app = express();
const port = 3141;
app.post('create_user', (req, res) => { });
app.post('create_account', (req, res) => { });
app.post('get_account_details', (req, res) => { });
app.post('handle_money_io', (req, res) => { });
app.listen(port, () => { console.log('works'); });
