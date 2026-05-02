const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function authenticate() {
  const { COMPANY_NAME, CLIENT_ID, CLIENT_SECRET, OWNER_EMAIL, ROLL_NO, OWNER_NAME, ACCESS_CODE } = process.env;

  if (!CLIENT_ID || !CLIENT_SECRET) {
    console.error("Error: Missing CLIENT_ID or CLIENT_SECRET.");
    console.error("Please run node register.js first.");
    return;
  }

  try {
    const response = await axios.post('http://20.207.122.201/evaluation-service/auth', {
      companyName: COMPANY_NAME,
      clientID: CLIENT_ID,
      clientSecret: CLIENT_SECRET,
      email: OWNER_EMAIL,
      name: OWNER_NAME,
      rollNo: ROLL_NO,
      accessCode: ACCESS_CODE
    });

    console.log("Authentication Successful!");
    const { access_token } = response.data;
    console.log(`Access Token: ${access_token}`);

    // Update .env file
    const envPath = path.join(__dirname, '.env');
    let envData = fs.readFileSync(envPath, 'utf8');
    
    if (envData.includes('ACCESS_TOKEN=')) {
      envData = envData.replace(/ACCESS_TOKEN=.*/g, `ACCESS_TOKEN=${access_token}`);
    } else {
      envData += `\nACCESS_TOKEN=${access_token}`;
    }

    fs.writeFileSync(envPath, envData);
    console.log("Updated .env with Access Token.");
    
  } catch (error) {
    console.error("Authentication Failed:");
    if (error.response) {
      console.error(error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

authenticate();
