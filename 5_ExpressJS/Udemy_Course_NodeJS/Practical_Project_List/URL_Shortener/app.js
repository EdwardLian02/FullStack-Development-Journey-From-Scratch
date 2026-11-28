const express = require('express');
const app = express();




const PORT = 3000;
app.listen(PORT, (req, res, next) => {
    console.log("Server is listening on https://localhost:3000");
})

