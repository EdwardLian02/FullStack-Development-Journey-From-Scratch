const { ValidationError } = require('sequelize')

// Express recognises an error middleware by its 4 arguments - keep `next` even though it is unused.
const handleError = (err, req, res, next) => {
    // always log the full error server-side; never send the stack to the browser
    console.error(`${req.method} ${req.originalUrl}`, err)

    // headers already sent (e.g. error while rendering) > let Express close the connection
    if (res.headersSent) return next(err)

    // bad user input (missing title, non-numeric price...) is a 400, not a server fault
    if (err instanceof ValidationError) {
        const message = err.errors.map(e => e.message).join(', ')
        return res.status(400).render('500', { pageTitle: 'Invalid input', message })
    }

    res.status(500).render('500', {
        pageTitle: 'Something went wrong',
        message: 'Something went wrong on our side. Please try again.',
    })
}

exports.handleError = handleError;
