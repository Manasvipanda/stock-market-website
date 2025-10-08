const bcrypt = require('bcryptjs');

async function testPassword() {
  const password = 'demo123456';
  const hash = '$2a$10$MgRqjiKWeVPpFefBiJyKEe9eVxWXN.VlucJ96bF.RLHzbnP/L9eo2'; // Updated hash

  console.log('Testing password:', password);
  console.log('Against hash:', hash);

  const isMatch = await bcrypt.compare(password, hash);
  console.log('Password match result:', isMatch);
}

testPassword();
