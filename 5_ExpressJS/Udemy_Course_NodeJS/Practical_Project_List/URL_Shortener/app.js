
const express = require('express');
const path = require('path');
const homeRouter = require('./routes/rhome')
const { getPageNotFoundPage } = require('./controllers/404_controller');


//Necessary setup
const app = express();

app.use(express.json())
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')))

app.set('view engine', 'ejs'); // ejs setup
app.set('views', './views'); // setup routes 

//Middleware
app.use(homeRouter);
app.use(getPageNotFoundPage);



//Listening
const PORT = 3000;
app.listen(PORT, (req, res, next) => {
    console.log("Server is listening on http://localhost:3000");
})

