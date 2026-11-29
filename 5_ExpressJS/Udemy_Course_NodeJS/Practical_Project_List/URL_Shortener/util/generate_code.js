const { randomInt } = require("crypto");
const Link = require("../models/link");
const link = require("../models/link");
const { error } = require("console");
const { UniqueConstraintError } = require("sequelize");

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"; // base62
const CODE_LENGTH = 7; 
const MAX_ATTEMPTS = 5;

// Pure random string
const generateCode = (length = CODE_LENGTH) => {
    let code = "";
    for (let i = 0; i < length; i++) {
        code += ALPHABET[randomInt(ALPHABET.length)];
    }
    return code;
};

// Creates a Link with a unique code, retrying on collision.
// Returns the created Link row.
const createLinkWithUniqueCode = async (targetUrl, expiresAt = null) => {


    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {

        try {
            return await Link.create({code: generateCode(), targetUrl, expiresAt})
        } catch (error) {
            if(!error instanceof UniqueConstraintError) throw err;
        }
        

    }

    throw new Error(`Could not generate a unique code after ${MAX_ATTEMPTS} attempts`);
};

module.exports = { generateCode, createLinkWithUniqueCode };
