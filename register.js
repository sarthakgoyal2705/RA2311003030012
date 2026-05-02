const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function register() {
  const { COMPANY_NAME, OWNER_NAME, ROLL_NO, OWNER_EMAIL, ACCESS_CODE, MOBILE_NO, GITHUB_USERNAME } = process.env;

  if (!COMPANY_NAME || !OWNER_NAME || !ROLL_NO || !OWNER_EMAIL || !MOBILE_NO || !GITHUB_USERNAME) {
    console.error("Error: Missing required environment variables in .env");
    console.error("Please fill in COMPANY_NAME, OWNER_NAME, ROLL_NO, OWNER_EMAIL, MOBILE_NO, and GITHUB_USERNAME.");
    return;
  }

  try {
    const response = await axios.post('http://20.207.122.201/evaluation-service/register', {
      companyName: COMPANY_NAME,
      name: OWNER_NAME,
      email: OWNER_EMAIL,
      rollNo: ROLL_NO,
      mobileNo: MOBILE_NO,
      githubUsername: GITHUB_USERNAME,
      accessCode: ACCESS_CODE
    });

    console.log("Registration Successful!");
    const { clientID, clientSecret } = response.data;
    console.log(`Client ID: ${clientID}`);
    console.log(`Client Secret: ${clientSecret}`);

    // Update .env file
    const envPath = path.join(__dirname, '.env');
    let envData = fs.readFileSync(envPath, 'utf8');
    
    // Replace empty CLIENT_ID and CLIENT_SECRET or add them
    if (envData.includes('CLIENT_ID=')) {
      envData = envData.replace(/CLIENT_ID=.*/g, `CLIENT_ID=${clientID}`);
    } else {
      envData += `\nCLIENT_ID=${clientID}`;
    }

    if (envData.includes('CLIENT_SECRET=')) {
      envData = envData.replace(/CLIENT_SECRET=.*/g, `CLIENT_SECRET=${clientSecret}`);
    } else {
      envData += `\nCLIENT_SECRET=${clientSecret}`;
    }

    fs.writeFileSync(envPath, envData);
    console.log("Updated .env with Client ID and Client Secret.");
    
  } catch (error) {
    console.error("Registration Failed:");
    if (error.response) {
      console.error(error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

register();
